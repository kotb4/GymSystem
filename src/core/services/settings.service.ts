import { errValidation } from "@/core/errors";
import { requirePermission, type ServiceActor } from "@/core/permissions";
import { recordAudit } from "./audit.service";
import type { Db, Row } from "@/db/engine";

export const SETTING_KEYS = {
  gymName: "gym_name",
  receiptTitle: "receipt_title",
  currencySymbol: "currency_symbol",
  duplicateWindowSeconds: "checkin_duplicate_window_seconds",
  demoSeeded: "demo_seeded",
  gymPhone: "gym_phone",
  gymAddress: "gym_address",
  workingHours: "working_hours_text",
  workingDays: "working_days",
  scannerEnabled: "scanner_enabled",
  scannerPrefix: "scanner_prefix",
  scannerSuffix: "scanner_suffix",
  scannerMinLength: "scanner_min_length",
  scannerTimeoutMs: "scanner_timeout_ms",
  notifyExpiryDays: "notify_expiry_days",
  soundEnabled: "sound_enabled",
  dateFormat: "date_format",
  timeFormat: "time_format",
  backupAutoIntervalHours: "backup_auto_interval_hours",
  backupRetentionCount: "backup_retention_count",
  backupAutoEnabled: "backup_auto_enabled",
  backupLocation: "backup_location",
  backupRetentionPolicy: "backup_retention_policy",
  backupEncryptionEnabled: "backup_encryption_enabled",
  backupPasswordSet: "backup_password_set",
  inactiveDays: "inactive_days",
  checkoutEnabled: "attendance_checkout_enabled",
  occupancyDurationMinutes: "attendance_occupancy_duration_minutes",
  autoCheckoutOverdue: "attendance_auto_checkout_overdue",
  freezeExtendsExpiry: "freeze_extends_expiry",
  whatsappEnabled: "whatsapp_enabled",
  whatsappApiUrl: "whatsapp_api_url",
  ownerAlertPhone: "owner_alert_phone",
  allowNegativeStock: "allow_negative_stock",
  messagesAbsentDays: "messages_absent_days",
  messagesBirthdayDays: "messages_birthday_days",
  messagesBirthdayTemplate: "messages_birthday_template",
  messagesAbsentTemplate: "messages_absent_template",
  messagesExpiryDays: "messages_expiry_days",
  messagesExpiryTemplate: "messages_expiry_template",
  messagesWelcomeTemplate: "messages_welcome_template",
  messagesPaymentTemplate: "messages_payment_template",
  messagesPacingMinSeconds: "messages_pacing_min_seconds",
  messagesPacingMaxSeconds: "messages_pacing_max_seconds",
  messagesCooldownDays: "messages_cooldown_days",
  whatsappBotEnabled: "whatsapp_bot_enabled",
  whatsappQuietHoursStart: "whatsapp_quiet_hours_start",
  whatsappQuietHoursEnd: "whatsapp_quiet_hours_end",
  whatsappHourlyLimit: "whatsapp_hourly_limit",
  whatsappDailyLimit: "whatsapp_daily_limit",
  messagesRenewalTodayTemplate: "messages_renewal_today_template",
  messagesRenewalAfterTemplate: "messages_renewal_after_template",
  tunnelUrl: "tunnel_url",
  tunnelToken: "tunnel_token",
  memberPortalSecret: "portal_token_secret",
  systemReadOnly: "system_readonly",
  featurePosEnabled: "feature_pos_enabled",
  featureClassesEnabled: "feature_classes_enabled",
  featureInbodyEnabled: "feature_inbody_enabled",
  featureWhatsappEnabled: "feature_whatsapp_enabled",
  featureMultibranchEnabled: "feature_multibranch_enabled",
  featureAttendanceEnabled: "feature_attendance_enabled",
  featureMembersEnabled: "feature_members_enabled",
  featureSubscriptionsEnabled: "feature_subscriptions_enabled",
  featureCardsEnabled: "feature_cards_enabled",
  featureTreasuryEnabled: "feature_treasury_enabled",
  featureExpensesEnabled: "feature_expenses_enabled",
  featureReportsEnabled: "feature_reports_enabled",
  featureCrmEnabled: "feature_crm_enabled",
  featureLoyaltyEnabled: "feature_loyalty_enabled",
  featureReferralsEnabled: "feature_referrals_enabled",
  featureEmployeesEnabled: "feature_employees_enabled",
  featureHrCheckinEnabled: "feature_hr_checkin_enabled",
  receiptFooterText: "receipt_footer_text",
  receiptTerms: "receipt_terms",
  receiptShowQr: "receipt_show_qr",
  receiptShowTax: "receipt_show_tax",
  receiptTaxPercent: "receipt_tax_percent",
  receiptShowLogo: "receipt_show_logo",
  receiptLogoData: "receipt_logo_data",
  receiptLogoWidth: "receipt_logo_width",
  whatsappBotMenuTemplate: "whatsapp_bot_menu_template",
  whatsappBotOption0Template: "whatsapp_bot_option0_template",
  whatsappBotOption1Template: "whatsapp_bot_option1_template",
  whatsappBotOption2Template: "whatsapp_bot_option2_template",
  whatsappBotOption3Template: "whatsapp_bot_option3_template",
  whatsappBotOption4Template: "whatsapp_bot_option4_template",
  whatsappBotOption5Template: "whatsapp_bot_option5_template",
  whatsappBotCustomOptionsJson: "whatsapp_bot_custom_options_json",
} as const;

export type SettingKey = (string & {}) | (typeof SETTING_KEYS)[keyof typeof SETTING_KEYS];

interface KeySpec {
  validate: (value: string) => string;
  /** Allow an empty value after trim (used by `backup_location`: "" = default). */
  allowEmpty?: boolean;
}

const PRINTABLE_RE = /^[\x20-\x7e]{0,8}$/;
const WORKING_DAYS_RE = /^[0-6](,[0-6])*$/;

function intInRange(value: string, min: number, max: number): number {
  const parsed = Number(value);
  if (!Number.isInteger(parsed) || parsed < min || parsed > max) {
    throw errValidation("errors.settingValueInvalid", { min: String(min), max: String(max) });
  }
  return parsed;
}

