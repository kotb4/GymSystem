import { addDaysKey, isValidDateKey, nowStamp, secondsBetweenStamps, todayKey } from "@/core/dates";
import { errNotFound, errValidation } from "@/core/errors";
import { requirePermission, type ServiceActor } from "@/core/permissions";
import type { Db, Row } from "@/db/engine";
import { assignDocNo } from "./document-numbers.service";
import { recordAudit } from "./audit.service";
import { getCardByBarcode } from "./cards.service";
import { getOccupancyDurationMinutes, isAutoCheckoutOverdueEnabled, readSetting, SETTING_KEYS } from "./settings.service";
import { getMemberRowById } from "./members.service";
import { activeTrialForMember } from "./trials.service";
import { applyEarnRule, loyaltyUsableCreditMinor } from "./loyalty.service";
import {
  assertDepartmentAccess,
  departmentScopeCondition,
  memberDepartmentById,
} from "./department";

import { getLocalBranchId } from "@/core/branch";

/**
 * Internal sentinel used to abort a check-in write transaction when the
 * duplicate-scan window (checked inside the transaction) is hit. Throwing it
 * rolls the transaction back; the outer handler converts it into the
 * "duplicate" CheckInResult instead of a client-facing error.
 */
const CHECKIN_DUPLICATE_SENTINEL = Object.freeze({ __checkinDuplicate: true });

export type CheckInDenialReason =
  | "CARD_UNKNOWN"
  | "CARD_NOT_LINKED"
  | "CARD_LOST"
  | "CARD_BLOCKED"
  | "MEMBER_INACTIVE"
  | "MEMBER_DELETED"
  | "NO_ACTIVE_SUBSCRIPTION"
  | "NO_SESSIONS_LEFT"
  | "DAY_NOT_ALLOWED"
  | "BRANCH_NOT_ALLOWED"
  | "FROZEN";

export type CheckInResult =
  | {
      kind: "success";
      attendanceId: string;
      memberId?: string;
      memberName: string;
      memberCode: string;
      photoFileId: string | null;
      planName: string | null;
      subscriptionEndsAt: string;
      sessionsRemaining?: number | null;
      /** Money still owed (subscription balance + open store debts). */
      outstandingMinor: number;
    }
  | {
      kind: "denied";
      reason: CheckInDenialReason;
      barcode: string;
      memberId?: string;
      memberName?: string;
      memberCode?: string;
      photoFileId?: string | null;
      notes?: string | null;
    }
  | {
      kind: "duplicate";
      secondsAgo: number;
      memberId?: string;
      memberName: string;
      memberCode: string;
      photoFileId?: string | null;
      notes?: string | null;
    };

export interface AttendanceRow extends Row {
  id: string;
  member_id: string;
  card_id: string | null;
  subscription_id: string | null;
  checkin_at: string;
  created_by: string | null;
  device_identifier: string | null;
  notes: string | null;
}

export interface RecentCheckIn {
  id: string;
  memberId: string;
  memberName: string;
  memberCode: string;
  checkinAt: string;
  deviceIdentifier: string | null;
}

const DEFAULT_DUPLICATE_WINDOW_SECONDS = 45;

export function duplicateWindowSeconds(db: Db): number {
  const raw = readSetting(db, SETTING_KEYS.duplicateWindowSeconds);
  const parsed = raw == null ? NaN : Number(raw);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : DEFAULT_DUPLICATE_WINDOW_SECONDS;
}

interface ActiveSubRow extends Row {
  id: string;
  end_date: string;
  plan_name: string | null;
  plan_kind: string | null;
  sessions_total: number | null;
  sessions_used: number;
  allowed_days: string | null;
}

/**
 * Finds the subscription that authorizes attendance today.
 * time/open plans authorize by date window; session plans additionally
 * require remaining sessions (enforced in the service layer, not just UI).
 * Exported so the reception eligibility lookup reuses the same rule.
 */
