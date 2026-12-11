import {
  errAccountLocked,
  errForbidden,
  errUnauthorized,
  errValidation,
} from "@/core/errors";
import { nowStamp, secondsBetweenStamps, stampAfterSeconds } from "@/core/dates";
import { requirePermission, roleHasPermission, type RoleId, type ServiceActor } from "@/core/permissions";
import { recordAudit } from "./audit.service";
import { verifyPassword } from "@/core/auth/password";
import { readSetting, writeSettingInternal } from "./settings.service";
import type { Db } from "@/db/engine";
import crypto from "node:crypto";

export interface ManagerOverrideInput {
  pin?: string;
  username?: string;
  password?: string;
  reason?: string;
  entityType?: string;
  entityId?: string;
}

export interface ManagerOverrideResult {
  success: boolean;
  authorizedBy: string;
  managerId: string;
  roleId: RoleId;
  token: string;
}

export const SETTING_MANAGER_PIN = "manager_override_pin";
const SETTING_PIN_FAILED_ATTEMPTS = "manager_override_pin_failed_attempts";
const SETTING_PIN_LOCKED_UNTIL = "manager_override_pin_locked_until";

/** Same limits as login lockout (auth.service): 5 failures -> 5-minute lock. */
export const MANAGER_OVERRIDE_MAX_ATTEMPTS = 5;
export const MANAGER_OVERRIDE_LOCK_SECONDS = 300;

function pinLockRemainingSeconds(db: Db): number {
  const lockedUntil = readSetting(db, SETTING_PIN_LOCKED_UNTIL);
  if (!lockedUntil) return 0;
  const remaining = secondsBetweenStamps(lockedUntil, nowStamp());
  return remaining > 0 ? remaining : 0;
}

function resetPinFailures(db: Db): void {
  writeSettingInternal(db, SETTING_PIN_FAILED_ATTEMPTS, "0");
  writeSettingInternal(db, SETTING_PIN_LOCKED_UNTIL, "");
}

/** Record a wrong PIN; throws LOCKED once the limit is reached. */
function registerPinFailure(db: Db): void {
  const attempts = Number(readSetting(db, SETTING_PIN_FAILED_ATTEMPTS) ?? 0) + 1;
  writeSettingInternal(db, SETTING_PIN_FAILED_ATTEMPTS, String(attempts));
  if (attempts >= MANAGER_OVERRIDE_MAX_ATTEMPTS) {
    writeSettingInternal(
      db,
      SETTING_PIN_LOCKED_UNTIL,
      stampAfterSeconds(MANAGER_OVERRIDE_LOCK_SECONDS),
    );
    throw errAccountLocked(MANAGER_OVERRIDE_LOCK_SECONDS);
  }
}

