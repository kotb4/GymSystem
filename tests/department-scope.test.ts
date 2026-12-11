import { beforeEach, describe, expect, it } from "vitest";
import { buildActor, setup } from "@/core/services/auth.service";
import { createUser } from "@/core/services/users.service";
import { createMember } from "@/core/services/members.service";
import { createPlan } from "@/core/services/plans.service";
import {
  createSubscription,
  listMemberSubscriptions,
  listSubscriptions,
  renewSubscription,
} from "@/core/services/subscriptions.service";
import { recordPayment } from "@/core/services/payments.service";
import { getMemberStoreDebtTotal } from "@/core/services/store.service";
import { listAssessments } from "@/core/services/inbody.service";
import { bookMember } from "@/core/services/classes.service";
import { createTrainingPlan, endTrainingPlan } from "@/core/services/training-plans.service";
import { createTrainer } from "@/core/services/trainers.service";
import { queueCardDelivery } from "@/core/services/card-delivery.service";
import { listMemberCards } from "@/core/services/cards.service";
import type { Db } from "@/db/engine";
import type { ServiceActor } from "@/core/permissions";
import { createTestDb } from "./helpers/test-db";

let db: Db;
let owner: ServiceActor;
let menReception: ServiceActor;

beforeEach(async () => {
  db = createTestDb();
  const ownerUser = await setup(db, {
    gymName: "Yassen Mohamed Kotb | 01288536381",
    ownerFullName: "المالك",
    username: "owner",
    password: "Owner@2026",
  });
  owner = buildActor(ownerUser);
  menReception = buildActor(
    await createUser(db, owner, {
      username: "men-recep",
      password: "Recep@2026",
      fullName: "استقبال رجال",
      roleId: "reception",
      department: "men",
    }),
  );
});

async function member(fullName: string, department: "men" | "women") {
  return createMember(db, owner, {
    fullName,
    department,
    phone: `010${String(Math.floor(Math.random() * 1e8)).padStart(8, "0")}`,
  });
}

async function activeSub(memberId: string, name: string) {
  const plan = await createPlan(db, owner, { name, durationDays: 30, price: 300 });
  return createSubscription(db, owner, { memberId, planId: plan.id });
}

