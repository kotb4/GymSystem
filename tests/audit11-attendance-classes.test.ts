import { beforeEach, describe, expect, it } from "vitest";
import { buildActor, setup } from "@/core/services/auth.service";
import { createMember } from "@/core/services/members.service";
import { createPlan } from "@/core/services/plans.service";
import { createSubscription } from "@/core/services/subscriptions.service";
import { deleteAttendance, restoreAttendance } from "@/core/services/attendance.service";
import {
  bookMember,
  createClass,
  createClassSession,
  recordDirectClassAttendance,
  saveSessionAttendanceRoster,
  setBookingStatus,
} from "@/core/services/classes.service";
import { addDaysKey, todayKey } from "@/core/dates";
import type { Db } from "@/db/engine";
import { createTestDb } from "./helpers/test-db";

// Audit item 11:
//  A) deleting/restoring the same attendance twice must not move the
//     sessions_used counter more than once (idempotency).
//  B) class attendance must only consume from a subscription that is
//     in its date window on the session date (not expired / not yet
//     started / frozen), and must not be accepted with no such
//     subscription when the class consumes sessions.

let db: Db;
let owner: ReturnType<typeof buildActor>;
let seq = 0;

beforeEach(async () => {
  db = createTestDb();
  const ownerUser = await setup(db, {
    gymName: "Audit11 Gym",
    ownerFullName: "المالك",
    username: "owner",
    password: "owner-pass-123",
  });
  owner = buildActor(ownerUser);
});

async function makeMember() {
  seq += 1;
  return createMember(db, owner, {
    fullName: `عضو تدقيق ${seq}`,
    phone: `010${String(10000000 + seq)}`,
  });
}

async function sessionsPlan(sessionsCount = 5) {
  seq += 1;
  return createPlan(db, owner, {
    name: `باقة حصص ${seq}`,
    durationDays: 30,
    price: 200,
    kind: "sessions",
    sessionsCount,
  });
}

function usedOf(subscriptionId: string): number {
  const row = db.first<{ sessions_used: number }>(
    "SELECT sessions_used FROM member_subscriptions WHERE id = ?",
    [subscriptionId],
  )!;
  return Number(row.sessions_used);
}

function setUsed(subscriptionId: string, used: number) {
  db.run("UPDATE member_subscriptions SET sessions_used = ? WHERE id = ?", [used, subscriptionId]);
}

function insertAttendance(memberId: string, subscriptionId: string): string {
  const id = crypto.randomUUID();
  db.run(
    "INSERT INTO attendance (id, member_id, subscription_id, checkin_at) VALUES (?, ?, ?, ?)",
    [id, memberId, subscriptionId, `${todayKey()} 10:00:00`],
  );
  return id;
}

async function consumingClassSession(sessionDate = todayKey()) {
  seq += 1;
  const cls = await createClass(db, owner, {
    name: `كلاس مستهلك ${seq}`,
    capacity: 10,
    consumesSession: true,
  });
  const session = await createClassSession(db, owner, cls.id, {
    sessionDate,
    startTime: "18:00",
  });
  return { cls, session };
}

describe("audit11 A: delete/restore attendance idempotency", () => {
  it("deleting the same attendance twice refunds the session only once", async () => {
    const member = await makeMember();
    const plan = await sessionsPlan(10);
    const sub = await createSubscription(db, owner, { memberId: member.id, planId: plan.id });
    // 3 sessions already consumed by 3 check-ins; we delete one of them.
    setUsed(sub.id, 3);
    const attendanceId = insertAttendance(member.id, sub.id);

    deleteAttendance(db, owner, attendanceId);
    expect(usedOf(sub.id)).toBe(2);

    // Duplicate delete (double click / retried RPC) must be a no-op,
    // not refund a second session the member actually used.
    deleteAttendance(db, owner, attendanceId);
    expect(usedOf(sub.id)).toBe(2);
    deleteAttendance(db, owner, attendanceId);
    expect(usedOf(sub.id)).toBe(2);

    const audits = db.count(
      "SELECT COUNT(*) FROM audit_logs WHERE action = 'ATTENDANCE_DELETED' AND entity_id = ?",
      [attendanceId],
    );
    expect(audits).toBe(1);
  });

  it("restoring a non-deleted attendance, or restoring twice, consumes only once", async () => {
    const member = await makeMember();
    const plan = await sessionsPlan(10);
    const sub = await createSubscription(db, owner, { memberId: member.id, planId: plan.id });
    setUsed(sub.id, 1);
    const attendanceId = insertAttendance(member.id, sub.id);

    // Restore without a prior delete: nothing to restore, no extra charge.
    restoreAttendance(db, owner, attendanceId);
    expect(usedOf(sub.id)).toBe(1);

    deleteAttendance(db, owner, attendanceId);
    expect(usedOf(sub.id)).toBe(0);

    restoreAttendance(db, owner, attendanceId);
    expect(usedOf(sub.id)).toBe(1);

    // Duplicate restore must not eat another session.
    restoreAttendance(db, owner, attendanceId);
    expect(usedOf(sub.id)).toBe(1);

    const audits = db.count(
      "SELECT COUNT(*) FROM audit_logs WHERE action = 'ATTENDANCE_RESTORED' AND entity_id = ?",
      [attendanceId],
    );
    expect(audits).toBe(1);
  });
});