const SPECS: Record<string, KeySpec> = {
  [SETTING_KEYS.gymName]: { validate: (v) => v, allowEmpty: true },
  [SETTING_KEYS.receiptTitle]: { validate: (v) => v, allowEmpty: true },
  [SETTING_KEYS.currencySymbol]: { validate: (v) => v || "ج.م", allowEmpty: true },
  [SETTING_KEYS.duplicateWindowSeconds]: {
    validate: (v) => String(intInRange(v, 0, 3600)),
  },
  [SETTING_KEYS.gymPhone]: { validate: (v) => v, allowEmpty: true },
  [SETTING_KEYS.gymAddress]: { validate: (v) => v, allowEmpty: true },
  [SETTING_KEYS.receiptFooterText]: { validate: (v) => v.slice(0, 500), allowEmpty: true },
  [SETTING_KEYS.receiptTerms]: { validate: (v) => v.slice(0, 3000), allowEmpty: true },
  [SETTING_KEYS.receiptShowQr]: {
    validate: (v) => {
      if (v !== "1" && v !== "0") throw errValidation("errors.settingBoolInvalid");
      return v;
    },
  },
  [SETTING_KEYS.receiptShowTax]: {
    validate: (v) => {
      if (v !== "1" && v !== "0") throw errValidation("errors.settingBoolInvalid");
      return v;
    },
  },
  [SETTING_KEYS.receiptTaxPercent]: {
    validate: (v) => String(intInRange(v, 0, 100)),
  },
  [SETTING_KEYS.receiptShowLogo]: {
    validate: (v) => {
      if (v !== "1" && v !== "0") throw errValidation("errors.settingBoolInvalid");
      return v;
    },
  },
  [SETTING_KEYS.receiptLogoData]: { validate: (v) => v, allowEmpty: true },
  [SETTING_KEYS.receiptLogoWidth]: { validate: (v) => String(intInRange(v, 40, 240)), allowEmpty: true },
  [SETTING_KEYS.workingHours]: { validate: (v) => v.slice(0, 120), allowEmpty: true },
  [SETTING_KEYS.workingDays]: {
    validate: (v) => {
      if (!WORKING_DAYS_RE.test(v)) throw errValidation("errors.settingWorkingDaysInvalid");
      return v;
    },
  },
  [SETTING_KEYS.scannerEnabled]: {
    validate: (v) => {
      if (v !== "1" && v !== "0") throw errValidation("errors.settingBoolInvalid");
      return v;
    },
  },
  [SETTING_KEYS.scannerPrefix]: {
    allowEmpty: true,
    validate: (v) => {
      if (!PRINTABLE_RE.test(v)) throw errValidation("errors.settingPrefixInvalid");
      return v;
    },
  },
  [SETTING_KEYS.scannerSuffix]: {
    allowEmpty: true,
    validate: (v) => {
      if (!PRINTABLE_RE.test(v)) throw errValidation("errors.settingSuffixInvalid");
      return v;
    },
  },
  [SETTING_KEYS.scannerMinLength]: { validate: (v) => String(intInRange(v, 1, 64)) },
  [SETTING_KEYS.scannerTimeoutMs]: { validate: (v) => String(intInRange(v, 200, 20000)) },
  [SETTING_KEYS.notifyExpiryDays]: {
    validate: (v) => {
      const parts = v.split(",");
      if (parts.length === 0 || parts.length > 5) throw errValidation("errors.settingExpiryDaysInvalid");
      for (const part of parts) {
        const n = Number(part);
        if (!Number.isInteger(n) || n < 0 || n > 365) {
          throw errValidation("errors.settingExpiryDaysInvalid");
        }
      }
      const unique = [...new Set(parts.map((p) => Number(p)))].sort((a, b) => a - b);
      return unique.join(",");
    },
  },
  [SETTING_KEYS.soundEnabled]: {
    validate: (v) => {
      if (v !== "1" && v !== "0") throw errValidation("errors.settingBoolInvalid");
      return v;
    },
  },
  [SETTING_KEYS.systemReadOnly]: {
    validate: (v) => {
      if (v !== "1" && v !== "0") throw errValidation("errors.settingBoolInvalid");
      return v;
    },
  },
  [SETTING_KEYS.dateFormat]: {
    validate: (v) => {
      if (v !== "dmy" && v !== "mdy" && v !== "ymd") throw errValidation("errors.settingDateFormatInvalid");
      return v;
    },
  },
  [SETTING_KEYS.timeFormat]: {
    validate: (v) => {
      if (v !== "24h" && v !== "12h") throw errValidation("errors.settingTimeFormatInvalid");
      return v;
    },
  },
  [SETTING_KEYS.backupAutoIntervalHours]: { validate: (v) => String(intInRange(v, 0, 720)) },
  [SETTING_KEYS.backupRetentionCount]: { validate: (v) => String(intInRange(v, 1, 50)) },
  [SETTING_KEYS.backupAutoEnabled]: {
    validate: (v) => {
      if (v !== "1" && v !== "0") throw errValidation("errors.settingBoolInvalid");
      return v;
    },
  },
  [SETTING_KEYS.backupLocation]: {
    allowEmpty: true,
    validate: (v) => {
      const trimmed = v.trim();
      if (trimmed === "") return "";
      if (trimmed.length > 500) throw errValidation("errors.backupLocationInvalid");
      if (/[\x00-\x1f]/.test(trimmed)) throw errValidation("errors.backupLocationInvalid");
      if (trimmed.includes("..")) throw errValidation("errors.backupLocationInvalid");
      // Windows absolute: drive letter (`C:\...`/`C:/...`) or UNC (`\\server\...`).
      if (!/^[A-Za-z]:[\\/]/.test(trimmed) && !/^\\\\/.test(trimmed)) {
        throw errValidation("errors.backupLocationInvalid");
      }
      return trimmed;
    },
  },
  [SETTING_KEYS.backupRetentionPolicy]: {
    validate: (v) => {
      let parsed: unknown;
      try {
        parsed = JSON.parse(v);
      } catch {
        throw errValidation("errors.backupRetentionInvalid");
      }
      if (typeof parsed !== "object" || parsed === null) throw errValidation("errors.backupRetentionInvalid");
      const obj = parsed as Record<string, unknown>;
      const result: Record<string, number> = {};
      for (const tier of ["daily", "weekly", "monthly"] as const) {
        const n = Number(obj[tier]);
        if (!Number.isInteger(n) || n < 0 || n > 365) throw errValidation("errors.backupRetentionInvalid");
        result[tier] = n;
      }
      return JSON.stringify(result);
    },
  },
  [SETTING_KEYS.inactiveDays]: { validate: (v) => String(intInRange(v, 1, 365)) },
  [SETTING_KEYS.checkoutEnabled]: {
    validate: (v) => {
      if (v !== "1" && v !== "0") throw errValidation("errors.settingBoolInvalid");
      return v;
    },
  },
  [SETTING_KEYS.occupancyDurationMinutes]: { validate: (v) => String(intInRange(v, 15, 720)) },
  [SETTING_KEYS.autoCheckoutOverdue]: {
    validate: (v) => {
      if (v !== "1" && v !== "0") throw errValidation("errors.settingBoolInvalid");
      return v;
    },
  },
  [SETTING_KEYS.freezeExtendsExpiry]: {
    validate: (v) => {
      if (v !== "1" && v !== "0") throw errValidation("errors.settingBoolInvalid");
      return v;
    },
  },
  [SETTING_KEYS.whatsappEnabled]: {
    validate: (v) => {
      if (v !== "1" && v !== "0") throw errValidation("errors.settingBoolInvalid");
      return v;
    },
  },
  [SETTING_KEYS.whatsappApiUrl]: {
    validate: (v) => {
      if (!/^https?:\/\/.{1,300}$/.test(v)) throw errValidation("errors.settingWhatsappUrlInvalid");
      return v;
    },
  },
  [SETTING_KEYS.ownerAlertPhone]: {
    allowEmpty: true,
    validate: (v) => {
      const trimmed = v.trim();
      if (!trimmed) return "";
      const cleaned = trimmed.replace(/[\s\-()]/g, "");
      if (!/^\+?[0-9]{8,16}$/.test(cleaned)) {
        throw errValidation("errors.phoneInvalid");
      }
      return trimmed;
    },
  },
  [SETTING_KEYS.messagesAbsentDays]: { validate: (v) => String(intInRange(v, 1, 365)) },
  [SETTING_KEYS.messagesBirthdayDays]: { validate: (v) => String(intInRange(v, 1, 365)) },
  [SETTING_KEYS.messagesBirthdayTemplate]: { validate: (v) => String(v).slice(0, 3000) },
  [SETTING_KEYS.messagesAbsentTemplate]: { validate: (v) => String(v).slice(0, 3000) },
  [SETTING_KEYS.messagesExpiryTemplate]: { validate: (v) => String(v).slice(0, 3000) },
  [SETTING_KEYS.messagesExpiryDays]: { validate: (v) => String(intInRange(v, 1, 365)) },
  [SETTING_KEYS.messagesWelcomeTemplate]: { validate: (v) => String(v).slice(0, 3000) },
  [SETTING_KEYS.messagesPaymentTemplate]: { validate: (v) => String(v).slice(0, 3000) },
  [SETTING_KEYS.messagesPacingMinSeconds]: { validate: (v) => String(intInRange(v, 2, 120)) },
  [SETTING_KEYS.messagesPacingMaxSeconds]: { validate: (v) => String(intInRange(v, 3, 300)) },
  [SETTING_KEYS.messagesCooldownDays]: { validate: (v) => String(intInRange(v, 0, 90)) },
  [SETTING_KEYS.whatsappBotEnabled]: {
    validate: (v) => {
      if (v !== "1" && v !== "0") throw errValidation("errors.settingBoolInvalid");
      return v;
    },
  },
  [SETTING_KEYS.whatsappQuietHoursStart]: { validate: (v) => String(intInRange(v, 0, 23)) },
  [SETTING_KEYS.whatsappQuietHoursEnd]: { validate: (v) => String(intInRange(v, 0, 23)) },
  [SETTING_KEYS.whatsappHourlyLimit]: { validate: (v) => String(intInRange(v, 5, 200)) },
  [SETTING_KEYS.whatsappDailyLimit]: { validate: (v) => String(intInRange(v, 10, 1000)) },
  [SETTING_KEYS.messagesRenewalTodayTemplate]: { validate: (v) => String(v).slice(0, 3000), allowEmpty: true },
  [SETTING_KEYS.messagesRenewalAfterTemplate]: { validate: (v) => String(v).slice(0, 3000), allowEmpty: true },
  [SETTING_KEYS.whatsappBotMenuTemplate]: { validate: (v) => String(v).slice(0, 4000), allowEmpty: true },
  [SETTING_KEYS.whatsappBotOption0Template]: { validate: (v) => String(v).slice(0, 4000), allowEmpty: true },
  [SETTING_KEYS.whatsappBotOption1Template]: { validate: (v) => String(v).slice(0, 4000), allowEmpty: true },
  [SETTING_KEYS.whatsappBotOption2Template]: { validate: (v) => String(v).slice(0, 4000), allowEmpty: true },
  [SETTING_KEYS.whatsappBotOption3Template]: { validate: (v) => String(v).slice(0, 4000), allowEmpty: true },
  [SETTING_KEYS.whatsappBotOption4Template]: { validate: (v) => String(v).slice(0, 4000), allowEmpty: true },
  [SETTING_KEYS.whatsappBotOption5Template]: { validate: (v) => String(v).slice(0, 4000), allowEmpty: true },
  [SETTING_KEYS.whatsappBotCustomOptionsJson]: {
    allowEmpty: true,
    validate: (v) => {
      const trimmed = v.trim();
      if (!trimmed) return "";
      try {
        const parsed = JSON.parse(trimmed);
        if (!Array.isArray(parsed)) throw new Error();
      } catch {
        throw errValidation("errors.settingValueInvalid", { min: "JSON", max: "Array" });
      }
      return trimmed;
    },
  },
  [SETTING_KEYS.tunnelUrl]: {
    allowEmpty: true,
    validate: (v) => {
      const trimmed = v.trim();
      if (trimmed === "") return "";
      if (!/^https?:\/\/.{1,300}$/.test(trimmed)) throw errValidation("errors.settingTunnelUrlInvalid");
      return trimmed;
    },
  },
  [SETTING_KEYS.tunnelToken]: {
    allowEmpty: true,
    validate: (v) => {
      const trimmed = v.trim();
      if (trimmed.length > 2000) throw errValidation("errors.settingTunnelTokenInvalid");
      return trimmed;
    },
  },
  [SETTING_KEYS.featurePosEnabled]: {
    validate: (v) => {
      if (v !== "1" && v !== "0") throw errValidation("errors.settingBoolInvalid");
      return v;
    },
  },
  [SETTING_KEYS.featureClassesEnabled]: {
    validate: (v) => {
      if (v !== "1" && v !== "0") throw errValidation("errors.settingBoolInvalid");
      return v;
    },
  },
  [SETTING_KEYS.featureInbodyEnabled]: {
    validate: (v) => {
      if (v !== "1" && v !== "0") throw errValidation("errors.settingBoolInvalid");
      return v;
    },
  },
  [SETTING_KEYS.featureWhatsappEnabled]: {
    validate: (v) => {
      if (v !== "1" && v !== "0") throw errValidation("errors.settingBoolInvalid");
      return v;
    },
  },
  [SETTING_KEYS.featureMultibranchEnabled]: {
    validate: (v) => {
      if (v !== "1" && v !== "0") throw errValidation("errors.settingBoolInvalid");
      return v;
    },
  },
  [SETTING_KEYS.featureAttendanceEnabled]: {
    validate: (v) => {
      if (v !== "1" && v !== "0") throw errValidation("errors.settingBoolInvalid");
      return v;
    },
  },
  [SETTING_KEYS.featureMembersEnabled]: {
    validate: (v) => {
      if (v !== "1" && v !== "0") throw errValidation("errors.settingBoolInvalid");
      return v;
    },
  },
  [SETTING_KEYS.featureSubscriptionsEnabled]: {
    validate: (v) => {
      if (v !== "1" && v !== "0") throw errValidation("errors.settingBoolInvalid");
      return v;
    },
  },
  [SETTING_KEYS.featureCardsEnabled]: {
    validate: (v) => {
      if (v !== "1" && v !== "0") throw errValidation("errors.settingBoolInvalid");
      return v;
    },
  },
  [SETTING_KEYS.featureTreasuryEnabled]: {
    validate: (v) => {
      if (v !== "1" && v !== "0") throw errValidation("errors.settingBoolInvalid");
      return v;
    },
  },
  [SETTING_KEYS.featureExpensesEnabled]: {
    validate: (v) => {
      if (v !== "1" && v !== "0") throw errValidation("errors.settingBoolInvalid");
      return v;
    },
  },
  [SETTING_KEYS.featureReportsEnabled]: {
    validate: (v) => {
      if (v !== "1" && v !== "0") throw errValidation("errors.settingBoolInvalid");
      return v;
    },
  },
  [SETTING_KEYS.featureCrmEnabled]: {
    validate: (v) => {
      if (v !== "1" && v !== "0") throw errValidation("errors.settingBoolInvalid");
      return v;
    },
  },
  [SETTING_KEYS.featureLoyaltyEnabled]: {
    validate: (v) => {
      if (v !== "1" && v !== "0") throw errValidation("errors.settingBoolInvalid");
      return v;
    },
  },
  [SETTING_KEYS.featureReferralsEnabled]: {
    validate: (v) => {
      if (v !== "1" && v !== "0") throw errValidation("errors.settingBoolInvalid");
      return v;
    },
  },
  [SETTING_KEYS.featureEmployeesEnabled]: {
    validate: (v) => {
      if (v !== "1" && v !== "0") throw errValidation("errors.settingBoolInvalid");
      return v;
    },
  },
  [SETTING_KEYS.featureHrCheckinEnabled]: {
    validate: (v) => {
      if (v !== "1" && v !== "0") throw errValidation("errors.settingBoolInvalid");
      return v;
    },
  },
};