describe("department scoping beyond members service (audit F-04 / ADR-004)", () => {
  it("blocks men-section staff from women-section subscriptions, payments and member reads", async () => {
    const women = await member("عضوة قسم السيدات", "women");
    await activeSub(women.id, "سيدات شهري");
    await recordPayment(db, owner, {
      memberId: women.id,
      baseAmountMinor: 30_000,
      paidAmountMinor: 30_000,
      methodCode: "cash",
    });

    await expect(
      (async () => {
        const { createSubscription: cs } = await import("@/core/services/subscriptions.service");
        const plan = await createPlan(db, owner, { name: "مشترك", durationDays: 7, price: 100 });
        return cs(db, menReception, { memberId: women.id, planId: plan.id });
      })(),
    ).rejects.toMatchObject({
      code: "FORBIDDEN",
      messageKey: "errors.departmentAccessDenied",
      params: { memberDept: "women", userDept: "men" },
    });

    await expect(
      recordPayment(db, menReception, {
        memberId: women.id,
        baseAmountMinor: 10_000,
        paidAmountMinor: 10_000,
        methodCode: "cash",
      }),
    ).rejects.toMatchObject({
      code: "FORBIDDEN",
      messageKey: "errors.departmentAccessDenied",
      params: { memberDept: "women", userDept: "men" },
    });

    expect(() => listMemberSubscriptions(db, menReception, women.id)).toThrow(
      expect.objectContaining({
        code: "FORBIDDEN",
        messageKey: "errors.departmentAccessDenied",
        params: { memberDept: "women", userDept: "men" },
      }),
    );
    expect(() => getMemberStoreDebtTotal(db, menReception, women.id)).toThrow(
      expect.objectContaining({
        code: "FORBIDDEN",
        messageKey: "errors.departmentAccessDenied",
        params: { memberDept: "women", userDept: "men" },
      }),
    );
    expect(() => listAssessments(db, menReception, women.id)).toThrow(
      expect.objectContaining({ code: "FORBIDDEN" }),
    );

    const womensList = listSubscriptions(db, menReception, {});
    expect(womensList.total).toBe(0);
  });

  it("allows the same staff to operate on their own section", async () => {
    const men = await member("عضو قسم الرجال", "men");
    const sub = await activeSub(men.id, "رجال شهري");

    const payment = await recordPayment(db, menReception, {
      memberId: men.id,
      subscriptionId: sub.id,
      baseAmountMinor: 20_000,
      paidAmountMinor: 20_000,
      methodCode: "cash",
    });
    expect(payment.paidAmountMinor).toBe(20_000);
    expect(listMemberSubscriptions(db, menReception, men.id).length).toBeGreaterThan(0);

    await expect(
      renewSubscription(db, menReception, sub.id, {}),
    ).resolves.toBeTruthy();
  });

  it("guards classes bookings, training plans and card delivery per section", async () => {
    const women = await member("عضوة حصص", "women");
    const men = await member("عضو حصص", "men");
    const trainer = await createTrainer(db, owner, {
      fullName: "المدرب العام",
      joinedDate: "2026-01-01",
    });

    const { createClass, createClassSession } = await import("@/core/services/classes.service");
    const cls = await createClass(db, owner, { name: "كروس فيت", capacity: 10 });
    const { todayKey: localToday } = await import("@/core/dates");
    const session = await createClassSession(db, owner, cls.id, { sessionDate: localToday(), startTime: "18:00" });

    await expect(
      bookMember(db, menReception, { sessionId: session.id, memberId: women.id }),
    ).rejects.toMatchObject({ code: "FORBIDDEN" });
    await expect(
      bookMember(db, menReception, { sessionId: session.id, memberId: men.id }),
    ).resolves.toBeTruthy();

    const womenPlan = await createTrainingPlan(db, owner, {
      memberId: women.id,
      trainerId: trainer.id,
      startDate: "2026-08-01",
      endDate: "2026-09-01",
    });
    expect(() => endTrainingPlan(db, menReception, womenPlan.id)).toThrow(
      expect.objectContaining({ code: "FORBIDDEN" }),
    );

    const womenCards = listMemberCards(db, owner, women.id);
    if (womenCards.length === 0) throw new Error("expected a virtual card");
    await expect(
      queueCardDelivery(db, menReception, { cardId: womenCards[0].id }),
    ).rejects.toMatchObject({ code: "FORBIDDEN" });
    await expect(
      queueCardDelivery(db, owner, { cardId: womenCards[0].id }),
    ).resolves.toBeTruthy();
  });

  it("honors an explicit members.view_all_departments grant as a bypass", async () => {
    const { buildActor: ba } = await import("@/core/services/auth.service");
    const managerRow = await createUser(db, owner, {
      username: "scope-manager",
      password: "Manager@2026",
      fullName: "مدير عام",
      roleId: "trainer",
      department: "men",
    });
    db.run(
      "INSERT OR IGNORE INTO role_permissions (role_id, permission_code) VALUES ('trainer', 'members.view_all_departments')",
    );
    db.run(
      "INSERT OR IGNORE INTO role_permissions (role_id, permission_code) VALUES ('trainer', 'subscriptions.view')",
    );
    db.run(
      "INSERT OR IGNORE INTO role_permissions (role_id, permission_code) VALUES ('trainer', 'members.view')",
    );
    const { loadPermissionsCache } = await import("@/core/services/permissions.service");
    loadPermissionsCache(db);
    const manager = ba(managerRow);

    const women = await member("عضوة للتفويض", "women");
    expect(listMemberSubscriptions(db, manager, women.id)).toEqual([]);
  });
});