describe("audit11 B: class consumption only from an in-window subscription", () => {
  it("rejects class attendance when the only sessions subscription already expired", async () => {
    const member = await makeMember();
    const plan = await sessionsPlan(5);
    // Started 60 days ago on a 30-day plan: end_date is in the past,
    // while status stays 'active' (expiry is derived from dates).
    const sub = await createSubscription(db, owner, {
      memberId: member.id,
      planId: plan.id,
      startDate: addDaysKey(todayKey(), -60),
    });
    const { session } = await consumingClassSession();
    const booking = await bookMember(db, owner, { sessionId: session.id, memberId: member.id });

    await expect(setBookingStatus(db, owner, booking.id, "attended")).rejects.toThrow();
    expect(usedOf(sub.id)).toBe(0);
    const row = db.first<{ status: string; consumed_subscription_id: string | null }>(
      "SELECT status, consumed_subscription_id FROM class_bookings WHERE id = ?",
      [booking.id],
    )!;
    expect(row.status).toBe("booked");
    expect(row.consumed_subscription_id).toBeNull();
  });

  it("consumes from the valid subscription, not the expired one with fewer sessions left", async () => {
    const member = await makeMember();
    const expiredPlan = await sessionsPlan(5);
    const expired = await createSubscription(db, owner, {
      memberId: member.id,
      planId: expiredPlan.id,
      startDate: addDaysKey(todayKey(), -60),
    });
    setUsed(expired.id, 4); // 1 left: the old ordering preferred it
    const validPlan = await sessionsPlan(5);
    const valid = await createSubscription(db, owner, {
      memberId: member.id,
      planId: validPlan.id,
      startDate: todayKey(),
    });

    const { session } = await consumingClassSession();
    const booking = await bookMember(db, owner, { sessionId: session.id, memberId: member.id });
    const attended = await setBookingStatus(db, owner, booking.id, "attended");

    expect(attended.status).toBe("attended");
    expect(attended.consumedSubscriptionId).toBe(valid.id);
    expect(usedOf(valid.id)).toBe(1);
    expect(usedOf(expired.id)).toBe(4);
  });

  it("rejects class attendance from a frozen or not-yet-started subscription", async () => {
    const frozenMember = await makeMember();
    const frozenPlan = await sessionsPlan(5);
    const frozen = await createSubscription(db, owner, {
      memberId: frozenMember.id,
      planId: frozenPlan.id,
      startDate: todayKey(),
    });
    db.run(
      "UPDATE member_subscriptions SET status = 'suspended', frozen_at = ? WHERE id = ?",
      [`${todayKey()} 09:00:00`, frozen.id],
    );

    const futureMember = await makeMember();
    const futurePlan = await sessionsPlan(5);
    const future = await createSubscription(db, owner, {
      memberId: futureMember.id,
      planId: futurePlan.id,
      startDate: addDaysKey(todayKey(), 10),
    });

    const { session } = await consumingClassSession();
    const b1 = await bookMember(db, owner, { sessionId: session.id, memberId: frozenMember.id });
    const b2 = await bookMember(db, owner, { sessionId: session.id, memberId: futureMember.id });

    await expect(setBookingStatus(db, owner, b1.id, "attended")).rejects.toThrow();
    await expect(setBookingStatus(db, owner, b2.id, "attended")).rejects.toThrow();
    expect(usedOf(frozen.id)).toBe(0);
    expect(usedOf(future.id)).toBe(0);
  });

  it("roster save rejects attended with no valid subscription and rolls back the whole roster", async () => {
    const validMember = await makeMember();
    const plan = await sessionsPlan(5);
    const valid = await createSubscription(db, owner, {
      memberId: validMember.id,
      planId: plan.id,
      startDate: todayKey(),
    });
    const noSubMember = await makeMember();

    const { session } = await consumingClassSession();
    const b1 = await bookMember(db, owner, { sessionId: session.id, memberId: validMember.id });
    const b2 = await bookMember(db, owner, { sessionId: session.id, memberId: noSubMember.id });

    await expect(
      saveSessionAttendanceRoster(db, owner, session.id, [
        { bookingId: b1.id, status: "attended" },
        { bookingId: b2.id, status: "attended" },
      ]),
    ).rejects.toThrow();

    // Nothing half-saved: the valid member was not charged either.
    expect(usedOf(valid.id)).toBe(0);
    const rows = db.all<{ status: string }>(
      "SELECT status FROM class_bookings WHERE session_id = ? ORDER BY booked_at",
      [session.id],
    );
    expect(rows.map((r) => r.status)).toEqual(["booked", "booked"]);
  });

  it("direct class attendance rejects an explicitly passed expired subscription", async () => {
    const member = await makeMember();
    const plan = await sessionsPlan(5);
    const expired = await createSubscription(db, owner, {
      memberId: member.id,
      planId: plan.id,
      startDate: addDaysKey(todayKey(), -60),
    });

    await expect(
      recordDirectClassAttendance(db, owner, { memberId: member.id, subscriptionId: expired.id }),
    ).rejects.toThrow();
    expect(usedOf(expired.id)).toBe(0);
    expect(
      db.count("SELECT COUNT(*) FROM attendance WHERE member_id = ?", [member.id]),
    ).toBe(0);
  });
});
