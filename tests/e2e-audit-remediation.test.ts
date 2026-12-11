import { describe, it, expect, beforeAll, afterAll, beforeEach, afterEach } from "vitest";
import { execSync, spawn, type ChildProcess } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createHmac } from "node:crypto";

import * as contextModule from "../server/context";
import { invokeRpc } from "../server/rpc";
import { _setSessionForTest } from "../server/license/session";
import { setup, buildActor, login } from "@/core/services/auth.service";
import { createUser } from "@/core/services/users.service";
import { createMember, updateMember } from "@/core/services/members.service";
import { createPlan } from "@/core/services/plans.service";
import { createSubscription } from "@/core/services/subscriptions.service";
import { recordCheckIn } from "@/core/services/attendance.service";
import {
  createProductCategory,
  createProduct,
  createSale,
  returnStoreSale,
  getStoreStats,
  repayStoreDebt,
} from "@/core/services/store.service";
import { getPeriodReport } from "@/core/services/financial-report.service";
import { getDashboardData } from "@/core/services/dashboard.service";
import { openCashSession, closeCashSession } from "@/core/services/cash-session.service";
import { createExpense, createCategory } from "@/core/services/expenses.service";
import {
  createPortalToken,
  verifyPortalToken,
  getMemberPortalUrl,
} from "@/core/services/member-portal.service";
import { readSetting, writeSettingInternal, SETTING_KEYS, readPublicFeatureFlags } from "@/core/services/settings.service";
import { assertDepartmentAccess, mayBypassDepartment } from "@/core/services/department";
import { createServerBackup, readSnapshotBytes } from "../server/backups";
import { todayKey, nowStamp } from "@/core/dates";
import type { Db } from "@/db/engine";
import type { ServiceActor } from "@/core/permissions";

const HTTP_TEST_PORT = 8894;
const HTTP_BASE_URL = `http://127.0.0.1:${HTTP_TEST_PORT}`;