describe("searchMembersForPicker department isolation (TASK-065 picker dept-audit regression)", () => {
  it("never surfaces a women member to a men-section receptionist picker search (name, phone tail, member code)", async () => {
    const { searchMembersForPicker } = await import("@/core/services/members.service");
    const women = await member("?????? ??????? ????", "women");
    const men = await member("?????? ????", "men");

    const byName = searchMembersForPicker(db, menReception, "??????");
    expect(byName.some((m) => m.id === women.id)).toBe(false);

    const byPhoneTail = searchMembersForPicker(db, menReception, women.phone!.slice(-4));
    expect(byPhoneTail.some((m) => m.id === women.id)).toBe(false);

    const byCode = searchMembersForPicker(db, menReception, women.memberCode);
    expect(byCode.some((m) => m.id === women.id)).toBe(false);

    const ownMen = searchMembersForPicker(db, menReception, "??????");
    expect(ownMen.some((m) => m.id === men.id)).toBe(true);
  });

  it("lets the owner bypass department isolation in the picker (members.view_all_departments / owner bypass)", async () => {
    const { searchMembersForPicker } = await import("@/core/services/members.service");
    const women = await member("?????? ??????? ??????", "women");
    const all = searchMembersForPicker(db, owner, "??????");
    expect(all.some((m) => m.id === women.id)).toBe(true);
  });
});

