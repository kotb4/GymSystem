import { mkdtempSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { buildActor, login, setup } from "@/core/services/auth.service";
import { createUser } from "@/core/services/users.service";
import { createMember } from "@/core/services/members.service";
import { createPlan } from "@/core/services/plans.service";
import {
  createSubscription,
  freezeSubscription,
  renewSubscription,
  unfreezeSubscription,
} from "@/core/services/subscriptions.service";
import {
  getSubscriptionBalance,
  recordPayment,
  refundPayment,
  voidPayment,
} from "@/core/services/payments.service";
import {
  createProduct,
  createSale,
  getProduct,
  getSale,
  listStoreDebts,
  repayStoreDebt,
  returnStoreSale,
} from "@/core/services/store.service";
import { assignCardByBarcode } from "@/core/services/cards.service";
import { deleteAttendance, recordCheckIn, restoreAttendance } from "@/core/services/attendance.service";
import {
  setManagerOverridePin,
  verifyManagerOverride,
} from "@/core/services/manager-override.service";
import {
  closeCashSession,
  getOpenSessionTotals,
  openCashSession,
} from "@/core/services/cash-session.service";
import { createExpense } from "@/core/services/expenses.service";
import { createEmployee } from "@/core/services/employees.service";
import {
  addAdvance,
  addDeduction,
  ensureSalariesForMonth,
  monthlySalarySummary,
} from "@/core/services/employees-hr.service";
import { paySalary } from "@/core/services/employees.service";
import { addDaysKey, todayKey } from "@/core/dates";
import { REGISTRY } from "../server/rpc/registry";
import {
  _activateWithPublicKey,
  _resetLicenseSession,
  _setSessionForTest,
  canWrite,
  rpcBlockReason,
} from "../server/license/session";
import {
  exportPrivateKeyPem,
  exportPublicKeyPem,
  generateKeyPair,
  issueLicense,
} from "../server/license/crypto";
import type { Db } from "@/db/engine";
import { createTestDb } from "./helpers/test-db";

/**
 * Intensive practical test — path C: rejection / boundary / practical security.
 * Every case asserts the system REFUSES (or safely absorbs) an invalid or
 * boundary operation, and that no money/stock/session state leaked through.
 * Cases where the system accepts something it should refuse are left as
 * failing reproduction tests and reported as bugs (product code untouched).
 */

let db: Db;
let owner: ReturnType<typeof buildActor>;
let reception: ReturnType<typeof buildActor>;
let seq = 0;

beforeEach(async () => {
  db = createTestDb();
  owner = buildActor(
    await setup(db, {
      gymName: "Intensive Edge Gym",
      ownerFullName: "المالك",
      username: "owner",
      password: "Owner@2026",
    }),
  );
  reception = buildActor(
    await createUser(db, owner, {
      username: "reception",
      password: "Recep@2026",
      fullName: "الاستقبال",
      roleId: "reception",
    }),
  );
});

afterEach(() => {
  _resetLicenseSession();
});

function uniq(label: string): string {
  seq += 1;
  return `${label}-${seq}-${Math.floor(Math.random() * 1e9)}`;
}

async function newMember() {
  return createMember(db, owner, {
    fullName: uniq("عضو"),
    phone: `010${String(Math.floor(Math.random() * 1e8)).padStart(8, "0")}`,
  });
}

async function memberWithSub(opts: {
  price?: number;
  durationDays?: number;
  startDate?: string;
  kind?: "time" | "sessions";
  sessionsCount?: number;
} = {}) {
  const member = await newMember();
  const plan = await createPlan(db, owner, {
    name: uniq("باقة"),
    durationDays: opts.durationDays ?? 30,
    price: opts.price ?? 1000,
    kind: opts.kind ?? "time",
    sessionsCount: opts.sessionsCount ?? null,
  });
  const sub = await createSubscription(db, owner, {
    memberId: member.id,
    planId: plan.id,
    startDate: opts.startDate,
  });
  return { member, plan, sub };
}

async function memberWithCard(opts: Parameters<typeof memberWithSub>[0] = {}) {
  const ctx = await memberWithSub(opts);
  const barcode = `EDGE-${++seq}-${Math.floor(Math.random() * 1e6)}`;
  await assignCardByBarcode(db, owner, { barcodeValue: barcode, memberId: ctx.member.id });
  return { ...ctx, barcode };
}

async function seedProduct(stockQty = 10, priceMinor = 10_000) {
  return createProduct(db, owner, {
    name: uniq("منتج"),
    costMinor: 5_000,
    priceMinor,
    stockQty,
  });
}

function count(table: string, where = "1=1", params: unknown[] = []): number {
  return db.count(`SELECT COUNT(*) FROM ${table} WHERE ${where}`, params as never[]);
}

// ---------------------------------------------------------------- payments
describe("C1 payments: overpay / zero / negative / discount / refund / void", () => {
  it("rejects paying more than the subscription's remaining balance (cumulative)", async () => {
    const { member, sub } = await memberWithSub({ price: 1000 });
    await recordPayment(db, owner, {
      memberId: member.id, subscriptionId: sub.id,
      baseAmountMinor: 60_000, paidAmountMinor: 60_000, methodCode: "cash",
    });
    // 500 more on a 400-remaining subscription: paid <= base, so only the
    // cumulative remaining-balance guard can catch this.
    await expect(
      recordPayment(db, owner, {
        memberId: member.id, subscriptionId: sub.id,
        baseAmountMinor: 50_000, paidAmountMinor: 50_000, methodCode: "cash",
      }),
    ).rejects.toMatchObject({ messageKey: "errors.finance.overpay" });
    expect(getSubscriptionBalance(db, owner, sub.id).remainingMinor).toBe(40_000);
    expect(count("payments")).toBe(1);
  });

  it("rejects paid > net on a standalone payment and a second payment on a fully-paid sub", async () => {
    const { member, sub } = await memberWithSub({ price: 1000 });
    await expect(
      recordPayment(db, owner, {
        memberId: member.id,
        baseAmountMinor: 10_000, paidAmountMinor: 10_001, methodCode: "cash",
      }),
    ).rejects.toMatchObject({ messageKey: "errors.finance.overpay" });
    await recordPayment(db, owner, {
      memberId: member.id, subscriptionId: sub.id,
      baseAmountMinor: 100_000, paidAmountMinor: 100_000, methodCode: "cash",
    });
    await expect(
      recordPayment(db, owner, {
        memberId: member.id, subscriptionId: sub.id,
        baseAmountMinor: 100, paidAmountMinor: 100, methodCode: "cash",
      }),
    ).rejects.toMatchObject({ messageKey: "errors.finance.subscriptionFullyPaid" });
  });

  it("rejects negative paid/base and a fully-zero payment; zero-paid is a balance record only", async () => {
    const { member, sub } = await memberWithSub({ price: 1000 });
    await expect(
      recordPayment(db, owner, {
        memberId: member.id, subscriptionId: sub.id,
        baseAmountMinor: 100_000, paidAmountMinor: -1, methodCode: "cash",
      }),
    ).rejects.toMatchObject({ messageKey: "errors.finance.invalidAmount" });
    await expect(
      recordPayment(db, owner, {
        memberId: member.id, subscriptionId: sub.id,
        baseAmountMinor: -100, paidAmountMinor: 0, methodCode: "cash",
      }),
    ).rejects.toMatchObject({ messageKey: "errors.finance.invalidAmount" });
    await expect(
      recordPayment(db, owner, {
        memberId: member.id, subscriptionId: sub.id,
        baseAmountMinor: 0, paidAmountMinor: 0, methodCode: "cash",
      }),
    ).rejects.toMatchObject({ messageKey: "errors.finance.zeroPayment" });
    // By design (finance.test.ts): paid=0 with base>0 records the obligation,
    // moves no cash and writes no ledger entry.
    const p = await recordPayment(db, owner, {
      memberId: member.id, subscriptionId: sub.id,
      baseAmountMinor: 100_000, paidAmountMinor: 0, methodCode: "cash",
    });
    expect(p.status).toBe("partial");
    expect(p.remainingAmountMinor).toBe(100_000);
    expect(count("financial_ledger", "ref_table = 'payments'")).toBe(0);
  });

  it("rejects a discount larger than the price (fixed and percent > 100)", async () => {
    const { member, sub } = await memberWithSub({ price: 1000 });
    await expect(
      recordPayment(db, owner, {
        memberId: member.id, subscriptionId: sub.id,
        baseAmountMinor: 100_000, discountKind: "fixed", discountValue: 100_001,
        paidAmountMinor: 0, methodCode: "cash",
      }),
    ).rejects.toMatchObject({ messageKey: "errors.finance.discountExceedsAmount" });
    await expect(
      recordPayment(db, owner, {
        memberId: member.id, subscriptionId: sub.id,
        baseAmountMinor: 100_000, discountKind: "percent", discountValue: 101,
        paidAmountMinor: 0, methodCode: "cash",
      }),
    ).rejects.toMatchObject({ messageKey: "errors.finance.discountPercentRange" });
    expect(count("payments")).toBe(0);
  });

  it("rejects refunding more than paid, cumulatively, and zero/negative refunds", async () => {
    const { member, sub } = await memberWithSub({ price: 1000 });
    const p = await recordPayment(db, owner, {
      memberId: member.id, subscriptionId: sub.id,
      baseAmountMinor: 100_000, paidAmountMinor: 60_000, methodCode: "cash",
    });
    await expect(
      refundPayment(db, owner, { paymentId: p.id, amountMinor: 60_001, reason: "استرداد زائد" }),
    ).rejects.toMatchObject({ messageKey: "errors.finance.refundExceedsPaid" });
    await expect(
      refundPayment(db, owner, { paymentId: p.id, amountMinor: 0, reason: "استرداد صفري" }),
    ).rejects.toMatchObject({ messageKey: "errors.finance.invalidRefundAmount" });
    await expect(
      refundPayment(db, owner, { paymentId: p.id, amountMinor: -500, reason: "استرداد سالب" }),
    ).rejects.toMatchObject({ messageKey: "errors.finance.invalidRefundAmount" });
    await refundPayment(db, owner, { paymentId: p.id, amountMinor: 40_000, reason: "استرداد جزئي" });
    // Only 20_000 of the 60_000 paid is still refundable.
    await expect(
      refundPayment(db, owner, { paymentId: p.id, amountMinor: 20_001, reason: "استرداد زائد" }),
    ).rejects.toMatchObject({ messageKey: "errors.finance.refundExceedsPaid" });
    expect(count("payment_refunds")).toBe(1);
  });

  it("blocks void-after-refund and refund-after-void (both directions)", async () => {
    const a = await memberWithSub({ price: 1000 });
    const p1 = await recordPayment(db, owner, {
      memberId: a.member.id, subscriptionId: a.sub.id,
      baseAmountMinor: 100_000, paidAmountMinor: 100_000, methodCode: "cash",
    });
    await refundPayment(db, owner, { paymentId: p1.id, amountMinor: 10_000, reason: "استرداد جزئي" });
    await expect(voidPayment(db, owner, p1.id, "إلغاء بعد استرداد")).rejects.toMatchObject({
      messageKey: "errors.finance.voidWithRefunds",
    });

    const b = await memberWithSub({ price: 1000 });
    const p2 = await recordPayment(db, owner, {
      memberId: b.member.id, subscriptionId: b.sub.id,
      baseAmountMinor: 100_000, paidAmountMinor: 100_000, methodCode: "cash",
    });
    await voidPayment(db, owner, p2.id, "إلغاء دفع خاطئ");
    await expect(
      refundPayment(db, owner, { paymentId: p2.id, amountMinor: 10_000, reason: "استرداد بعد إلغاء" }),
    ).rejects.toMatchObject({ messageKey: "errors.finance.paymentVoided" });
    await expect(voidPayment(db, owner, p2.id, "إلغاء مكرر")).rejects.toMatchObject({
      messageKey: "errors.finance.alreadyVoided",
    });
  });

  it("rejects a future-dated payment", async () => {
    const { member, sub } = await memberWithSub({ price: 1000 });
    await expect(
      recordPayment(db, owner, {
        memberId: member.id, subscriptionId: sub.id,
        baseAmountMinor: 100_000, paidAmountMinor: 100_000, methodCode: "cash",
        paidAt: `${addDaysKey(todayKey(), 1)} 10:00:00`,
      }),
    ).rejects.toMatchObject({ messageKey: "errors.finance.futureDate" });
    expect(count("payments")).toBe(0);
  });
});

// ------------------------------------------------------------------- store
describe("C2 store: returns / stock / credit / debt repayment", () => {
  it("rejects returning more than sold, incl. duplicate lines aggregated", async () => {
    const p = await seedProduct(10);
    const sale = await createSale(db, owner, { items: [{ productId: p.id, qty: 2 }], methodCode: "cash" });
    const itemId = getSale(db, owner, sale.id).items[0].id;
    await expect(
      returnStoreSale(db, owner, { saleId: sale.id, lines: [{ saleItemId: itemId, qty: 3 }] }),
    ).rejects.toMatchObject({ messageKey: "errors.store.returnExceedsQty" });
    // Same line twice: 1 + 2 = 3 > 2 sold — must be aggregated before the guard.
    await expect(
      returnStoreSale(db, owner, {
        saleId: sale.id,
        lines: [{ saleItemId: itemId, qty: 1 }, { saleItemId: itemId, qty: 2 }],
      }),
    ).rejects.toMatchObject({ messageKey: "errors.store.returnExceedsQty" });
    expect(getProduct(db, owner, p.id).stockQty).toBe(8);
    expect(count("store_returns")).toBe(0);
  });

  it("rejects a duplicate return of an already fully-returned line; stock restocked once", async () => {
    const p = await seedProduct(10);
    const sale = await createSale(db, owner, { items: [{ productId: p.id, qty: 2 }], methodCode: "cash" });
    const itemId = getSale(db, owner, sale.id).items[0].id;
    await returnStoreSale(db, owner, { saleId: sale.id, lines: [{ saleItemId: itemId, qty: 2 }] });
    expect(getProduct(db, owner, p.id).stockQty).toBe(10);
    await expect(
      returnStoreSale(db, owner, { saleId: sale.id, lines: [{ saleItemId: itemId, qty: 1 }] }),
    ).rejects.toMatchObject({ messageKey: "errors.store.returnExceedsQty" });
    expect(getProduct(db, owner, p.id).stockQty).toBe(10);
    expect(count("store_returns")).toBe(1);
  });

  it("rejects selling more than stock, incl. duplicate product lines aggregated", async () => {
    const p = await seedProduct(3);
    await expect(
      createSale(db, owner, { items: [{ productId: p.id, qty: 4 }], methodCode: "cash" }),
    ).rejects.toMatchObject({ messageKey: "errors.store.insufficientStock" });
    await expect(
      createSale(db, owner, {
        items: [{ productId: p.id, qty: 2 }, { productId: p.id, qty: 2 }],
        methodCode: "cash",
      }),
    ).rejects.toMatchObject({ messageKey: "errors.store.insufficientStock" });
    expect(getProduct(db, owner, p.id).stockQty).toBe(3);
    expect(count("store_sales")).toBe(0);
  });

  it("rejects a credit sale without a member", async () => {
    const p = await seedProduct(10);
    await expect(
      createSale(db, owner, { items: [{ productId: p.id, qty: 1 }], methodCode: "cash", isCredit: true }),
    ).rejects.toMatchObject({ messageKey: "errors.store.creditNeedsMember" });
    expect(getProduct(db, owner, p.id).stockQty).toBe(10);
    expect(count("store_debts")).toBe(0);
  });

  it("rejects a credit sale for a non-existent member with a clean validation error", async () => {
    const p = await seedProduct(10);
    // BUG (reproduced 2026-12-11): createSale never checks the member exists,
    // so this dies inside the transaction with a raw
    // `Error: FOREIGN KEY constraint failed` (code ERR_SQLITE_ERROR) instead
    // of a NOT_FOUND/VALIDATION AppError. State is safe (full rollback:
    // stock/sales/debts untouched) but the API surfaces a 500-style crash.
    const err = await createSale(db, owner, {
      items: [{ productId: p.id, qty: 1 }], methodCode: "cash",
      isCredit: true, memberId: "member-does-not-exist",
    }).then(
      () => null,
      (e: unknown) => e as { code?: string; messageKey?: string },
    );
    expect(getProduct(db, owner, p.id).stockQty).toBe(10);
    expect(count("store_sales")).toBe(0);
    expect(count("store_debts")).toBe(0);
    expect(err).toMatchObject({ code: expect.stringMatching(/NOT_FOUND|VALIDATION/) });
  });

  it("rejects repaying more than the debt, zero/negative, and repaying a settled debt", async () => {
    const member = await newMember();
    const p = await seedProduct(10, 10_000);
    await createSale(db, owner, {
      items: [{ productId: p.id, qty: 2 }], methodCode: "cash",
      isCredit: true, memberId: member.id,
    });
    const debt = listStoreDebts(db, owner, { memberId: member.id }).items[0];
    expect(debt.remainingMinor).toBe(20_000);
    await expect(
      repayStoreDebt(db, owner, { debtId: debt.id, amountMinor: 20_001, methodCode: "cash" }),
    ).rejects.toMatchObject({ messageKey: "errors.store.overpayDebt" });
    await expect(
      repayStoreDebt(db, owner, { debtId: debt.id, amountMinor: 0, methodCode: "cash" }),
    ).rejects.toMatchObject({ messageKey: "errors.finance.zeroPayment" });
    await expect(
      repayStoreDebt(db, owner, { debtId: debt.id, amountMinor: -100, methodCode: "cash" }),
    ).rejects.toBeTruthy();
    await repayStoreDebt(db, owner, { debtId: debt.id, amountMinor: 20_000, methodCode: "cash" });
    await expect(
      repayStoreDebt(db, owner, { debtId: debt.id, amountMinor: 100, methodCode: "cash" }),
    ).rejects.toMatchObject({ messageKey: "errors.store.debtSettled" });
    expect(count("store_debt_payments")).toBe(1);
  });
});

// -------------------------------------------------------------- attendance
describe("C3 attendance: no/expired/frozen/exhausted subscription, duplicates", () => {
  it("denies check-in with no subscription at all", async () => {
    const member = await newMember();
    const barcode = `EDGE-NOSUB-${++seq}`;
    await assignCardByBarcode(db, owner, { barcodeValue: barcode, memberId: member.id });
    const res = await recordCheckIn(db, owner, { barcode });
    expect(res).toMatchObject({ kind: "denied", reason: "NO_ACTIVE_SUBSCRIPTION" });
    expect(count("attendance")).toBe(0);
  });

  it("denies check-in on an expired subscription", async () => {
    const { barcode } = await memberWithCard({
      durationDays: 30,
      startDate: addDaysKey(todayKey(), -40),
    });
    const res = await recordCheckIn(db, owner, { barcode });
    expect(res).toMatchObject({ kind: "denied", reason: "NO_ACTIVE_SUBSCRIPTION" });
    expect(count("attendance")).toBe(0);
  });

  it("denies check-in while the subscription is frozen", async () => {
    const { sub, barcode } = await memberWithCard();
    await freezeSubscription(db, owner, sub.id, { endDate: addDaysKey(todayKey(), 5) });
    const res = await recordCheckIn(db, owner, { barcode });
    expect(res).toMatchObject({ kind: "denied", reason: "FROZEN" });
    expect(count("attendance")).toBe(0);
  });

  it("denies check-in when session credits are exhausted, consuming exactly one", async () => {
    const { sub, barcode } = await memberWithCard({ kind: "sessions", sessionsCount: 1 });
    const first = await recordCheckIn(db, owner, { barcode });
    expect(first.kind).toBe("success");
    const second = await recordCheckIn(db, owner, { barcode });
    expect(second).toMatchObject({ kind: "denied", reason: "NO_SESSIONS_LEFT" });
    expect(count("attendance")).toBe(1);
    const row = db.first<{ sessions_used: number }>(
      "SELECT sessions_used FROM member_subscriptions WHERE id = ?", [sub.id],
    );
    expect(row?.sessions_used).toBe(1);
  });

  it("treats a second scan inside the duplicate window as duplicate, one row only", async () => {
    const { barcode } = await memberWithCard();
    const first = await recordCheckIn(db, owner, { barcode });
    expect(first.kind).toBe("success");
    const second = await recordCheckIn(db, owner, { barcode });
    expect(second.kind).toBe("duplicate");
    expect(count("attendance", "deleted_at IS NULL")).toBe(1);
  });

  it("deleting attendance twice refunds the session once; restoring twice re-consumes once", async () => {
    const { sub, barcode } = await memberWithCard({ kind: "sessions", sessionsCount: 2 });
    const res = await recordCheckIn(db, owner, { barcode });
    if (res.kind !== "success") throw new Error("check-in should succeed");
    const used = () =>
      db.first<{ sessions_used: number }>(
        "SELECT sessions_used FROM member_subscriptions WHERE id = ?", [sub.id],
      )!.sessions_used;
    expect(used()).toBe(1);
    deleteAttendance(db, owner, res.attendanceId);
    deleteAttendance(db, owner, res.attendanceId);
    expect(used()).toBe(0);
    restoreAttendance(db, owner, res.attendanceId);
    restoreAttendance(db, owner, res.attendanceId);
    expect(used()).toBe(1);
    expect(() => deleteAttendance(db, owner, "attendance-does-not-exist")).toThrow(
      expect.objectContaining({ code: "NOT_FOUND" }),
    );
  });
});

// ------------------------------------------------- freeze / overlap / renew
describe("C4 freeze limits, overlap, renewal before expiry", () => {
  it("rejects a backdated freeze and freeze windows outside the subscription", async () => {
    const { sub } = await memberWithSub();
    await expect(
      freezeSubscription(db, owner, sub.id, {
        startDate: addDaysKey(todayKey(), -1),
        endDate: addDaysKey(todayKey(), 3),
      }),
    ).rejects.toMatchObject({ messageKey: "errors.freezeStartDateInvalid" });
    await expect(
      freezeSubscription(db, owner, sub.id, {
        startDate: addDaysKey(todayKey(), 5),
        endDate: addDaysKey(todayKey(), 2),
      }),
    ).rejects.toMatchObject({ messageKey: "errors.freezeEndDateInvalid" });
    await expect(
      freezeSubscription(db, owner, sub.id, { endDate: addDaysKey(todayKey(), 60) }),
    ).rejects.toMatchObject({ messageKey: "errors.freezeEndDateInvalid" });
    expect(count("subscription_freezes")).toBe(0);
  });

  it("enforces the package freeze allowance (days and count)", async () => {
    const { sub } = await memberWithSub();
    // Simulate a package snapshot: max 1 freeze, max 3 freeze days.
    db.run(
      "UPDATE member_subscriptions SET package_allowed_freezes = 1, package_freeze_allowance_days = 3 WHERE id = ?",
      [sub.id],
    );
    await expect(
      freezeSubscription(db, owner, sub.id, { endDate: addDaysKey(todayKey(), 4) }),
    ).rejects.toMatchObject({ messageKey: "errors.freezeAllowanceExhausted" });
    await freezeSubscription(db, owner, sub.id, { endDate: addDaysKey(todayKey(), 1) });
    await unfreezeSubscription(db, owner, sub.id);
    await expect(
      freezeSubscription(db, owner, sub.id, { endDate: addDaysKey(todayKey(), 1) }),
    ).rejects.toMatchObject({ messageKey: "errors.freezeMaxReached" });
  });

  it("rejects an overlapping subscription for the same member", async () => {
    const { member, plan } = await memberWithSub();
    await expect(
      createSubscription(db, owner, { memberId: member.id, planId: plan.id }),
    ).rejects.toMatchObject({ code: "CONFLICT", messageKey: "errors.subscriptionOverlap" });
    expect(count("member_subscriptions", "member_id = ?", [member.id])).toBe(1);
  });

  it("rejects a new overlapping subscription while the current one is frozen", async () => {
    const { member, plan, sub } = await memberWithSub();
    await freezeSubscription(db, owner, sub.id, { endDate: addDaysKey(todayKey(), 5) });
    // Regression (reproduced 2026-12-11): findOverlap used to check only
    // status='active', so a frozen (suspended) subscription did not block an
    // overlapping sale and unfreezing then left TWO active overlapping
    // subscriptions for one member (double-sold window).
    const err = await createSubscription(db, owner, {
      memberId: member.id, planId: plan.id,
    }).then(
      () => null,
      (e: unknown) => e as { code?: string; messageKey?: string },
    );
    expect(err).toMatchObject({ code: "CONFLICT", messageKey: "errors.subscriptionOverlap" });
  });

  it("renewing before expiry queues the successor after the current end, no overlap", async () => {
    const { member, sub } = await memberWithSub({ durationDays: 30 });
    const { previous, next, startedToday } = await renewSubscription(db, owner, sub.id);
    expect(startedToday).toBe(false);
    expect(next.startDate > previous.endDate).toBe(true);
    expect(count("member_subscriptions", "member_id = ? AND status = 'active'", [member.id])).toBe(2);
    // Renewing again must collide with the queued successor, not stack a third.
    await expect(renewSubscription(db, owner, sub.id)).rejects.toMatchObject({
      code: "CONFLICT",
      messageKey: "errors.subscriptionOverlap",
    });
  });

  it("rejects renewing a frozen subscription", async () => {
    const { sub } = await memberWithSub();
    await freezeSubscription(db, owner, sub.id, { endDate: addDaysKey(todayKey(), 5) });
    await expect(renewSubscription(db, owner, sub.id)).rejects.toMatchObject({
      messageKey: "errors.subscriptionFrozenRenew",
    });
  });
});

// ------------------------------------------------------------- PIN / login
describe("C5 manager PIN and login lockout", () => {
  it("locks PIN verification after repeated wrong PINs; correct PIN refused while locked", async () => {
    setManagerOverridePin(db, owner, "5678");
    for (let i = 0; i < 4; i++) {
      await expect(verifyManagerOverride(db, reception, { pin: "0000" })).rejects.toMatchObject({
        messageKey: "errors.managerOverrideInvalidPin",
      });
    }
    await expect(verifyManagerOverride(db, reception, { pin: "0000" })).rejects.toMatchObject({
      code: "LOCKED",
    });
    await expect(verifyManagerOverride(db, reception, { pin: "5678" })).rejects.toMatchObject({
      code: "LOCKED",
    });
  });

  it("locks login after repeated wrong passwords; correct password refused while locked", async () => {
    for (let i = 0; i < 4; i++) {
      await expect(
        login(db, { username: "reception", password: "Wrong@2026" }),
      ).rejects.toMatchObject({ code: "UNAUTHORIZED" });
    }
    await expect(
      login(db, { username: "reception", password: "Wrong@2026" }),
    ).rejects.toMatchObject({ code: "LOCKED" });
    await expect(
      login(db, { username: "reception", password: "Recep@2026" }),
    ).rejects.toMatchObject({ code: "LOCKED" });
    const row = db.first<{ locked_until: string | null; failed_attempts: number }>(
      "SELECT locked_until, failed_attempts FROM users WHERE username = 'reception'",
    );
    expect(row?.locked_until).toBeTruthy();
    expect(row?.failed_attempts).toBeGreaterThanOrEqual(5);
  });
});

// ----------------------------------------------------------------- license
describe("C6 unlicensed backend gate (not just the UI)", () => {
  it("blocks mutating and reading RPCs at the backend gate while unlicensed", () => {
    _setSessionForTest({ signatureValid: false, filePresent: false, payload: null, lastActive: null });
    expect(canWrite()).toBe(false);
    for (const [service, fn] of [
      ["subscriptions", "createSubscription"],
      ["cash", "openCashSession"],
      ["store", "createSale"],
      ["members", "listMembers"],
      ["dashboard", "getDashboardStats"],
    ] as const) {
      expect(rpcBlockReason(service, fn), `${service}.${fn}`).toBe("unlicensed");
    }
    // The activation surface itself stays reachable, without a login.
    expect(rpcBlockReason("license", "status")).toBeNull();
    expect(rpcBlockReason("license", "activate")).toBeNull();
    expect(REGISTRY.license.activate.actor).toBe(false);
    expect(REGISTRY.license.status.actor).toBe(false);
  });

  it("activation itself works while unlicensed and then clears the gate", () => {
    const tmp = mkdtempSync(join(tmpdir(), "gym-edge-license-"));
    try {
      _resetLicenseSession(tmp);
      const hwid = "GYM-AAAA-BBBB-CCCC-DDDD";
      _setSessionForTest({ hwid, signatureValid: false, filePresent: false, payload: null, lastActive: null });
      expect(rpcBlockReason("store", "createSale")).toBe("unlicensed");
      const kp = generateKeyPair();
      const lic = issueLicense(
        exportPrivateKeyPem(kp), hwid, "نادي اختبار",
        Date.now(), Date.now() + 30 * 24 * 3600 * 1000,
      );
      const st = _activateWithPublicKey(lic, exportPublicKeyPem(kp));
      expect(st.state).toBe("active");
      expect(rpcBlockReason("store", "createSale")).toBeNull();
      expect(canWrite()).toBe(true);
    } finally {
      _resetLicenseSession();
      rmSync(tmp, { recursive: true, force: true });
    }
  });
});

// ---------------------------------------------------------------- treasury
describe("C7 treasury: session lifecycle, backdated movement, closing deficit", () => {
  it("rejects closing a non-existent session and re-closing a closed one", async () => {
    await expect(closeCashSession(db, owner, "session-does-not-exist", 0)).rejects.toMatchObject({
      messageKey: "errors.finance.sessionNotFound",
    });
    const s = await openCashSession(db, owner, { openingBalanceMinor: 50_000 });
    await closeCashSession(db, owner, s.id, 50_000);
    await expect(closeCashSession(db, owner, s.id, 50_000)).rejects.toMatchObject({
      messageKey: "errors.finance.sessionAlreadyClosed",
    });
  });

  it("rejects opening a second session on the same box; the other box is independent", async () => {
    await openCashSession(db, owner, { openingBalanceMinor: 10_000, box: "gym" });
    await expect(
      openCashSession(db, owner, { openingBalanceMinor: 10_000, box: "gym" }),
    ).rejects.toMatchObject({ messageKey: "errors.finance.sessionAlreadyOpen" });
    const store = await openCashSession(db, owner, { openingBalanceMinor: 5_000, box: "store" });
    expect(store.box).toBe("store");
    await expect(
      openCashSession(db, owner, { openingBalanceMinor: -1, box: "store" }),
    ).rejects.toBeTruthy();
  });

  it("records a closing deficit permanently (counted < expected)", async () => {
    const s = await openCashSession(db, owner, { openingBalanceMinor: 50_000 });
    const closed = await closeCashSession(db, owner, s.id, 45_000, "عجز تقفيل");
    expect(closed.expectedClosingMinor).toBe(50_000);
    expect(closed.countedClosingMinor).toBe(45_000);
    expect(closed.differenceMinor).toBe(-5_000);
    expect(closed.status).toBe("closed");
    expect(
      count("audit_logs", "action = 'CASH_DISCREPANCY' AND entity_id = ?", [s.id]),
    ).toBe(1);
    await expect(closeCashSession(db, owner, s.id, -100)).rejects.toBeTruthy();
  });

  it("a backdated cash expense recorded during the open session lands in its closing", async () => {
    const s = await openCashSession(db, owner, { openingBalanceMinor: 50_000 });
    await createExpense(db, owner, {
      categoryId: "cat-rent",
      amountMinor: 3_000,
      methodCode: "cash",
      description: "مصروف بتاريخ رجعي",
      expenseDate: addDaysKey(todayKey(), -1),
    });
    const totals = getOpenSessionTotals(db, owner, "gym")!;
    expect(totals.cashOutMinor).toBe(3_000);
    expect(totals.expectedMinor).toBe(47_000);
    const closed = await closeCashSession(db, owner, s.id, 47_000);
    expect(closed.differenceMinor).toBe(0);
  });

  it("a backdated cash payment recorded during the open session lands in its closing", async () => {
    const { member, sub } = await memberWithSub({ price: 1000 });
    const s = await openCashSession(db, owner, { openingBalanceMinor: 0 });
    await recordPayment(db, owner, {
      memberId: member.id, subscriptionId: sub.id,
      baseAmountMinor: 20_000, paidAmountMinor: 20_000, methodCode: "cash",
      paidAt: `${addDaysKey(todayKey(), -1)} 12:00:00`,
    });
    const totals = getOpenSessionTotals(db, owner, "gym")!;
    expect(totals.cashInMinor).toBe(20_000);
    const closed = await closeCashSession(db, owner, s.id, 20_000);
    expect(closed.differenceMinor).toBe(0);
  });
});

// ----------------------------------------------------------------- payroll
describe("C8 payroll: deductions/advances larger than salary", () => {
  async function seedEmployee(baseMinor: number) {
    return createEmployee(db, owner, {
      fullName: uniq("موظف"),
      roleTitle: "موظف",
      department: "general",
      salaryType: "monthly",
      salaryBaseMinor: baseMinor,
    });
  }

  it("deductions above salary floor net at zero and document the excess", async () => {
    const emp = await seedEmployee(100_000);
    await addDeduction(db, owner, {
      employeeId: emp.id, amountMinor: 150_000, reason: "جزاء كبير", dateKey: "2026-08-05",
    });
    const summary = monthlySalarySummary(db, owner, { employeeId: emp.id, periodMonth: "2026-08" });
    expect(summary.netMinor).toBe(0);
    expect(summary.excessDeductionMinor).toBe(50_000);
    await ensureSalariesForMonth(db, owner, { periodMonth: "2026-08" });
    const row = db.first<{ id: string; deduction_minor: number; net_amount_minor: number; notes: string | null }>(
      "SELECT id, deduction_minor, net_amount_minor, notes FROM salaries WHERE employee_id = ? AND period_month = '2026-08'",
      [emp.id],
    )!;
    expect(row.net_amount_minor).toBe(0);
    expect(row.deduction_minor).toBe(100_000);
    expect(row.notes).toContain("50000");
    const paid = await paySalary(db, owner, row.id);
    expect(paid.status).toBe("paid");
    expect(count("financial_ledger", "ref_table = 'salaries' AND ref_id = ?", [row.id])).toBe(0);
  });

  it("an advance above salary carries the unpaid remainder into the next month", async () => {
    const emp = await seedEmployee(100_000);
    const adv = await addAdvance(db, owner, {
      employeeId: emp.id, amountMinor: 150_000, deductionMonth: "2026-08",
    });
    await ensureSalariesForMonth(db, owner, { periodMonth: "2026-08" });
    const aug = db.first<{ id: string; net_amount_minor: number }>(
      "SELECT id, net_amount_minor FROM salaries WHERE employee_id = ? AND period_month = '2026-08'",
      [emp.id],
    )!;
    expect(aug.net_amount_minor).toBe(0);
    await paySalary(db, owner, aug.id);
    const advAfter = db.first<{ status: string; repaid_minor: number }>(
      "SELECT status, repaid_minor FROM employee_advances WHERE id = ?", [adv.id],
    )!;
    expect(advAfter.repaid_minor).toBe(100_000);
    expect(advAfter.status).toBe("open");
    await ensureSalariesForMonth(db, owner, { periodMonth: "2026-09" });
    const sep = db.first<{ deduction_minor: number; net_amount_minor: number }>(
      "SELECT deduction_minor, net_amount_minor FROM salaries WHERE employee_id = ? AND period_month = '2026-09'",
      [emp.id],
    )!;
    expect(sep.deduction_minor).toBe(50_000);
    expect(sep.net_amount_minor).toBe(50_000);
  });

  it("rejects zero/negative advances and deductions", async () => {
    const emp = await seedEmployee(100_000);
    await expect(
      addAdvance(db, owner, { employeeId: emp.id, amountMinor: 0, deductionMonth: "2026-08" }),
    ).rejects.toMatchObject({ messageKey: "errors.finance.invalidAmount" });
    await expect(
      addAdvance(db, owner, { employeeId: emp.id, amountMinor: -5_000, deductionMonth: "2026-08" }),
    ).rejects.toMatchObject({ messageKey: "errors.finance.invalidAmount" });
    await expect(
      addDeduction(db, owner, { employeeId: emp.id, amountMinor: 0, reason: "خصم صفري", dateKey: "2026-08-05" }),
    ).rejects.toBeTruthy();
    expect(count("employee_advances")).toBe(0);
  });
});

// ------------------------------------------------------------------ backup
describe("C9 backup restore: corrupt / wrong-password files never touch live data", () => {
  it("rejects garbage, truncated, mutated and wrong-password restores; live data intact", async () => {
    const dir = mkdtempSync(join(tmpdir(), "gym-edge-backup-"));
    process.env.GYMSYSTEM_DATA_DIR = dir;
    process.env.GYMSYSTEM_SECRET_STORE = "file";
    process.env.GYM_SEED_DEMO = "";
    delete process.env.VITE_SEED_DEMO;
    vi.resetModules();
    let driver: { close(): void } | null = null;
    try {
      const contextModule = await import("../server/context");
      const ctx = contextModule.openDatabase();
      driver = ctx.driver as { close(): void };
      const backups = await import("../server/backups");
      const backupKey = await import("../server/backup-key");
      const auth = await import("@/core/services/auth.service");
      const members = await import("@/core/services/members.service");

      const liveOwner = auth.buildActor(
        await auth.setup(ctx.db as never, {
          gymName: "Edge Backup Gym",
          ownerFullName: "المالك",
          username: "owner",
          password: "Owner@2026",
        }),
      );
      await members.createMember(ctx.db as never, liveOwner, { fullName: "عضو علامة لا يضيع" });
      const liveCounts = () => ({
        members: ctx.db.count("SELECT COUNT(*) FROM members"),
        users: ctx.db.count("SELECT COUNT(*) FROM users"),
        marker: ctx.db.count(
          "SELECT COUNT(*) FROM members WHERE full_name = 'عضو علامة لا يضيع'",
        ),
      });
      const before = liveCounts();
      expect(before.marker).toBe(1);

      await backupKey.setBackupPassword(ctx.db as never, liveOwner, {
        password: "Strong@2026-backup",
      });
      const created = await backups.createServerBackup(liveOwner, "manual");
      expect(created.encrypted).toBe(true);
      const files = readdirSync(ctx.dirs.backupsDir).filter((f) => f.endsWith(".gymbak")).sort();
      const bytes = new Uint8Array(readFileSync(join(ctx.dirs.backupsDir, files[files.length - 1])));

      // 1) Garbage that is not a database/container at all.
      await expect(
        backups.importDatabaseBytes(liveOwner, new Uint8Array(500).fill(0x41), { kind: "restore" }),
      ).rejects.toMatchObject({ messageKey: "errors.backupInvalidFile" });
      expect(liveCounts()).toEqual(before);

      // 2) Truncated encrypted container.
      await expect(
        backups.importDatabaseBytes(liveOwner, bytes.slice(0, 60), { kind: "restore" }),
      ).rejects.toBeTruthy();
      expect(liveCounts()).toEqual(before);

      // 3) Wrong password for the encrypted container.
      await expect(
        backups.importDatabaseBytes(liveOwner, bytes, {
          kind: "restore",
          password: "Wrong-Pass-123!",
        }),
      ).rejects.toMatchObject({ messageKey: "errors.backupWrongPassword" });
      expect(liveCounts()).toEqual(before);

      // 4) Mutated ciphertext (GCM tag must fail).
      const mutated = Uint8Array.from(bytes);
      mutated[mutated.length - 20] = mutated[mutated.length - 20] ^ 0xff;
      await expect(
        backups.importDatabaseBytes(liveOwner, mutated, { kind: "restore" }),
      ).rejects.toMatchObject({ messageKey: "errors.backupWrongPassword" });
      expect(liveCounts()).toEqual(before);
    } finally {
      try {
        driver?.close();
      } catch {
        /* already closed */
      }
      delete process.env.GYMSYSTEM_DATA_DIR;
      delete process.env.GYMSYSTEM_SECRET_STORE;
      rmSync(dir, { recursive: true, force: true });
      vi.resetModules();
    }
  });
});