const EDITABLE_KEYS = new Set<string>(Object.keys(SPECS));

interface SettingRow extends Row {
  key: string;
  value: string;
}

/**
 * Setting keys whose values are secrets. They are masked for everyone except
 * the owner/developer in readAllSettings (same treatment sync.getConfig gives
 * the branch sync secret), so a manager with settings.view cannot read the
 * member-portal signing secret, the tunnel token, or the manager-override PIN.
 * `manager_override_pin` is defined in manager-override.service.ts; the literal
 * is repeated here to avoid a circular import.
 */
export const SECRET_SETTING_KEYS: ReadonlySet<string> = new Set([
  SETTING_KEYS.memberPortalSecret,
  SETTING_KEYS.tunnelToken,
  "manager_override_pin",
]);

export const SECRET_SETTING_MASK = "********";

function canReadSettingSecrets(actor: ServiceActor): boolean {
  return actor.roleId === "owner" || actor.isDeveloper === true;
}

export function readAllSettings(db: Db, actor: ServiceActor): Record<string, string> {
  requirePermission(actor, "settings.view");
  const rows = db.all<SettingRow>("SELECT key, value FROM settings");
  const revealSecrets = canReadSettingSecrets(actor);
  const result: Record<string, string> = {};
  for (const row of rows) {
    result[row.key] =
      !revealSecrets && row.value !== "" && SECRET_SETTING_KEYS.has(row.key)
        ? SECRET_SETTING_MASK
        : row.value;
  }
  return result;
}

