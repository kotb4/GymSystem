import { beforeEach, describe, expect, it } from "vitest";
import { buildActor, setup } from "@/core/services/auth.service";
import { createMember } from "@/core/services/members.service";
import { createPlan } from "@/core/services/plans.service";
import {
  createSubscription,
  setSubscriptionStatus,
  undoCancelSubscription,
} from "@/core/services/subscriptions.service";
import {
  recordPayment,
  refundPayment,
  undoRefund,
  unvoidPayment,
  voidPayment,
} from "@/core/services/payments.service";
import {
  createProduct,
  createSale,
  getProduct,
  getSale,
  repayStoreDebt,
  returnStoreSale,
} from "@/core/services/store.service";
import { getFinanceOverview } from "@/core/services/finance.service";
import { todayKey } from "@/core/dates";
import type { Db } from "@/db/engine";
import { createTestDb } from "./helpers/test-db";

let db: Db;
let owner: ReturnType<typeof buildActor>;

beforeEach(async () => {
  db = createTestDb();
  const ownerUser = await setup(db, {
    gymName: "Gym",
    ownerFullName: "المالك",
    username: "owner",
    password: "OwnerPass123!",
  });
  owner = buildActor(ownerUser);
}, 30_000);

function ledgerNet(where: string, params: Array<string | number> = []): number {
  return Number(
    db.scalar(
      `SELECT COALESCE(SUM(direction * amount_minor), 0) FROM financial_ledger WHERE ${where}`,
      params,
    ) ?? 0,
  );
}

async function member() {
  return createMember(db, owner, {
    fullName: `عضو ${Math.floor(Math.random() * 1e9)}`,
    phone: `010${String(Math.floor(Math.random() * 1e8)).padStart(8, "0")}`,
  });
}

async function product(priceMinor = 10_000, stockQty = 10) {
  return createProduct(db, owner, {
    name: `منتج ${Math.random().toString(36).slice(2, 8)}`,
    costMinor: 5_000,
    priceMinor,
    stockQty,
    minStockQty: 1,
  });
}

async function subscriptionPayment(paidMinor: number) {
  const m = await member();
  const plan = await createPlan(db, owner, {
    name: `شهري ${Math.floor(Math.random() * 1e9)}`,
    durationDays: 30,
    price: paidMinor / 100,
  });
  const sub = await createSubscription(db, owner, { memberId: m.id, planId: plan.id });
  const payment = await recordPayment(db, owner, {
    memberId: m.id,
    subscriptionId: sub.id,
    baseAmountMinor: paidMinor,
    paidAmountMinor: paidMinor,
    methodCode: "cash",
  });
  return { member: m, sub, payment };
}