export function findActiveSubscription(db: Db, memberId: string, today: string): ActiveSubRow | null {
  const rows = db.all<ActiveSubRow>(
    "SELECT s.id, s.end_date, p.name AS plan_name, p.kind AS plan_kind, s.sessions_total, s.sessions_used, p.allowed_days\nFROM member_subscriptions s\nJOIN membership_plans p ON p.id = s.plan_id\nWHERE s.member_id = ? AND s.status = 'active' AND s.start_date <= ? AND s.end_date >= ?\nORDER BY (CASE WHEN p.kind = 'sessions' THEN 0 ELSE 1 END), s.end_date DESC",
    [memberId, today, today],
  );
  for (const row of rows) {
    if ((row.plan_kind ?? "time") === "sessions") {
      if (row.sessions_total == null) return row;
      const remaining = Number(row.sessions_total) - Number(row.sessions_used ?? 0);
      if (remaining > 0) return row;
      continue;
    }
    return row;
  }
  // a session subscription fully consumed still counts as an existing but
  // exhausted subscription so the UI can show NO_SESSIONS_LEFT
  return (
    db.first<ActiveSubRow>(
      "SELECT s.id, s.end_date, p.name AS plan_name, p.kind AS plan_kind, s.sessions_total, s.sessions_used, p.allowed_days\nFROM member_subscriptions s\nJOIN membership_plans p ON p.id = s.plan_id\nWHERE s.member_id = ? AND s.status = 'active' AND s.start_date <= ? AND s.end_date >= ?\nORDER BY (CASE WHEN p.kind = 'sessions' THEN 0 ELSE 1 END), s.end_date DESC LIMIT 1",
      [memberId, today, today],
    ) ?? null
  );
}

export function consumeSession(db: Db, subscriptionId: string): void {
  const updated = db.run(
    "UPDATE member_subscriptions SET sessions_used = sessions_used + 1, updated_at = ? WHERE id = ? AND sessions_total IS NOT NULL AND sessions_used < sessions_total",
    [nowStamp(), subscriptionId],
  );
  if (Number(updated.changes) !== 1) {
    throw Object.assign(new Error("session consumption race"), { code: "CONFLICT" });
  }
}