export function readSetting(db: Db, key: string): string | null {
  const row = db.first<SettingRow>("SELECT value FROM settings WHERE key = ?", [key]);
  return row ? row.value : null;
}

export function writeSettingInternal(db: Db, key: string, value: string): void {
  db.run(
    "INSERT INTO settings (key, value) VALUES (?, ?)\nON CONFLICT(key) DO UPDATE SET value = excluded.value",
    [key, value],
  );
}

export function writeSettingInternalIfMissing(db: Db, key: string, value: string): void {
  if (readSetting(db, key) == null) writeSettingInternal(db, key, value);
}

export async function updateSetting(
  db: Db,
  actor: ServiceActor,
  key: string,
  value: string,
): Promise<void> {
  requirePermission(actor, "settings.edit");
  if (!EDITABLE_KEYS.has(key)) throw errValidation("errors.settingKeyInvalid", { key });
  const spec = SPECS[key];
  if (!spec) throw errValidation("errors.settingKeyInvalid", { key });
  const trimmed = value.trim();
  // A masked secret round-tripped from readAllSettings means "unchanged":
  // never overwrite the stored secret with the mask itself.
  if (SECRET_SETTING_KEYS.has(key) && trimmed === SECRET_SETTING_MASK) return;
  if (trimmed === "" && !spec.allowEmpty) throw errValidation("errors.settingValueRequired");
  const normalized = spec.validate(trimmed);
  await db.transaction(async () => {
    writeSettingInternal(db, key, normalized);
    recordAudit(db, actor, "SETTINGS_UPDATED", "setting", key, {
      value: SECRET_SETTING_KEYS.has(key) && normalized !== "" ? SECRET_SETTING_MASK : normalized,
    });
  });
}