describe("store returns — money audit fixes", () => {
  it("rejects duplicate return lines whose aggregate exceeds the sold quantity", async () => {
    const p = await product(10_000, 10);
    const sale = await createSale(db, owner, {
      items: [{ productId: p.id, qty: 2 }],
      methodCode: "cash",
    });
    const item = getSale(db, owner, sale.id).items[0];

    await expect(
      returnStoreSale(db, owner, {
        saleId: sale.id,
        lines: [
          { saleItemId: item.id, qty: 2 },
          { saleItemId: item.id, qty: 2 },
        ],
      }),
    ).rejects.toMatchObject({ messageKey: "errors.store.returnExceedsQty" });

    expect(getProduct(db, owner, p.id).stockQty).toBe(8);
    expect(getSale(db, owner, sale.id).items[0].returnedQty).toBe(0);
    expect(db.count("SELECT COUNT(*) FROM store_returns WHERE sale_id = ?", [sale.id])).toBe(0);
    expect(ledgerNet("box = 'store'")).toBe(20_000);
  });

  it("aggregates duplicate return lines that are within the sold quantity", async () => {
    const p = await product(10_000, 10);
    const sale = await createSale(db, owner, {
      items: [{ productId: p.id, qty: 2 }],
      methodCode: "cash",
    });
    const item = getSale(db, owner, sale.id).items[0];

    const ret = await returnStoreSale(db, owner, {
      saleId: sale.id,
      lines: [
        { saleItemId: item.id, qty: 1 },
        { saleItemId: item.id, qty: 1 },
      ],
    });

    expect(ret.items).toHaveLength(1);
    expect(ret.items[0].qty).toBe(2);
    expect(ret.totalMinor).toBe(20_000);
    expect(getProduct(db, owner, p.id).stockQty).toBe(10);
    expect(ledgerNet("box = 'store'")).toBe(0);
  });

  it("caps the refund at what was actually paid after the sale discount", async () => {
    const p = await product(10_000, 10);
    // Items 200.00, sale discount 180.00, actually paid 20.00.
    const sale = await createSale(db, owner, {
      items: [{ productId: p.id, qty: 2 }],
      discountMinor: 18_000,
      methodCode: "cash",
    });
    expect(sale.totalMinor).toBe(2_000);
    const item = getSale(db, owner, sale.id).items[0];

    const first = await returnStoreSale(db, owner, {
      saleId: sale.id,
      lines: [{ saleItemId: item.id, qty: 1 }],
    });
    expect(first.totalMinor).toBe(1_000);

    const second = await returnStoreSale(db, owner, {
      saleId: sale.id,
      lines: [{ saleItemId: item.id, qty: 1 }],
    });
    expect(second.totalMinor).toBe(1_000);
    expect(first.totalMinor + second.totalMinor).toBe(2_000);
    expect(ledgerNet("box = 'store'")).toBe(0);
  });

  it("reduces outstanding store debt before paying any cash on a credit return", async () => {
    const m = await member();
    const p = await product(10_000, 10);
    const sale = await createSale(db, owner, {
      items: [{ productId: p.id, qty: 2 }],
      methodCode: "cash",
      isCredit: true,
      memberId: m.id,
    });
    const debt = db.first<{ id: string }>("SELECT id FROM store_debts WHERE sale_id = ?", [sale.id])!;
    await repayStoreDebt(db, owner, { debtId: debt.id, amountMinor: 5_000, methodCode: "cash" });
    const item = getSale(db, owner, sale.id).items[0];

    // Return value 200.00: 150.00 cancels the remaining debt, only the
    // 50.00 actually repaid may leave the drawer as cash.
    const ret = await returnStoreSale(db, owner, {
      saleId: sale.id,
      lines: [{ saleItemId: item.id, qty: 2 }],
    });

    expect(ret.totalMinor).toBe(20_000);
    const after = getSale(db, owner, sale.id);
    expect(after.debtStatus).toBe("settled");
    expect(after.debtRemainingMinor).toBe(0);
    expect(
      Number(
        db.scalar(
          "SELECT COALESCE(SUM(amount_minor), 0) FROM financial_ledger WHERE ref_table = 'store_returns' AND entry_type = 'refund'",
        ) ?? 0,
      ),
    ).toBe(5_000);
    expect(ledgerNet("box = 'store'")).toBe(0);
  });

  it("pays no cash when a credit return only reduces debt", async () => {
    const m = await member();
    const p = await product(10_000, 10);
    const sale = await createSale(db, owner, {
      items: [{ productId: p.id, qty: 2 }],
      methodCode: "cash",
      isCredit: true,
      memberId: m.id,
    });
    const item = getSale(db, owner, sale.id).items[0];

    const ret = await returnStoreSale(db, owner, {
      saleId: sale.id,
      lines: [{ saleItemId: item.id, qty: 1 }],
    });

    expect(ret.totalMinor).toBe(10_000);
    expect(getSale(db, owner, sale.id).debtRemainingMinor).toBe(10_000);
    expect(db.count("SELECT COUNT(*) FROM financial_ledger WHERE entry_type = 'refund'")).toBe(0);
    expect(ledgerNet("box = 'store'")).toBe(0);
  });
});