export async function recordCheckIn(
  db: Db,
  actor: ServiceActor,
  input: { barcode: string; deviceIdentifier?: string },
): Promise<CheckInResult> {
  requirePermission(actor, "checkin.create");
  const rawBarcode = typeof input?.barcode === "string" ? input.barcode.trim().toUpperCase() : "";
  if (rawBarcode === "") return { kind: "denied", reason: "CARD_UNKNOWN", barcode: "" };
  const barcode = rawBarcode;

  const card = getCardByBarcode(db, barcode);
  if (!card) return { kind: "denied", reason: "CARD_UNKNOWN", barcode };
  if (card.status === "lost") return { kind: "denied", reason: "CARD_LOST", barcode };
  if (card.status === "blocked") return { kind: "denied", reason: "CARD_BLOCKED", barcode };
  if (!card.member_id) return { kind: "denied", reason: "CARD_NOT_LINKED", barcode };

  const member = getMemberRowById(db, card.member_id);
  if (!member) return { kind: "denied", reason: "CARD_NOT_LINKED", barcode };
  assertDepartmentAccess(actor, member.department);
  if (member.deleted_at) {
    return {
      kind: "denied",
      reason: "MEMBER_DELETED",
      barcode,
      memberName: member.full_name,
    };
  }
  if (member.status !== "active") {
    return {
      kind: "denied",
      reason: "MEMBER_INACTIVE",
      barcode,
      memberName: member.full_name,
    };
  }

  // Branch restriction check: If member is restricted to home branch only, check current branch
  if (Number(member.home_branch_only ?? 0) === 1 && member.branch_id) {
    const currentBranchId = getLocalBranchId(db);
    if (member.branch_id !== currentBranchId) {
      return {
        kind: "denied",
        reason: "BRANCH_NOT_ALLOWED",
        barcode,
        memberId: member.id,
        memberName: member.full_name,
        memberCode: member.member_code,
        photoFileId: member.photo_file_id,
        notes: `Member branch is ${member.branch_id}, current branch is ${currentBranchId}`,
      };
    }
  }

  const today = todayKey();

  // If no active subscription, check if there is a suspended (frozen) one in-date-window.
  // Note: automatic silent unfreezing is disabled so the receptionist can inspect or confirm.
  let subscription = findActiveSubscription(db, member.id, today);
  if (!subscription) {
    const frozenSub = db.first<{ id: string; end_date: string; frozen_at: string | null }>(
      "SELECT id, end_date, frozen_at FROM member_subscriptions WHERE member_id = ? AND status = 'suspended' AND frozen_at IS NOT NULL AND start_date <= ? AND end_date >= ? LIMIT 1",
      [member.id, today, today],
    );
    if (frozenSub) {
      return {
        kind: "denied",
        reason: "FROZEN",
        barcode,
        memberId: member.id,
        memberName: member.full_name,
        memberCode: member.member_code,
        photoFileId: member.photo_file_id,
      };
    }
  }

  if (!subscription) {
    // No paid subscription: a live trial window is a targeted check-in
    // authority (business rule: trial users may attend during the trial).
    const trial = activeTrialForMember(db, member.id, today);
    if (trial) {
      const windowSeconds = duplicateWindowSeconds(db);
      let duplicateTrialResult: CheckInResult | null = null;
      const attendanceId = crypto.randomUUID();
      let txStamp = nowStamp();
      try {
        db.transaction(() => {
          txStamp = nowStamp();
          const lastVisit = db.first<AttendanceRow>(
            "SELECT * FROM attendance WHERE deleted_at IS NULL AND member_id = ? ORDER BY checkin_at DESC LIMIT 1",
            [member.id],
          );
          if (lastVisit) {
            const secondsAgo = secondsBetweenStamps(txStamp, lastVisit.checkin_at);
            if (secondsAgo < windowSeconds || lastVisit.checkin_at === txStamp) {
              duplicateTrialResult = {
                kind: "duplicate",
                secondsAgo: Math.max(0, secondsAgo),
                memberId: member.id,
                memberName: member.full_name,
                memberCode: member.member_code,
                photoFileId: member.photo_file_id,
              };
              throw CHECKIN_DUPLICATE_SENTINEL;
            }
          }
          db.run(
            "UPDATE attendance SET checkout_at = ? WHERE member_id = ? AND checkout_at IS NULL AND deleted_at IS NULL",
            [txStamp, member.id],
          );
          db.run(
            "INSERT INTO attendance (id, member_id, card_id, subscription_id, checkin_at, created_by, device_identifier, notes)\nVALUES (?, ?, ?, NULL, ?, ?, ?, ?)",
            [
              attendanceId,
              member.id,
              card.id,
              txStamp,
              actor.userId,
              input.deviceIdentifier ?? null,
              `trial:${trial.id}`,
            ],
          );
          recordAudit(db, actor, "CHECKIN_RECORDED", "attendance", attendanceId, {
            memberCode: member.member_code,
            barcode,
            trialId: trial.id,
          });
          applyEarnRule(db, actor, member.id, "checkin", "attendance", attendanceId, { reason: "checkin:trial" });
        });
      } catch (error) {
        if (error === CHECKIN_DUPLICATE_SENTINEL) {
          // rollback already happened; swallow and report as a duplicate scan
        } else {
          throw error;
        }
      }
      if (duplicateTrialResult) return duplicateTrialResult;
      return {
        kind: "success",
        attendanceId,
        memberId: member.id,
        memberName: member.full_name,
        memberCode: member.member_code,
        photoFileId: member.photo_file_id,
        planName: `trial:${trial.trialType}`,
        subscriptionEndsAt: trial.endDate,
        sessionsRemaining: null,
        outstandingMinor: memberOutstandingMinor(db, member.id),
      };
    }
    return {
      kind: "denied",
      reason: "NO_ACTIVE_SUBSCRIPTION",
      barcode,
      memberId: member.id,
      memberName: member.full_name,
      memberCode: member.member_code,
      photoFileId: member.photo_file_id,
    };
  }

  if (subscription.allowed_days) {
    try {
      const allowed = JSON.parse(subscription.allowed_days) as (number | string)[];
      const currentDay = new Date(today + "T00:00:00").getDay();
      if (
        Array.isArray(allowed) &&
        allowed.length > 0 &&
        !allowed.includes(currentDay) &&
        !allowed.includes(String(currentDay))
      ) {
        return {
          kind: "denied",
          reason: "DAY_NOT_ALLOWED",
          barcode,
          memberId: member.id,
          memberName: member.full_name,
          memberCode: member.member_code,
          photoFileId: member.photo_file_id,
        };
      }
    } catch {
      // ignore
    }
  }

  const planKind = (subscription.plan_kind ?? "time") as "time" | "sessions" | "open";
  const sessionsTotal =
    subscription.sessions_total == null ? null : Number(subscription.sessions_total);
  const sessionsRemaining =
    sessionsTotal == null ? null : Math.max(0, sessionsTotal - Number(subscription.sessions_used ?? 0));
  if (planKind === "sessions" && sessionsTotal != null && (sessionsRemaining ?? 0) <= 0) {
    return {
      kind: "denied",
      reason: "NO_SESSIONS_LEFT",
      barcode,
      memberId: member.id,
      memberName: member.full_name,
      memberCode: member.member_code,
      photoFileId: member.photo_file_id,
    };
  }

  const windowSeconds = duplicateWindowSeconds(db);

  // The duplicate-window check (read last visit + compare) is performed INSIDE
  // the write transaction (BEGIN IMMEDIATE) so two very quick scans for the same
  // member serialize and can't both pass before either insert commits â€” a
  // double-scan must not consume two session credits or record two identical
  // check-ins.
  let duplicateResult: CheckInResult | null = null;
  const attendanceId = crypto.randomUUID();
  let currentTxStamp = nowStamp();

  try {
    db.transaction(() => {
      currentTxStamp = nowStamp();
      const lastVisit = db.first<AttendanceRow>(
        "SELECT * FROM attendance WHERE deleted_at IS NULL AND member_id = ? ORDER BY checkin_at DESC LIMIT 1",
        [member.id],
      );
      if (lastVisit) {
        const secondsAgo = secondsBetweenStamps(currentTxStamp, lastVisit.checkin_at);
        if (secondsAgo < windowSeconds || lastVisit.checkin_at === currentTxStamp) {
          duplicateResult = {
            kind: "duplicate",
            secondsAgo: Math.max(0, secondsAgo),
            memberId: member.id,
            memberName: member.full_name,
            memberCode: member.member_code,
            photoFileId: member.photo_file_id,
          };
          throw CHECKIN_DUPLICATE_SENTINEL;
        }
      }

      db.run(
        "UPDATE attendance SET checkout_at = ? WHERE member_id = ? AND checkout_at IS NULL AND deleted_at IS NULL",
        [currentTxStamp, member.id],
      );
      db.run(
        "INSERT INTO attendance (id, member_id, card_id, subscription_id, checkin_at, created_by, device_identifier, notes)\nVALUES (?, ?, ?, ?, ?, ?, ?, NULL)",
        [
          attendanceId,
          member.id,
          card.id,
          subscription.id,
          currentTxStamp,
          actor.userId,
          input.deviceIdentifier ?? null,
        ],
      );
      assignDocNo(db, "attendance", attendanceId, currentTxStamp, actor);
      if (planKind === "sessions" && sessionsTotal != null) consumeSession(db, subscription.id);
      recordAudit(db, actor, "CHECKIN_RECORDED", "attendance", attendanceId, {
        memberCode: member.member_code,
        barcode,
      });
      applyEarnRule(db, actor, member.id, "checkin", "attendance", attendanceId, { reason: "checkin" });
    });
  } catch (error) {
    if (error === CHECKIN_DUPLICATE_SENTINEL) {
      // rollback already happened; swallow and report as a duplicate scan
    } else {
      throw error;
    }
  }

  if (duplicateResult) return duplicateResult;

  return {
    kind: "success",
    attendanceId,
    memberId: member.id,
    memberName: member.full_name,
    memberCode: member.member_code,
    photoFileId: member.photo_file_id,
    planName: subscription.plan_name,
    subscriptionEndsAt: subscription.end_date,
    sessionsRemaining:
      planKind === "sessions" && sessionsTotal != null ? (sessionsRemaining ?? 0) - 1 : null,
    outstandingMinor: memberOutstandingMinor(db, member.id),
  };
}