function toBool(raw: string | null, fallback: boolean): boolean {
  if (raw == null) return fallback;
  return raw === "1";
}

function toInt(raw: string | null, fallback: number, min: number, max: number): number {
  const parsed = raw == null ? NaN : Number(raw);
  if (!Number.isFinite(parsed) || parsed < min || parsed > max) return fallback;
  return Math.round(parsed);
}

export interface ScannerConfig {
  enabled: boolean;
  prefix: string;
  suffix: string;
  minLength: number;
  timeoutMs: number;
  maxKeyIntervalMs: number;
}

export function getScannerConfig(db: Db): ScannerConfig {
  return {
    enabled: toBool(readSetting(db, SETTING_KEYS.scannerEnabled), true),
    prefix: readSetting(db, SETTING_KEYS.scannerPrefix) ?? "",
    suffix: readSetting(db, SETTING_KEYS.scannerSuffix) ?? "",
    minLength: toInt(readSetting(db, SETTING_KEYS.scannerMinLength), 4, 1, 64),
    timeoutMs: toInt(readSetting(db, SETTING_KEYS.scannerTimeoutMs), 5000, 200, 20000),
    maxKeyIntervalMs: 80,
  };
}

export function getExpiryThresholds(db: Db): number[] {
  const raw = readSetting(db, SETTING_KEYS.notifyExpiryDays);
  const fallback = [1, 3, 7];
  if (raw == null) return fallback;
  const parsed = raw
    .split(",")
    .map((part) => Number(part))
    .filter((n) => Number.isInteger(n) && n >= 0 && n <= 365);
  if (parsed.length === 0) return fallback;
  return [...new Set(parsed)].sort((a, b) => a - b);
}

export function isSoundEnabled(db: Db): boolean {
  return toBool(readSetting(db, SETTING_KEYS.soundEnabled), false);
}

export interface BackupRetentionPolicy {
  daily: number;
  weekly: number;
  monthly: number;
}

export interface BackupConfig {
  autoIntervalHours: number;
  retentionCount: number;
  autoEnabled: boolean;
  location: string;
  retentionPolicy: BackupRetentionPolicy;
  encryptionEnabled: boolean;
  passwordSet: boolean;
}

/** Default tiered retention: 7 daily + 8 weekly + 24 monthly backups. */
export const DEFAULT_BACKUP_RETENTION_POLICY: BackupRetentionPolicy = {
  daily: 7,
  weekly: 8,
  monthly: 24,
};

export function parseRetentionPolicy(raw: string | null): BackupRetentionPolicy {
  if (raw == null) return { ...DEFAULT_BACKUP_RETENTION_POLICY };
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return { ...DEFAULT_BACKUP_RETENTION_POLICY };
  }
  if (typeof parsed !== "object" || parsed === null) return { ...DEFAULT_BACKUP_RETENTION_POLICY };
  const obj = parsed as Record<string, unknown>;
  const pick = (key: string, fallback: number, max: number): number => {
    const n = Number(obj[key]);
    if (!Number.isInteger(n) || n < 0 || n > max) return fallback;
    return n;
  };
  return {
    daily: pick("daily", DEFAULT_BACKUP_RETENTION_POLICY.daily, 365),
    weekly: pick("weekly", DEFAULT_BACKUP_RETENTION_POLICY.weekly, 365),
    monthly: pick("monthly", DEFAULT_BACKUP_RETENTION_POLICY.monthly, 365),
  };
}

/**
 * No-permission reader used by the auto-backup scheduler (runs without a
 * session). `getBackupConfig` is the actor-gated RPC surface.
 */
export function readBackupRuntimeConfig(db: Db): BackupConfig {
  return {
    autoIntervalHours: toInt(readSetting(db, SETTING_KEYS.backupAutoIntervalHours), 24, 0, 720),
    retentionCount: toInt(readSetting(db, SETTING_KEYS.backupRetentionCount), 10, 1, 50),
    autoEnabled: toBool(readSetting(db, SETTING_KEYS.backupAutoEnabled), true),
    location: (readSetting(db, SETTING_KEYS.backupLocation) ?? "").trim(),
    retentionPolicy: parseRetentionPolicy(readSetting(db, SETTING_KEYS.backupRetentionPolicy)),
    encryptionEnabled: toBool(readSetting(db, SETTING_KEYS.backupEncryptionEnabled), false),
    passwordSet: toBool(readSetting(db, SETTING_KEYS.backupPasswordSet), false),
  };
}

export function getBackupConfig(db: Db, actor: ServiceActor): BackupConfig {
  requirePermission(actor, "settings.view");
  return readBackupRuntimeConfig(db);
}

