import http from "node:http";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import type { ServiceActor } from "@/core/permissions";
import { buildActor, setup } from "@/core/services/auth.service";
import { recordCheckIn } from "@/core/services/attendance.service";
import { assignCardByBarcode, registerCard } from "@/core/services/cards.service";
import { createMember } from "@/core/services/members.service";
import { createPlan } from "@/core/services/plans.service";
import { createSubscription } from "@/core/services/subscriptions.service";
import { getMemberPortalProfile, createPortalToken } from "@/core/services/member-portal.service";
import { sendMessage } from "@/core/services/messages.service";
import { sendMemberMessage } from "@/core/services/member-messages.service";
import { sendRenewalReminders } from "@/core/services/renewal-alerts.service";
import { sendOwnerHandoverDeficitAlert } from "@/core/services/cash-session.service";
import { resolveWhatsappTransport } from "@/core/services/whatsapp-transport";
import { SETTING_KEYS, writeSettingInternal } from "@/core/services/settings.service";
import { ensureDeveloperAccount, setFeatureFlag } from "@/core/services/developer.service";
import { todayKey } from "@/core/dates";
import type { Db } from "@/db/engine";
import * as contextModule from "../server/context";
import { handleApi } from "../server/index";
import { invokeRpc } from "../server/rpc/registry";
import { _setSessionForTest } from "../server/license/session";
import { createSessionToken } from "../server/sessions";

let db: Db;
let owner: ServiceActor;
let devActor: ServiceActor;
let tmpDataDir: string;

beforeEach(async () => {
  tmpDataDir = mkdtempSync(join(tmpdir(), "gym-flags-"));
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
    gymName: "GymGate Feature Flag Test",
    ownerFullName: "المالك",
    username: "owner_test",
    password: "OwnerPassword@2026",
  });
  owner = buildActor(ownerUser);

  await ensureDeveloperAccount(db as never);
  const devRow = db.first<{ id: string; username: string; role_id: string }>(
    "SELECT id, username, role_id FROM users WHERE is_developer = 1 LIMIT 1",
  );
  if (!devRow) throw new Error("Expected developer user");
  devActor = {
    userId: devRow.id,
    username: devRow.username,
    roleId: devRow.role_id as ServiceActor["roleId"],
    department: "general",
    isDeveloper: true,
  };
});

afterEach(() => {
  delete process.env.GYM_CRM_MOCK;
  contextModule.closeDatabase();
  if (tmpDataDir) {
    rmSync(tmpDataDir, { recursive: true, force: true });
  }
});

