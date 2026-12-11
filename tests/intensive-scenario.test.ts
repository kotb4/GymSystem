import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { buildActor, setup } from "@/core/services/auth.service";
import { createUser } from "@/core/services/users.service";
import { createMember } from "@/core/services/members.service";
import { createPlan } from "@/core/services/plans.service";
import {
  createSubscription,
  freezeSubscription,
  listSubscriptionFreezes,
  renewSubscription,
  setSubscriptionStatus,
  unfreezeSubscription,
} from "@/core/services/subscriptions.service";
import {
  getSubscriptionBalance,
  recordPayment,
  refundPayment,
} from "@/core/services/payments.service";
import { assignCardByBarcode } from "@/core/services/cards.service";
import {
  listLiveOccupants,
  recordCheckIn,
  recordCheckOut,
} from "@/core/services/attendance.service";
import {
  bookMember,
  createClass,
  createClassSession,
  setBookingStatus,
} from "@/core/services/classes.service";
import { createTrainer } from "@/core/services/trainers.service";
import {
  createPrivateTraining,
  createPTPackage,
  getPTSummary,
  recordPTSession,
} from "@/core/services/private-training.service";
import {
  createProduct,
  createSale,
  getMemberStoreDebtTotal,
  getProduct,
  getSale,
  listStoreDebts,
  repayStoreDebt,
  returnStoreSale,
} from "@/core/services/store.service";
import { createExpense } from "@/core/services/expenses.service";
import { createEmployee, paySalary } from "@/core/services/employees.service";
import {
  addAdvance,
  addDeduction,
  ensureSalariesForMonth,
  listAdvances,
  monthlySalarySummary,
} from "@/core/services/employees-hr.service";
import {
  closeCashSession,
  getOpenSessionTotals,
  openCashSession,
} from "@/core/services/cash-session.service";
import { getFinanceOverview, getMemberOutstanding } from "@/core/services/finance.service";
import { getPeriodReport } from "@/core/services/financial-report.service";
import { getDashboardOverview } from "@/core/services/dashboard.service";
import {
  computeChecksum,
  listBackupEntries,
  recordBackupEntry,
  validateRestoreFile,
  type OpenFromBytes,
} from "@/core/services/backup.service";
import { addDaysKey, todayKey } from "@/core/dates";
import { Db } from "@/db/engine";
import type { ServiceActor } from "@/core/permissions";
import { createTestDb } from "./helpers/test-db";
import { NodeSqliteDriver } from "./helpers/node.driver";

/**
 * Intensive end-to-end scenario (path A): one realistic gym day/month, every
 * number asserted. All money is integer minor units (100 = 1 EGP).
 *
 * Hand-computed ledger for the main scenario:
 *  GYM box    opening 100_000
 *             in : Ahmed 60_000+40_000, Sara 90_000 (100_000 - 10_000 discount),
 *                  Mona 80_000, Ahmed renewal 100_000, PT 120_000  = 490_000
 *                  (Omar's 50_000 is bank_card -> NOT in the cash drawer)
 *             out: Mona refund 30_000 + cancel reversal 50_000, supplies
 *                  expense 15_000, employee advance 50_000, salary 240_000
 *                  = 385_000
 *             expected closing = 100_000 + 490_000 - 385_000 = 205_000
 *  STORE box  opening 20_000
 *             in : cash sale 25_000, debt repayments 12_000 + 18_000 = 55_000
 *             out: partial return refund 10_000
 *             expected closing = 20_000 + 55_000 - 10_000 = 65_000
 *  Second gym shift: opening 205_000 (handover), Khaled pays 100_000,
 *             expected 305_000, counted 303_250 -> deficit -1_750.
 *
 * The stages below are intentionally sequential (shared state, in order),
 * like a real day unfolding. The last describe block isolates suspected
 * product bugs on fresh databases so each reproduces independently.
 */

let db: Db;
let owner: ServiceActor;
let manager: ServiceActor;
let reception: ServiceActor;
const today = todayKey();
const month = today.slice(0, 7);
const tempDirs: string[] = [];

// Scenario state carried between stages.
let gymShiftId = "";
let storeShiftId = "";
let monthlyPlanId = "";
let sessionsPlanId = "";
let ahmedId = "";
let saraId = "";
let omarId = "";
let monaId = "";
let khaledId = "";
let ahmedSubId = "";
let saraSubId = "";
let omarSubId = "";
let monaSubId = "";
let monaPaymentId = "";
let proteinId = "";
let waterId = "";
let cashSaleId = "";
let employeeId = "";

function ledgerNet(where: string, params: Array<string | number> = []): number {
  return Number(
    db.scalar(
      `SELECT COALESCE(SUM(direction * amount_minor), 0) FROM financial_ledger WHERE ${where}`,
      params,
    ) ?? 0,
  );
}

beforeAll(async () => {
  db = createTestDb();
  owner = buildActor(
    await setup(db, {
      gymName: "Intensive Scenario Gym",
      ownerFullName: "المالك",
      username: "owner",
      password: "Owner-Pass-123!",
    }),
  );
  manager = buildActor(
    await createUser(db, owner, {
      username: "manager",
      password: "Manager-Pass-123!",
      fullName: "المدير",
      roleId: "manager",
    }),
  );
  reception = buildActor(
    await createUser(db, owner, {
      username: "reception",
      password: "Reception-Pass-123!",
      fullName: "الاستقبال",
      roleId: "reception",
    }),
  );
});

afterAll(() => {
  for (const dir of tempDirs) rmSync(dir, { recursive: true, force: true });
});