export function getWorkingDays(db: Db): number[] {
  const raw = readSetting(db, SETTING_KEYS.workingDays);
  const fallback = [0, 1, 2, 3, 4];
  if (raw == null || !WORKING_DAYS_RE.test(raw)) return fallback;
  return [...new Set(raw.split(",").map((d) => Number(d)))].sort((a, b) => a - b);
}

export function getInactiveDays(db: Db): number {
  return toInt(readSetting(db, SETTING_KEYS.inactiveDays), 7, 1, 365);
}

export function isCheckoutEnabled(db: Db): boolean {
  return toBool(readSetting(db, SETTING_KEYS.checkoutEnabled), false);
}

export function getOccupancyDurationMinutes(db: Db): number {
  return toInt(readSetting(db, SETTING_KEYS.occupancyDurationMinutes), 120, 15, 720);
}

export function isAutoCheckoutOverdueEnabled(db: Db): boolean {
  return toBool(readSetting(db, SETTING_KEYS.autoCheckoutOverdue), false);
}

export function freezeExtendsExpiry(db: Db): boolean {
  return toBool(readSetting(db, SETTING_KEYS.freezeExtendsExpiry), true);
}

export interface WhatsAppConfig {
  enabled: boolean;
  apiUrl: string;
}

export function getWhatsAppConfig(db: Db): WhatsAppConfig {
  return {
    enabled:
      (readSetting(db, SETTING_KEYS.featureWhatsappEnabled) ?? "1") !== "0" &&
      toBool(readSetting(db, SETTING_KEYS.whatsappEnabled), false) &&
      (readSetting(db, SETTING_KEYS.whatsappApiUrl) ?? "") !== "",
    apiUrl: readSetting(db, SETTING_KEYS.whatsappApiUrl) ?? "",
  };
}

/** Days of no visit that flags a member into the `absent` outreach segment. */
export function getMessagesAbsentDays(db: Db): number {
  return toInt(readSetting(db, SETTING_KEYS.messagesAbsentDays), 14, 1, 365);
}

/** Birthday window (upcoming N days) for the `birthday` outreach segment. */
export function getMessagesBirthdayDays(db: Db): number {
  return toInt(readSetting(db, SETTING_KEYS.messagesBirthdayDays), 7, 1, 365);
}

/** Customizable free-text template used to compose `birthday` outreach messages. */
export const DEFAULT_BIRTHDAY_TEMPLATE =
  "كل سنة وانت طيب يا {اسم العميل} بمناسبة عيد ميلادك. عشان نحتفل معاك بنقدملك خصم {الخصم} على اشتراكك الجديد. مستنيينك تنورنا. رقم عضويتك: {رقم العضوية}";

/** Customizable free-text template used to compose `absent` outreach messages. */
export const DEFAULT_ABSENT_TEMPLATE =
  "وحشتنا يا {اسم العميل}، من فترة ماشفناكش في النادي. عايزينك ترجع تكمل معانا وبنقدملك خصم {الخصم} على اشتراكك الجديد. رقم عضويتك: {رقم العضوية}";

/** Customizable free-text template used to compose `expiry` outreach messages (stage 1: upcoming expiry). */
export const DEFAULT_EXPIRY_TEMPLATE =
  "يا {اسم العميل}، اشتراكك قرب يخلص. عشان متقطعش التدريب بنقدملك تجديد بخصم {الخصم} على اشتراكك الجديد. رقم عضويتك: {رقم العضوية}";

/** Stage 2 renewal reminder: sent on expiry day. */
export const DEFAULT_RENEWAL_TODAY_TEMPLATE =
  "تنبيه هام يا {اسم العميل} ⚠️: اليوم هو موعد نهاية اشتراكك بـ {اسم الجيم}. جدد اليوم للحفاظ على استمرارية لياقتك وعروضك! رقم عضويتك: {رقم العضوية}";

/** Stage 3 renewal reminder: sent 3 days after expiry. */
export const DEFAULT_RENEWAL_AFTER_TEMPLATE =
  "وحشتنا يا {اسم العميل}! اشتراكك منتهي منذ 3 أيام بـ {اسم الجيم}. بوابتك للتجديد بانتظارك، يسعدنا عودتك وتجديد باقتك في أي وقت! رقم عضويتك: {رقم العضوية}";

export function getMessagesRenewalTodayTemplate(db: Db): string {
  return readSetting(db, SETTING_KEYS.messagesRenewalTodayTemplate) ?? DEFAULT_RENEWAL_TODAY_TEMPLATE;
}

export function saveMessagesRenewalTodayTemplate(db: Db, actor: ServiceActor, template: string): void {
  updateSetting(db, actor, SETTING_KEYS.messagesRenewalTodayTemplate, String(template).slice(0, 3000));
}

export function getMessagesRenewalAfterTemplate(db: Db): string {
  return readSetting(db, SETTING_KEYS.messagesRenewalAfterTemplate) ?? DEFAULT_RENEWAL_AFTER_TEMPLATE;
}

export function saveMessagesRenewalAfterTemplate(db: Db, actor: ServiceActor, template: string): void {
  updateSetting(db, actor, SETTING_KEYS.messagesRenewalAfterTemplate, String(template).slice(0, 3000));
}

export function getMessagesBirthdayTemplate(db: Db): string {
  return readSetting(db, SETTING_KEYS.messagesBirthdayTemplate) ?? DEFAULT_BIRTHDAY_TEMPLATE;
}

/** Persist a customized default `birthday` outreach template (requires settings.edit). */
export function saveMessagesBirthdayTemplate(
  db: Db,
  actor: ServiceActor,
  template: string,
): void {
  updateSetting(db, actor, SETTING_KEYS.messagesBirthdayTemplate, String(template).slice(0, 3000));
}

/** Read the customized `absent` outreach template (or the Arabic default). */
export function getMessagesAbsentTemplate(db: Db): string {
  return readSetting(db, SETTING_KEYS.messagesAbsentTemplate) ?? DEFAULT_ABSENT_TEMPLATE;
}

/** Persist a customized default `absent` outreach template (requires settings.edit). */
export function saveMessagesAbsentTemplate(
  db: Db,
  actor: ServiceActor,
  template: string,
): void {
  updateSetting(db, actor, SETTING_KEYS.messagesAbsentTemplate, String(template).slice(0, 3000));
}