/** Money still owed by this member (active-subscription balance + open store debts). */
export function memberOutstandingMinor(db: Db, memberId: string): number {
  const subs = Number(
    db.scalar(
      `WITH paid AS (
        SELECT subscription_id, SUM(paid_amount_minor - COALESCE(refunded_amount_minor, 0)) AS p, SUM(discount_amount_minor) AS d
        FROM payments
        WHERE status IN ('partial', 'paid')
        GROUP BY subscription_id
      )
      SELECT COALESCE(SUM(MAX(CAST(ROUND(s.price * 100) AS INTEGER) - COALESCE(paid.p, 0) - COALESCE(paid.d, 0), 0)), 0)
      FROM member_subscriptions s
      LEFT JOIN paid ON paid.subscription_id = s.id
      WHERE s.member_id = ? AND s.status = 'active'`,
      [memberId],
    ) ?? 0,
  );
  const store = Number(
    db.scalar(
      "SELECT COALESCE(SUM(original_minor - paid_minor), 0) FROM store_debts WHERE member_id = ? AND status = 'open'",
      [memberId],
    ) ?? 0,
  );
  const pt = Number(
    db.scalar(
      "SELECT COALESCE(SUM(remaining_amount_minor), 0) FROM private_trainings WHERE member_id = ? AND status != 'cancelled' AND remaining_amount_minor > 0",
      [memberId],
    ) ?? 0,
  );
  const credit = loyaltyUsableCreditMinor(db, memberId);
  return Math.max(0, subs + store + pt - credit);
}