function pinMatches(configured: string, supplied: string): boolean {
  const a = Buffer.from(configured.trim(), "utf8");
  const b = Buffer.from(supplied.trim(), "utf8");
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

export async function verifyManagerOverride(
  db: Db,
  actor: ServiceActor,
  input: ManagerOverrideInput,
): Promise<ManagerOverrideResult> {
  let authorizedUser: { id: string; username: string; role_id: RoleId } | null = null;

  // Option 1: Quick PIN verification
  if (input.pin && input.pin.trim()) {
    // A 4-6 digit PIN is trivially guessable without a lockout: any
    // logged-in user could brute-force it through this endpoint.
    const lockRemaining = pinLockRemainingSeconds(db);
    if (lockRemaining > 0) throw errAccountLocked(lockRemaining);
    const configuredPin = readSetting(db, SETTING_MANAGER_PIN);
    if (!configuredPin || !configuredPin.trim()) {
      throw errValidation("errors.managerOverrideInvalidPin");
    }
    if (!pinMatches(configuredPin, input.pin)) {
      registerPinFailure(db);
      throw errValidation("errors.managerOverrideInvalidPin");
    }
    resetPinFailures(db);
    // Find active manager or owner to associate with PIN override
    const managerUser = db.first<{ id: string; username: string; role_id: string }>(
      "SELECT id, username, role_id FROM users WHERE role_id IN ('owner', 'manager') AND is_active = 1 ORDER BY (role_id = 'owner') DESC, created_at ASC LIMIT 1",
    );
    if (!managerUser) {
      throw errForbidden("errors.managerOverrideNotAuthorized");
    }
    authorizedUser = {
      id: managerUser.id,
      username: managerUser.username,
      role_id: managerUser.role_id as RoleId,
    };
  }
  // Option 2: Username + Password verification
  else if (input.username && input.password) {
    const user = db.first<{
      id: string;
      username: string;
      password_hash: string;
      role_id: string;
      is_active: number;
      failed_attempts: number;
      locked_until: string | null;
    }>(
      "SELECT id, username, password_hash, role_id, is_active, failed_attempts, locked_until FROM users WHERE (username = ? COLLATE NOCASE OR user_code = ? COLLATE NOCASE) AND is_active = 1",
      [input.username.trim(), input.username.trim()],
    );
    if (!user) {
      throw errUnauthorized();
    }
    const isManagerOrOwner =
      user.role_id === "owner" ||
      user.role_id === "manager" ||
      roleHasPermission(user.role_id as RoleId, "members.view_all_departments");
    if (!isManagerOrOwner) {
      throw errForbidden("errors.managerOverrideNotAuthorized");
    }
    // Share the login lockout: this path must not be a guessing bypass
    // around users.failed_attempts / locked_until.
    if (user.locked_until) {
      const remaining = secondsBetweenStamps(user.locked_until, nowStamp());
      if (remaining > 0) throw errAccountLocked(remaining);
    }
    const ok = await verifyPassword(input.password, user.password_hash);
    if (!ok) {
      const failedAttempts = Number(user.failed_attempts) + 1;
      const locked = failedAttempts >= MANAGER_OVERRIDE_MAX_ATTEMPTS;
      db.run(
        "UPDATE users SET failed_attempts = ?, locked_until = ?, updated_at = ? WHERE id = ?",
        [
          failedAttempts,
          locked ? stampAfterSeconds(MANAGER_OVERRIDE_LOCK_SECONDS) : null,
          nowStamp(),
          user.id,
        ],
      );
      if (locked) throw errAccountLocked(MANAGER_OVERRIDE_LOCK_SECONDS);
      throw errUnauthorized();
    }
    db.run(
      "UPDATE users SET failed_attempts = 0, locked_until = NULL, updated_at = ? WHERE id = ?",
      [nowStamp(), user.id],
    );
    authorizedUser = {
      id: user.id,
      username: user.username,
      role_id: user.role_id as RoleId,
    };
  } else {
    throw errValidation("errors.invalidCredentials");
  }

  const token = crypto.randomUUID ? crypto.randomUUID() : crypto.randomBytes(16).toString("hex");

  recordAudit(db, actor, "MANAGER_OVERRIDE", input.entityType ?? "system", input.entityId ?? null, {
    authorizedBy: authorizedUser.username,
    managerRole: authorizedUser.role_id,
    reason: input.reason ?? "cross_department",
  });

  return {
    success: true,
    authorizedBy: authorizedUser.username,
    managerId: authorizedUser.id,
    roleId: authorizedUser.role_id,
    token,
  };
}

export function setManagerOverridePin(db: Db, actor: ServiceActor, pin: string): void {
  requirePermission(actor, "settings.edit");
  const trimmed = pin.trim();
  if (trimmed && !/^\d{4,6}$/.test(trimmed)) {
    throw errValidation("errors.managerOverrideInvalidPin");
  }
  writeSettingInternal(db, SETTING_MANAGER_PIN, trimmed);
  // (Re)setting the PIN also clears any active guessing lockout.
  resetPinFailures(db);
  recordAudit(db, actor, "SETTINGS_UPDATED", "setting", SETTING_MANAGER_PIN, {
    value: trimmed ? "***" : "",
  });
}

export function hasManagerOverridePin(db: Db): boolean {
  const pin = readSetting(db, SETTING_MANAGER_PIN);
  return Boolean(pin && pin.trim().length >= 4);
}
