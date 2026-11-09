import { describe, expect, it, beforeEach } from "vitest";
import { createTestDb } from "./helpers/test-db";
import { buildActor, setup } from "@/core/services/auth.service";
import type { Db } from "@/db/engine";
import type { ServiceActor } from "@/core/permissions";
import { createMember, trashMember, purgeMember } from "@/core/services/members.service";
import { createPlan } from "@/core/services/plans.service";
import { createSubscription, purgeSubscription } from "@/core/services/subscriptions.service";
import { recordPayment } from "@/core/services/payments.service";
import { createEmployee, recordSalary, paySalary, purgeEmployee } from "@/core/services/employees.service";
import { openCashSession, closeCashSession, deleteCashSession } from "@/core/services/cash-session.service";
import {
  createClass,
  createClassSession,
  bookMember,
  setBookingStatus,
  deleteClassSession,
} from "@/core/services/classes.service";
import { isReadOnlyAllowed } from "../server/rpc/registry";
import {
  upsertEarnRule,
  upsertRedemption,
  earnPoints,
  redeemReward,
} from "@/core/services/loyalty.service";
import { createProductCategory, createProduct, createSale } from "@/core/services/store.service";
import { createPortalToken, verifyPortalToken, getMemberPortalProfile } from "@/core/services/member-portal.service";
import { findCloudflaredBin, isCloudflaredInstalled } from "../server/tunnel";
import { todayKey, addDaysKey } from "@/core/dates";

