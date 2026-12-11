import { beforeEach, afterEach, describe, expect, it } from "vitest";
import { buildActor, setup } from "@/core/services/auth.service";
import { createUser } from "@/core/services/users.service";
import { createMember, updateMember, getMember } from "@/core/services/members.service";
import { recordCheckIn } from "@/core/services/attendance.service";
import { getMemberPortalUrl, verifyPortalToken, PORTAL_TOKEN_TTL_MS, createPortalToken } from "@/core/services/member-portal.service";
import { lookup } from "@/core/services/reception.service";
import { createPlan } from "@/core/services/plans.service";
import { createSubscription } from "@/core/services/subscriptions.service";
import { listMemberCards } from "@/core/services/cards.service";
import { readSetting, SETTING_KEYS, writeSettingInternal } from "@/core/services/settings.service";
import { setSystemReadOnly, ensureDeveloperAccount } from "@/core/services/developer.service";
import { invokeRpc } from "../server/rpc/registry";
import { _setSessionForTest } from "../server/license/session";
import * as contextModule from "../server/context";
import { handleApi, getOrInitControlToken } from "../server/index";
import { createSessionToken } from "../server/sessions";
import type { Db } from "@/db/engine";
import type { ServiceActor } from "@/core/permissions";
import http from "node:http";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import crypto from "node:crypto";

let db: Db;
let owner: ServiceActor;
let menReception: ServiceActor;
let womenReception: ServiceActor;
let generalStaff: ServiceActor;
let tmpDataDir: string;

beforeEach(async () => {
  tmpDataDir = mkdtempSync(join(tmpdir(), "gym-m1-sec-"));
  process.env.GYMSYSTEM_DATA_DIR = tmpDataDir;

  const ctx = contextModule.openDatabase();
  db = ctx.db;
  // Activate a trial license for the test DB: the backend license lock
  // (423 while unlicensed) would otherwise mask the permission/RPC
  // behaviour these tests actually assert.
  _setSessionForTest({
    signatureValid: true,
    filePresent: true,
    lastActive: null,
    payload: {
      hwid: "GYM-AAAA-BBBB-CCCC-DDDD",
      gym: "Test Gym",
      issuedAt: Date.now() - 24 * 60 * 60 * 1000,
      expiresAt: Date.now() + 30 * 24 * 60 * 60 * 1000,
      tier: "full",
    },
  });

  const ownerUser = await setup(db as never, {
    gymName: "GymGate Security Test",
    ownerFullName: "مالك النظام",
    username: "test_owner",
    password: "OwnerPassword@2026",
  });
  owner = buildActor(ownerUser);

  const menUser = await createUser(db, owner, {
    username: "recep_men",
    password: "RecepPassword@2026",
    fullName: "موظف رجال",
    roleId: "reception",
    department: "men",
  });
  menReception = buildActor(menUser);

  const womenUser = await createUser(db, owner, {
    username: "recep_women",
    password: "RecepPassword@2026",
    fullName: "موظفة سيدات",
    roleId: "reception",
    department: "women",
  });
  womenReception = buildActor(womenUser);

  const generalUser = await createUser(db, owner, {
    username: "recep_general",
    password: "RecepPassword@2026",
    fullName: "موظف عام",
    roleId: "reception",
    department: "general",
  });
  generalStaff = buildActor(generalUser);
});

afterEach(() => {
  contextModule.closeDatabase();
  if (tmpDataDir) {
    rmSync(tmpDataDir, { recursive: true, force: true });
  }
});