describe("intensive scenario — a full gym day with exact numbers", () => {
  it("opens gym + store cash shifts with opening balances, plans and members", async () => {
    const gymShift = await openCashSession(db, reception, { openingBalanceMinor: 100_000 });
    gymShiftId = gymShift.id;
    expect(gymShift.status).toBe("open");
    expect(gymShift.box).toBe("gym");
    expect(gymShift.openingBalanceMinor).toBe(100_000);

    const storeShift = await openCashSession(db, reception, {
      openingBalanceMinor: 20_000,
      box: "store",
    });
    storeShiftId = storeShift.id;
    expect(storeShift.box).toBe("store");
    expect(storeShift.openingBalanceMinor).toBe(20_000);

    // A second gym shift cannot open while one is already open.
    await expect(
      openCashSession(db, reception, { openingBalanceMinor: 1_000 }),
    ).rejects.toMatchObject({ messageKey: "errors.finance.sessionAlreadyOpen" });

    const monthly = await createPlan(db, owner, {
      name: "شهري مكثف",
      durationDays: 30,
      price: 1000,
      kind: "time",
    });
    monthlyPlanId = monthly.id;
    const sessions = await createPlan(db, owner, {
      name: "جلسات مكثف",
      durationDays: 30,
      price: 500,
      kind: "sessions",
      sessionsCount: 10,
    });
    sessionsPlanId = sessions.id;

    const ahmed = await createMember(db, reception, {
      fullName: "أحمد رجال",
      phone: "01000000001",
      gender: "male",
      department: "men",
    });
    const sara = await createMember(db, reception, {
      fullName: "سارة سيدات",
      phone: "01000000002",
      gender: "female",
      department: "women",
    });
    const omar = await createMember(db, reception, {
      fullName: "عمر جلسات",
      phone: "01000000003",
      gender: "male",
      department: "men",
    });
    const mona = await createMember(db, reception, {
      fullName: "منى إلغاء",
      phone: "01000000004",
      gender: "female",
      department: "women",
    });
    const khaled = await createMember(db, reception, {
      fullName: "خالد بلا اشتراك",
      phone: "01000000005",
      gender: "male",
      department: "men",
    });
    ahmedId = ahmed.id;
    saraId = sara.id;
    omarId = omar.id;
    monaId = mona.id;
    khaledId = khaled.id;
    expect(db.count("SELECT COUNT(*) FROM members")).toBe(5);
  });

  it("subscriptions: partial then completion, discount, bank-card, full cash", async () => {
    // Ahmed: monthly 1000 EGP, pays 600 now, 400 later.
    const ahmedSub = await createSubscription(db, reception, {
      memberId: ahmedId,
      planId: monthlyPlanId,
    });
    ahmedSubId = ahmedSub.id;
    expect(ahmedSub.startDate).toBe(today);
    expect(ahmedSub.endDate).toBe(addDaysKey(today, 29));
    expect(ahmedSub.price).toBe(1000);

    const p1 = await recordPayment(db, reception, {
      memberId: ahmedId,
      subscriptionId: ahmedSubId,
      baseAmountMinor: 100_000,
      paidAmountMinor: 60_000,
      methodCode: "cash",
    });
    expect(p1.status).toBe("partial");
    expect(p1.remainingAmountMinor).toBe(40_000);
    let balance = getSubscriptionBalance(db, owner, ahmedSubId);
    expect(balance).toMatchObject({ priceMinor: 100_000, paidMinor: 60_000, remainingMinor: 40_000 });
    expect(getMemberOutstanding(db, owner, ahmedId).totalMinor).toBe(40_000);

    const p2 = await recordPayment(db, reception, {
      memberId: ahmedId,
      subscriptionId: ahmedSubId,
      baseAmountMinor: 40_000,
      paidAmountMinor: 40_000,
      methodCode: "cash",
    });
    expect(p2.status).toBe("paid");
    balance = getSubscriptionBalance(db, owner, ahmedSubId);
    expect(balance).toMatchObject({ paidMinor: 100_000, remainingMinor: 0 });
    expect(getMemberOutstanding(db, owner, ahmedId).totalMinor).toBe(0);

    // Sara: monthly 1000, 100 fixed discount, pays the 900 net in full.
    const saraSub = await createSubscription(db, reception, {
      memberId: saraId,
      planId: monthlyPlanId,
    });
    saraSubId = saraSub.id;
    const saraPay = await recordPayment(db, manager, {
      memberId: saraId,
      subscriptionId: saraSubId,
      baseAmountMinor: 100_000,
      discountKind: "fixed",
      discountValue: 10_000,
      paidAmountMinor: 90_000,
      methodCode: "cash",
    });
    expect(saraPay.discountAmountMinor).toBe(10_000);
    expect(saraPay.netAmountMinor).toBe(90_000);
    expect(saraPay.status).toBe("paid");
    expect(getSubscriptionBalance(db, owner, saraSubId)).toMatchObject({
      priceMinor: 100_000,
      paidMinor: 90_000,
      discountedMinor: 10_000,
      remainingMinor: 0,
    });

    // Omar: sessions plan 500 EGP paid by bank card (never touches the drawer).
    const omarSub = await createSubscription(db, reception, {
      memberId: omarId,
      planId: sessionsPlanId,
    });
    omarSubId = omarSub.id;
    expect(omarSub.kind).toBe("sessions");
    expect(omarSub.sessionsTotal).toBe(10);
    expect(omarSub.sessionsUsed).toBe(0);
    await recordPayment(db, reception, {
      memberId: omarId,
      subscriptionId: omarSubId,
      baseAmountMinor: 50_000,
      paidAmountMinor: 50_000,
      methodCode: "bank_card",
    });
    expect(getSubscriptionBalance(db, owner, omarSubId).remainingMinor).toBe(0);

    // Mona: same monthly plan at a custom 800 EGP price, paid in full now;
    // she partially refunds and cancels in a later stage. The manager (not
    // reception) creates it: a custom price needs the discount permission.
    const monaSub = await createSubscription(db, manager, {
      memberId: monaId,
      planId: monthlyPlanId,
      price: 800,
    });
    monaSubId = monaSub.id;
    expect(monaSub.price).toBe(800);
    const monaPay = await recordPayment(db, reception, {
      memberId: monaId,
      subscriptionId: monaSubId,
      baseAmountMinor: 80_000,
      paidAmountMinor: 80_000,
      methodCode: "cash",
    });
    monaPaymentId = monaPay.id;
    expect(monaPay.status).toBe("paid");

    // Gym drawer so far: opening 100_000 + cash in (100_000 + 90_000 + 80_000).
    // Omar's bank-card 50_000 must NOT be in the drawer.
    const totals = getOpenSessionTotals(db, reception, "gym")!;
    expect(totals.cashInMinor).toBe(270_000);
    expect(totals.cashOutMinor).toBe(0);
    expect(totals.expectedMinor).toBe(370_000);
  });

  it("sequential renewal starts the day after the old end and is paid in full", async () => {
    const renewal = await renewSubscription(db, reception, ahmedSubId);
    expect(renewal.previous.id).toBe(ahmedSubId);
    expect(renewal.startedToday).toBe(false);
    expect(renewal.next.startDate).toBe(addDaysKey(today, 30));
    expect(renewal.next.endDate).toBe(addDaysKey(today, 59));
    expect(renewal.next.price).toBe(1000);

    await recordPayment(db, reception, {
      memberId: ahmedId,
      subscriptionId: renewal.next.id,
      baseAmountMinor: 100_000,
      paidAmountMinor: 100_000,
      methodCode: "cash",
    });
    expect(getSubscriptionBalance(db, owner, renewal.next.id).remainingMinor).toBe(0);
    expect(getOpenSessionTotals(db, reception, "gym")!.expectedMinor).toBe(470_000);
  });

  it("freeze blocks check-in; unfreeze after 5 elapsed days extends expiry by 5", async () => {
    await assignCardByBarcode(db, reception, { barcodeValue: "GYM-INT-SARA", memberId: saraId });
    const endBefore = addDaysKey(today, 29);

    const frozen = await freezeSubscription(db, manager, saraSubId, {
      endDate: addDaysKey(today, 9),
      reason: "سفر",
    });
    expect(frozen.status).toBe("suspended");
    const freezes = listSubscriptionFreezes(db, owner, saraSubId);
    expect(freezes).toHaveLength(1);
    expect(freezes[0].durationDays).toBe(10);
    expect(freezes[0].actualResumeDate).toBeNull();

    const denied = await recordCheckIn(db, reception, { barcode: "GYM-INT-SARA" });
    expect(denied).toMatchObject({ kind: "denied", reason: "FROZEN", memberId: saraId });

    // Simulate 5 elapsed frozen days (same technique as
    // subscriptions.freeze.enhanced.test.ts): backdate the freeze start.
    db.run("UPDATE subscription_freezes SET start_date = ? WHERE subscription_id = ?", [
      addDaysKey(today, -5),
      saraSubId,
    ]);
    const resumed = await unfreezeSubscription(db, manager, saraSubId);
    expect(resumed.status).toBe("active");
    expect(resumed.endDate).toBe(addDaysKey(endBefore, 5));
    expect(resumed.frozenDays).toBe(5);
    expect(listSubscriptionFreezes(db, owner, saraSubId)[0].actualResumeDate).toBe(today);

    // Now she can enter, and leaves again.
    const ok = await recordCheckIn(db, reception, { barcode: "GYM-INT-SARA" });
    expect(ok.kind).toBe("success");
    const out = await recordCheckOut(db, reception, saraId);
    expect(out.kind).toBe("success");
  });

  it("cancel after a partial refund reverses only the remainder (net zero)", async () => {
    const refunded = await refundPayment(db, manager, monaPaymentId, 30_000, "استرداد جزئي بالاتفاق");
    expect(refunded.refundedAmountMinor).toBe(30_000);

    await setSubscriptionStatus(db, manager, monaSubId, "cancelled");
    const subRow = db.first<{ status: string }>(
      "SELECT status FROM member_subscriptions WHERE id = ?",
      [monaSubId],
    );
    expect(subRow?.status).toBe("cancelled");

    const reversal = db.first<{ amount_minor: number }>(
      "SELECT amount_minor FROM financial_ledger WHERE entry_type = 'reversal_payment' AND ref_id = ?",
      [`cancel:${monaPaymentId}`],
    );
    expect(Number(reversal?.amount_minor)).toBe(50_000);
    // +80_000 paid - 30_000 refunded - 50_000 cancel reversal = 0 held.
    expect(ledgerNet("member_id = ?", [monaId])).toBe(0);
    expect(getMemberOutstanding(db, owner, monaId).totalMinor).toBe(0);

    // Drawer: 470_000 - 30_000 refund - 50_000 reversal = 390_000.
    const totals = getOpenSessionTotals(db, reception, "gym")!;
    expect(totals.cashInMinor).toBe(370_000);
    expect(totals.cashOutMinor).toBe(80_000);
    expect(totals.expectedMinor).toBe(390_000);
  });

  it("class booking consumes one session; PT package session leaves 11 of 12", async () => {
    const cls = await createClass(db, owner, {
      name: "كارديو مكثف",
      capacity: 10,
      consumesSession: true,
    });
    const session = await createClassSession(db, owner, cls.id, {
      sessionDate: today,
      startTime: "18:00",
      durationMin: 60,
    });
    const booking = await bookMember(db, manager, { sessionId: session.id, memberId: omarId });
    expect(booking.status).toBe("booked");
    const attended = await setBookingStatus(db, manager, booking.id, "attended");
    expect(attended.status).toBe("attended");
    expect(attended.consumedSubscriptionId).toBe(omarSubId);
    const used = db.first<{ sessions_used: number }>(
      "SELECT sessions_used FROM member_subscriptions WHERE id = ?",
      [omarSubId],
    );
    expect(Number(used?.sessions_used)).toBe(1);

    const trainer = await createTrainer(db, owner, {
      fullName: "كابتن مكثف",
      phone: "01000000010",
      specialization: "قوة",
    });
    const pkg = createPTPackage(db, owner, {
      name: "برايفت 12 مكثف",
      sessionsCount: 12,
      priceMinor: 120_000,
      durationDays: 30,
      coachCommissionPercent: 40,
    });
    const pt = createPrivateTraining(db, reception, {
      memberId: ahmedId,
      trainerId: trainer.id,
      packageId: pkg.id,
      totalSessions: 12,
      priceMinor: 120_000,
      paidAmountMinor: 120_000,
      methodCode: "cash",
      startDate: today,
      endDate: addDaysKey(today, 29),
    });
    expect(pt.status).toBe("active");
    expect(pt.completed_sessions).toBe(0);
    expect(pt.remaining_amount_minor).toBe(0);

    const consumed = recordPTSession(db, reception, {
      privateTrainingId: pt.id,
      trainerId: trainer.id,
      sessionDate: today,
      sessionTime: "19:00",
    });
    expect(consumed.completedSessions).toBe(1);
    expect(consumed.remainingSessions).toBe(11);
    expect(getPTSummary(db, owner).activeCount).toBe(1);

    // PT cash lands in the gym drawer: 390_000 + 120_000 = 510_000.
    expect(getOpenSessionTotals(db, reception, "gym")!.expectedMinor).toBe(510_000);
  });

  it("barcode attendance: success, duplicate, checkout, no-subscription denial, session consumption", async () => {
    await assignCardByBarcode(db, reception, { barcodeValue: "GYM-INT-AHMED", memberId: ahmedId });
    await assignCardByBarcode(db, reception, { barcodeValue: "GYM-INT-OMAR", memberId: omarId });
    await assignCardByBarcode(db, reception, { barcodeValue: "GYM-INT-KHALED", memberId: khaledId });

    const first = await recordCheckIn(db, reception, { barcode: "GYM-INT-AHMED" });
    expect(first.kind).toBe("success");
    if (first.kind === "success") expect(first.outstandingMinor).toBe(0);

    const dup = await recordCheckIn(db, reception, { barcode: "GYM-INT-AHMED" });
    expect(dup.kind).toBe("duplicate");
    expect(db.count("SELECT COUNT(*) FROM attendance WHERE member_id = ?", [ahmedId])).toBe(1);
    expect(listLiveOccupants(db, owner).occupants.some((o) => o.memberId === ahmedId)).toBe(true);

    const out = await recordCheckOut(db, reception, ahmedId);
    expect(out.kind).toBe("success");
    expect(listLiveOccupants(db, owner).occupants.some((o) => o.memberId === ahmedId)).toBe(false);

    const denied = await recordCheckIn(db, reception, { barcode: "GYM-INT-KHALED" });
    expect(denied).toMatchObject({ kind: "denied", reason: "NO_ACTIVE_SUBSCRIPTION" });
    expect(db.count("SELECT COUNT(*) FROM attendance WHERE member_id = ?", [khaledId])).toBe(0);

    // Omar already used 1 session in the class; barcode entry uses the 2nd.
    const omarIn = await recordCheckIn(db, reception, { barcode: "GYM-INT-OMAR" });
    expect(omarIn.kind).toBe("success");
    if (omarIn.kind === "success") expect(omarIn.sessionsRemaining).toBe(8);
    const omarDup = await recordCheckIn(db, reception, { barcode: "GYM-INT-OMAR" });
    expect(omarDup.kind).toBe("duplicate");
    const used = db.first<{ sessions_used: number }>(
      "SELECT sessions_used FROM member_subscriptions WHERE id = ?",
      [omarSubId],
    );
    expect(Number(used?.sessions_used)).toBe(2);
    await recordCheckOut(db, reception, omarId);

    // Sara (freeze stage) + Ahmed + Omar = 3 attendance rows today.
    expect(db.count("SELECT COUNT(*) FROM attendance WHERE deleted_at IS NULL")).toBe(3);
  });

  it("store: cash sale, credit sale, partial + full repayment, partial return", async () => {
    const protein = await createProduct(db, owner, {
      name: "بروتين مكثف",
      costMinor: 6_000,
      priceMinor: 10_000,
      stockQty: 20,
      minStockQty: 5,
    });
    const water = await createProduct(db, owner, {
      name: "مياه مكثف",
      costMinor: 500,
      priceMinor: 1_000,
      stockQty: 50,
      minStockQty: 5,
    });
    proteinId = protein.id;
    waterId = water.id;

    // Cash sale: 2 protein + 5 water = 25_000, cost 14_500.
    const sale = await createSale(db, reception, {
      items: [
        { productId: proteinId, qty: 2 },
        { productId: waterId, qty: 5 },
      ],
      methodCode: "cash",
      memberId: ahmedId,
    });
    cashSaleId = sale.id;
    expect(sale.totalMinor).toBe(25_000);
    expect(sale.costTotalMinor).toBe(14_500);
    expect(getProduct(db, owner, proteinId).stockQty).toBe(18);
    expect(getProduct(db, owner, waterId).stockQty).toBe(45);
    expect(getOpenSessionTotals(db, reception, "store")!.expectedMinor).toBe(45_000);

    // Credit sale to Sara: 3 protein = 30_000 debt, no cash moves.
    const credit = await createSale(db, reception, {
      items: [{ productId: proteinId, qty: 3 }],
      methodCode: "cash",
      isCredit: true,
      memberId: saraId,
    });
    expect(credit.isCredit).toBe(true);
    expect(credit.debtRemainingMinor).toBe(30_000);
    expect(getProduct(db, owner, proteinId).stockQty).toBe(15);
    expect(getMemberStoreDebtTotal(db, owner, saraId)).toBe(30_000);
    expect(getOpenSessionTotals(db, reception, "store")!.expectedMinor).toBe(45_000);

    const debt = listStoreDebts(db, owner, { memberId: saraId }).items[0];
    expect(debt).toMatchObject({ originalMinor: 30_000, paidMinor: 0, remainingMinor: 30_000, status: "open" });

    const partial = await repayStoreDebt(db, reception, {
      debtId: debt.id,
      amountMinor: 12_000,
      methodCode: "cash",
    });
    expect(partial).toMatchObject({ paidMinor: 12_000, remainingMinor: 18_000, status: "open" });
    expect(getMemberStoreDebtTotal(db, owner, saraId)).toBe(18_000);
    expect(getOpenSessionTotals(db, reception, "store")!.expectedMinor).toBe(57_000);

    const settled = await repayStoreDebt(db, reception, {
      debtId: debt.id,
      amountMinor: 18_000,
      methodCode: "cash",
    });
    expect(settled).toMatchObject({ paidMinor: 30_000, remainingMinor: 0, status: "settled" });
    expect(getMemberStoreDebtTotal(db, owner, saraId)).toBe(0);
    expect(getOpenSessionTotals(db, reception, "store")!.expectedMinor).toBe(75_000);

    // Partial return of 1 protein from the cash sale: reception cannot, manager can.
    const proteinLine = getSale(db, owner, cashSaleId).items.find((i) => i.productId === proteinId)!;
    await expect(
      returnStoreSale(db, reception, { saleId: cashSaleId, lines: [{ saleItemId: proteinLine.id, qty: 1 }] }),
    ).rejects.toThrow();
    expect(getProduct(db, owner, proteinId).stockQty).toBe(15);

    const ret = await returnStoreSale(db, manager, {
      saleId: cashSaleId,
      lines: [{ saleItemId: proteinLine.id, qty: 1 }],
      reason: "استبدال",
    });
    expect(ret.totalMinor).toBe(10_000);
    expect(getProduct(db, owner, proteinId).stockQty).toBe(16);
    const saleAfter = getSale(db, owner, cashSaleId);
    expect(saleAfter.returnedTotalMinor).toBe(10_000);
    expect(saleAfter.returnStatus).toBe("partial");

    const storeTotals = getOpenSessionTotals(db, reception, "store")!;
    expect(storeTotals.cashInMinor).toBe(55_000);
    expect(storeTotals.cashOutMinor).toBe(10_000);
    expect(storeTotals.expectedMinor).toBe(65_000);
  });

  it("expense + employee advance, deduction and salary payment", async () => {
    await createExpense(db, manager, {
      categoryId: "cat-supplies",
      amountMinor: 15_000,
      methodCode: "cash",
      description: "مستلزمات مكثفة",
    });
    expect(getOpenSessionTotals(db, reception, "gym")!.expectedMinor).toBe(495_000);

    const employee = await createEmployee(db, owner, {
      fullName: "موظف مكثف",
      roleTitle: "مدرب عام",
      department: "general",
      salaryType: "monthly",
      salaryBaseMinor: 300_000,
    });
    employeeId = employee.id;

    const advance = await addAdvance(db, manager, {
      employeeId,
      amountMinor: 50_000,
      deductionMonth: month,
      notes: "سلفة مكثفة",
    });
    expect(advance.status).toBe("open");
    // Advance cash leaves the drawer immediately.
    expect(getOpenSessionTotals(db, reception, "gym")!.expectedMinor).toBe(445_000);

    await addDeduction(db, manager, {
      employeeId,
      amountMinor: 10_000,
      reason: "غياب",
      dateKey: today,
    });

    const summary = monthlySalarySummary(db, manager, { employeeId, periodMonth: month });
    expect(summary.baseMinor).toBe(300_000);
    expect(summary.advancesMinor).toBe(50_000);
    expect(summary.deductionsMinor).toBe(10_000);
    expect(summary.netMinor).toBe(240_000);

    const generated = await ensureSalariesForMonth(db, manager, { periodMonth: month });
    expect(generated.created).toBe(1);
    const salaryRow = db.first<{ id: string; net_amount_minor: number }>(
      "SELECT id, net_amount_minor FROM salaries WHERE employee_id = ? AND period_month = ?",
      [employeeId, month],
    )!;
    expect(Number(salaryRow.net_amount_minor)).toBe(240_000);

    const paid = await paySalary(db, manager, salaryRow.id);
    expect(paid.status).toBe("paid");
    expect(paid.netMinor).toBe(240_000);

    const advances = listAdvances(db, manager, { employeeId });
    expect(advances).toHaveLength(1);
    expect(advances[0].status).toBe("settled");

    const salaryExpense = db.first<{ amount_minor: number }>(
      "SELECT amount_minor FROM expenses WHERE category_id = 'cat-salaries' AND status = 'active' AND description LIKE 'راتب %'",
    );
    expect(Number(salaryExpense?.amount_minor)).toBe(240_000);

    // Final gym drawer: in 490_000, out 80_000 + 15_000 + 50_000 + 240_000.
    const totals = getOpenSessionTotals(db, reception, "gym")!;
    expect(totals.cashInMinor).toBe(490_000);
    expect(totals.cashOutMinor).toBe(385_000);
    expect(totals.expectedMinor).toBe(205_000);
  });

  it("reports, finance overview and dashboard match the money that actually moved", () => {
    const report = getPeriodReport(db, owner, today, today);
    // Subscriptions: Ahmed 100_000 + Sara 90_000 + Omar 50_000 + renewal
    // 100_000 = 340_000 (Mona's cancelled payment excluded).
    expect(report.subscriptionsRevenueMinor).toBe(340_000);
    expect(report.storeRevenueMinor).toBe(25_000);
    expect(report.storeDebtRepaymentsMinor).toBe(30_000);
    expect(report.privateTrainingsRevenueMinor).toBe(120_000);
    expect(report.quickSessionsRevenueMinor).toBe(0);
    expect(report.revenueMinor).toBe(515_000);
    // Mona's 30_000 refund belongs to a cancelled subscription and is
    // excluded together with her payment (deducting it would double-count).
    expect(report.refundsMinor).toBe(0);
    expect(report.incomeStatement.returnsMinor).toBe(10_000);
    // COGS: cash-sale cost 14_500 + credit-sale cost 18_000 - returned
    // protein cost 6_000 = 26_500.
    expect(report.cogsMinor).toBe(26_500);
    // Expenses: supplies 15_000 + advance 50_000 + salary 240_000.
    expect(report.expensesMinor).toBe(305_000);
    // Internal consistency of the P&L formula itself.
    expect(report.netResultMinor).toBe(
      report.revenueMinor -
        report.refundsMinor -
        report.incomeStatement.returnsMinor -
        report.cogsMinor -
        report.expensesMinor,
    );
    expect(report.netResultMinor).toBe(report.incomeStatement.netProfitMinor);
    const bankRow = report.byMethod.find((m) => m.code === "bank_card");
    expect(bankRow?.revenueMinor).toBe(50_000);

    const overview = getFinanceOverview(db, owner, today, `${month}-01`);
    expect(overview.todayInMinor).toBe(515_000);
    expect(overview.todayOutMinor).toBe(305_000);
    // Only the store-return refund counts here; Mona's refund belongs to a
    // cancelled subscription and is excluded together with her payment.
    expect(overview.todayRefundsMinor).toBe(10_000);
    expect(overview.todayNetMinor).toBe(200_000);

    const dash = getDashboardOverview(db, owner, "today");
    expect(dash.finance).not.toBeNull();
    expect(dash.finance!.revenue.current).toBe(505_000);
    expect(dash.finance!.expenses.current).toBe(305_000);
    // 505_000 revenue - 305_000 expenses - 26_500 COGS (incl. credit sale).
    expect(dash.finance!.net.current).toBe(173_500);
    expect(dash.finance!.streams?.subscriptionsMinor).toBe(340_000);
    expect(dash.finance!.streams?.storeMinor).toBe(45_000);
    expect(dash.finance!.streams?.privateTrainingMinor).toBe(120_000);
    expect(dash.growth!.newMembers.current).toBe(5);
    expect(dash.growth!.renewals.current).toBe(1);
    expect(dash.growth!.attendance.current).toBe(3);
    expect(dash.members!.totalMembers).toBe(5);
    expect(dash.members!.frozenSubscriptions).toBe(0);
    expect(dash.operations!.outstandingTotalMinor).toBe(0);
    expect(dash.operations!.outstandingMembers).toBe(0);
    expect(dash.store!.debtMinor).toBe(0);
    expect(dash.store!.lowStock).toBe(0);
  });

  it("closes both shifts with counted = expected and zero difference", async () => {
    const gymClose = await closeCashSession(db, reception, gymShiftId, 205_000, "تقفيل سليم");
    expect(gymClose.status).toBe("closed");
    expect(gymClose.cashInMinor).toBe(490_000);
    expect(gymClose.cashOutMinor).toBe(385_000);
    expect(gymClose.expectedClosingMinor).toBe(205_000);
    expect(gymClose.countedClosingMinor).toBe(205_000);
    expect(gymClose.differenceMinor).toBe(0);

    const storeClose = await closeCashSession(db, reception, storeShiftId, 65_000, "تقفيل متجر سليم");
    expect(storeClose.cashInMinor).toBe(55_000);
    expect(storeClose.cashOutMinor).toBe(10_000);
    expect(storeClose.expectedClosingMinor).toBe(65_000);
    expect(storeClose.differenceMinor).toBe(0);

    for (const id of [gymShiftId, storeShiftId]) {
      expect(
        db.count(
          "SELECT COUNT(*) FROM audit_logs WHERE entity_type = 'cash_session' AND action = 'CASH_DISCREPANCY' AND entity_id = ?",
          [id],
        ),
      ).toBe(0);
    }
  });

  it("second shift: handover opening, one payment, deliberate deficit recorded", async () => {
    // Cash timestamps have one-second resolution; a real handover happens
    // later than the previous close, so wait for the next second boundary
    // before reopening (the same-second edge is isolated as a bug below).
    await new Promise((resolve) => setTimeout(resolve, 1000 - (Date.now() % 1000) + 50));
    const shift = await openCashSession(db, reception, { openingBalanceMinor: 205_000 });
    const khaledSub = await createSubscription(db, reception, {
      memberId: khaledId,
      planId: monthlyPlanId,
    });
    await recordPayment(db, reception, {
      memberId: khaledId,
      subscriptionId: khaledSub.id,
      baseAmountMinor: 100_000,
      paidAmountMinor: 100_000,
      methodCode: "cash",
    });
    const totals = getOpenSessionTotals(db, reception, "gym")!;
    expect(totals.cashInMinor).toBe(100_000);
    expect(totals.cashOutMinor).toBe(0);
    expect(totals.expectedMinor).toBe(305_000);

    const closed = await closeCashSession(db, reception, shift.id, 303_250, "عجز مقصود للاختبار");
    expect(closed.expectedClosingMinor).toBe(305_000);
    expect(closed.countedClosingMinor).toBe(303_250);
    expect(closed.differenceMinor).toBe(-1_750);

    const stored = db.first<{ difference_minor: number }>(
      "SELECT difference_minor FROM cash_sessions WHERE id = ?",
      [shift.id],
    );
    expect(Number(stored?.difference_minor)).toBe(-1_750);
    const discrepancy = db.first<{ metadata: string }>(
      "SELECT metadata FROM audit_logs WHERE entity_type = 'cash_session' AND action = 'CASH_DISCREPANCY' AND entity_id = ?",
      [shift.id],
    );
    expect(discrepancy).not.toBeNull();
    expect(JSON.parse(discrepancy!.metadata)).toMatchObject({ differenceMinor: -1_750 });
  });

  it("backup snapshot validates and restores onto a fresh database with identical numbers", async () => {
    const dir = mkdtempSync(join(tmpdir(), "gym-intensive-backup-"));
    tempDirs.push(dir);
    const backupPath = join(dir, "intensive.gymbak");
    db.exec(`VACUUM INTO '${backupPath.replace(/'/g, "''")}'`);
    const bytes = readFileSync(backupPath);
    expect(bytes.length).toBeGreaterThan(0);

    const openFromBytes: OpenFromBytes = async (probeBytes) => {
      const probePath = join(dir, `probe-${Date.now()}.db`);
      writeFileSync(probePath, Buffer.from(probeBytes));
      const handle = new DatabaseSync(probePath);
      return {
        scalar: (sql: string, params?: ReadonlyArray<string | number | bigint | Uint8Array | null>) => {
          const row = handle.prepare(sql).get(...((params ?? []) as never[])) as
            | Record<string, unknown>
            | undefined;
          return row == null ? undefined : Object.values(row)[0];
        },
        close: () => handle.close(),
      };
    };
    const metadata = await validateRestoreFile(new Uint8Array(bytes), openFromBytes);
    expect(metadata.members).toBe(5);
    expect(metadata.users).toBe(3);
    expect(metadata.migrationVersion).toBeGreaterThan(0);

    await recordBackupEntry(db, owner, {
      kind: "manual",
      fileName: "intensive.gymbak",
      sizeBytes: bytes.length,
      checksum: computeChecksum(new Uint8Array(bytes)),
      verified: true,
    });
    const entries = listBackupEntries(db, owner);
    expect(entries[0]).toMatchObject({ fileName: "intensive.gymbak", verified: true });

    // Restore: open the snapshot as a brand-new database and re-verify.
    const restoredPath = join(dir, "restored.db");
    writeFileSync(restoredPath, bytes);
    const restored = new Db(new NodeSqliteDriver(restoredPath));
    expect(restored.count("SELECT COUNT(*) FROM members")).toBe(5);
    expect(restored.count("SELECT COUNT(*) FROM attendance WHERE deleted_at IS NULL")).toBe(3);
    expect(
      Number(
        restored.scalar(
          "SELECT COALESCE(SUM(direction * amount_minor), 0) FROM financial_ledger WHERE method_code = 'cash' AND box = 'gym'",
        ),
      ),
    ).toBe(205_000); // 590_000 in - 385_000 out across both gym shifts
    expect(
      Number(
        restored.scalar(
          "SELECT COALESCE(SUM(direction * amount_minor), 0) FROM financial_ledger WHERE method_code = 'cash' AND box = 'store'",
        ),
      ),
    ).toBe(45_000); // 55_000 in - 10_000 out
    const diffs = restored
      .all<{ difference_minor: number }>(
        "SELECT difference_minor FROM cash_sessions WHERE status = 'closed' ORDER BY closed_at, rowid",
      )
      .map((r) => Number(r.difference_minor));
    expect(diffs).toEqual([0, 0, -1_750]);
    expect(
      Number(restored.scalar("SELECT stock_qty FROM products WHERE id = ?", [proteinId])),
    ).toBe(16);
    expect(Number(restored.scalar("SELECT stock_qty FROM products WHERE id = ?", [waterId]))).toBe(45);
    expect(
      restored.count("SELECT COUNT(*) FROM store_debts WHERE status = 'settled'"),
    ).toBe(1);
    expect(
      Number(
        restored.scalar(
          "SELECT net_amount_minor FROM salaries WHERE employee_id = ? AND status = 'paid'",
          [employeeId],
        ),
      ),
    ).toBe(240_000);
    expect(
      Number(
        restored.scalar("SELECT sessions_used FROM member_subscriptions WHERE id = ?", [omarSubId]),
      ),
    ).toBe(2);
  });
});