describe("department scoping: cards / messages / PT / reports", () => {
  async function fixture() {
    // Reception lacks a few of these permissions by default; grant them so
    // the department gate (not the permission gate) is what is exercised.
    for (const perm of [
      "messages.send",
      "reports.view",
      "cards.unassign",
      "cards.block",
      "cards.report_lost",
      "cards.delete",
    ]) {
      db.run(
        "INSERT OR IGNORE INTO role_permissions (role_id, permission_code) VALUES ('reception', ?)",
        [perm],
      );
    }
    const { loadPermissionsCache } = await import("@/core/services/permissions.service");
    loadPermissionsCache(db);

    const womenStaff = buildActor(
      await createUser(db, owner, {
        username: "women-recep",
        password: "Recep@2026",
        fullName: "استقبال سيدات",
        roleId: "reception",
        department: "women",
      }),
    );
    const women = await member("عضوة بطاقات ورسائل", "women");
    const men = await member("عضو بطاقات ورسائل", "men");
    const womenSub = await activeSub(women.id, "سيدات تقارير");
    const menSub = await activeSub(men.id, "رجال تقارير");
    await recordPayment(db, owner, {
      memberId: women.id,
      subscriptionId: womenSub.id,
      baseAmountMinor: 30_000,
      paidAmountMinor: 30_000,
      methodCode: "cash",
    });
    await recordPayment(db, owner, {
      memberId: men.id,
      subscriptionId: menSub.id,
      baseAmountMinor: 20_000,
      paidAmountMinor: 20_000,
      methodCode: "cash",
    });
    return { womenStaff, women, men };
  }

  it("cards: list/stats/member cards and card actions are section-scoped", async () => {
    const { womenStaff, women, men } = await fixture();
    const cards = await import("@/core/services/cards.service");
    const delivery = await import("@/core/services/card-delivery.service");

    const womenCards = cards.listMemberCards(db, owner, women.id);
    expect(womenCards.length).toBeGreaterThan(0);
    expect(() => cards.listMemberCards(db, menReception, women.id)).toThrow(
      expect.objectContaining({ code: "FORBIDDEN" }),
    );
    expect(() => cards.listMemberCards(db, womenStaff, men.id)).toThrow(
      expect.objectContaining({ code: "FORBIDDEN" }),
    );
    expect(cards.listMemberCards(db, menReception, men.id).length).toBeGreaterThan(0);

    const menList = cards.listCards(db, menReception, { search: women.fullName, pageSize: 50 });
    expect(menList.total).toBe(0);
    const ownerList = cards.listCards(db, owner, { search: women.fullName, pageSize: 50 });
    expect(ownerList.total).toBeGreaterThan(0);
    expect(cards.getCardStats(db, menReception).assigned).toBe(
      cards.listMemberCards(db, menReception, men.id).length,
    );
    expect(cards.getCardStats(db, owner).assigned).toBeGreaterThan(
      cards.getCardStats(db, menReception).assigned,
    );

    const womenCardId = womenCards[0].id;
    await expect(cards.unassignCard(db, menReception, womenCardId)).rejects.toMatchObject({
      code: "FORBIDDEN",
    });
    await expect(cards.setCardBlocked(db, menReception, womenCardId, true)).rejects.toMatchObject({
      code: "FORBIDDEN",
    });
    await expect(cards.reportCardLost(db, menReception, womenCardId)).rejects.toMatchObject({
      code: "FORBIDDEN",
    });
    await expect(
      cards.assignCardByBarcode(db, menReception, {
        barcodeValue: "GYM-DEPT-1",
        memberId: women.id,
      }),
    ).rejects.toMatchObject({ code: "FORBIDDEN" });
    await expect(cards.createVirtualCard(db, menReception, women.id)).rejects.toMatchObject({
      code: "FORBIDDEN",
    });

    await delivery.queueCardDelivery(db, owner, { cardId: womenCardId });
    expect(delivery.listCardDeliveries(db, menReception, {})).toHaveLength(0);
    expect(delivery.countPendingCardDeliveries(db, menReception)).toBe(0);
    expect(delivery.countPendingCardDeliveries(db, owner)).toBe(1);
    const flushed = await delivery.sendPendingCardDeliveries(db, menReception, 10);
    expect(flushed).toEqual({ sent: 0, failed: 0, skippedNoPhone: 0, notConfigured: 0 });
    expect(delivery.countPendingCardDeliveries(db, owner)).toBe(1);
  });

  it("messages: conversations, direct messages, history and retry are section-scoped", async () => {
    const { womenStaff, women, men } = await fixture();
    const direct = await import("@/core/services/member-messages.service");
    const messages = await import("@/core/services/messages.service");

    await direct.sendMemberMessage(db, owner, {
      memberId: women.id,
      message: "رسالة سيدات",
      channel: "internal",
    });
    await direct.sendMemberMessage(db, owner, {
      memberId: men.id,
      message: "رسالة رجال",
      channel: "internal",
    });

    const menConversations = direct.listMemberConversations(db, menReception);
    expect(menConversations.some((c) => c.member_id === women.id)).toBe(false);
    expect(menConversations.some((c) => c.member_id === men.id)).toBe(true);
    const womenConversations = direct.listMemberConversations(db, womenStaff);
    expect(womenConversations.some((c) => c.member_id === men.id)).toBe(false);
    expect(direct.listMemberConversations(db, owner).some((c) => c.member_id === women.id)).toBe(true);

    expect(() => direct.getMemberMessages(db, menReception, women.id)).toThrow(
      expect.objectContaining({ code: "FORBIDDEN" }),
    );
    expect(() => direct.getMemberMessages(db, womenStaff, men.id)).toThrow(
      expect.objectContaining({ code: "FORBIDDEN" }),
    );
    await expect(
      direct.sendMemberMessage(db, menReception, {
        memberId: women.id,
        message: "محاولة",
        channel: "internal",
      }),
    ).rejects.toMatchObject({ code: "FORBIDDEN" });
    await expect(
      messages.sendMessage(db, menReception, {
        memberId: women.id,
        segment: "absent",
        body: "محاولة",
      }),
    ).rejects.toMatchObject({ code: "FORBIDDEN" });

    const sent = await messages.sendMessage(db, owner, {
      memberId: women.id,
      segment: "absent",
      body: "تنبيه سيدات",
    });
    const menHistory = messages.listMessageHistory(db, menReception, { limit: 50 });
    expect(menHistory.some((h) => h.member_id === women.id)).toBe(false);
    const ownerHistory = messages.listMessageHistory(db, owner, { limit: 50 });
    expect(ownerHistory.some((h) => h.member_id === women.id)).toBe(true);
    await expect(
      messages.retryMessage(db, menReception, { id: sent.messageId }),
    ).rejects.toMatchObject({ code: "FORBIDDEN" });
  });

  it("private training: create/list/get/session/summary are section-scoped", async () => {
    const { womenStaff, women, men } = await fixture();
    const pt = await import("@/core/services/private-training.service");
    const trainer = await createTrainer(db, owner, {
      fullName: "مدرب PT",
      joinedDate: "2026-01-01",
    });
    const { todayKey, addDaysKey } = await import("@/core/dates");
    const base = {
      trainerId: trainer.id,
      totalSessions: 10,
      methodCode: "cash",
      startDate: todayKey(),
      endDate: addDaysKey(todayKey(), 30),
    };
    const womenPt = pt.createPrivateTraining(db, owner, {
      ...base,
      memberId: women.id,
      priceMinor: 100_000,
      paidAmountMinor: 100_000,
    });
    const menPt = pt.createPrivateTraining(db, owner, {
      ...base,
      memberId: men.id,
      priceMinor: 40_000,
      paidAmountMinor: 40_000,
    });

    expect(pt.listPrivateTrainings(db, menReception).items.map((i) => i.member_id)).toEqual([men.id]);
    expect(pt.listPrivateTrainings(db, womenStaff).items.map((i) => i.member_id)).toEqual([women.id]);
    expect(pt.listPrivateTrainings(db, owner).total).toBe(2);
    expect(() => pt.getPrivateTrainingById(db, menReception, womenPt.id)).toThrow(
      expect.objectContaining({ code: "FORBIDDEN" }),
    );
    expect(() => pt.getPrivateTrainingById(db, womenStaff, menPt.id)).toThrow(
      expect.objectContaining({ code: "FORBIDDEN" }),
    );
    expect(() =>
      pt.recordPTSession(db, menReception, { privateTrainingId: womenPt.id }),
    ).toThrow(expect.objectContaining({ code: "FORBIDDEN" }));
    expect(() =>
      pt.createPrivateTraining(db, menReception, {
        ...base,
        memberId: women.id,
        priceMinor: 10_000,
        paidAmountMinor: 10_000,
      }),
    ).toThrow(expect.objectContaining({ code: "FORBIDDEN" }));
    expect(pt.recordPTSession(db, menReception, { privateTrainingId: menPt.id }).success).toBe(true);
    expect(pt.getPTSummary(db, menReception).totalRevenueMinor).toBe(40_000);
    expect(pt.getPTSummary(db, owner).totalRevenueMinor).toBe(140_000);
  });

  it("reports: financial, attendance and retention reports are section-scoped", async () => {
    const { womenStaff, women, men } = await fixture();
    const { getPeriodReport } = await import("@/core/services/financial-report.service");
    const { getAttendanceAnalytics, getPeakHoursHeatmap } = await import(
      "@/core/services/attendance-analytics.service"
    );
    const { getRetentionInsights } = await import("@/core/services/activity-insights.service");
    const { recordCheckIn } = await import("@/core/services/attendance.service");
    const { todayKey, addDaysKey } = await import("@/core/dates");
    const today = todayKey();
    const from = addDaysKey(today, -1);
    const to = addDaysKey(today, 1);

    const menReport = getPeriodReport(db, menReception, from, to);
    expect(menReport.subscriptionsRevenueMinor).toBe(20_000);
    expect(menReport.detailedPayments.items.map((p) => p.memberName)).toEqual([men.fullName]);
    expect(menReport.receivables.topDebtors.some((d) => d.memberId === women.id)).toBe(false);
    const womenReport = getPeriodReport(db, womenStaff, from, to);
    expect(womenReport.subscriptionsRevenueMinor).toBe(30_000);
    expect(womenReport.detailedPayments.items.map((p) => p.memberName)).toEqual([women.fullName]);
    const ownerReport = getPeriodReport(db, owner, from, to);
    expect(ownerReport.subscriptionsRevenueMinor).toBe(50_000);
    expect(ownerReport.detailedPayments.total).toBe(2);

    const womenCard = listMemberCards(db, owner, women.id)[0];
    const menCard = listMemberCards(db, owner, men.id)[0];
    await recordCheckIn(db, owner, { barcode: womenCard.barcodeValue });
    await recordCheckIn(db, owner, { barcode: menCard.barcodeValue });

    const menAnalytics = getAttendanceAnalytics(db, menReception, { fromKey: from, toKey: to });
    expect(menAnalytics.visits).toBe(1);
    expect(menAnalytics.topMembers.map((m) => m.memberId)).toEqual([men.id]);
    const ownerAnalytics = getAttendanceAnalytics(db, owner, { fromKey: from, toKey: to });
    expect(ownerAnalytics.visits).toBe(2);
    expect(getPeakHoursHeatmap(db, menReception, { fromKey: from, toKey: to }).totalVisits).toBe(1);
    expect(getPeakHoursHeatmap(db, owner, { fromKey: from, toKey: to }).totalVisits).toBe(2);

    const menRetention = getRetentionInsights(db, menReception, { fromKey: from, toKey: to });
    expect(menRetention.byDepartment.some((d) => d.department === "women")).toBe(false);
    expect(menRetention.inactiveMembers.some((m) => m.memberId === women.id)).toBe(false);
  });
});