describe("End-to-End Feature Flag Enforcement", () => {
  it("blocks disabled module RPC calls with 403 errors.featureDisabled while preserving core admin services", async () => {
    setFeatureFlag(db, devActor, "featureWhatsappEnabled", false);
    setFeatureFlag(db, devActor, "featureInbodyEnabled", false);
    setFeatureFlag(db, devActor, "featureLoyaltyEnabled", false);
    setFeatureFlag(db, devActor, "featureMultibranchEnabled", false);

    const waRpc = await invokeRpc(owner, "messages", "listRecipients", []);
    expect(waRpc.status).toBe(403);
    expect(waRpc.body).toMatchObject({
      ok: false,
      error: { code: "FORBIDDEN", messageKey: "errors.featureDisabled" },
    });

    const botRpc = await invokeRpc(owner, "whatsappBot", "getConfig", []);
    expect(botRpc.status).toBe(403);
    expect(botRpc.body).toMatchObject({
      ok: false,
      error: { code: "FORBIDDEN", messageKey: "errors.featureDisabled" },
    });

    const cardListRpc = await invokeRpc(owner, "cards", "listCards", []);
    expect(cardListRpc.status).toBe(200);

    const cardDeliveryRpc = await invokeRpc(owner, "cards", "listCardDeliveries", []);
    expect(cardDeliveryRpc.status).toBe(403);
    expect(cardDeliveryRpc.body).toMatchObject({
      ok: false,
      error: { code: "FORBIDDEN", messageKey: "errors.featureDisabled" },
    });

    const inbodyRpc = await invokeRpc(owner, "inbody", "listMemberAssessments", ["missing"]);
    expect(inbodyRpc.status).toBe(403);

    const loyaltyRpc = await invokeRpc(owner, "loyalty", "getSettings", []);
    expect(loyaltyRpc.status).toBe(403);

    const syncRpc = await invokeRpc(owner, "sync", "getConfig", []);
    expect(syncRpc.status).toBe(403);

    for (const [svc, fn, args] of [
      ["employees", "sendSalaryPayslipWhatsApp", ["missing"]],
      ["pdf", "sendPaymentReceipt", ["missing"]],
      ["pdf", "sendStoreSaleReceipt", ["missing"]],
      ["pdf", "sendSubscriptionContract", ["missing"]],
      ["renewalAlerts", "sendRenewalReminders", [["missing"]]],
    ] as const) {
      const res = await invokeRpc(owner, svc, fn, [...args]);
      expect(res.status, `${svc}.${fn} should return 403`).toBe(403);
      expect(res.body).toMatchObject({
        ok: false,
        error: { code: "FORBIDDEN", messageKey: "errors.featureDisabled" },
      });
    }

    // Non-WhatsApp PDF/renewal read RPCs stay allowed when only WhatsApp is off
    const pdfListRpc = await invokeRpc(owner, "pdf", "listPdfDeliveries", []);
    expect(pdfListRpc.status).toBe(200);
    const renewalListRpc = await invokeRpc(owner, "renewalAlerts", "listExpiringSubscriptionsForRenewal", [7]);
    expect(renewalListRpc.status).toBe(200);

    // Debts RPC follows featureTreasuryEnabled (not featureSubscriptionsEnabled)
    setFeatureFlag(db, devActor, "featureSubscriptionsEnabled", false);
    const debtsAllowedRpc = await invokeRpc(owner, "debts", "list", [{}]);
    expect(debtsAllowedRpc.status).toBe(200);

    setFeatureFlag(db, devActor, "featureTreasuryEnabled", false);
    const debtsBlockedRpc = await invokeRpc(owner, "debts", "list", [{}]);
    expect(debtsBlockedRpc.status).toBe(403);
    expect(debtsBlockedRpc.body).toMatchObject({
      ok: false,
      error: { code: "FORBIDDEN", messageKey: "errors.featureDisabled" },
    });

    // Core control plane services remain accessible
    const settingsRpc = await invokeRpc(owner, "settings", "readAllSettings", []);
    expect(settingsRpc.status).toBe(200);

    const devRpc = await invokeRpc(devActor, "dev", "getFeatureFlags", []);
    expect(devRpc.status).toBe(200);
  });

  it("refuses WhatsApp dispatch across messages, memberMessages, renewalAlerts, and cash-handover even when GYM_CRM_MOCK=1 if featureWhatsappEnabled is disabled", async () => {
    const member = await createMember(db, owner, {
      fullName: "عمرو خالد",
      phone: "01012345678",
      gender: "male",
    });
    const plan = await createPlan(db, owner, {
      name: "اشتراك تجريبي",
      durationDays: 5,
      price: 300,
    });
    const sub = await createSubscription(db, owner, {
      memberId: member.id,
      planId: plan.id,
      startDate: todayKey(),
    });

    process.env.GYM_CRM_MOCK = "1";
    writeSettingInternal(db, SETTING_KEYS.whatsappEnabled, "1");
    writeSettingInternal(db, SETTING_KEYS.ownerAlertPhone, "01099990000");
    setFeatureFlag(db, devActor, "featureWhatsappEnabled", false);

    expect(resolveWhatsappTransport(db)).toEqual({ transport: null, provider: "none" });

    const res = await sendMessage(db, owner, {
      memberId: member.id,
      segment: "custom",
      body: "رسالة اختبار",
    });
    expect(res.status).toBe("not_configured");
    expect(res.error).toBeNull();

    const directMsg = await sendMemberMessage(db, owner, {
      memberId: member.id,
      message: "رسالة مباشرة",
      channel: "whatsapp",
    });
    expect(directMsg.status).toBe("failed");

    const renewalRes = await sendRenewalReminders(db, owner, [sub.id]);
    expect(renewalRes.sentCount).toBe(0);
    expect(renewalRes.failedCount).toBe(1);

    const deficitRes = await sendOwnerHandoverDeficitAlert(db, {
      box: "gym",
      openingBalanceMinor: 5000,
      previousClosingMinor: 10000,
      deficitMinor: 5000,
      openerName: "كاشير 2",
      closerName: "كاشير 1",
      gapReason: "test",
      timestamp: "2026-11-12T12:00:00Z",
    });
    expect(deficitRes.ok).toBe(false);
    expect(deficitRes.skipped).toBe(true);
    expect(deficitRes.error).toBe("feature_disabled");
  });

  it("omits gated sections and reports enabledFeatures in member portal profile", async () => {
    const member = await createMember(db, owner, {
      fullName: "يوسف طارق",
      phone: "01022223333",
      gender: "male",
    });
    const plan = await createPlan(db, owner, {
      name: "شهري",
      durationDays: 30,
      price: 500,
    });
    await createSubscription(db, owner, {
      memberId: member.id,
      planId: plan.id,
      startDate: todayKey(),
    });
    const card = await registerCard(db, owner, { barcodeValue: "CRD-FF-001", kind: "physical" });
    await assignCardByBarcode(db, owner, { barcodeValue: card.barcodeValue, memberId: member.id });
    await recordCheckIn(db, owner, { barcode: card.barcodeValue });

    const token = createPortalToken(db, member.id, member.memberCode);

    const fullProfile = getMemberPortalProfile(db, { token });
    expect(fullProfile.enabledFeatures).toEqual({
      subscriptions: true,
      inbody: true,
      attendance: true,
      loyalty: true,
    });
    expect(fullProfile.subscription).not.toBeNull();
    expect(fullProfile.attendance.length).toBe(1);

    setFeatureFlag(db, devActor, "featureSubscriptionsEnabled", false);
    setFeatureFlag(db, devActor, "featureAttendanceEnabled", false);
    setFeatureFlag(db, devActor, "featureInbodyEnabled", false);
    setFeatureFlag(db, devActor, "featureLoyaltyEnabled", false);

    const gatedProfile = getMemberPortalProfile(db, { token });
    expect(gatedProfile.enabledFeatures).toEqual({
      subscriptions: false,
      inbody: false,
      attendance: false,
      loyalty: false,
    });
    expect(gatedProfile.subscription).toBeNull();
    expect(gatedProfile.attendance).toEqual([]);
    expect(gatedProfile.inbody.latest).toBeNull();
  });

  it("blocks all WhatsApp gateway HTTP endpoints when featureWhatsappEnabled is disabled", async () => {
    setFeatureFlag(db, devActor, "featureWhatsappEnabled", false);
    const ownerToken = createSessionToken(db, owner.userId);

    const server = http.createServer(async (req, res) => {
      const url = new URL(req.url ?? "/", "http://127.0.0.1");
      await handleApi({ req, res, url });
    });

    await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", () => resolve()));
    const address = server.address();
    if (!address || typeof address === "string") throw new Error("Failed to bind test server");
    const baseUrl = `http://127.0.0.1:${address.port}`;

    try {
      const cookieHeader = { cookie: `gymsystem_session=${ownerToken}` };
      const checks: Array<{ method: string; path: string; body?: string }> = [
        {
          method: "POST",
          path: "/api/whatsapp/inbound",
          body: JSON.stringify({ phone: "01012345678", body: "hi" }),
        },
        { method: "POST", path: "/api/system/ensure-whatsapp-gateway", body: "{}" },
        { method: "POST", path: "/api/system/gateway/install-engine", body: "{}" },
        { method: "GET", path: "/api/system/gateway/engine-status" },
        { method: "GET", path: "/api/system/gateway/health" },
        { method: "POST", path: "/api/system/gateway/pair", body: "{}" },
        { method: "POST", path: "/api/system/gateway/disconnect", body: "{}" },
      ];

      for (const c of checks) {
        const res = await fetch(`${baseUrl}${c.path}`, {
          method: c.method,
          headers: {
            "Content-Type": "application/json",
            ...cookieHeader,
          },
          body: c.method === "GET" ? undefined : c.body,
        });
        expect(res.status, `${c.method} ${c.path} should return 403`).toBe(403);
        const json = (await res.json()) as { ok: boolean; error?: { messageKey?: string } };
        expect(json.ok).toBe(false);
        expect(json.error?.messageKey).toBe("errors.featureDisabled");
      }
    } finally {
      await new Promise<void>((resolve) => server.close(() => resolve()));
    }
  });
});