/** Optional check-out; enabled via attendance_checkout_enabled setting. */
export async function recordCheckOut(
  db: Db,
  actor: ServiceActor,
  memberId: string,
  attendanceId?: string,
): Promise<{ kind: "success"; checkoutAt: string } | { kind: "denied"; reason: "NOT_IN_OR_DONE" }> {
  requirePermission(actor, "checkin.create");
  if (!memberId || typeof memberId !== "string" || !memberId.trim()) {
    return { kind: "denied", reason: "NOT_IN_OR_DONE" };
  }
  let open: { id: string; member_id: string; checkin_at: string } | null = null;
  if (attendanceId) {
    open = db.first<{ id: string; member_id: string; checkin_at: string }>(
      "SELECT id, member_id, checkin_at FROM attendance WHERE deleted_at IS NULL AND id = ? AND checkout_at IS NULL",
      [attendanceId],
    );
  }
  if (!open) {
    const today = todayKey();
    const dayStart = `${today} 00:00:00`;
    const nextDayStart = `${addDaysKey(today, 1)} 00:00:00`;
    open = db.first<{ id: string; member_id: string; checkin_at: string }>(
      "SELECT id, member_id, checkin_at FROM attendance\nWHERE deleted_at IS NULL AND member_id = ? AND checkin_at >= ? AND checkin_at < ? AND checkout_at IS NULL\nORDER BY checkin_at DESC LIMIT 1",
      [memberId, dayStart, nextDayStart],
    );
  }
  if (!open) return { kind: "denied", reason: "NOT_IN_OR_DONE" };
  // Section staff may only check out their own section (owner /
  // members.view_all_departments bypass inside assertDepartmentAccess).
  // Guard on the attendance row's member, not the caller-supplied memberId,
  // so the attendanceId path cannot be used cross-section. Denied (not
  // thrown) to match this function's result contract.
  try {
    assertDepartmentAccess(actor, memberDepartmentById(db, open.member_id));
  } catch (error) {
    if ((error as { code?: string })?.code === "FORBIDDEN") {
      return { kind: "denied", reason: "NOT_IN_OR_DONE" };
    }
    throw error;
  }
  const checkoutAt = nowStamp();
  await db.transaction(async () => {
    db.run("UPDATE attendance SET checkout_at = ? WHERE id = ?", [checkoutAt, open.id]);
    recordAudit(db, actor, "CHECKOUT_RECORDED", "attendance", open.id, {});
  });
  return { kind: "success", checkoutAt };
}