/**
 * Suspected product bugs, isolated on fresh databases. Each asserts the
 * first-principles correct number; a failure here is the bug reproduction
 * (expected vs actual in the vitest diff), not a test mistake.
 */
describe("suspected bugs isolated from the scenario", () => {
  async function freshOwner() {
    const fresh = createTestDb();
    const freshOwnerActor = buildActor(
      await setup(fresh, {
        gymName: "Bug Probe Gym",
        ownerFullName: "المالك",
        username: "owner",
        password: "Owner-Pass-123!",
      }),
    );
    return { fresh, actor: freshOwnerActor };
  }

  it("BUG? period report double-deducts a refund when the subscription is then cancelled", async () => {
    const { fresh, actor } = await freshOwner();
    const member = await createMember(fresh, actor, { fullName: "عضو إلغاء", phone: "01000000101" });
    const plan = await createPlan(fresh, actor, { name: "شهري", durationDays: 30, price: 800 });
    const sub = await createSubscription(fresh, actor, { memberId: member.id, planId: plan.id });
    const payment = await recordPayment(fresh, actor, {
      memberId: member.id,
      subscriptionId: sub.id,
      baseAmountMinor: 80_000,
      paidAmountMinor: 80_000,
      methodCode: "cash",
    });
    await refundPayment(fresh, actor, payment.id, 30_000, "استرداد جزئي");
    await setSubscriptionStatus(fresh, actor, sub.id, "cancelled");

    // Cash truth: +80_000 - 30_000 refund - 50_000 cancel reversal = 0.
    // Finance overview and dashboard both report exactly that.
    expect(getFinanceOverview(fresh, actor, today, `${month}-01`).todayNetMinor).toBe(0);
    expect(getDashboardOverview(fresh, actor, "today").finance!.net.current).toBe(0);

    // The period report excludes the cancelled payment from revenue (0)
    // but still deducts the 30_000 refund, so its net should also be 0.
    const report = getPeriodReport(fresh, actor, today, today);
    expect(report.revenueMinor).toBe(0);
    expect(report.netResultMinor).toBe(0);
  });

  it("BUG? dashboard subscription stream does not net out a cancelled subscription", async () => {
    const { fresh, actor } = await freshOwner();
    const member = await createMember(fresh, actor, { fullName: "عضو إلغاء", phone: "01000000102" });
    const plan = await createPlan(fresh, actor, { name: "شهري", durationDays: 30, price: 800 });
    const sub = await createSubscription(fresh, actor, { memberId: member.id, planId: plan.id });
    const payment = await recordPayment(fresh, actor, {
      memberId: member.id,
      subscriptionId: sub.id,
      baseAmountMinor: 80_000,
      paidAmountMinor: 80_000,
      methodCode: "cash",
    });
    await refundPayment(fresh, actor, payment.id, 30_000, "استرداد جزئي");
    await setSubscriptionStatus(fresh, actor, sub.id, "cancelled");

    // Nothing was kept from this subscription, so its revenue stream is 0
    // (the dashboard headline revenue/net already agree: both are 0).
    const dash = getDashboardOverview(fresh, actor, "today");
    expect(dash.finance!.revenue.current).toBe(0);
    expect(dash.finance!.streams?.subscriptionsMinor).toBe(0);
  });

  it("BUG? credit-sale COGS is never recognised while debt repayments count as revenue", async () => {
    const { fresh, actor } = await freshOwner();
    const member = await createMember(fresh, actor, { fullName: "عضو آجل", phone: "01000000103" });
    const product = await createProduct(fresh, actor, {
      name: "بروتين آجل",
      costMinor: 6_000,
      priceMinor: 10_000,
      stockQty: 10,
    });
    const sale = await createSale(fresh, actor, {
      items: [{ productId: product.id, qty: 3 }],
      methodCode: "cash",
      isCredit: true,
      memberId: member.id,
    });
    const debt = listStoreDebts(fresh, actor, { memberId: member.id }).items[0];
    await repayStoreDebt(fresh, actor, { debtId: debt.id, amountMinor: 30_000, methodCode: "cash" });
    expect(getSale(fresh, actor, sale.id).debtStatus).toBe("settled");
    expect(getProduct(fresh, actor, product.id).stockQty).toBe(7);

    // True profit: revenue 30_000 - COGS 3 x 6_000 = 12_000.
    const report = getPeriodReport(fresh, actor, today, today);
    expect(report.storeDebtRepaymentsMinor).toBe(30_000);
    expect(report.cogsMinor).toBe(18_000);
    expect(report.netResultMinor).toBe(12_000);
  });

  it("BUG? reopening a cash shift in the same second as the previous close recounts the old shift", async () => {
    const { fresh, actor } = await freshOwner();
    const member = await createMember(fresh, actor, { fullName: "عضو وردية", phone: "01000000104" });
    const plan = await createPlan(fresh, actor, { name: "شهري", durationDays: 30, price: 1000 });
    const sub = await createSubscription(fresh, actor, { memberId: member.id, planId: plan.id });

    const shiftA = await openCashSession(fresh, actor, { openingBalanceMinor: 0 });
    await recordPayment(fresh, actor, {
      memberId: member.id,
      subscriptionId: sub.id,
      baseAmountMinor: 100_000,
      paidAmountMinor: 60_000,
      methodCode: "cash",
    });
    await closeCashSession(fresh, actor, shiftA.id, 60_000);
    const shiftB = await openCashSession(fresh, actor, { openingBalanceMinor: 60_000 });
    await recordPayment(fresh, actor, {
      memberId: member.id,
      subscriptionId: sub.id,
      baseAmountMinor: 40_000,
      paidAmountMinor: 40_000,
      methodCode: "cash",
    });

    // Force the exact same-second handover deterministically: every stamp
    // (both sessions, both ledger entries) inside one wall-clock second,
    // which is what nowStamp()'s one-second resolution produces when a
    // cashier closes and the next shift opens immediately.
    const stamp = `${today} 10:00:00`;
    fresh.run("UPDATE cash_sessions SET opened_at = ?, closed_at = CASE WHEN status = 'closed' THEN ? ELSE closed_at END", [stamp, stamp]);
    fresh.run("UPDATE financial_ledger SET occurred_at = ?, created_at = ?", [stamp, stamp]);

    // computeSessionCash's own invariant: a cash movement lands in exactly
    // one session's closing. Shift B only took 40_000.
    const totals = getOpenSessionTotals(fresh, actor, "gym")!;
    expect(totals.session.id).toBe(shiftB.id);
    expect(totals.cashInMinor).toBe(40_000);
    expect(totals.expectedMinor).toBe(100_000);
  });
});