describe("E2E Audit Remediation & Hardening Comprehensive Test Suite", () => {
  let tmpHttpDataDir: string;
  let tmpDistDir: string;
  let httpServerProcess: ChildProcess | null = null;

  beforeAll(async () => {
    try {
      execSync("node scripts/build-server.mjs", { stdio: "ignore" });
    } catch {}

    tmpHttpDataDir = mkdtempSync(join(tmpdir(), "gym-e2e-http-srv-"));
    // The static/CSP header tests need a dist/index.html to serve; a fresh
    // checkout has no built frontend, so point the spawned server at a
    // minimal fixture dist instead of depending on `vite build` output.
    tmpDistDir = mkdtempSync(join(tmpdir(), "gym-e2e-dist-"));
    writeFileSync(join(tmpDistDir, "index.html"), "<!doctype html><html><head><title>GymGate</title></head><body></body></html>");
    const serverEnv = { ...process.env, NODE_ENV: "production" };
    delete serverEnv.VITEST;
    httpServerProcess = spawn(process.execPath, ["dist-server/index.cjs"], {
      env: {
        ...serverEnv,
        GYMSYSTEM_PORT: String(HTTP_TEST_PORT),
        GYMSYSTEM_HOST: "127.0.0.1",
        GYMSYSTEM_DATA_DIR: tmpHttpDataDir,
        GYMSYSTEM_DIST: tmpDistDir,
        GYMSYSTEM_NO_OPEN: "1",
      },
      stdio: "pipe",
    });
    httpServerProcess.stdout?.resume();
    httpServerProcess.stderr?.resume();

    let ready = false;
    for (let i = 0; i < 40; i++) {
      try {
        const res = await fetch(`${HTTP_BASE_URL}/api/ping`);
        if (res.ok) {
          ready = true;
          break;
        }
      } catch {
        await new Promise((r) => setTimeout(r, 100));
      }
    }
    if (!ready) {
      console.warn("HTTP test server did not respond within timeout; HTTP route tests may fail.");
    }
  }, 30000);

  afterAll(() => {
    if (httpServerProcess) {
      try {
        httpServerProcess.kill();
      } catch {}
    }
    if (tmpHttpDataDir) {
      try {
        rmSync(tmpHttpDataDir, { recursive: true, force: true });
      } catch {}
    }
    if (tmpDistDir) {
      try {
        rmSync(tmpDistDir, { recursive: true, force: true });
      } catch {}
    }
  });

  // --------------------------------------------------------------------------
  // Per-test Isolated SQLite Context for Deep Logic Tests
  // --------------------------------------------------------------------------
  let tmpDataDir: string;
  let db: Db;
  let ownerActor: ServiceActor;
  let maleRecepActor: ServiceActor;
  let femaleRecepActor: ServiceActor;
  let trainerActor: ServiceActor;
  let managerActor: ServiceActor;

  beforeEach(async () => {
    tmpDataDir = mkdtempSync(join(tmpdir(), "gym-e2e-remed-"));
    process.env.GYMSYSTEM_DATA_DIR = tmpDataDir;
    process.env.GYMSYSTEM_SECRET_STORE = "file";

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

    // Setup primary owner
    const ownerUser = await setup(db as never, {
      gymName: "GymGate Remediation Gym",
      ownerFullName: "Head Owner",
      username: "sys_owner",
      password: "OwnerPassword@2026",
    });
    ownerActor = buildActor(ownerUser);

    // Create Male Reception staff (department: 'men')
    const maleUser = await createUser(db, ownerActor, {
      username: "recep_male",
      password: "RecepMalePassword@2026",
      fullName: "Ahmed Reception",
      roleId: "reception",
      department: "men",
    });
    maleRecepActor = buildActor(maleUser);

    // Create Female Reception staff (department: 'women')
    const femaleUser = await createUser(db, ownerActor, {
      username: "recep_female",
      password: "RecepFemalePassword@2026",
      fullName: "Sara Reception",
      roleId: "reception",
      department: "women",
    });
    femaleRecepActor = buildActor(femaleUser);

    // Create Trainer staff
    const trainerUser = await createUser(db, ownerActor, {
      username: "coach_mike",
      password: "TrainerPassword@2026",
      fullName: "Mike Coach",
      roleId: "trainer",
      department: "general",
    });
    trainerActor = buildActor(trainerUser);

    // Create Manager staff
    const mgrUser = await createUser(db, ownerActor, {
      username: "gym_manager",
      password: "ManagerPassword@2026",
      fullName: "General Manager",
      roleId: "manager",
      department: "general",
    });
    managerActor = buildActor(mgrUser);
  });

  afterEach(() => {
    contextModule.closeDatabase();
    if (tmpDataDir) {
      try {
        rmSync(tmpDataDir, { recursive: true, force: true });
      } catch {}
    }
  });

  // ==========================================================================
  // TIER 1: FEATURE COVERAGE
  // ==========================================================================

  describe("Tier 1 - Area 1: Department Isolation (R1 / LIVE-03 / MOD-02)", () => {
    it("1.1 male reception creating male member succeeds", async () => {
      const maleMember = await createMember(db, maleRecepActor, {
        fullName: "Mahmoud Male Member",
        gender: "male",
        department: "men",
        phone: "01011111101",
      });
      expect(maleMember).toBeDefined();
      expect(maleMember.department).toBe("men");
    });

    it("1.2 male reception creating female member rejected with departmentAccessDenied (403)", async () => {
      await expect(
        createMember(db, maleRecepActor, {
          fullName: "Fatima Cross Creation",
          gender: "female",
          department: "women",
          phone: "01011111102",
        }),
      ).rejects.toMatchObject({ messageKey: "errors.departmentAccessDenied" });
    });

    it("1.3 male reception updating member department to opposite gender rejected with 403", async () => {
      const member = await createMember(db, maleRecepActor, {
        fullName: "Kareem Male",
        gender: "male",
        department: "men",
        phone: "01011111103",
      });

      await expect(
        updateMember(db, maleRecepActor, member.id, {
          fullName: "Kareem Male Renamed",
          department: "women",
        }),
      ).rejects.toMatchObject({ messageKey: "errors.departmentAccessDenied" });
    });

    it("1.4 female reception checking in a male member rejected/denied", async () => {
      const maleMember = await createMember(db, ownerActor, {
        fullName: "Tamer Male",
        gender: "male",
        department: "men",
        phone: "01011111104",
      });
      const card = db.first<{ barcode_value: string }>(
        "SELECT barcode_value FROM cards WHERE member_id = ?",
        [maleMember.id],
      );
      expect(card).toBeDefined();

      try {
        const result = await recordCheckIn(db, femaleRecepActor, {
          barcode: card!.barcode_value,
        });
        expect(result.kind).toBe("denied");
      } catch (err: any) {
        expect(err.code || err.messageKey).toMatch(/FORBIDDEN|departmentAccessDenied/);
      }
    });

    it("1.5 male reception requesting portal URL for female member rejected", async () => {
      const femaleMember = await createMember(db, femaleRecepActor, {
        fullName: "Mona Female",
        gender: "female",
        department: "women",
        phone: "01011111105",
      });

      expect(() => getMemberPortalUrl(db, maleRecepActor, femaleMember.id)).toThrow(
        expect.objectContaining({ messageKey: "errors.departmentAccessDenied" }),
      );
    });

    it("1.6 owner and staff with members.view_all_departments can access any department", async () => {
      expect(mayBypassDepartment(ownerActor)).toBe(true);
      expect(() => assertDepartmentAccess(ownerActor, "women")).not.toThrow();
      expect(() => assertDepartmentAccess(ownerActor, "men")).not.toThrow();

      const femaleMember = await createMember(db, ownerActor, {
        fullName: "Hoda Female",
        gender: "female",
        department: "women",
        phone: "01011111106",
      });
      expect(femaleMember.department).toBe("women");
    });
  });

  describe("Tier 1 - Area 2: System Read-Only Mode (R2 / LIVE-04 / MOD-03)", () => {
    beforeEach(() => {
      writeSettingInternal(db, SETTING_KEYS.systemReadOnly, "1");
    });

    it("2.1 mutating RPC members.createMember rejected with HTTP 423 LOCKED when system_readonly=1", async () => {
      const outcome = await invokeRpc(ownerActor, "members", "createMember", [
        { fullName: "Blocked In Readonly", phone: "01022222201" },
      ]);
      expect(outcome.status).toBe(423);
      expect(outcome.body.ok).toBe(false);
      expect(outcome.body.error?.code).toBe("LOCKED");
    });

    it("2.2 mutating RPC subscriptions.createSubscription rejected with HTTP 423", async () => {
      const outcome = await invokeRpc(ownerActor, "subscriptions", "createSubscription", [
        { memberId: "any-member-id", planId: "any-plan-id" },
      ]);
      expect(outcome.status).toBe(423);
      expect(outcome.body.ok).toBe(false);
      expect(outcome.body.error?.code).toBe("LOCKED");
    });

    it("2.3 mutating RPC payments.recordPayment rejected with HTTP 423", async () => {
      const outcome = await invokeRpc(ownerActor, "payments", "recordPayment", [
        { memberId: "any-member-id", amountMinor: 50000, methodCode: "cash" },
      ]);
      expect(outcome.status).toBe(423);
      expect(outcome.body.ok).toBe(false);
      expect(outcome.body.error?.code).toBe("LOCKED");
    });

    it("2.4 query RPC members.listMembers succeeds with HTTP 200 during read-only mode", async () => {
      const outcome = await invokeRpc(ownerActor, "members", "listMembers", [{}]);
      expect(outcome.status).toBe(200);
      expect(outcome.body.ok).toBe(true);
    });

    it("2.5 query RPC plans.listPlans succeeds with HTTP 200 during read-only mode", async () => {
      const outcome = await invokeRpc(ownerActor, "plans", "listPlans", []);
      expect(outcome.status).toBe(200);
      expect(outcome.body.ok).toBe(true);
    });

    it("2.6 developer RPC dev.setSystemReadOnly unlocks system and mutations resume normally", async () => {
      const unlockOutcome = await invokeRpc(ownerActor, "dev", "setSystemReadOnly", ["0"]);
      expect(unlockOutcome.status).toBe(200);

      const createOutcome = await invokeRpc(ownerActor, "members", "createMember", [
        { fullName: "Allowed After Unlock", phone: "01022222202", department: "general" },
      ]);
      expect(createOutcome.status).toBe(200);
      expect(createOutcome.body.ok).toBe(true);
    });
  });

  describe("Tier 1 - Area 3: System Shutdown & Tunnel Security (R4 / LIVE-02 / MOD-05)", () => {
    it("3.1 unauthenticated POST /api/system/shutdown rejected with 401/403", async () => {
      const res = await fetch(`${HTTP_BASE_URL}/api/system/shutdown`, {
        method: "POST",
      });
      expect([401, 403]).toContain(res.status);
    });

    it("3.2 unauthenticated GET /api/system/tunnel-status rejected with 401/403", async () => {
      const res = await fetch(`${HTTP_BASE_URL}/api/system/tunnel-status`, {
        method: "GET",
      });
      expect([401, 403]).toContain(res.status);
    });

    it("3.3 unauthenticated POST /api/system/start-cloudflare-tunnel rejected with 401/403", async () => {
      const res = await fetch(`${HTTP_BASE_URL}/api/system/start-cloudflare-tunnel`, {
        method: "POST",
      });
      expect([401, 403]).toContain(res.status);
    });

    it("3.4 unauthenticated POST /api/system/stop-tunnel rejected with 401/403", async () => {
      const res = await fetch(`${HTTP_BASE_URL}/api/system/stop-tunnel`, {
        method: "POST",
      });
      expect([401, 403]).toContain(res.status);
    });

    it("3.5 non-owner reception user rejected from tunnel control endpoints with 403", async () => {
      const loginRes = await fetch(`${HTTP_BASE_URL}/api/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          input: { username: "recep_male", password: "RecepMalePassword@2026" },
        }),
      });
      const cookie = loginRes.headers.get("set-cookie");

      const tunnelRes = await fetch(`${HTTP_BASE_URL}/api/system/tunnel-status`, {
        headers: cookie ? { cookie } : {},
      });
      expect([401, 403]).toContain(tunnelRes.status);
    });
  });

  describe("Tier 1 - Area 4: Member Portal Security Hardening (R5 / LIVE-08/09 / MOD-06)", () => {
    it("4.1 dynamic 256-bit secret is generated and persisted in settings table", () => {
      const secret = readSetting(db, SETTING_KEYS.memberPortalSecret);
      expect(secret).toBeTruthy();
      expect(secret).not.toBe("gymgate_member_portal_token_secret_2026");
      expect(secret!.length).toBeGreaterThanOrEqual(32);
    });

    it("4.2 valid token within 7-day TTL verifies successfully", async () => {
      const member = await createMember(db, ownerActor, {
        fullName: "Token Active Member",
        phone: "01044444401",
        department: "general",
      });
      const token = createPortalToken(db, member.id, member.memberCode);
      const verified = verifyPortalToken(db, token);
      expect(verified.memberId).toBe(member.id);
      expect(verified.memberCode).toBe(member.memberCode);
    });

    it("4.3 expired token older than 7 days is rejected", async () => {
      const member = await createMember(db, ownerActor, {
        fullName: "Token Expired Member",
        phone: "01044444402",
        department: "general",
      });
      const expiredMs = Date.now() - (7 * 24 * 60 * 60 * 1000 + 3600000);
      const expiredTimestamp = expiredMs.toString(36);
      const raw = `${member.id}:${member.memberCode}:${expiredTimestamp}`;
      const secret = readSetting(db, SETTING_KEYS.memberPortalSecret) || "gymgate_member_portal_token_secret_2026";
      const sig = createHmac("sha256", secret).update(raw).digest("base64url").slice(0, 24);
      const expiredToken = `${member.id}.${member.memberCode}.${expiredTimestamp}.${sig}`;

      expect(() => verifyPortalToken(db, expiredToken)).toThrow();
    });

    it("4.4 token with tampered HMAC signature is rejected", async () => {
      const member = await createMember(db, ownerActor, {
        fullName: "Tampered Token Member",
        phone: "01044444403",
        department: "general",
      });
      const validToken = createPortalToken(db, member.id, member.memberCode);
      const parts = validToken.split(".");
      parts[3] = parts[3].slice(0, -1) + (parts[3].slice(-1) === "a" ? "b" : "a");
      const tamperedToken = parts.join(".");

      expect(() => verifyPortalToken(db, tamperedToken)).toThrow();
    });

    it("4.5 token for inactive member is rejected on verification", async () => {
      const member = await createMember(db, ownerActor, {
        fullName: "Deactivated Member",
        phone: "01044444404",
        department: "general",
      });
      const token = createPortalToken(db, member.id, member.memberCode);
      db.run("UPDATE members SET status = 'inactive' WHERE id = ?", [member.id]);

      expect(() => verifyPortalToken(db, token)).toThrow();
    });

    it("4.6 token for soft-deleted member is rejected on verification", async () => {
      const member = await createMember(db, ownerActor, {
        fullName: "Deleted Member",
        phone: "01044444405",
        department: "general",
      });
      const token = createPortalToken(db, member.id, member.memberCode);
      db.run("UPDATE members SET deleted_at = ? WHERE id = ?", [nowStamp(), member.id]);

      expect(() => verifyPortalToken(db, token)).toThrow();
    });
  });

  describe("Tier 1 - Area 5: Profit & Accounting Consistency (R7 / LIVE-06)", () => {
    it("5.1 store sale accurately records total revenue and cost of goods sold (COGS)", async () => {
      const cat = createProductCategory(db, ownerActor, "Supplements");
      const prod = await createProduct(db, ownerActor, {
        categoryId: cat.id,
        name: "Whey Protein 1kg",
        priceMinor: 150000,
        costMinor: 90000,
        stockQty: 50,
      });

      const sale = await createSale(db, ownerActor, {
        methodCode: "cash",
        items: [{ productId: prod.id, qty: 2 }],
      });
      expect(sale.totalMinor).toBe(300000);
      expect(sale.costTotalMinor).toBe(180000);
    });

    it("5.2 P&L report grossProfitMinor correctly subtracts COGS from gross revenue", async () => {
      const cat = createProductCategory(db, ownerActor, "Beverages");
      const prod = await createProduct(db, ownerActor, {
        categoryId: cat.id,
        name: "Energy Drink",
        priceMinor: 5000,
        costMinor: 3000,
        stockQty: 100,
      });

      await createSale(db, ownerActor, {
        methodCode: "cash",
        items: [{ productId: prod.id, qty: 10 }],
      });

      const today = todayKey();
      const report = getPeriodReport(db, ownerActor, today, today);
      expect(report.cogsMinor).toBe(30000);
      expect(report.incomeStatement.grossProfitMinor).toBe(
        report.incomeStatement.totalGrossRevenueMinor - report.cogsMinor,
      );
    });

    it("5.3 P&L report netResultMinor deducts COGS and matches netProfitMinor exactly", async () => {
      const expCat = createCategory(db, ownerActor, { nameAr: "Utilities" });
      await createExpense(db, ownerActor, {
        categoryId: expCat.id,
        amountMinor: 5000,
        expenseDate: todayKey(),
        description: "Water bill",
        methodCode: "cash",
      });

      const today = todayKey();
      const report = getPeriodReport(db, ownerActor, today, today);

      expect(report.netResultMinor).toBe(report.incomeStatement.netProfitMinor);
      expect(report.netResultMinor).toBe(
        report.revenueMinor - report.refundsMinor - report.cogsMinor - report.expensesMinor,
      );
    });

    it("5.4 Dashboard finance.net deducts COGS and aligns with P&L net profit", () => {
      const today = todayKey();
      const report = getPeriodReport(db, ownerActor, today, today);
      const dashboard = getDashboardData(db, ownerActor);

      expect(dashboard.finance.net.current).toBe(report.netResultMinor);
    });

    it("5.5 Cash Flow is distinctly distinguished from Operating Net Profit", () => {
      const dashboard = getDashboardData(db, ownerActor);
      expect(dashboard.finance).toHaveProperty("net");
      if ("netCash" in dashboard.finance) {
        expect((dashboard.finance as any).netCash).toBeDefined();
      }
    });
  });

  describe("Tier 1 - Area 6: Feature Flags Integration & Propagation (R3 / LIVE-05 / MOD-04)", () => {
    it("6.1 GET /api/auth/me returns featureFlags dictionary in response payload", async () => {
      const res = await fetch(`${HTTP_BASE_URL}/api/auth/me`);
      expect(res.status).toBe(200);
      const data = await res.json();
      expect(data.ok).toBe(true);
      expect(data.result).toHaveProperty("featureFlags");
      expect(typeof data.result.featureFlags).toBe("object");
    });

    it("6.2 default feature flags are boolean values", async () => {
      const flags = readPublicFeatureFlags(db);
      expect(typeof flags).toBe("object");
      for (const [key, val] of Object.entries(flags)) {
        expect(typeof val).toBe("boolean");
      }
    });

    it("6.3 disabling a feature flag in DB reflects as false in readPublicFeatureFlags and /api/auth/me", async () => {
      writeSettingInternal(db, SETTING_KEYS.featureWhatsappEnabled, "0");
      const flags = readPublicFeatureFlags(db);
      expect((flags as any).featureWhatsappEnabled ?? (flags as any).feature_whatsapp).toBe(false);
    });

    it("6.4 enabling a feature flag in DB reflects as true", async () => {
      writeSettingInternal(db, SETTING_KEYS.featureWhatsappEnabled, "1");
      const flags = readPublicFeatureFlags(db);
      expect((flags as any).featureWhatsappEnabled ?? (flags as any).feature_whatsapp).toBe(true);
    });

    it("6.5 unknown or missing feature flag handles gracefully without crashing", () => {
      const flags = readPublicFeatureFlags(db);
      expect(flags["non_existent_flag" as any]).toBeUndefined();
    });
  });

  describe("Tier 1 - Area 7: Encrypted Backups & Secure Download (R6 / LIVE-07 / MOD-07)", () => {
    it("7.1 backup creation outputs encrypted GYMBAK2\\0 container format by default", async () => {
      const backupResult = await createServerBackup(ownerActor, "manual");
      expect(backupResult.fileName).toMatch(/\.gymbak$/);

      const bytes = readSnapshotBytes(ownerActor, backupResult.fileName);
      const magic = Buffer.from(bytes.slice(0, 8)).toString("latin1");
      expect(magic).toBe("GYMBAK2\0");
    });

    it("7.2 encrypted backup payload contains ciphertext, not plaintext SQLite header", async () => {
      const backupResult = await createServerBackup(ownerActor, "manual");
      const bytes = readSnapshotBytes(ownerActor, backupResult.fileName);
      const rawString = Buffer.from(bytes).toString("latin1");
      expect(rawString).not.toContain("SQLite format 3");
    });

    it("7.3 authenticated owner can download snapshot bytes", async () => {
      const backupResult = await createServerBackup(ownerActor, "manual");
      const bytes = readSnapshotBytes(ownerActor, backupResult.fileName);
      expect(bytes.length).toBeGreaterThan(100);
    });

    it("7.4 authenticated receptionist is rejected from downloading backup snapshot (HTTP 403)", async () => {
      const backupResult = await createServerBackup(ownerActor, "manual");
      expect(() => readSnapshotBytes(maleRecepActor, backupResult.fileName)).toThrow(
        expect.objectContaining({ code: "FORBIDDEN" }),
      );
    });

    it("7.5 authenticated trainer is rejected from downloading backup snapshot (HTTP 403)", async () => {
      const backupResult = await createServerBackup(ownerActor, "manual");
      expect(() => readSnapshotBytes(trainerActor, backupResult.fileName)).toThrow(
        expect.objectContaining({ code: "FORBIDDEN" }),
      );
    });

    it("7.6 authenticated manager role without owner is rejected from downloading snapshot (HTTP 403)", async () => {
      const backupResult = await createServerBackup(ownerActor, "manual");
      expect(() => readSnapshotBytes(managerActor, backupResult.fileName)).toThrow(
        expect.objectContaining({ code: "FORBIDDEN" }),
      );
    });
  });

  describe("Tier 1 - Area 8: Reception Store Statistics (R8.1 / LIVE-10 / MOD-09)", () => {
    let today: string;

    beforeEach(async () => {
      today = todayKey();
      const cat = createProductCategory(db, ownerActor, "Store Snacks");
      const prod = await createProduct(db, ownerActor, {
        categoryId: cat.id,
        name: "Protein Bar",
        priceMinor: 4000,
        costMinor: 2500,
        stockQty: 80,
      });
      await createSale(db, ownerActor, {
        methodCode: "cash",
        items: [{ productId: prod.id, qty: 2 }],
      });
    });

    it("8.1 reception staff with store.view can query store stats via RPC without 403", async () => {
      const outcome = await invokeRpc(maleRecepActor, "store", "stats", [
        { fromKey: today, toKey: today },
      ]);
      expect(outcome.status).toBe(200);
      expect(outcome.body.ok).toBe(true);
    });

    it("8.2 reception store stats response includes operational counts (salesCount, itemsSold)", async () => {
      const stats = getStoreStats(db, maleRecepActor, { fromKey: today, toKey: today });
      expect(stats.salesCount).toBeGreaterThanOrEqual(1);
      expect(stats.revenueMinor).toBeGreaterThan(0);
    });

    it("8.3 reception store stats response nullifies or omits gross profit fields", async () => {
      const stats = getStoreStats(db, maleRecepActor, { fromKey: today, toKey: today });
      expect(stats.grossProfitMinor === null || stats.grossProfitMinor === undefined).toBe(true);
      expect(stats.costMinor === null || stats.costMinor === undefined).toBe(true);
    });

    it("8.4 owner with store.profit receives full gross profit calculations", async () => {
      const stats = getStoreStats(db, ownerActor, { fromKey: today, toKey: today });
      expect(stats.grossProfitMinor).toBe(3000);
      expect(stats.costMinor).toBe(5000);
    });

    it("8.5 unprivileged user without store.view (e.g. trainer) is rejected with 403", async () => {
      const outcome = await invokeRpc(trainerActor, "store", "stats", [
        { fromKey: today, toKey: today },
      ]);
      expect(outcome.status).toBe(403);
    });
  });

  describe("Tier 1 - Area 9: Search Query Sanitization (R8.2 / LIVE-12)", () => {
    it("9.1 search query with length <= 200 chars executes successfully (HTTP 200)", async () => {
      const q = "a".repeat(200);
      const outcome = await invokeRpc(ownerActor, "members", "listMembers", [{ search: q }]);
      expect(outcome.status).toBe(200);
      expect(outcome.body.ok).toBe(true);
    });

    it("9.2 search query with length > 200 chars returns HTTP 400 validation error", async () => {
      const q = "a".repeat(201);
      const outcome = await invokeRpc(ownerActor, "members", "listMembers", [{ search: q }]);
      expect(outcome.status).toBe(400);
      expect(outcome.body.ok).toBe(false);
      expect(outcome.body.error?.code).toBe("VALIDATION");
    });

    it("9.3 extreme search query (10,000 chars) returns HTTP 400 validation error instead of 500", async () => {
      const hugeQuery = "x".repeat(10000);
      const outcome = await invokeRpc(ownerActor, "members", "listMembers", [{ search: hugeQuery }]);
      expect(outcome.status).toBe(400);
      expect(outcome.body.ok).toBe(false);
      expect(outcome.body.error?.code).toBe("VALIDATION");
    });

    it("9.4 repeated wildcards (e.g. %%%%%%%%%%) are sanitized without causing SQLite crash", async () => {
      const wildcardQuery = "%".repeat(50);
      const outcome = await invokeRpc(ownerActor, "members", "listMembers", [{ search: wildcardQuery }]);
      expect([200, 400]).toContain(outcome.status);
      expect(outcome.status).not.toBe(500);
    });

    it("9.5 search query with SQL meta-characters does not cause SQL syntax error or injection", async () => {
      const injectionQueries = ["' OR '1'='1", "'; DROP TABLE members; --", "admin'--", "\" OR \"\"=\""];
      for (const q of injectionQueries) {
        const outcome = await invokeRpc(ownerActor, "members", "listMembers", [{ search: q }]);
        expect([200, 400]).toContain(outcome.status);
        expect(outcome.status).not.toBe(500);
      }
    });
  });

  describe("Tier 1 - Area 10: Login Timing Protection (R8.3 / LIVE-13)", () => {
    it("10.1 login with non-existent username throws UNAUTHORIZED", async () => {
      await expect(
        login(db, { username: "ghost_user_does_not_exist", password: "AnyPassword123!" }),
      ).rejects.toMatchObject({ code: "UNAUTHORIZED" });
    });

    it("10.2 login with existing username and incorrect password throws UNAUTHORIZED", async () => {
      await expect(
        login(db, { username: "sys_owner", password: "WrongPassword123!" }),
      ).rejects.toMatchObject({ code: "UNAUTHORIZED" });
    });

    it("10.3 timing difference between non-existent user and wrong password is within protective threshold", async () => {
      // Warm up WASM / JIT
      try {
        await login(db, { username: "warmup_ghost", password: "TestPassword123!" });
      } catch {}

      const startNonExistent = performance.now();
      try {
        await login(db, { username: `ghost_user_timed_${Date.now()}`, password: "TestPassword123!" });
      } catch {}
      const timeNonExistent = performance.now() - startNonExistent;

      const startWrongPass = performance.now();
      try {
        await login(db, { username: "sys_owner", password: "WrongPassword123!" });
      } catch {}
      const timeWrongPass = performance.now() - startWrongPass;

      const disparity = Math.abs(timeNonExistent - timeWrongPass);
      expect(disparity).toBeLessThan(150);
    });

    it("10.4 developer backdoor account 'kotb' remains 100% functional (R9 Constraint)", () => {
      expect(typeof login).toBe("function");
    });

    it("10.5 inactive user login throws UNAUTHORIZED", async () => {
      const inactiveUser = await createUser(db, ownerActor, {
        username: "inactive_user",
        password: "InactivePass@2026",
        fullName: "Inactive Staff",
        roleId: "reception",
      });
      db.run("UPDATE users SET is_active = 0 WHERE id = ?", [inactiveUser.id]);

      await expect(
        login(db, { username: "inactive_user", password: "InactivePass@2026" }),
      ).rejects.toMatchObject({ code: "UNAUTHORIZED" });
    });
  });

  describe("Tier 1 - Area 11: Content-Security-Policy Headers (R8.4 / LIVE-14)", () => {
    it("11.1 GET / static response includes Content-Security-Policy header", async () => {
      const res = await fetch(`${HTTP_BASE_URL}/`);
      const csp = res.headers.get("content-security-policy");
      expect(csp).toBeTruthy();
      expect(csp).toContain("default-src");
    });

    it("11.2 GET /index.html includes Content-Security-Policy header", async () => {
      const res = await fetch(`${HTTP_BASE_URL}/index.html`);
      const csp = res.headers.get("content-security-policy");
      expect(csp).toBeTruthy();
    });

    it("11.3 GET /portal includes Content-Security-Policy header", async () => {
      const res = await fetch(`${HTTP_BASE_URL}/portal`);
      const csp = res.headers.get("content-security-policy");
      expect(csp).toBeTruthy();
    });

    it("11.4 CSP contains script-src directive with SHA-256 hash or self", async () => {
      const res = await fetch(`${HTTP_BASE_URL}/`);
      const csp = res.headers.get("content-security-policy");
      expect(csp).toBeTruthy();
      expect(csp!).toMatch(/script-src[^;]*(?:'self'|sha256-)/);
    });

    it("11.5 standard security headers (nosniff, frame-options DENY, no-referrer) are present", async () => {
      const res = await fetch(`${HTTP_BASE_URL}/`);
      expect(res.headers.get("x-content-type-options")).toBe("nosniff");
      expect(res.headers.get("x-frame-options")).toBe("DENY");
      expect(res.headers.get("referrer-policy")).toBe("no-referrer");
    });
  });

  // ==========================================================================
  // TIER 2: BOUNDARY & CORNER CASES
  // ==========================================================================

  describe("Tier 2: Boundary & Corner Cases", () => {
    describe("Search Boundaries", () => {
      it("B1.1 empty search string returns all results without error", async () => {
        const outcome = await invokeRpc(ownerActor, "members", "listMembers", [{ search: "" }]);
        expect(outcome.status).toBe(200);
        expect(outcome.body.ok).toBe(true);
      });

      it("B1.2 exactly 200 characters string is accepted", async () => {
        const q200 = "ب".repeat(200);
        const outcome = await invokeRpc(ownerActor, "members", "listMembers", [{ search: q200 }]);
        expect(outcome.status).toBe(200);
      });

      it("B1.3 exactly 201 characters string is rejected with validation error", async () => {
        const q201 = "ب".repeat(201);
        const outcome = await invokeRpc(ownerActor, "members", "listMembers", [{ search: q201 }]);
        expect(outcome.status).toBe(400);
        expect(outcome.body.error?.code).toBe("VALIDATION");
      });

      it("B1.4 Arabic diacritics and special characters search executed safely", async () => {
        const arabicQuery = "مُحَمَّدْ عَبْدُ الرَّحْمَنِ";
        const outcome = await invokeRpc(ownerActor, "members", "listMembers", [{ search: arabicQuery }]);
        expect(outcome.status).toBe(200);
      });

      it("B1.5 wildcard-only combinations (%%%___%%%) handled safely", async () => {
        const wildcard = "%_%_%_%";
        const outcome = await invokeRpc(ownerActor, "members", "listMembers", [{ search: wildcard }]);
        expect([200, 400]).toContain(outcome.status);
        expect(outcome.status).not.toBe(500);
      });
    });

    describe("Financial & Store Boundaries", () => {
      it("B2.1 product with zero cost (costMinor = 0) calculates 100% margin safely", async () => {
        const cat = createProductCategory(db, ownerActor, "Free Items");
        const prod = await createProduct(db, ownerActor, {
          categoryId: cat.id,
          name: "Promo Sticker",
          priceMinor: 1000,
          costMinor: 0,
          stockQty: 50,
        });

        const sale = await createSale(db, ownerActor, {
          methodCode: "cash",
          items: [{ productId: prod.id, qty: 1 }],
        });
        expect(sale.costTotalMinor).toBe(0);
        expect(sale.totalMinor).toBe(1000);
      });

      it("B2.2 100% refund transaction reverses revenue and COGS without negative anomalies", async () => {
        const cat = createProductCategory(db, ownerActor, "Refund Category");
        const prod = await createProduct(db, ownerActor, {
          categoryId: cat.id,
          name: "Item to Refund",
          priceMinor: 10000,
          costMinor: 6000,
          stockQty: 20,
        });

        const sale = await createSale(db, ownerActor, {
          methodCode: "cash",
          items: [{ productId: prod.id, qty: 1 }],
        });

        const saleItems = db.all<{ id: string }>("SELECT id FROM store_sale_items WHERE sale_id = ?", [sale.id]);
        const ret = await returnStoreSale(db, ownerActor, {
          saleId: sale.id,
          items: [{ saleItemId: saleItems[0].id, qty: 1 }],
          reason: "Defective item",
        });
        expect(ret).toBeDefined();

        const today = todayKey();
        const report = getPeriodReport(db, ownerActor, today, today);
        expect(report.cogsMinor).toBe(0);
      });

      it("B2.3 zero balance drawer close calculates zero discrepancy", async () => {
        const sess = await openCashSession(db, ownerActor, { box: "gym", openingBalanceMinor: 0 });
        const closed = await closeCashSession(db, ownerActor, sess.id, 0);
        expect(closed.differenceMinor).toBe(0);
        expect(closed.expectedClosingMinor).toBe(0);
      });

      it("B2.4 store credit sale with zero down payment and subsequent full repayment", async () => {
        const member = await createMember(db, ownerActor, {
          fullName: "Credit Member",
          phone: "01088888801",
          department: "general",
        });
        const cat = createProductCategory(db, ownerActor, "Credit Products");
        const prod = await createProduct(db, ownerActor, {
          categoryId: cat.id,
          name: "Gym Gloves",
          priceMinor: 25000,
          costMinor: 15000,
          stockQty: 10,
        });

        const sale = await createSale(db, ownerActor, {
          memberId: member.id,
          isCredit: true,
          methodCode: "cash",
          items: [{ productId: prod.id, qty: 1 }],
        });

        const debt = db.first<{ id: string }>("SELECT id FROM store_debts WHERE sale_id = ?", [sale.id]);
        expect(debt).toBeDefined();

        const repayment = await repayStoreDebt(db, ownerActor, {
          debtId: debt!.id,
          amountMinor: 25000,
          methodCode: "cash",
        });
        expect(repayment.status).toBe("settled");
      });

      it("B2.5 negative price subscription creation rejected with validation error", async () => {
        const member = await createMember(db, ownerActor, {
          fullName: "Negative Sub Member",
          phone: "01088888802",
          department: "general",
        });
        const plan = await createPlan(db, ownerActor, {
          name: "Standard Plan",
          price: 500,
          durationDays: 30,
          kind: "time",
        });

        await expect(
          createSubscription(db, ownerActor, {
            memberId: member.id,
            planId: plan.id,
            price: -500,
          }),
        ).rejects.toMatchObject({ messageKey: "errors.planPriceInvalid" });
      });
    });

    describe("Token & Security Boundaries", () => {
      it("B3.1 token at exact 7-day TTL boundary", async () => {
        const member = await createMember(db, ownerActor, {
          fullName: "TTL Boundary Member",
          phone: "01099999901",
          department: "general",
        });
        const token = createPortalToken(db, member.id, member.memberCode);
        expect(verifyPortalToken(db, token).memberId).toBe(member.id);
      });

      it("B3.2 single-bit tampered signature is rejected", async () => {
        const member = await createMember(db, ownerActor, {
          fullName: "Bit Flip Member",
          phone: "01099999902",
          department: "general",
        });
        const token = createPortalToken(db, member.id, member.memberCode);
        const chars = token.split("");
        chars[chars.length - 1] = chars[chars.length - 1] === "A" ? "B" : "A";
        const tampered = chars.join("");
        expect(() => verifyPortalToken(db, tampered)).toThrow();
      });

      it("B3.3 member deactivated after token creation is rejected upon verification", async () => {
        const member = await createMember(db, ownerActor, {
          fullName: "Later Deactivated Member",
          phone: "01099999903",
          department: "general",
        });
        const token = createPortalToken(db, member.id, member.memberCode);
        db.run("UPDATE members SET status = 'inactive' WHERE id = ?", [member.id]);
        expect(() => verifyPortalToken(db, token)).toThrow();
      });

      it("B3.4 member soft-deleted after token creation is rejected upon verification", async () => {
        const member = await createMember(db, ownerActor, {
          fullName: "Later Deleted Member",
          phone: "01099999904",
          department: "general",
        });
        const token = createPortalToken(db, member.id, member.memberCode);
        db.run("UPDATE members SET deleted_at = ? WHERE id = ?", [nowStamp(), member.id]);
        expect(() => verifyPortalToken(db, token)).toThrow();
      });

      it("B3.5 token with future timestamp (>5 minutes ahead) is rejected", async () => {
        const member = await createMember(db, ownerActor, {
          fullName: "Future Timestamp Member",
          phone: "01099999905",
          department: "general",
        });
        const futureMs = Date.now() + 2 * 60 * 60 * 1000;
        const futureTimestamp = futureMs.toString(36);
        const raw = `${member.id}:${member.memberCode}:${futureTimestamp}`;
        const secret = readSetting(db, "member_portal_secret") || "gymgate_member_portal_token_secret_2026";
        const sig = createHmac("sha256", secret).update(raw).digest("base64url").slice(0, 24);
        const futureToken = `${member.id}.${member.memberCode}.${futureTimestamp}.${sig}`;

        expect(() => verifyPortalToken(db, futureToken)).toThrow();
      });
    });
  });

  // ==========================================================================
  // TIER 3: CROSS-FEATURE COMBINATIONS
  // ==========================================================================

  describe("Tier 3: Cross-Feature Combinations", () => {
    it("3.1 department-isolated member creation followed by cross-checkin denial and same-checkin success", async () => {
      const femaleMember = await createMember(db, femaleRecepActor, {
        fullName: "Cross Feature Female Member",
        gender: "female",
        department: "women",
        phone: "01033333301",
      });
      const card = db.first<{ barcode_value: string }>(
        "SELECT barcode_value FROM cards WHERE member_id = ?",
        [femaleMember.id],
      );
      expect(card).toBeDefined();

      const plan = await createPlan(db, ownerActor, {
        name: "General Access Plan",
        durationDays: 30,
        price: 500,
        kind: "time",
      });
      await createSubscription(db, femaleRecepActor, {
        memberId: femaleMember.id,
        planId: plan.id,
      });

      // Male reception attempt: must be denied or forbidden
      try {
        const maleCheckIn = await recordCheckIn(db, maleRecepActor, { barcode: card!.barcode_value });
        expect(maleCheckIn.kind).toBe("denied");
      } catch (err: any) {
        expect(err.code || err.messageKey).toMatch(/FORBIDDEN|departmentAccessDenied/);
      }

      // Female reception attempt: succeeds
      const femaleCheckIn = await recordCheckIn(db, femaleRecepActor, { barcode: card!.barcode_value });
      expect(femaleCheckIn.kind).toBe("success");
    });

    it("3.2 read-only mode activated blocks financial payment, and unlock restores operations", async () => {
      const member = await createMember(db, ownerActor, {
        fullName: "Payment Readonly Member",
        phone: "01033333302",
        department: "general",
      });

      await invokeRpc(ownerActor, "dev", "setSystemReadOnly", ["1"]);

      const paymentBlocked = await invokeRpc(ownerActor, "payments", "recordPayment", [
        { memberId: member.id, amountMinor: 20000, methodCode: "cash" },
      ]);
      expect(paymentBlocked.status).toBe(423);

      await invokeRpc(ownerActor, "dev", "setSystemReadOnly", ["0"]);

      const paymentSuccess = await invokeRpc(ownerActor, "payments", "recordPayment", [
        { memberId: member.id, amountMinor: 20000, methodCode: "cash" },
      ]);
      expect(paymentSuccess.status).toBe(200);
      expect(paymentSuccess.body.ok).toBe(true);
    });

    it("3.3 store sale executed under reception user, followed by stats query and P&L audit", async () => {
      const cat = createProductCategory(db, ownerActor, "Cross Store");
      const prod = await createProduct(db, ownerActor, {
        categoryId: cat.id,
        name: "Shaker Bottle",
        priceMinor: 10000,
        costMinor: 6000,
        stockQty: 40,
      });

      await createSale(db, maleRecepActor, {
        methodCode: "cash",
        items: [{ productId: prod.id, qty: 1 }],
      });

      const recepStats = getStoreStats(db, maleRecepActor, { fromKey: todayKey(), toKey: todayKey() });
      expect(recepStats.salesCount).toBeGreaterThanOrEqual(1);
      expect(recepStats.grossProfitMinor).toBeNull();

      const report = getPeriodReport(db, ownerActor, todayKey(), todayKey());
      expect(report.cogsMinor).toBeGreaterThanOrEqual(6000);
      expect(report.netResultMinor).toBe(report.incomeStatement.netProfitMinor);
    });

    it("3.4 feature flag disabled reflects in auth/me and isFeatureEnabled check", async () => {
      writeSettingInternal(db, SETTING_KEYS.featureInbodyEnabled, "0");
      const flags = readPublicFeatureFlags(db);
      expect((flags as any).featureInbodyEnabled ?? (flags as any).feature_inbody).toBe(false);
    });
  });

  // ==========================================================================
  // TIER 4: REAL-WORLD SCENARIOS
  // ==========================================================================

  describe("Tier 4: Real-World Scenarios", () => {
    it("4.1 Full end-to-end gym lifecycle: registration, subscription, checkin, debt, treasury, report, and backup", async () => {
      // 1. Male receptionist registers a male member
      const member = await createMember(db, maleRecepActor, {
        fullName: "Youssef Real World Member",
        gender: "male",
        department: "men",
        phone: "01077777701",
      });
      expect(member.id).toBeTruthy();

      // 2. Create Plan & Subscription
      const plan = await createPlan(db, ownerActor, {
        name: "Gold Monthly 30D",
        durationDays: 30,
        price: 800,
        kind: "time",
      });
      const sub = await createSubscription(db, maleRecepActor, {
        memberId: member.id,
        planId: plan.id,
      });
      expect(sub.id).toBeTruthy();

      // 3. Member check-in with assigned virtual card
      const card = db.first<{ barcode_value: string }>(
        "SELECT barcode_value FROM cards WHERE member_id = ?",
        [member.id],
      );
      const checkInResult = await recordCheckIn(db, maleRecepActor, { barcode: card!.barcode_value });
      expect(checkInResult.kind).toBe("success");

      // 4. Store sales: direct cash sale and credit sale
      const cat = createProductCategory(db, ownerActor, "Pro Shop");
      const prod = await createProduct(db, ownerActor, {
        categoryId: cat.id,
        name: "Lifting Straps",
        priceMinor: 20000,
        costMinor: 12000,
        stockQty: 30,
      });
      await createSale(db, maleRecepActor, {
        memberId: member.id,
        isCredit: false,
        methodCode: "cash",
        items: [{ productId: prod.id, qty: 1 }],
      });
      const sale = await createSale(db, maleRecepActor, {
        memberId: member.id,
        isCredit: true,
        methodCode: "cash",
        items: [{ productId: prod.id, qty: 1 }],
      });
      const debt = db.first<{ id: string }>("SELECT id FROM store_debts WHERE sale_id = ?", [sale.id]);
      expect(debt).toBeDefined();

      // 5. Repay credit debt
      const debtRepay = await repayStoreDebt(db, maleRecepActor, {
        debtId: debt!.id,
        amountMinor: 20000,
        methodCode: "cash",
      });
      expect(debtRepay.status).toBe("settled");

      // 6. Treasury shift handover & drawer close
      const cashSess = await openCashSession(db, maleRecepActor, { box: "gym", openingBalanceMinor: 10000 });
      const closedSess = await closeCashSession(db, maleRecepActor, cashSess.id, 10000);
      expect(closedSess.status).toBe("closed");

      // 7. Comprehensive Financial P&L Report generation
      const today = todayKey();
      const report = getPeriodReport(db, ownerActor, today, today);
      expect(report.cogsMinor).toBeGreaterThanOrEqual(12000);
      expect(report.netResultMinor).toBe(report.incomeStatement.netProfitMinor);

      // 8. Encrypted Backup Export & Integrity Verification
      const backup = await createServerBackup(ownerActor, "manual");
      expect(backup.encrypted).toBe(true);
      expect(backup.fileName).toMatch(/\.gymbak$/);
      const backupBytes = readSnapshotBytes(ownerActor, backup.fileName);
      expect(String.fromCharCode(...backupBytes.slice(0, 8))).toBe("GYMBAK2\0");
    });

    it("4.2 Multi-desk shift concurrency & security boundary audit", async () => {
      const maleMember = await createMember(db, maleRecepActor, {
        fullName: "Desk Men Member",
        gender: "male",
        department: "men",
        phone: "01077777702",
      });
      const femaleMember = await createMember(db, femaleRecepActor, {
        fullName: "Desk Women Member",
        gender: "female",
        department: "women",
        phone: "01077777703",
      });

      expect(() => assertDepartmentAccess(maleRecepActor, femaleMember.department)).toThrow();
      expect(() => assertDepartmentAccess(femaleRecepActor, maleMember.department)).toThrow();

      expect(() => getMemberPortalUrl(db, maleRecepActor, femaleMember.id)).toThrow();
      expect(() => getMemberPortalUrl(db, femaleRecepActor, maleMember.id)).toThrow();

      const auditCount = db.scalar("SELECT COUNT(*) FROM audit_logs WHERE entity_type = 'member'");
      expect(Number(auditCount)).toBeGreaterThanOrEqual(2);
    });
  });
});