describe("Milestone 1: Security Hardening & Department Isolation", () => {
  describe("R1. Strict Department Isolation", () => {
    it("prevents male reception staff from creating female members or general members", async () => {
      // Men reception trying to create a female member -> fails
      await expect(
        createMember(db, menReception, {
          fullName: "سارة أحمد",
          department: "women",
          phone: "01011112222",
          gender: "female",
        }),
      ).rejects.toMatchObject({
        code: "FORBIDDEN",
        messageKey: "errors.departmentAccessDenied",
      });

      // Men reception trying to create a general member -> fails
      await expect(
        createMember(db, menReception, {
          fullName: "مشترك عام",
          department: "general",
          phone: "01033334444",
        }),
      ).rejects.toMatchObject({
        code: "FORBIDDEN",
        messageKey: "errors.departmentAccessDenied",
      });

      // Female reception trying to create a male member -> fails
      await expect(
        createMember(db, womenReception, {
          fullName: "محمد أحمد",
          department: "men",
          phone: "01055556666",
          gender: "male",
        }),
      ).rejects.toMatchObject({
        code: "FORBIDDEN",
        messageKey: "errors.departmentAccessDenied",
      });

      // Men reception can create male member -> succeeds
      const maleMember = await createMember(db, menReception, {
        fullName: "أحمد علي",
        department: "men",
        phone: "01077778888",
        gender: "male",
      });
      expect(maleMember.department).toBe("men");
    });

    it("prevents male reception staff from updating female members across boundaries", async () => {
      const femaleMember = await createMember(db, owner, {
        fullName: "نور علي",
        department: "women",
        phone: "01099990000",
      });

      // Men reception trying to update female member -> fails
      await expect(
        updateMember(db, menReception, femaleMember.id, {
          notes: "محاولة تعديل غير مصرحة",
        }),
      ).rejects.toMatchObject({
        code: "FORBIDDEN",
        messageKey: "errors.departmentAccessDenied",
      });
    });

    it("prevents cross-department check-in and reception lookup", async () => {
      const femaleMember = await createMember(db, owner, {
        fullName: "فاطمة محمد",
        department: "women",
        phone: "01022223333",
      });
      const plan = await createPlan(db, owner, {
        name: "سيدات 30 يوم",
        kind: "time",
        durationDays: 30,
        price: 500,
      });
      await createSubscription(db, owner, {
        memberId: femaleMember.id,
        planId: plan.id,
      });

      const cards = listMemberCards(db, owner, femaleMember.id);
      expect(cards.length).toBeGreaterThan(0);
      const barcode = cards[0].barcodeValue;

      // Men reception checking in female member -> rejected with 403
      await expect(
        recordCheckIn(db, menReception, { barcode }),
      ).rejects.toMatchObject({
        code: "FORBIDDEN",
        messageKey: "errors.departmentAccessDenied",
      });

      // Men reception looking up female member by ID -> rejected with 403
      expect(() => lookup(db, menReception, { memberId: femaleMember.id })).toThrow(
        expect.objectContaining({
          code: "FORBIDDEN",
          messageKey: "errors.departmentAccessDenied",
        }),
      );

      // Men reception looking up female member by barcode -> rejected with 403
      expect(() => lookup(db, menReception, { barcode })).toThrow(
        expect.objectContaining({
          code: "FORBIDDEN",
          messageKey: "errors.departmentAccessDenied",
        }),
      );

      // Men reception generating portal URL for female member -> rejected with 403
      expect(() => getMemberPortalUrl(db, menReception, femaleMember.id)).toThrow(
        expect.objectContaining({
          code: "FORBIDDEN",
          messageKey: "errors.departmentAccessDenied",
        }),
      );
    });

    it("prevents female reception staff from accessing male records", async () => {
      const maleMember = await createMember(db, owner, {
        fullName: "كريم أحمد",
        department: "men",
        phone: "01044445555",
      });

      // Female reception cannot access male member
      expect(() => getMember(db, womenReception, maleMember.id)).toThrow(
        expect.objectContaining({
          code: "FORBIDDEN",
          messageKey: "errors.departmentAccessDenied",
        }),
      );
    });

    it("allows owner and authorized staff with members.view_all_departments to operate across departments", async () => {
      const femaleMember = await createMember(db, owner, {
        fullName: "مريم خالد",
        department: "women",
        phone: "01066667777",
      });

      // Owner can get portal URL for female member
      const portal = getMemberPortalUrl(db, owner, femaleMember.id);
      expect(portal.url).toBeTruthy();

      // Owner can lookup female member
      const result = lookup(db, owner, { memberId: femaleMember.id });
      expect(result.member?.fullName).toBe("مريم خالد");
    });
  });

  describe("R2. Server-Enforced System Read-Only Mode", () => {
    it("rejects mutating RPC calls with AppError LOCKED (423) when system_readonly is active", async () => {
      ensureDeveloperAccount(db);
      const devActor: ServiceActor = {
        userId: "dev-kotb-superadmin",
        username: "kotb",
        roleId: "owner",
        isDeveloper: true,
      };

      // Activate read-only mode via developer service
      setSystemReadOnly(db, devActor, true);
      expect(readSetting(db, SETTING_KEYS.systemReadOnly)).toBe("1");

      // Mutating RPC call: members.createMember should be rejected with 423
      const createOutcome = await invokeRpc(owner, "members", "createMember", [
        { fullName: "عضو أثناء القفل", department: "men", phone: "01012345678" },
      ]);
      expect(createOutcome.status).toBe(423);
      expect(createOutcome.body.ok).toBe(false);
      if (!createOutcome.body.ok) {
        expect(createOutcome.body.error.code).toBe("LOCKED");
        expect(createOutcome.body.error.messageKey).toBe("errors.systemReadOnly");
      }

      // Read RPC call: members.listMembers should succeed (200)
      const listOutcome = await invokeRpc(owner, "members", "listMembers", [{}]);
      expect(listOutcome.status).toBe(200);
      expect(listOutcome.body.ok).toBe(true);

      // Dev unlock call: dev.setSystemReadOnly(false) should succeed
      const unlockOutcome = await invokeRpc(devActor, "dev", "setSystemReadOnly", [false]);
      expect(unlockOutcome.status).toBe(200);
      expect(unlockOutcome.body.ok).toBe(true);
      expect(readSetting(db, SETTING_KEYS.systemReadOnly)).toBe("0");

      // After unlock, mutating RPC call succeeds
      const afterUnlockOutcome = await invokeRpc(owner, "members", "createMember", [
        { fullName: "عضو بعد إلغاء القفل", department: "men", phone: "01012345679" },
      ]);
      expect(afterUnlockOutcome.status).toBe(200);
      expect(afterUnlockOutcome.body.ok).toBe(true);
    });
  });

  describe("R4. Secure System Shutdown and Cloudflare Tunnel Endpoints", () => {
    let testServer: http.Server;
    let testBaseUrl: string;
    let ownerToken: string;
    let recepToken: string;

    beforeEach(async () => {
      ownerToken = createSessionToken(db, owner.userId);
      recepToken = createSessionToken(db, menReception.userId);

      testServer = http.createServer(async (req, res) => {
        const url = new URL(req.url ?? "/", `http://${req.headers.host ?? "127.0.0.1"}`);
        try {
          await handleApi({ req, res, url });
        } catch {
          if (!res.headersSent) res.writeHead(500).end();
        }
      });

      await new Promise<void>((resolve) => {
        testServer.listen(0, "127.0.0.1", () => resolve());
      });
      const addr = testServer.address() as import("node:net").AddressInfo;
      testBaseUrl = `http://127.0.0.1:${addr.port}`;
    });

    afterEach(async () => {
      await new Promise<void>((resolve) => {
        testServer.close(() => resolve());
      });
    });

    it("requires authentication or valid control token for POST /api/system/shutdown", async () => {
      // 1. Unauthenticated request without token -> 401
      const resUnauth = await fetch(`${testBaseUrl}/api/system/shutdown`, { method: "POST" });
      expect(resUnauth.status).toBe(401);

      // 2. Authenticated as non-owner (receptionist) -> 403
      const resRecep = await fetch(`${testBaseUrl}/api/system/shutdown`, {
        method: "POST",
        headers: { cookie: `gymsystem_session=${recepToken}` },
      });
      expect(resRecep.status).toBe(403);

      // 3. Request with valid x-control-token -> 200
      const controlToken = getOrInitControlToken();
      const resControl = await fetch(`${testBaseUrl}/api/system/shutdown`, {
        method: "POST",
        headers: { "x-control-token": controlToken },
      });
      expect(resControl.status).toBe(200);
      const controlBody = (await resControl.json()) as { ok: boolean };
      expect(controlBody.ok).toBe(true);

      // 4. Authenticated as owner -> 200
      const resOwner = await fetch(`${testBaseUrl}/api/system/shutdown`, {
        method: "POST",
        headers: { cookie: `gymsystem_session=${ownerToken}` },
      });
      expect(resOwner.status).toBe(200);
      const ownerBody = (await resOwner.json()) as { ok: boolean };
      expect(ownerBody.ok).toBe(true);
    });

    it("requires active owner session for tunnel endpoints and rejects non-owners", async () => {
      // 1. Unauthenticated GET /api/system/tunnel-status -> 401
      const resUnauth = await fetch(`${testBaseUrl}/api/system/tunnel-status`);
      expect(resUnauth.status).toBe(401);

      // 2. Non-owner (receptionist) GET /api/system/tunnel-status -> 403
      const resRecepStatus = await fetch(`${testBaseUrl}/api/system/tunnel-status`, {
        headers: { cookie: `gymsystem_session=${recepToken}` },
      });
      expect(resRecepStatus.status).toBe(403);

      // 3. Non-owner POST /api/system/start-cloudflare-tunnel -> 403
      const resRecepStart = await fetch(`${testBaseUrl}/api/system/start-cloudflare-tunnel`, {
        method: "POST",
        headers: { cookie: `gymsystem_session=${recepToken}` },
      });
      expect(resRecepStart.status).toBe(403);

      // 4. Non-owner POST /api/system/stop-tunnel -> 403
      const resRecepStop = await fetch(`${testBaseUrl}/api/system/stop-tunnel`, {
        method: "POST",
        headers: { cookie: `gymsystem_session=${recepToken}` },
      });
      expect(resRecepStop.status).toBe(403);

      // 5. Owner GET /api/system/tunnel-status -> 200
      const resOwnerStatus = await fetch(`${testBaseUrl}/api/system/tunnel-status`, {
        headers: { cookie: `gymsystem_session=${ownerToken}` },
      });
      expect(resOwnerStatus.status).toBe(200);
      const statusBody = (await resOwnerStatus.json()) as { ok: boolean };
      expect(statusBody.ok).toBe(true);
    });

    it("guards mutating HTTP routes against system_readonly mode", async () => {
      ensureDeveloperAccount(db);
      const devActor: ServiceActor = {
        userId: "dev-kotb-superadmin",
        username: "kotb",
        roleId: "owner",
        isDeveloper: true,
      };

      setSystemReadOnly(db, devActor, true);

      // POST /api/backups/create -> 423
      const resBackup = await fetch(`${testBaseUrl}/api/backups/create`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          cookie: `gymsystem_session=${ownerToken}`,
        },
        body: JSON.stringify({ kind: "manual" }),
      });
      expect(resBackup.status).toBe(423);
      const bodyBackup = (await resBackup.json()) as { ok: boolean; error: { code: string; messageKey: string } };
      expect(bodyBackup.ok).toBe(false);
      expect(bodyBackup.error.code).toBe("LOCKED");
      expect(bodyBackup.error.messageKey).toBe("errors.systemReadOnly");

      // Reset read-only mode
      setSystemReadOnly(db, devActor, false);
    });
  });

  describe("R5. Member Portal Security Hardening", () => {
    it("generates dynamic DB-backed portal secret and rejects invalid or forged tokens", async () => {
      const member = await createMember(db, owner, {
        fullName: "عضو بوابة الأمان",
        department: "men",
        phone: "01088889999",
      });

      // Calling getMemberPortalUrl generates secret in settings if missing
      const portalRes = getMemberPortalUrl(db, owner, member.id);
      expect(portalRes.token).toBeTruthy();

      const secret = readSetting(db, "portal_token_secret");
      expect(secret).toBeTruthy();
      expect(secret?.length).toBeGreaterThanOrEqual(32);

      // Verifying valid token succeeds
      const verified = verifyPortalToken(db, portalRes.token);
      expect(verified.memberId).toBe(member.id);
      expect(verified.memberCode).toBe(member.memberCode);

      // Forged token using static fallback secret fails
      const fallbackSecret = "gymgate_member_portal_token_secret_2026";
      const timestamp = Date.now().toString(36);
      const raw = `${member.id}:${member.memberCode}:${timestamp}`;
      const fakeSig = crypto.createHmac("sha256", fallbackSecret).update(raw).digest("base64url").slice(0, 24);
      const forgedToken = `${member.id}.${member.memberCode}.${timestamp}.${fakeSig}`;

      expect(() => verifyPortalToken(db, forgedToken)).toThrow(
        expect.objectContaining({
          code: "FORBIDDEN",
          messageKey: "errors.portalInvalidToken",
        }),
      );
    });

    it("rejects expired tokens beyond 7 days TTL", async () => {
      const member = await createMember(db, owner, {
        fullName: "عضو توكن منتهي",
        department: "men",
        phone: "01077771111",
      });

      const secret = readSetting(db, "portal_token_secret") || "test_secret";
      // Timestamp from 8 days ago
      const expiredMs = Date.now() - (8 * 24 * 60 * 60 * 1000);
      const expiredTimestamp = expiredMs.toString(36);
      const raw = `${member.id}:${member.memberCode}:${expiredTimestamp}`;
      const sig = crypto.createHmac("sha256", secret).update(raw).digest("base64url").slice(0, 24);
      const expiredToken = `${member.id}.${member.memberCode}.${expiredTimestamp}.${sig}`;

      expect(() => verifyPortalToken(db, expiredToken)).toThrow(
        expect.objectContaining({
          code: "FORBIDDEN",
          messageKey: "errors.portalInvalidToken",
        }),
      );
    });

    it("rejects tokens for inactive or deleted members", async () => {
      const member = await createMember(db, owner, {
        fullName: "عضو محذوف",
        department: "men",
        phone: "01055550000",
      });

      const validToken = createPortalToken(db, member.id, member.memberCode);
      expect(verifyPortalToken(db, validToken)).toBeTruthy();

      // Soft delete member
      db.run("UPDATE members SET deleted_at = ? WHERE id = ?", [new Date().toISOString(), member.id]);
      expect(() => verifyPortalToken(db, validToken)).toThrow(
        expect.objectContaining({
          code: "FORBIDDEN",
          messageKey: "errors.portalInvalidToken",
        }),
      );

      // Restore but mark as inactive
      db.run("UPDATE members SET deleted_at = NULL, status = 'inactive' WHERE id = ?", [member.id]);
      expect(() => verifyPortalToken(db, validToken)).toThrow(
        expect.objectContaining({
          code: "FORBIDDEN",
          messageKey: "errors.portalInvalidToken",
        }),
      );
    });
  });
});