export interface LiveOccupant {
  attendanceId: string;
  memberId: string;
  fullName: string;
  memberCode: string;
  phone: string | null;
  photoFileId: string | null;
  planName: string | null;
  checkinAt: string;
  durationMinutes: number;
  minutesElapsed: number;
  minutesRemaining: number;
  isOverdue: boolean;
  branchId?: string | null;
}

export function sweepOverdueOccupants(db: Db): number {
  if (!isAutoCheckoutOverdueEnabled(db)) return 0;
  const now = new Date();
  const durationMinutes = getOccupancyDurationMinutes(db);
  const nowIso = nowStamp();

  const openRows = db.all<{ id: string; checkin_at: string }>(
    "SELECT id, checkin_at FROM attendance WHERE deleted_at IS NULL AND checkout_at IS NULL"
  );
  let swept = 0;
  for (const row of openRows) {
    const checkinDate = new Date(row.checkin_at.replace(" ", "T"));
    const elapsedMs = now.getTime() - checkinDate.getTime();
    if (elapsedMs >= durationMinutes * 60 * 1000) {
      db.run("UPDATE attendance SET checkout_at = ? WHERE id = ? AND checkout_at IS NULL", [
        nowIso,
        row.id,
      ]);
      swept++;
    }
  }
  return swept;
}