/** Read the customized `expiry` outreach template (or the Arabic default). */
export function getMessagesExpiryTemplate(db: Db): string {
  return readSetting(db, SETTING_KEYS.messagesExpiryTemplate) ?? DEFAULT_EXPIRY_TEMPLATE;
}

/** Persist a customized default `expiry` outreach template (requires settings.edit). */
export function saveMessagesExpiryTemplate(
  db: Db,
  actor: ServiceActor,
  template: string,
): void {
  updateSetting(db, actor, SETTING_KEYS.messagesExpiryTemplate, String(template).slice(0, 3000));
}

/** Subscription-end window (upcoming N days) for the `expiry` outreach segment. */
export function getMessagesExpiryDays(db: Db): number {
  return toInt(readSetting(db, SETTING_KEYS.messagesExpiryDays), 7, 1, 365);
}

/** Customizable free-text template used for new member welcome messages. */
export const DEFAULT_WELCOME_TEMPLATE =
  "👋 أهلاً بك يا {اسم العميل} في {اسم الجيم}!\n" +
  "يسعدنا انضمامك لأسرتنا الرياضية.\n\n" +
  "🆔 كود عضويتك: {رقم العضوية}\n" +
  "نتمنى لك رحلة تدريبية موفقة ومليئة بالنشاط والبطولات! 💪✨";

/** Customizable free-text template used for payment confirmation receipts. */
export const DEFAULT_PAYMENT_TEMPLATE =
  "أهلاً يا {اسم العميل}، تم استلام مبلغ {المبلغ} ج بنجاح. باقتك: {اسم الخطة}، صالحة حتى {تاريخ الانتهاء}. شكراً لاختيارك {اسم الجيم}.";

export function getMessagesWelcomeTemplate(db: Db): string {
  return readSetting(db, SETTING_KEYS.messagesWelcomeTemplate) ?? DEFAULT_WELCOME_TEMPLATE;
}

export function saveMessagesWelcomeTemplate(
  db: Db,
  actor: ServiceActor,
  template: string,
): void {
  updateSetting(db, actor, SETTING_KEYS.messagesWelcomeTemplate, String(template).slice(0, 3000));
}

export function getMessagesPaymentTemplate(db: Db): string {
  return readSetting(db, SETTING_KEYS.messagesPaymentTemplate) ?? DEFAULT_PAYMENT_TEMPLATE;
}

export function saveMessagesPaymentTemplate(
  db: Db,
  actor: ServiceActor,
  template: string,
): void {
  updateSetting(db, actor, SETTING_KEYS.messagesPaymentTemplate, String(template).slice(0, 3000));
}

export function getMessagesPacingMinSeconds(db: Db): number {
  return toInt(readSetting(db, SETTING_KEYS.messagesPacingMinSeconds), 15, 2, 120);
}

export function getMessagesPacingMaxSeconds(db: Db): number {
  return toInt(readSetting(db, SETTING_KEYS.messagesPacingMaxSeconds), 35, 3, 300);
}

export function getMessagesCooldownDays(db: Db): number {
  return toInt(readSetting(db, SETTING_KEYS.messagesCooldownDays), 7, 0, 90);
}

export function isWhatsappBotEnabled(db: Db): boolean {
  if ((readSetting(db, SETTING_KEYS.featureWhatsappEnabled) ?? "1") === "0") return false;
  return (readSetting(db, SETTING_KEYS.whatsappBotEnabled) ?? "1") === "1";
}

export const DEFAULT_BOT_MENU_TEMPLATE =
  `أهلاً بك في *{اسم الجيم}* 🏋️‍♂️✨\n` +
  `{تحية العضو}` +
  `يسعدنا خدمتك، يرجى إرسال رقم الخدمة المطلوبة:\n\n` +
  `1️⃣ تفاصيل اشتراكي وموعد الانتهاء ورابط البوابة\n` +
  `2️⃣ نسبة إشغال الجيم حالياً\n` +
  `3️⃣ مواعيد العمل وفترات الشباب والسيدات\n` +
  `4️⃣ خطط وأسعار الاشتراكات\n` +
  `5️⃣ كارنيه العضوية والباركود الرقمي للدخول\n` +
  `0️⃣ التحدث مع موظف الاستقبال\n\n` +
  `💡 لإظهار هذه القائمة في أي وقت، أرسل كلمة «قائمة».`;

export const DEFAULT_BOT_OPTION_0_TEMPLATE =
  `تم تحويل محادثتك لموظف الاستقبال في *{اسم الجيم}*. 👤\n` +
  `سيقوم أحد مسؤولينا بالرد عليك في أقرب وقت ممكن. 🙏✨\n\n` +
  `💡 (لإعادة فتح القائمة الآلية في أي وقت، أرسل كلمة «قائمة»).`;

export const DEFAULT_BOT_OPTION_1_TEMPLATE =
  `📋 *بيانات اشتراكك الحالي — {اسم الجيم}:*\n` +
  `━━━━━━━━━━━━━━━━\n` +
  `👤 *العضو:* {اسم العضو}\n` +
  `🆔 *كود العضوية:* {كود العضوية}\n` +
  `📦 *الباقة:* {اسم الباقة}\n` +
  `📅 *تاريخ البداية:* {تاريخ البدء}\n` +
  `📅 *تاريخ الانتهاء:* {تاريخ الانتهاء}\n` +
  `⏳ *الأيام المتبقية:* {الأيام المتبقية} يوم\n` +
  `{تفاصيل الحصص}` +
  `━━━━━━━━━━━━━━━━\n` +
  `{رابط البوابة}\n` +
  `لإظهار القائمة الرئيسية، أرسل كلمة «قائمة».`;

export const DEFAULT_BOT_OPTION_2_TEMPLATE =
  `🏋️‍♂️ *نسبة إشغال {اسم الجيم} الآن:*\n` +
  `━━━━━━━━━━━━━━━━\n` +
  `يوجد حالياً *{عدد المتواجدين}* بطلاً يتمرنون في الصالة الرياضية.\n` +
  `نتمنى لك وقتاً ممتعاً وتدريباً قوياً! 💪🔥\n\n` +
  `لإظهار القائمة الرئيسية، أرسل كلمة «قائمة».`;