describe("subscription cancel after refund — money audit fixes", () => {
  it("reverses only the un-refunded remainder when cancelling after a partial refund", async () => {
    const { member: m, sub, payment } = await subscriptionPayment(100_000);
    await refundPayment(db, owner, payment.id, 30_000, "استرداد جزئي");

    await setSubscriptionStatus(db, owner, sub.id, "cancelled");

    const reversal = db.first<{ ref_id: string; amount_minor: number }>(
      "SELECT ref_id, amount_minor FROM financial_ledger WHERE entry_type = 'reversal_payment'",
    );
    expect(reversal?.ref_id).toBe(`cancel:${payment.id}`);
    expect(Number(reversal?.amount_minor)).toBe(70_000);
    // +1000.00 paid, -300.00 refunded, -700.00 cancel reversal = 0.
    expect(ledgerNet("member_id = ?", [m.id])).toBe(0);
    const overview = getFinanceOverview(db, owner, todayKey(), todayKey());
    expect(overview.todayNetMinor).toBe(0);
    expect(overview.todayOutMinor).toBe(0);
  });

  it("writes no cancel reversal after a full refund", async () => {
    const { member: m, sub, payment } = await subscriptionPayment(100_000);
    await refundPayment(db, owner, payment.id, 100_000, "استرداد كامل");

    await setSubscriptionStatus(db, owner, sub.id, "cancelled");

    expect(db.count("SELECT COUNT(*) FROM financial_ledger WHERE entry_type = 'reversal_payment'")).toBe(0);
    expect(ledgerNet("member_id = ?", [m.id])).toBe(0);
  });

  it("keeps void and cancel reversals distinct: undoing the cancel keeps the void reversal", async () => {
    const { member: m, sub, payment } = await subscriptionPayment(100_000);
    await setSubscriptionStatus(db, owner, sub.id, "cancelled");
    await voidPayment(db, owner, payment.id, "تسجيل بالخطأ");
    await undoCancelSubscription(db, owner, sub.id);

    const reversal = db.first<{ ref_id: string; amount_minor: number }>(
      "SELECT ref_id, amount_minor FROM financial_ledger WHERE entry_type = 'reversal_payment'",
    );
    expect(reversal?.ref_id).toBe(`void:${payment.id}`);
    expect(Number(reversal?.amount_minor)).toBe(100_000);
    expect(ledgerNet("member_id = ?", [m.id])).toBe(0);
  });

  it("keeps void and cancel reversals distinct: unvoiding under a cancelled subscription restores the cancel reversal", async () => {
    const { member: m, sub, payment } = await subscriptionPayment(100_000);
    await voidPayment(db, owner, payment.id, "تسجيل بالخطأ");
    await setSubscriptionStatus(db, owner, sub.id, "cancelled");
    await unvoidPayment(db, owner, payment.id);

    const reversal = db.first<{ ref_id: string; amount_minor: number }>(
      "SELECT ref_id, amount_minor FROM financial_ledger WHERE entry_type = 'reversal_payment'",
    );
    expect(reversal?.ref_id).toBe(`cancel:${payment.id}`);
    expect(Number(reversal?.amount_minor)).toBe(100_000);
    expect(ledgerNet("member_id = ?", [m.id])).toBe(0);
  });

  it("does not double-deduct when a refund follows the cancel, and restores on undo-refund", async () => {
    const { member: m, sub, payment } = await subscriptionPayment(100_000);
    await setSubscriptionStatus(db, owner, sub.id, "cancelled");
    await refundPayment(db, owner, payment.id, 30_000, "استرداد بعد الإلغاء");
    expect(ledgerNet("member_id = ?", [m.id])).toBe(0);

    await undoRefund(db, owner, payment.id);
    expect(ledgerNet("member_id = ?", [m.id])).toBe(0);
    const reversal = db.first<{ amount_minor: number }>(
      "SELECT amount_minor FROM financial_ledger WHERE entry_type = 'reversal_payment'",
    );
    expect(Number(reversal?.amount_minor)).toBe(100_000);
  });

  it("cancel reversal is idempotent across cancel / undo-cancel / cancel", async () => {
    const { member: m, sub, payment } = await subscriptionPayment(100_000);
    await setSubscriptionStatus(db, owner, sub.id, "cancelled");
    await setSubscriptionStatus(db, owner, sub.id, "cancelled");
    expect(db.count("SELECT COUNT(*) FROM financial_ledger WHERE entry_type = 'reversal_payment'")).toBe(1);

    await undoCancelSubscription(db, owner, sub.id);
    expect(db.count("SELECT COUNT(*) FROM financial_ledger WHERE entry_type = 'reversal_payment'")).toBe(0);
    expect(ledgerNet("member_id = ?", [m.id])).toBe(100_000);

    await setSubscriptionStatus(db, owner, sub.id, "cancelled");
    const reversal = db.first<{ ref_id: string; amount_minor: number }>(
      "SELECT ref_id, amount_minor FROM financial_ledger WHERE entry_type = 'reversal_payment'",
    );
    expect(reversal?.ref_id).toBe(`cancel:${payment.id}`);
    expect(Number(reversal?.amount_minor)).toBe(100_000);
    expect(ledgerNet("member_id = ?", [m.id])).toBe(0);
  });
});