export function listLiveOccupants(
  db: Db,
  actor: ServiceActor,
  branchId?: string,
): { occupants: LiveOccupant[]; totalNow: number; durationMinutes: number } {
  requirePermission(actor, "checkin.view_history");
  if (isAutoCheckoutOverdueEnabled(db)) {
    sweepOverdueOccupants(db);
  }
  const targetBranch = branchId && branchId !== "all" ? branchId : undefined;
  const branchClause = targetBranch ? " AND COALESCE(a.branch_id, 'main') = ?" : "";
  const branchParams = targetBranch ? [targetBranch] : [];
  const deptScope = departmentScopeCondition(actor, "m");

  const now = new Date();
  const durationMinutes = getOccupancyDurationMinutes(db);
  const pad = (n: number) => String(n).padStart(2, "0");
  const today = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;

  const rows = db.all<{
    attendance_id: string;
    member_id: string;
    full_name: string;
    member_code: string;
    phone: string | null;
    photo_file_id: string | null;
    plan_name: string | null;
    checkin_at: string;
    branch_id: string | null;
  }>(
    `SELECT 
       a.id AS attendance_id,
       a.member_id,
       m.full_name,
       m.member_code,
       m.phone,
       m.photo_file_id,
       COALESCE(p.name, a.notes, 'Ø­ØµØ© ÙŠÙˆÙ…ÙŠØ©') AS plan_name,
       a.checkin_at,
       a.branch_id
     FROM attendance a
     JOIN members m ON m.id = a.member_id
     LEFT JOIN member_subscriptions s ON s.id = a.subscription_id
     LEFT JOIN membership_plans p ON p.id = s.plan_id
     WHERE a.deleted_at IS NULL
       AND substr(a.checkin_at, 1, 10) = ?
       AND a.checkout_at IS NULL${branchClause}${deptScope.sql}
     ORDER BY a.checkin_at DESC`,
    [today, ...branchParams, ...deptScope.params],
  );

  // Deduplicate occupants so one member cannot appear twice simultaneously.
  // Auto-close any dangling duplicate older attendance rows in background.
  const seenMemberIds = new Set<string>();
  const uniqueRows: typeof rows = [];
  for (const r of rows) {
    if (seenMemberIds.has(r.member_id)) {
      db.run("UPDATE attendance SET checkout_at = ? WHERE id = ? AND checkout_at IS NULL", [
        nowStamp(),
        r.attendance_id,
      ]);
      continue;
    }
    seenMemberIds.add(r.member_id);
    uniqueRows.push(r);
  }

  const occupants: LiveOccupant[] = uniqueRows.map((r) => {
    const checkinDate = new Date(r.checkin_at.replace(" ", "T"));
    const elapsedMs = Math.max(0, now.getTime() - checkinDate.getTime());
    const minutesElapsed = Math.floor(elapsedMs / (60 * 1000));
    const minutesRemaining = Math.max(0, durationMinutes - minutesElapsed);
    const isOverdue = minutesElapsed >= durationMinutes;

    return {
      attendanceId: r.attendance_id,
      memberId: r.member_id,
      fullName: r.full_name,
      memberCode: r.member_code,
      phone: r.phone,
      photoFileId: r.photo_file_id,
      planName: r.plan_name,
      checkinAt: r.checkin_at,
      durationMinutes,
      minutesElapsed,
      minutesRemaining,
      isOverdue,
      branchId: r.branch_id,
    };
  });

  return {
    occupants,
    totalNow: occupants.length,
    durationMinutes,
  };
}

interface RecentCheckInRow extends AttendanceRow {
  full_name: string;
  member_code: string;
}

function toRecent(row: RecentCheckInRow): RecentCheckIn {
  return {
    id: row.id,
    memberId: row.member_id,
    memberName: row.full_name,
    memberCode: row.member_code,
    checkinAt: row.checkin_at,
    deviceIdentifier: row.device_identifier,
  };
}

export function listRecentCheckIns(
  db: Db,
  actor: ServiceActor,
  limit = 8,
): RecentCheckIn[] {
  requirePermission(actor, "checkin.view_history");
  const deptScope = departmentScopeCondition(actor, "m");
  return db
    .all<RecentCheckInRow>(
      `SELECT a.*, m.full_name, m.member_code\nFROM attendance a JOIN members m ON m.id = a.member_id\nWHERE a.deleted_at IS NULL${deptScope.sql}\nORDER BY a.checkin_at DESC LIMIT ?`,
      [...deptScope.params, limit],
    )
    .map(toRecent);
}

export function countCheckInsOnDate(db: Db, dateKey: string): number {
  if (typeof dateKey !== "string" || !isValidDateKey(dateKey)) {
    throw errValidation("errors.invalidDate");
  }
  return db.count(
    "SELECT COUNT(*) FROM attendance WHERE deleted_at IS NULL AND checkin_at >= ? AND checkin_at < ?",
    [`${dateKey} 00:00:00`, `${addDaysKey(dateKey, 1)} 00:00:00`],
  );
}