export const DEFAULT_BOT_OPTION_3_TEMPLATE =
  `⏰ *مواعيد عمل {اسم الجيم}:*\n` +
  `━━━━━━━━━━━━━━━━\n` +
  `🕒 *ساعات العمل:* {مواعيد العمل}\n\n` +
  `📌 *فترات التدريب:*\n` +
  `• *فترة الرجال:* متاحة طوال أوقات العمل الرسمية.\n` +
  `• *فترة السيدات:* متاحة وفق جدول الفترات المخصصة بالصالة.\n\n` +
  `يسعدنا حضوركم وتشريفكم دائماً! ✨💪\n` +
  `لإظهار القائمة الرئيسية، أرسل كلمة «قائمة».`;

export const DEFAULT_BOT_OPTION_4_TEMPLATE =
  `🏷️ *خطط وباقات الاشتراكات — {اسم الجيم}:*\n` +
  `━━━━━━━━━━━━━━━━\n` +
  `{قائمة الباقات}\n` +
  `━━━━━━━━━━━━━━━━\n` +
  `للاشتراك أو الاستفسار عن تفاصيل الباقات، تواصل مع موظف الاستقبال (أرسل 0). ✨`;

export const DEFAULT_BOT_OPTION_5_TEMPLATE =
  `📲 *كارنيه عضويتك الرقمي للدخول السريع:*\n` +
  `━━━━━━━━━━━━━━━━\n` +
  `👤 *العضو:* {اسم العضو}\n` +
  `🆔 *كود العضوية:* {كود العضوية}\n` +
  `🔢 *رمز الباركود:* {رمز الباركود}\n` +
  `━━━━━━━━━━━━━━━━\n` +
  `يمكنك استخدام هذا الرمز للدخول عند مسح الباركود في الاستقبال! ✨💪`;


export function isQuietHours(db: Db): boolean {
  const start = toInt(readSetting(db, SETTING_KEYS.whatsappQuietHoursStart), 22, 0, 23);
  const end = toInt(readSetting(db, SETTING_KEYS.whatsappQuietHoursEnd), 9, 0, 23);
  const currentHour = new Date().getHours();
  if (start > end) {
    // Night window crossing midnight e.g. 22:00 to 09:00
    return currentHour >= start || currentHour < end;
  }
  return currentHour >= start && currentHour < end;
}

export function getWhatsappHourlyLimit(db: Db): number {
  return toInt(readSetting(db, SETTING_KEYS.whatsappHourlyLimit), 30, 5, 200);
}

export function getWhatsappDailyLimit(db: Db): number {
  return toInt(readSetting(db, SETTING_KEYS.whatsappDailyLimit), 150, 10, 1000);
}

export interface PublicFeatureFlags {
  featureAttendanceEnabled: boolean;
  featureMembersEnabled: boolean;
  featureSubscriptionsEnabled: boolean;
  featureCardsEnabled: boolean;
  featureTreasuryEnabled: boolean;
  featureExpensesEnabled: boolean;
  featurePosEnabled: boolean;
  featureReportsEnabled: boolean;
  featureClassesEnabled: boolean;
  featureInbodyEnabled: boolean;
  featureWhatsappEnabled: boolean;
  featureCrmEnabled: boolean;
  featureLoyaltyEnabled: boolean;
  featureReferralsEnabled: boolean;
  featureEmployeesEnabled: boolean;
  featureHrCheckinEnabled: boolean;
  featureMultibranchEnabled: boolean;
}

export function readPublicFeatureFlags(db: Db): PublicFeatureFlags {
  return {
    featureAttendanceEnabled: (readSetting(db, SETTING_KEYS.featureAttendanceEnabled) ?? "1") !== "0",
    featureMembersEnabled: (readSetting(db, SETTING_KEYS.featureMembersEnabled) ?? "1") !== "0",
    featureSubscriptionsEnabled: (readSetting(db, SETTING_KEYS.featureSubscriptionsEnabled) ?? "1") !== "0",
    featureCardsEnabled: (readSetting(db, SETTING_KEYS.featureCardsEnabled) ?? "1") !== "0",
    featureTreasuryEnabled: (readSetting(db, SETTING_KEYS.featureTreasuryEnabled) ?? "1") !== "0",
    featureExpensesEnabled: (readSetting(db, SETTING_KEYS.featureExpensesEnabled) ?? "1") !== "0",
    featurePosEnabled: (readSetting(db, SETTING_KEYS.featurePosEnabled) ?? "1") !== "0",
    featureReportsEnabled: (readSetting(db, SETTING_KEYS.featureReportsEnabled) ?? "1") !== "0",
    featureClassesEnabled: (readSetting(db, SETTING_KEYS.featureClassesEnabled) ?? "1") !== "0",
    featureInbodyEnabled: (readSetting(db, SETTING_KEYS.featureInbodyEnabled) ?? "1") !== "0",
    featureWhatsappEnabled: (readSetting(db, SETTING_KEYS.featureWhatsappEnabled) ?? "1") !== "0",
    featureCrmEnabled: (readSetting(db, SETTING_KEYS.featureCrmEnabled) ?? "1") !== "0",
    featureLoyaltyEnabled: (readSetting(db, SETTING_KEYS.featureLoyaltyEnabled) ?? "1") !== "0",
    featureReferralsEnabled: (readSetting(db, SETTING_KEYS.featureReferralsEnabled) ?? "1") !== "0",
    featureEmployeesEnabled: (readSetting(db, SETTING_KEYS.featureEmployeesEnabled) ?? "1") !== "0",
    featureHrCheckinEnabled: (readSetting(db, SETTING_KEYS.featureHrCheckinEnabled) ?? "1") !== "0",
    featureMultibranchEnabled: (readSetting(db, SETTING_KEYS.featureMultibranchEnabled) ?? "1") !== "0",
  };
}

