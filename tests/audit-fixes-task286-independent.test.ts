import { beforeEach, describe, expect, it } from "vitest";
import { createTestDb } from "./helpers/test-db";
import { buildActor, setup, login } from "@/core/services/auth.service";
import { createMember } from "@/core/services/members.service";
import { recordPayment, backfillMissingReceiptNos } from "@/core/services/payments.service";
import { createPlan } from "@/core/services/plans.service";
import { createSubscription } from "@/core/services/subscriptions.service";
import { createQuickSession } from "@/core/services/quick-session.service";
import { assertDepartmentAccess, departmentScopeCondition } from "@/core/services/department";
import { listUsers, createUser } from "@/core/services/users.service";
import { openCashSession, depositToDrawer } from "@/core/services/cash-session.service";
import { repayStoreDebt, createProduct, createSale } from "@/core/services/store.service";
import { getSessionCookieName } from "../server/sessions";
import { todayKey, nowStamp } from "@/core/dates";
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

describe("audit-fixes-task286-independent: verification of findings BUG-100..BUG-117", () => {
  it("BUG-101: recordPayment automatically allocates sequential receipt_no and backfill works", async () => {
    const member = await createMember(db, owner, {
      fullName: "عضو اختبار الإيصالات",
      department: "general",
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

    // 1. Record payment - receipt_no MUST be populated
    const payment = await recordPayment(db, owner, {
      memberId: member.id,
      subscriptionId: sub.id,
      baseAmountMinor: 40_000,
      paidAmountMinor: 40_000,
      methodCode: "cash",
    });

    expect(payment.receiptNo).toBeTruthy();
    expect(payment.receiptNo).toContain("RCP");

    // Check DB row directly
    const row = db.first<{ receipt_no: string }>("SELECT receipt_no FROM payments WHERE id = ?", [payment.id]);
    expect(row?.receipt_no).toBe(payment.receiptNo);

    // 2. Test backfill on legacy payments where receipt_no IS NULL
    const legacyPaymentId = crypto.randomUUID();
    const stamp = nowStamp();
    db.run(
      `INSERT INTO payments (id, member_id, subscription_id, base_amount_minor, discount_kind, discount_input, discount_amount_minor, net_amount_minor, paid_amount_minor, refunded_amount_minor, remaining_amount_minor, method_code, status, receipt_no, paid_at, created_by, created_at, updated_at, branch_id)
       VALUES (?, ?, ?, 20000, 'none', 0, 0, 20000, 20000, 0, 0, 'cash', 'paid', NULL, ?, ?, ?, ?, 'main')`,
      [legacyPaymentId, member.id, sub.id, stamp, owner.userId, stamp, stamp],
    );

    const countBefore = db.count("SELECT COUNT(*) FROM payments WHERE receipt_no IS NULL");
    expect(countBefore).toBe(1);

    const backfilled = backfillMissingReceiptNos(db);
    expect(backfilled).toBe(1);

    const legacyRow = db.first<{ receipt_no: string }>("SELECT receipt_no FROM payments WHERE id = ?", [legacyPaymentId]);
    expect(legacyRow?.receipt_no).toBeTruthy();
    expect(legacyRow?.receipt_no).toContain("RCP");
  });

  it("BUG-109: getSessionCookieName isolates cookie name by port", () => {
    expect(getSessionCookieName()).toBe("gymsystem_session");
    expect(getSessionCookieName(8890)).toBe("gymsystem_session");
    expect(getSessionCookieName("8890")).toBe("gymsystem_session");
    expect(getSessionCookieName(8895)).toBe("gymsystem_session_8895");
    expect(getSessionCookieName("8896")).toBe("gymsystem_session_8896");
  });

  it("BUG-104 & BUG-105: quick session rejects partial payment and records physical drawer timestamp", () => {
    // 1. Partial payment must be rejected
    expect(() =>
      createQuickSession(db, owner, {
        clientType: "guest",
        guestName: "زائر تجريبي",
        guestPhone: "01011112222",
        sessionName: "تذكرة يومية",
        priceMinor: 5000,
        paidAmountMinor: 2000, // Partial!
        methodCode: "cash",
      }),
    ).toThrow("errors.quickSession.paidInvalid");

    // 2. Full payment accepted
    const pastDate = "2026-01-15";
    const session = createQuickSession(db, owner, {
      clientType: "guest",
      guestName: "زائر مدفوع كامل",
      guestPhone: "01033334444",
      sessionName: "تذكرة يومية كاملة",
      priceMinor: 5000,
      paidAmountMinor: 5000,
      methodCode: "cash",
      sessionDate: pastDate,
    });

    expect(session.id).toBeDefined();

    // Check financial_ledger occurred_at
    const ledger = db.first<{ occurred_at: string }>(
      "SELECT occurred_at FROM financial_ledger WHERE ref_table = 'quick_sessions' AND ref_id = ?",
      [session.id],
    );
    expect(ledger).toBeDefined();
    // Ledger occurred_at MUST NOT be backdated to pastDate (2026-01-15), it must be current timestamp
    expect(ledger!.occurred_at.startsWith(todayKey())).toBe(true);

    // 3. Complimentary (0 payment) accepted
    const freeSession = createQuickSession(db, owner, {
      clientType: "guest",
      guestName: "زائر مجاني",
      guestPhone: "01055556666",
      sessionName: "تذكرة دعوة مجانية",
      priceMinor: 5000,
      paidAmountMinor: 0,
      methodCode: "cash",
    });
    expect(freeSession.id).toBeDefined();
  });

  it("BUG-108: department isolation strictly prevents cross-section access (men-scoped staff cannot touch women)", async () => {
    // Create a staff user scoped to 'men'
    const menRecepUser = await createUser(db, owner, {
      username: "recep_men",
      password: "Password@123",
      fullName: "موظف قسم رجال",
      roleId: "reception",
      department: "men",
    });
    const menRecepActor = buildActor(menRecepUser);

    // Create a female member in 'women' department
    const femaleMember = await createMember(db, owner, {
      fullName: "سارة أحمد",
      department: "women",
    });

    // Men-scoped staff CANNOT access women member
    expect(() => assertDepartmentAccess(menRecepActor, femaleMember.department)).toThrow(
      expect.objectContaining({
        code: "FORBIDDEN",
        messageKey: "errors.departmentAccessDenied",
        params: { memberDept: "women", userDept: "men" },
      }),
    );

    // But owner CAN access
    expect(() => assertDepartmentAccess(owner, femaleMember.department)).not.toThrow();

    // And men-scoped staff CAN access 'men' members
    const maleMember = await createMember(db, owner, {
      fullName: "محمد علي",
      department: "men",
    });
    expect(() => assertDepartmentAccess(menRecepActor, maleMember.department)).not.toThrow();

    // departmentScopeCondition for men-scoped staff scopes to men and general
    const scope = departmentScopeCondition(menRecepActor, "m");
    expect(scope.sql).toContain("m.department IN (?, 'general')");
  });

  it("BUG-107: listUsers masks phone and email for non-owner staff without users.view", async () => {
    const recepUser = await createUser(db, owner, {
      username: "cash_clerk",
      password: "Password@123",
      fullName: "موظف خزينة",
      roleId: "reception",
      email: "clerk@example.com",
      phone: "01099998888",
    });
    const clerkActor = buildActor(recepUser);

    // List users as clerk (has cash.open from reception role, but NOT users.view)
    const usersForClerk = listUsers(db, clerkActor);
    const ownerEntry = usersForClerk.find((u) => u.username === "owner");
    expect(ownerEntry).toBeDefined();
    expect(ownerEntry?.email).toBeNull();
    expect(ownerEntry?.phone).toBeNull();

    // List users as owner (has all permissions)
    const usersForOwner = listUsers(db, owner);
    const clerkEntry = usersForOwner.find((u) => u.username === "cash_clerk");
    expect(clerkEntry).toBeDefined();
    expect(clerkEntry?.email).toBe("clerk@example.com");
    expect(clerkEntry?.phone).toBe("01099998888");
  });

  it("BUG-111: failed login for non-existent user records AUTH_LOGIN_FAILED audit record", async () => {
    await expect(login(db, { username: "ghost_user_xyz", password: "AnyPassword1!" })).rejects.toMatchObject({
      code: "UNAUTHORIZED",
      messageKey: "errors.invalidCredentials",
    });

    const audit = db.first<{ action: string; metadata: string }>(
      "SELECT action, metadata FROM audit_logs WHERE action = 'AUTH_LOGIN_FAILED' ORDER BY id DESC LIMIT 1",
    );
    expect(audit).toBeDefined();
    expect(audit?.action).toBe("AUTH_LOGIN_FAILED");
    expect(audit?.metadata).toContain("user_not_found");
    expect(audit?.metadata).toContain("ghost_user_xyz");
  });

  it("BUG-114: depositToDrawer records DRAWER_DEPOSIT audit action instead of CASH_DISCREPANCY", async () => {
    await openCashSession(db, owner, {
      box: "gym",
      openingBalanceMinor: 0,
    });

    await depositToDrawer(db, owner, {
      box: "gym",
      amountMinor: 50_000,
      note: "إيداع عهدة افتتاحية",
    });

    const audit = db.first<{ action: string; metadata: string }>(
      "SELECT action, metadata FROM audit_logs WHERE action = 'DRAWER_DEPOSIT' ORDER BY id DESC LIMIT 1",
    );
    expect(audit).toBeDefined();
    expect(audit?.action).toBe("DRAWER_DEPOSIT");
    expect(audit?.metadata).toContain("isDrawerDeposit");
  });

  it("BUG-115: repayStoreDebt records financial_ledger with ref_table = 'store_debts' and debt-prefixed ref_id", async () => {
    const member = await createMember(db, owner, {
      fullName: "مشتري بالآجل",
      department: "general",
    });

    const product = await createProduct(db, owner, {
      name: "واي بروتين",
      sku: "PROT-01",
      costMinor: 10_000,
      priceMinor: 15_000,
      stockQty: 10,
    });

    // Credit sale
    const sale = await createSale(db, owner, {
      memberId: member.id,
      items: [{ productId: product.id, qty: 1 }],
      paidMinor: 0,
      isCredit: true,
      methodCode: "cash",
    });

    const debt = db.first<{ id: string }>("SELECT id FROM store_debts WHERE sale_id = ?", [sale.id]);
    expect(debt).toBeDefined();

    // Repay debt
    const repayment = await repayStoreDebt(db, owner, {
      debtId: debt!.id,
      amountMinor: 5_000,
      methodCode: "cash",
    });

    expect(repayment.paidMinor).toBe(5_000);

    // Verify financial_ledger ref_table is store_debts and ref_id starts with debtId
    const ledger = db.first<{ ref_table: string; ref_id: string; amount_minor: number }>(
      "SELECT ref_table, ref_id, amount_minor FROM financial_ledger WHERE member_id = ? AND ref_table = 'store_debts' ORDER BY id DESC LIMIT 1",
      [member.id],
    );
    expect(ledger).toBeDefined();
    expect(ledger?.ref_table).toBe("store_debts");
    expect(ledger?.ref_id).toContain(debt!.id);
    expect(ledger?.amount_minor).toBe(5_000);
  });
});
