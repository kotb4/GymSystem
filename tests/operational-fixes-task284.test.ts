import { beforeEach, describe, expect, it } from "vitest";
import { buildActor, setup } from "@/core/services/auth.service";
import { createTestDb } from "./helpers/test-db";
import { openCashSession, depositToDrawer, getOpenSessionTotals } from "@/core/services/cash-session.service";
import { getDashboardOverview, getDashboardSeries } from "@/core/services/dashboard.service";
import { getFinanceOverview } from "@/core/services/finance.service";
import { recordCheckIn, recordCheckOut } from "@/core/services/attendance.service";
import { createExpense } from "@/core/services/expenses.service";
import { createMember } from "@/core/services/members.service";
import { createPlan } from "@/core/services/plans.service";
import { createSubscription } from "@/core/services/subscriptions.service";
import { recordPayment } from "@/core/services/payments.service";
import type { Db } from "@/db/engine";

let db: Db;
let owner: ReturnType<typeof buildActor>;

beforeEach(async () => {
  db = createTestDb();
  const ownerUser = await setup(db, {
    gymName: "GymGate Fitness Club",
    ownerFullName: "ياسين محمد قطب",
    username: "owner",
    password: "Owner@2026",
  });
  owner = buildActor(ownerUser);
});

describe("TASK-284 Operational Fixes: Drawer Float & RPC Resilience", () => {
  it("drawer deposit is included in cash drawer totals but excluded from operational revenue", async () => {
    // 1. Open cash session with 500 EGP opening balance
    await openCashSession(db, owner, {
      openingBalanceMinor: 50_000,
      box: "gym",
    });

    // 2. Deposit 1,000 EGP drawer float (عهدة نقدية)
    await depositToDrawer(db, owner, {
      amountMinor: 100_000,
      note: "عهدة نقدية بالدرج",
      box: "gym",
    });

    // Verify drawer total includes opening balance (500) + deposit (1000) = 1,500 EGP
    const totals = getOpenSessionTotals(db, owner, "gym");
    expect(totals?.expectedMinor).toBe(150_000);

    // 3. Check dashboard overview: revenue should be 0, NOT 1,000 EGP!
    const overview = getDashboardOverview(db, owner, "today");
    expect(overview.finance?.revenue.current).toBe(0);
    expect(overview.finance?.net.current).toBe(0);

    // 4. Check finance summary: todayInMinor should be 0, NOT 1,000 EGP!
    const finSummary = getFinanceOverview(db, owner);
    expect(finSummary.todayInMinor).toBe(0);
    expect(finSummary.todayPaymentsCount).toBe(0);

    // 5. Now record a real member payment (400 EGP)
    const member = await createMember(db, owner, {
      fullName: "أحمد علي",
      phone: "01012345678",
    });
    const plan = await createPlan(db, owner, {
      name: "باقة شهرية",
      durationDays: 30,
      price: 400,
    });
    const sub = await createSubscription(db, owner, {
      memberId: member.id,
      planId: plan.id,
    });
    await recordPayment(db, owner, {
      memberId: member.id,
      subscriptionId: sub.id,
      baseAmountMinor: 40_000,
      paidAmountMinor: 40_000,
      methodCode: "cash",
    });

    // Drawer total should now be 500 + 1000 + 400 = 1,900 EGP
    const updatedTotals = getOpenSessionTotals(db, owner, "gym");
    expect(updatedTotals?.expectedMinor).toBe(190_000);

    // Dashboard revenue should be EXACTLY 400 EGP (excluding the 1,000 EGP float)
    const updatedOverview = getDashboardOverview(db, owner, "today");
    expect(updatedOverview.finance?.revenue.current).toBe(40_000);
    expect(updatedOverview.finance?.net.current).toBe(40_000);

    // Finance summary todayInMinor should also be EXACTLY 400 EGP
    const updatedFinSummary = getFinanceOverview(db, owner);
    expect(updatedFinSummary.todayInMinor).toBe(40_000);
    expect(updatedFinSummary.todayPaymentsCount).toBe(1);
  });

  it("recordCheckIn handles null, undefined, empty and invalid barcode inputs safely without 500", async () => {
    // Calling with null barcode
    const resNull = await recordCheckIn(db, owner, { barcode: null as any });
    expect(resNull.kind).toBe("denied");
    expect(resNull.reason).toBe("CARD_UNKNOWN");

    // Calling with undefined barcode
    const resUndef = await recordCheckIn(db, owner, { barcode: undefined as any });
    expect(resUndef.kind).toBe("denied");
    expect(resUndef.reason).toBe("CARD_UNKNOWN");

    // Calling with empty string
    const resEmpty = await recordCheckIn(db, owner, { barcode: "   " });
    expect(resEmpty.kind).toBe("denied");
    expect(resEmpty.reason).toBe("CARD_UNKNOWN");

    // Calling with non-string type
    const resNumber = await recordCheckIn(db, owner, { barcode: 12345 as any });
    expect(resNumber.kind).toBe("denied");
    expect(resNumber.reason).toBe("CARD_UNKNOWN");
  });

  it("recordCheckOut handles null, undefined and empty memberId safely without throwing", async () => {
    const resNull = await recordCheckOut(db, owner, null as any);
    expect(resNull.kind).toBe("denied");
    expect(resNull.reason).toBe("NOT_IN_OR_DONE");

    const resEmpty = await recordCheckOut(db, owner, "   ");
    expect(resEmpty.kind).toBe("denied");
    expect(resEmpty.reason).toBe("NOT_IN_OR_DONE");
  });

  it("createExpense rejects missing or invalid categoryId and methodCode cleanly with validation errors", async () => {
    // Missing categoryId (undefined)
    await expect(
      createExpense(db, owner, {
        categoryId: undefined as any,
        amountMinor: 10_000,
        methodCode: "cash",
        description: "مصروف اختباري",
      }),
    ).rejects.toThrow("errors.finance.categoryNotFound");

    // Empty categoryId
    await expect(
      createExpense(db, owner, {
        categoryId: "   ",
        amountMinor: 10_000,
        methodCode: "cash",
        description: "مصروف اختباري",
      }),
    ).rejects.toThrow("errors.finance.categoryNotFound");

    // Missing methodCode (undefined)
    await expect(
      createExpense(db, owner, {
        categoryId: "cat-utilities",
        amountMinor: 10_000,
        methodCode: undefined as any,
        description: "مصروف اختباري",
      }),
    ).rejects.toThrow("errors.finance.methodNotFound");
  });

  it("getDashboardOverview and getDashboardSeries handle undefined or invalid rangeKey gracefully", () => {
    // Called with undefined rangeKey
    const overviewUndef = getDashboardOverview(db, owner, undefined as any);
    expect(overviewUndef).toBeDefined();
    expect(overviewUndef.range.fromKey).toBeDefined();

    // Called with invalid string
    const overviewInvalid = getDashboardOverview(db, owner, "unknown_range" as any);
    expect(overviewInvalid).toBeDefined();
    expect(overviewInvalid.range.fromKey).toBeDefined();

    // getDashboardSeries called with undefined
    const seriesUndef = getDashboardSeries(db, owner, undefined as any);
    expect(seriesUndef).toBeDefined();
    expect(seriesUndef.series).toBeDefined();
  });
});