export function listAttendanceForMember(
  db: Db,
  actor: ServiceActor,
  memberId: string,
  limit = 30,
): AttendanceRow[] {
  requirePermission(actor, "checkin.view_history");
  assertDepartmentAccess(actor, memberDepartmentById(db, memberId));
  return db.all<AttendanceRow>(
    "SELECT * FROM attendance WHERE deleted_at IS NULL AND member_id = ? ORDER BY checkin_at DESC LIMIT ?",
    [memberId, limit],
  );
}

export function deleteAttendance(
  db: Db,
  actor: ServiceActor,
  attendanceId: string,
): void {
  requirePermission(actor, "checkin.delete");
  const row = db.first<AttendanceRow>(
    "SELECT * FROM attendance WHERE id = ?",
    [attendanceId],
  );
  if (!row) throw errNotFound("errors.attendanceNotFound");
  assertDepartmentAccess(actor, memberDepartmentById(db, row.member_id));
  db.transaction(() => {
    // Idempotent: only the first delete (deleted_at NULL -> stamp) refunds
    // the session; a repeated delete must not refund it again.
    const updated = db.run(
      "UPDATE attendance SET deleted_at = ? WHERE id = ? AND deleted_at IS NULL",
      [nowStamp(), attendanceId],
    );
    if (Number(updated.changes) !== 1) return;
    if (row.subscription_id) {
      db.run(
        "UPDATE member_subscriptions SET sessions_used = MAX(0, sessions_used - 1), updated_at = ? WHERE id = ? AND sessions_total IS NOT NULL",
        [nowStamp(), row.subscription_id],
      );
    }
    recordAudit(db, actor, "ATTENDANCE_DELETED", "attendance", attendanceId, {
      memberId: row.member_id,
      checkinAt: row.checkin_at,
    });
  });
}

export function restoreAttendance(
  db: Db,
  actor: ServiceActor,
  attendanceId: string,
): void {
  requirePermission(actor, "checkin.delete");
  const row = db.first<AttendanceRow>(
    "SELECT * FROM attendance WHERE id = ?",
    [attendanceId],
  );
  if (!row) throw errNotFound("errors.attendanceNotFound");
  assertDepartmentAccess(actor, memberDepartmentById(db, row.member_id));
  db.transaction(() => {
    // Idempotent: only restoring an actually-deleted row re-consumes the
    // session; restoring a live (or already-restored) row is a no-op.
    const updated = db.run(
      "UPDATE attendance SET deleted_at = NULL WHERE id = ? AND deleted_at IS NOT NULL",
      [attendanceId],
    );
    if (Number(updated.changes) !== 1) return;
    if (row.subscription_id) {
      db.run(
        "UPDATE member_subscriptions SET sessions_used = sessions_used + 1, updated_at = ? WHERE id = ? AND sessions_total IS NOT NULL",
        [nowStamp(), row.subscription_id],
      );
    }
    recordAudit(db, actor, "ATTENDANCE_RESTORED", "attendance", attendanceId, {
      memberId: row.member_id,
      checkinAt: row.checkin_at,
    });
  });
}

export interface AttendanceDayPoint {
  date: string;
  count: number;
}

interface DayCountRow extends Row {
  day: string;
  total: number;
}

export function attendanceSeries(db: Db, days: number): AttendanceDayPoint[] {
  const today = todayKey();
  const startDate = addDaysKey(today, -(days - 1));
  const counts = new Map<string, number>();
  const rows = db.all<DayCountRow>(
    "SELECT substr(checkin_at, 1, 10) AS day, COUNT(*) AS total\nFROM attendance WHERE deleted_at IS NULL AND substr(checkin_at, 1, 10) >= ? AND substr(checkin_at, 1, 10) <= ?\nGROUP BY day",
    [startDate, today],
  );
  for (const row of rows) counts.set(row.day, Number(row.total));

  const points: AttendanceDayPoint[] = [];
  for (let offset = days - 1; offset >= 0; offset -= 1) {
    const date = addDaysKey(today, -offset);
    points.push({ date, count: counts.get(date) ?? 0 });
  }
  return points;
}