describe("Comprehensive Audit Remediation Verification Suite", () => {
  let db: Db;
  let ownerActor: ServiceActor;

  beforeEach(async () => {
    db = createTestDb();
    const ownerUser = await setup(db, {
      gymName: "Yassen Mohamed Kotb | 01288536381",
      ownerFullName: "المالك",
      username: "owner",
      password: "Owner@2026",
    });
    ownerActor = buildActor(ownerUser);
  });

  describe("1. Financial Ledger Immutability (BUG-01 / PROP-01)", () => {
    it("anonymizes financial ledger on member purge instead of deleting", async () => {
      const m = await createMember(db, ownerActor, { fullName: "عضو للأرشفة المحاسبية" });
      const plan = await createPlan(db, ownerActor, {
        name: "خطة التدقيق",
        durationDays: 30,
        price: 500,
      });
      const sub = await createSubscription(db, ownerActor, {
        memberId: m.id,
        planId: plan.id,
        startDate: todayKey(),
      });
      const pay = await recordPayment(db, ownerActor, {
        memberId: m.id,
        subscriptionId: sub.id,
        amountMinor: 50000,
        methodCode: "cash",
      });

      const ledgerCountBefore = db.count(
        "SELECT COUNT(*) AS c FROM financial_ledger WHERE member_id = ?",
        [m.id],
      );
      expect(ledgerCountBefore).toBeGreaterThanOrEqual(1);

      await trashMember(db, ownerActor, m.id, "اختبار");
      await purgeMember(db, ownerActor, m.id);

      // Member row is purged
      expect(db.count("SELECT COUNT(*) AS c FROM members WHERE id = ?", [m.id])).toBe(0);

      // Ledger row is preserved with member_id anonymized (NULL)
      const memberLedgerCount = db.count(
        "SELECT COUNT(*) AS c FROM financial_ledger WHERE member_id = ?",
        [m.id],
      );
      expect(memberLedgerCount).toBe(0);

      const anonymizedCount = db.count(
        "SELECT COUNT(*) AS c FROM financial_ledger WHERE ref_table = 'payments' AND ref_id = ? AND member_id IS NULL",
        [pay.id],
      );
      expect(anonymizedCount).toBe(1);
    });

    it("retains financial ledger audit rows on employee salary purge", async () => {
      const emp = await createEmployee(db, ownerActor, {
        fullName: "موظف تدقيق المرتبات",
        salaryType: "monthly",
        salaryBaseMinor: 300000,
      });
      const salary = await recordSalary(db, ownerActor, {
        employeeId: emp.id,
        periodMonth: "2026-08",
        methodCode: "cash",
      });

      await paySalary(db, ownerActor, salary.id);

      const ledgerBefore = db.count(
        "SELECT COUNT(*) AS c FROM financial_ledger WHERE ref_table = 'salaries' AND ref_id = ?",
        [salary.id],
      );
      expect(ledgerBefore).toBe(1);

      await purgeEmployee(db, ownerActor, emp.id);

      // Employee is deleted
      expect(db.count("SELECT COUNT(*) AS c FROM employees WHERE id = ?", [emp.id])).toBe(0);

      // Financial ledger salary row is retained
      const ledgerAfter = db.count(
        "SELECT COUNT(*) AS c FROM financial_ledger WHERE ref_table = 'salaries' AND ref_id = ?",
        [salary.id],
      );
      expect(ledgerAfter).toBe(1);
    });

    it("retains financial ledger audit rows on subscription purge", async () => {
      const m = await createMember(db, ownerActor, { fullName: "عضو فحص الاشتراك" });
      const plan = await createPlan(db, ownerActor, {
        name: "باقة سنوية",
        durationDays: 365,
        price: 2000,
      });
      const sub = await createSubscription(db, ownerActor, {
        memberId: m.id,
        planId: plan.id,
        startDate: todayKey(),
      });
      const pay = await recordPayment(db, ownerActor, {
        memberId: m.id,
        subscriptionId: sub.id,
        amountMinor: 200000,
        methodCode: "cash",
      });

      await purgeSubscription(db, ownerActor, sub.id);

      expect(db.count("SELECT COUNT(*) AS c FROM member_subscriptions WHERE id = ?", [sub.id])).toBe(0);
      const ledgerRetained = db.count(
        "SELECT COUNT(*) AS c FROM financial_ledger WHERE ref_table = 'payments' AND ref_id = ?",
        [pay.id],
      );
      expect(ledgerRetained).toBe(1);
    });
  });

  describe("2. Enforce Open Status on Cash Session Deletion (BUG-02 / PROP-02)", () => {
    it("forbids deleting closed sessions and permits deleting open sessions", async () => {
      const session = await openCashSession(db, ownerActor, { openingBalanceMinor: 10000 });
      await closeCashSession(db, ownerActor, session.id, 10000, "إغلاق سليم");

      // Attempting to delete closed session must throw VALIDATION
      expect(() => deleteCashSession(db, ownerActor, session.id)).toThrow(
        expect.objectContaining({ code: "VALIDATION", message: "errors.finance.cannotDeleteClosedSession" }),
      );

      // Deleting open session is allowed
      const openSession = await openCashSession(db, ownerActor, { openingBalanceMinor: 5000 });
      expect(() => deleteCashSession(db, ownerActor, openSession.id)).not.toThrow();
    });
  });

  describe("3. Classes Consumed Sessions Restoral (BUG-04 / PROP-04)", () => {
    it("restores consumed session when attendance changes from attended to no_show", async () => {
      const m = await createMember(db, ownerActor, { fullName: "متدرب الحصص" });
      const plan = await createPlan(db, ownerActor, {
        name: "باقة 10 حصص",
        durationDays: 60,
        price: 1000,
        kind: "sessions",
        sessionsCount: 10,
      });
      const sub = await createSubscription(db, ownerActor, {
        memberId: m.id,
        planId: plan.id,
        startDate: todayKey(),
      });

      const cls = await createClass(db, ownerActor, {
        name: "حصة ملاكمة",
        capacity: 20,
        consumesSession: true,
        planId: plan.id,
      });
      const sess = await createClassSession(db, ownerActor, cls.id, {
        sessionDate: todayKey(),
        startTime: "18:00",
        capacity: 10,
      });

      const booking = await bookMember(db, ownerActor, {
        sessionId: sess.id,
        memberId: m.id,
      });

      // Mark attended -> consumes 1 session
      await setBookingStatus(db, ownerActor, booking.id, "attended");
      let subRow = db.first<{ sessions_used: number }>(
        "SELECT sessions_used FROM member_subscriptions WHERE id = ?",
        [sub.id],
      );
      expect(subRow?.sessions_used).toBe(1);

      // Change status to no_show -> restores session!
      await setBookingStatus(db, ownerActor, booking.id, "no_show");
      subRow = db.first<{ sessions_used: number }>(
        "SELECT sessions_used FROM member_subscriptions WHERE id = ?",
        [sub.id],
      );
      expect(subRow?.sessions_used).toBe(0);

      // Change status back to attended -> re-consumes session!
      await setBookingStatus(db, ownerActor, booking.id, "attended");
      subRow = db.first<{ sessions_used: number }>(
        "SELECT sessions_used FROM member_subscriptions WHERE id = ?",
        [sub.id],
      );
      expect(subRow?.sessions_used).toBe(1);
    });

    it("restores consumed session when class session is deleted", async () => {
      const m = await createMember(db, ownerActor, { fullName: "متدرب الحصص 2" });
      const plan = await createPlan(db, ownerActor, {
        name: "باقة 5 حصص",
        durationDays: 30,
        price: 500,
        kind: "sessions",
        sessionsCount: 5,
      });
      const sub = await createSubscription(db, ownerActor, {
        memberId: m.id,
        planId: plan.id,
        startDate: todayKey(),
      });
      const cls = await createClass(db, ownerActor, {
        name: "حصة كيك بوكس",
        capacity: 20,
        consumesSession: true,
        planId: plan.id,
      });
      const sess = await createClassSession(db, ownerActor, cls.id, {
        sessionDate: todayKey(),
        startTime: "19:00",
        capacity: 10,
      });

      const booking = await bookMember(db, ownerActor, {
        sessionId: sess.id,
        memberId: m.id,
      });
      await setBookingStatus(db, ownerActor, booking.id, "attended");

      let subRow = db.first<{ sessions_used: number }>(
        "SELECT sessions_used FROM member_subscriptions WHERE id = ?",
        [sub.id],
      );
      expect(subRow?.sessions_used).toBe(1);

      // Delete the session -> restores sessions_used
      await deleteClassSession(db, ownerActor, sess.id);
      subRow = db.first<{ sessions_used: number }>(
        "SELECT sessions_used FROM member_subscriptions WHERE id = ?",
        [sub.id],
      );
      expect(subRow?.sessions_used).toBe(0);
    });
  });

  describe("4. Read-Only Mode Tightening (BUG-05)", () => {
    it("isReadOnlyAllowed blocks mutating auth and license functions when system_readonly is active", () => {
      // Mutating auth function is blocked
      expect(isReadOnlyAllowed("auth", "changeOwnPassword")).toBe(false);
      expect(isReadOnlyAllowed("auth", "resetPassword")).toBe(false);

      // Pure auth query is allowed
      expect(isReadOnlyAllowed("auth", "needsSetup")).toBe(true);

      // Mutating license functions are blocked
      expect(isReadOnlyAllowed("license", "deactivate")).toBe(false);
      expect(isReadOnlyAllowed("license", "activate")).toBe(false);
      expect(isReadOnlyAllowed("license", "executeDeveloperAction")).toBe(false);

      // License status check is allowed
      expect(isReadOnlyAllowed("license", "status")).toBe(true);

      // Dev control functions allowed
      expect(isReadOnlyAllowed("dev", "setSystemReadOnly")).toBe(true);
      expect(isReadOnlyAllowed("dev", "getSystemInfo")).toBe(true);

      // Pure reads are allowed
      expect(isReadOnlyAllowed("members", "listMembers")).toBe(true);
      expect(isReadOnlyAllowed("attendance", "getTodayAttendance")).toBe(true);
    });
  });

  describe("5. Multi-Subscription Loyalty Redemption (BUG-06)", () => {
    it("handles members with multiple active subscriptions gracefully", async () => {
      const m = await createMember(db, ownerActor, { fullName: "عضو متعدد الاشتراكات" });
      const plan1 = await createPlan(db, ownerActor, {
        name: "اشتراك جيم وقتي",
        durationDays: 30,
        price: 500,
        category: "gym",
      });
      const plan2 = await createPlan(db, ownerActor, {
        name: "اشتراك أكاديمية سباحة",
        durationDays: 60,
        price: 800,
        category: "academy",
      });

      const today = todayKey();
      await createSubscription(db, ownerActor, {
        memberId: m.id,
        planId: plan1.id,
        startDate: today,
        endDate: addDaysKey(today, 30),
      });
      await createSubscription(db, ownerActor, {
        memberId: m.id,
        planId: plan2.id,
        startDate: today,
        endDate: addDaysKey(today, 60),
      });

      // Earn points
      upsertEarnRule(db, ownerActor, {
        action: "checkin",
        points: 100,
        enabled: true,
      });
      earnPoints(db, ownerActor, m.id, "checkin", 100, null, "chk_1", "اختبار");

      const reward = upsertRedemption(db, ownerActor, {
        title: "3 أيام مجانية",
        pointsCost: 50,
        rewardType: "free_days",
        days: 3,
      });

      // Redeeming reward does not throw requiresActiveSubscription
      const result = redeemReward(db, ownerActor, m.id, reward.id);
      expect(result.txId).toBeDefined();
      expect(result.subscriptionId).toBeDefined();
    });
  });

  describe("6. Store N+1 Optimization (BUG-08)", () => {
    it("batches item lookups in createSale without errors", async () => {
      const cat = createProductCategory(db, ownerActor, "مكملات التدقيق");
      const p1 = await createProduct(db, ownerActor, {
        categoryId: cat.id,
        name: "واي بروتين",
        priceMinor: 150000,
        costMinor: 100000,
        stockQty: 20,
      });
      const p2 = await createProduct(db, ownerActor, {
        categoryId: cat.id,
        name: "كرياتين",
        priceMinor: 50000,
        costMinor: 30000,
        stockQty: 30,
      });

      const sale = await createSale(db, ownerActor, {
        methodCode: "cash",
        items: [
          { productId: p1.id, qty: 2 },
          { productId: p2.id, qty: 3 },
        ],
      });

      expect(sale.totalMinor).toBe(150000 * 2 + 50000 * 3);
      expect(sale.items).toHaveLength(2);
    });

    it("rejects sale when cumulative quantity of duplicate items exceeds stock", async () => {
      const cat = createProductCategory(db, ownerActor, "مكملات التدقيق 2");
      const p = await createProduct(db, ownerActor, {
        categoryId: cat.id,
        name: "فيتامين د",
        priceMinor: 20000,
        costMinor: 10000,
        stockQty: 4,
      });

      // Total requested = 3 + 2 = 5 > 4 stock
      await expect(
        createSale(db, ownerActor, {
          methodCode: "cash",
          items: [
            { productId: p.id, qty: 3 },
            { productId: p.id, qty: 2 },
          ],
        }),
      ).rejects.toMatchObject({
        code: "VALIDATION",
        message: "errors.store.insufficientStock",
      });
    });
  });

  describe("7. Portal Token Null Check (BUG-10)", () => {
    it("rejects token for non-existent or hard-purged member with 403", async () => {
      const fakeMemberId = "mem_does_not_exist_999";
      const token = createPortalToken(db, fakeMemberId, "MEM-999");

      // getMemberPortalProfile must reject non-existent member with 403 FORBIDDEN
      expect(() => getMemberPortalProfile(db, { token })).toThrow(
        expect.objectContaining({ code: "FORBIDDEN" }),
      );

      // verifyPortalToken must reject soft-deleted member with 403 FORBIDDEN
      const m = await createMember(db, ownerActor, { fullName: "عضو بوابة تجريبي" });
      const validToken = createPortalToken(db, m.id, m.memberCode);
      expect(verifyPortalToken(db, validToken)).toBeDefined();

      db.run("UPDATE members SET deleted_at = ? WHERE id = ?", [new Date().toISOString(), m.id]);
      expect(() => verifyPortalToken(db, validToken)).toThrow(
        expect.objectContaining({ code: "FORBIDDEN" }),
      );
    });
  });

  describe("8. Tunnel Non-Blocking Resolution (BUG-07)", () => {
    it("caches cloudflared binary resolution", () => {
      const bin1 = findCloudflaredBin();
      const bin2 = findCloudflaredBin();
      expect(bin1).toBe(bin2);
      expect(typeof isCloudflaredInstalled()).toBe("boolean");
    });
  });
});
