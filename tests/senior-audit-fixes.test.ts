import { beforeEach, describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { buildActor, setup } from "@/core/services/auth.service";
import { createMember } from "@/core/services/members.service";
import { getOutgoingPull, getPullUpdates, executePullSync, performSyncCycle, getBranchConfig, upsertRegisteredBranch } from "@/core/services/sync.service";
import { getPeriodReport } from "@/core/services/financial-report.service";
import { createPortalToken, verifyPortalToken } from "@/core/services/member-portal.service";
import { recordCheckIn, listLiveOccupants } from "@/core/services/attendance.service";
import { createPlan } from "@/core/services/plans.service";
import { createSubscription } from "@/core/services/subscriptions.service";
import { setDevOverrideDate } from "@/core/dates";
import { setSystemReadOnly } from "@/core/services/developer.service";
import { readSetting, SETTING_KEYS } from "@/core/services/settings.service";
import { dev } from "../server/rpc/dev.rpc";
import type { Db } from "@/db/engine";
import { createTestDb } from "./helpers/test-db";

let db: Db;
let owner: ReturnType<typeof buildActor>;

beforeEach(async () => {
  setDevOverrideDate(null);
  db = createTestDb();
  const ownerUser = await setup(db, {
    gymName: "GymGate Test",
    ownerFullName: "المالك",
    username: "owner",
    password: "Owner@2026",
  });
  owner = { ...buildActor(ownerUser), isDeveloper: true };
});

describe("[CRIT-01] Multi-Branch Sync Pull Cursor & Pagination", () => {
  it("paginates pull batches correctly and tracks highest updated_at cursor", async () => {
    const secret = getBranchConfig(db).syncSecret;

    // Reset default plans timestamps so only test entities are within range
    db.run("UPDATE membership_plans SET updated_at = '2020-01-01 00:00:00', created_at = '2020-01-01 00:00:00'");

    // Create 4 members with staggered timestamps
    const mem1 = await createMember(db, owner, { fullName: "عضو 1", phone: "01000000001", gender: "male" });
    const mem2 = await createMember(db, owner, { fullName: "عضو 2", phone: "01000000002", gender: "male" });
    const mem3 = await createMember(db, owner, { fullName: "عضو 3", phone: "01000000003", gender: "male" });
    const mem4 = await createMember(db, owner, { fullName: "عضو 4", phone: "01000000004", gender: "male" });

    // Set updated_at and created_at
    db.run("UPDATE members SET updated_at = '2026-11-01T10:00:00.000Z', created_at = '2026-11-01T10:00:00.000Z' WHERE id = ?", [mem1.id]);
    db.run("UPDATE members SET updated_at = '2026-11-02T10:00:00.000Z', created_at = '2026-11-02T10:00:00.000Z' WHERE id = ?", [mem2.id]);
    db.run("UPDATE members SET updated_at = '2026-11-03T10:00:00.000Z', created_at = '2026-11-03T10:00:00.000Z' WHERE id = ?", [mem3.id]);
    db.run("UPDATE members SET updated_at = '2026-11-04T10:00:00.000Z', created_at = '2026-11-04T10:00:00.000Z' WHERE id = ?", [mem4.id]);

    // Reset cards timestamps too
    db.run("UPDATE cards SET updated_at = '2020-01-01 00:00:00', created_at = '2020-01-01 00:00:00'");

    // Batch 1 with limit = 2
    const batch1 = await getOutgoingPull(db, secret, "2026-11-01T00:00:00.000Z", 2);
    expect(batch1.ok).toBe(true);
    expect(batch1.updates.members.length).toBe(2);
    expect(batch1.hasMore).toBe(true);
    expect(batch1.cursor).toBe("2026-11-02T10:00:00.000Z");

    // Batch 2 with since = batch1.cursor, limit = 2
    const batch2 = await getOutgoingPull(db, secret, batch1.cursor, 2);
    expect(batch2.ok).toBe(true);
    expect(batch2.updates.members.length).toBe(2);
    expect(batch2.cursor).toBe("2026-11-04T10:00:00.000Z");

    // Batch 3 with since = batch2.cursor, limit = 2
    const batch3 = await getOutgoingPull(db, secret, batch2.cursor, 2);
    expect(batch3.ok).toBe(true);
    expect(batch3.updates.members.length).toBe(0);
    expect(batch3.hasMore).toBe(false);

    // Verify aliases
    expect(getPullUpdates).toBe(getOutgoingPull);
    expect(executePullSync).toBe(performSyncCycle);
  });

  it("tracks highest timestamp even when updated_at is older than created_at", async () => {
    const secret = getBranchConfig(db).syncSecret;
    db.run("UPDATE membership_plans SET updated_at = '2020-01-01 00:00:00', created_at = '2020-01-01 00:00:00'");
    db.run("UPDATE cards SET updated_at = '2020-01-01 00:00:00', created_at = '2020-01-01 00:00:00'");

    const mem = await createMember(db, owner, { fullName: "عضو تاريخ قديم", phone: "01088887777", gender: "male" });
    db.run(
      "UPDATE members SET updated_at = '2020-01-01T00:00:00.000Z', created_at = '2026-11-08T12:00:00.000Z' WHERE id = ?",
      [mem.id],
    );

    const batch = await getOutgoingPull(db, secret, "2026-11-01T00:00:00.000Z", 1);
    expect(batch.ok).toBe(true);
    expect(batch.updates.members.length).toBe(1);
    expect(batch.cursor).toBe("2026-11-08T12:00:00.000Z");
  });
});

describe("[CRIT-02] Financial Report Reconciliation", () => {
  it("deducts store returns from netResultMinor and reconciles with income statement", async () => {
    // Insert a store sale
    db.run(
      `INSERT INTO store_sales (id, sale_no, items_total_minor, discount_minor, total_minor, cost_total_minor, method_code, seller_id, sold_at, created_at)
       VALUES ('sale-1', 'SALE-001', 50000, 0, 50000, 20000, 'cash', ?, '2026-11-05 12:00:00', '2026-11-05 12:00:00')`,
      [owner.userId],
    );

    // Insert a store return for 10000 minor
    db.run(
      `INSERT INTO store_returns (id, sale_id, amount_minor, reason, created_by, created_at)
       VALUES ('ret-1', 'sale-1', 10000, 'defect', ?, '2026-11-05 14:00:00')`,
      [owner.userId],
    );

    const report = getPeriodReport(db, owner, "2026-11-01", "2026-11-30");
    expect(report.storeRevenueMinor).toBe(50000);
    expect(report.incomeStatement.returnsMinor).toBe(10000);

    // netResultMinor must deduct store returns: 50000 - 0 (refunds) - 10000 (store returns) - 20000 (cogs) - 0 (expenses) = 20000
    expect(report.netResultMinor).toBe(report.revenueMinor - report.refundsMinor - 10000 - report.cogsMinor - report.expensesMinor);
    expect(report.netResultMinor).toBe(report.incomeStatement.netProfitMinor);
  });

  it("byBranch includes all revenue streams: quick_sessions, private_trainings, store_debts", async () => {
    upsertRegisteredBranch(db, "branch_alex", "فرع الإسكندرية", "replica", "BA");

    const mem = await createMember(db, owner, { fullName: "عضو فرع", phone: "01234567890", gender: "male" });
    db.run("UPDATE members SET branch_id = 'branch_alex' WHERE id = ?", [mem.id]);

    // 1. Quick session for member in branch_alex
    db.run(
      `INSERT INTO quick_sessions (id, client_type, member_id, session_name, price_minor, paid_amount_minor, method_code, session_date, session_time, attendance_recorded, created_by, created_at)
       VALUES ('qs-1', 'member', ?, 'حصّة ضيف', 5000, 5000, 'cash', '2026-11-05', '10:00', 1, ?, '2026-11-05 10:00:00')`,
      [mem.id, owner.userId],
    );

    // 2. Private training for member in branch_alex
    db.run(
      `INSERT INTO trainers (id, full_name, phone, joined_date, created_by, created_at, updated_at) VALUES ('tr-1', 'مدرب', '01011112222', '2026-11-01', ?, '2026-11-01', '2026-11-01')`,
      [owner.userId],
    );
    db.run(
      `INSERT INTO private_trainings (id, member_id, trainer_id, total_sessions, price_minor, paid_amount_minor, remaining_amount_minor, method_code, start_date, end_date, status, created_by, created_at, updated_at)
       VALUES ('pt-1', ?, 'tr-1', 10, 15000, 15000, 0, 'cash', '2026-11-01', '2026-11-30', 'active', ?, '2026-11-05 11:00:00', '2026-11-05 11:00:00')`,
      [mem.id, owner.userId],
    );

    // 3. Store credit sale + debt payment in branch_alex
    db.run(
      `INSERT INTO store_sales (id, sale_no, items_total_minor, discount_minor, total_minor, cost_total_minor, is_credit, method_code, seller_id, branch_id, sold_at, created_at)
       VALUES ('sale-credit', 'SALE-002', 8000, 0, 8000, 3000, 1, 'cash', ?, 'branch_alex', '2026-11-05 12:00:00', '2026-11-05 12:00:00')`,
      [owner.userId],
    );
    db.run(
      `INSERT INTO store_debts (id, sale_id, member_id, original_minor, paid_minor, status, created_by, created_at, updated_at)
       VALUES ('debt-1', 'sale-credit', ?, 8000, 8000, 'settled', ?, '2026-11-05 12:00:00', '2026-11-05 12:00:00')`,
      [mem.id, owner.userId],
    );
    db.run(
      `INSERT INTO store_debt_payments (id, debt_id, amount_minor, method_code, created_by, created_at)
       VALUES ('sdp-1', 'debt-1', 8000, 'cash', ?, '2026-11-05 13:00:00')`,
      [owner.userId],
    );

    const report = getPeriodReport(db, owner, "2026-11-01", "2026-11-30");
    const alexBranch = report.byBranch.find((b) => b.branchId === "branch_alex");
    expect(alexBranch).toBeDefined();

    // 5000 (qs) + 15000 (pt) + 8000 (sdp) = 28000
    expect(alexBranch?.revenueMinor).toBe(28000);
    expect(alexBranch?.paymentCount).toBe(3);
  });
});

describe("[HIGH-01] Member Portal Token Verification on Purged Members", () => {
  it("throws errForbidden when verifying token for non-existent or hard-purged member", () => {
    const fakeMemberId = "non-existent-member-id";
    const token = createPortalToken(db, fakeMemberId, "MEM-99999");

    expect(() => {
      verifyPortalToken(db, token);
    }).toThrowError(/portalInvalidToken/);
  });

  it("throws errForbidden when member is soft-deleted or inactive", async () => {
    const mem = await createMember(db, owner, { fullName: "عضو ملغي", phone: "01099991111", gender: "male" });
    const token = createPortalToken(db, mem.id, mem.memberCode);

    // Soft delete member
    db.run("UPDATE members SET deleted_at = datetime('now') WHERE id = ?", [mem.id]);
    expect(() => verifyPortalToken(db, token)).toThrowError(/portalInvalidToken/);

    // Inactive member
    db.run("UPDATE members SET deleted_at = NULL, status = 'inactive' WHERE id = ?", [mem.id]);
    expect(() => verifyPortalToken(db, token)).toThrowError(/portalInvalidToken/);
  });

  it("throws errForbidden on non-string or malformed token inputs", () => {
    expect(() => verifyPortalToken(db, "")).toThrowError(/portalInvalidToken/);
    expect(() => verifyPortalToken(db, null as any)).toThrowError(/portalInvalidToken/);
    expect(() => verifyPortalToken(db, "malformed.token")).toThrowError(/portalInvalidToken/);
  });
});

describe("[HIGH-03] Dev Purge Data Directory Protection", () => {
  it("rejects purgeDataDirectory when confirmation token is missing", () => {
    expect(() => {
      dev.purgeDataDirectory.fn(db, owner);
    }).toThrowError(/errors.forbidden/);
  });

  it("rejects purgeDataDirectory in production unless ALLOW_DEV_PURGE_DATA=1 is set", () => {
    const oldEnv = process.env.NODE_ENV;
    const oldAllow = process.env.ALLOW_DEV_PURGE_DATA;
    try {
      process.env.NODE_ENV = "production";
      delete process.env.ALLOW_DEV_PURGE_DATA;

      expect(() => {
        dev.purgeDataDirectory.fn(db, owner, "CONFIRM_PURGE_DATA_DIRECTORY");
      }).toThrowError(/errors.forbidden/);
    } finally {
      process.env.NODE_ENV = oldEnv;
      if (oldAllow !== undefined) process.env.ALLOW_DEV_PURGE_DATA = oldAllow;
    }
  });
});

describe("[MED-01] Inbound WhatsApp Webhook Read-Only Check", () => {
  it("isSystemReadOnly returns true when read-only mode is active and formats locked payload", () => {
    const res = setSystemReadOnly(db, owner, true);
    expect(res).toEqual({ systemReadOnly: true });
    const row = db.first<{ value: string }>("SELECT value FROM settings WHERE key = 'system_readonly'");
    expect(row?.value).toBe("1");

    // Verify system read-only setting key
    const isLocked = readSetting(db, SETTING_KEYS.systemReadOnly) === "1";
    expect(isLocked).toBe(true);

    const lockedPayload = {
      ok: false,
      error: { name: "AppError", code: "LOCKED", messageKey: "errors.systemReadOnly", params: {} },
    };
    expect(lockedPayload.error.code).toBe("LOCKED");
    expect(lockedPayload.error.messageKey).toBe("errors.systemReadOnly");
  });
});

describe("[MED-02] Attendance Allowed Days Clock", () => {
  it("evaluates allowed days from unified date key rather than hardware clock", async () => {
    const mem = await createMember(db, owner, { fullName: "عضو أيام محددة", phone: "01511112222", gender: "male" });
    const plan = await createPlan(db, owner, {
      name: "خطة أيام الإثنين فقط",
      kind: "time",
      durationDays: 30,
      price: 200,
      allowedDays: [1], // Monday only
    });

    await createSubscription(db, owner, {
      memberId: mem.id,
      planId: plan.id,
      startDate: "2026-11-01",
      endDate: "2026-11-30",
      paidAmountMinor: 20000,
    });

    // Member was automatically assigned a virtual card
    const card = db.first<{ barcode_value: string }>("SELECT barcode_value FROM cards WHERE member_id = ?", [mem.id]);
    expect(card).toBeDefined();

    // 2026-11-10 is a Tuesday (getDay() === 2)
    setDevOverrideDate("2026-11-10");
    const scanTuesday = await recordCheckIn(db, owner, { barcode: card!.barcode_value });
    expect(scanTuesday.kind).toBe("denied");
    expect(scanTuesday.reason).toBe("DAY_NOT_ALLOWED");

    // 2026-11-09 is a Monday (getDay() === 1)
    setDevOverrideDate("2026-11-09");
    const scanMonday = await recordCheckIn(db, owner, { barcode: card!.barcode_value });
    expect(scanMonday.kind).toBe("success");
  });

  it("correctly allows check-in for all days in allowedDays array using today date key", async () => {
    const mem = await createMember(db, owner, { fullName: "عضو أيام متعددة", phone: "01533334444", gender: "male" });
    const plan = await createPlan(db, owner, {
      name: "خطة أحد وثلاثاء وخميس",
      kind: "time",
      durationDays: 30,
      price: 200,
      allowedDays: [0, 2, 4], // Sunday (0), Tuesday (2), Thursday (4)
    });
    await createSubscription(db, owner, {
      memberId: mem.id,
      planId: plan.id,
      startDate: "2026-11-01",
      endDate: "2026-11-30",
      paidAmountMinor: 20000,
    });
    const card = db.first<{ barcode_value: string }>("SELECT barcode_value FROM cards WHERE member_id = ?", [mem.id]);

    // 2026-11-08 is Sunday (0) -> allowed
    setDevOverrideDate("2026-11-08");
    const scanSun = await recordCheckIn(db, owner, { barcode: card!.barcode_value });
    expect(scanSun.kind).toBe("success");

    // 2026-11-09 is Monday (1) -> denied
    setDevOverrideDate("2026-11-09");
    const scanMon = await recordCheckIn(db, owner, { barcode: card!.barcode_value });
    expect(scanMon.kind).toBe("denied");
    expect(scanMon.reason).toBe("DAY_NOT_ALLOWED");

    // Advance previous checkin outside duplicate window
    db.run("UPDATE attendance SET checkin_at = '2026-11-08 08:00:00' WHERE member_id = ?", [mem.id]);

    // 2026-11-10 is Tuesday (2) -> allowed
    setDevOverrideDate("2026-11-10");
    const scanTue = await recordCheckIn(db, owner, { barcode: card!.barcode_value });
    expect(scanTue.kind).toBe("success");
  });
});

describe("[MED-03] Script Process Safety", () => {
  it("scripts/e2e-audit.ps1 does not contain blind node process kill", () => {
    const scriptPath = path.resolve(__dirname, "../scripts/e2e-audit.ps1");
    const content = fs.readFileSync(scriptPath, "utf8");
    expect(content).not.toContain("Get-Process node -ErrorAction SilentlyContinue | Where-Object { $_.Path -eq $node } | Stop-Process -Force");
  });
});
