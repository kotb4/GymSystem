import { useEffect, useState } from "react";
import { Users, ShieldCheck, Activity, KeyRound, UserCheck, ShieldAlert } from "lucide-react";
import { useAuth } from "@/contexts/auth-context";
import { useT } from "@/i18n";
import { api, type PublicUser } from "@/api";
import { diffDaysKeys, todayKey } from "@/core/dates";
import { cn } from "@/utils/cn";
import { UsersTab } from "@/components/staff/users-tab";
import { PermissionsTab } from "@/components/staff/permissions-tab";
import { PERMS } from "@/core/permissions";

type StaffTab = "users" | "permissions";

export function StaffPage() {
  const t = useT();
  const { hasPermission } = useAuth();
  const [tab, setTab] = useState<StaffTab>("users");
  const [users, setUsers] = useState<PublicUser[]>([]);

  const showUsers = hasPermission("users.view");
  const showPerms = hasPermission("users.view");

  useEffect(() => {
    if (tab === "users" && !showUsers && showPerms) setTab("permissions");
    if (tab === "permissions" && !showPerms && showUsers) setTab("users");
  }, [tab, showUsers, showPerms]);

  useEffect(() => {
    if (showUsers) {
      api.users
        .list()
        .then(setUsers)
        .catch(() => {});
    }
  }, [showUsers]);

  if (!showUsers && !showPerms) return null;

  const totalUsers = users.length;
  const activeStaff = users.filter((u) => u.isActive).length;
  const uniqueRolesCount = new Set(users.map((u) => u.roleId)).size;
  const today = todayKey();
  const onlineSessions = users.filter((u) => {
    if (!u.lastLoginAt) return false;
    const loginDay = u.lastLoginAt.slice(0, 10);
    return diffDaysKeys(today, loginDay) <= 1;
  }).length;
  const lockedOrInactive = users.filter((u) => !u.isActive).length;

  return (
    <div className="space-y-4">
      {/* Top Header Hub */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-panel p-4 rounded-xl border border-line">
        <div className="flex items-center gap-3">
          <div className="grid size-10 place-items-center rounded-xl bg-surface text-subtle border border-line">
            <Users className="size-5 text-primary" />
          </div>
          <div>
            <h1 className="text-base font-semibold text-white tracking-tight flex items-center gap-2">
              <span>فريق العمل وإدارة الصلاحيات</span>
              <span className="flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-surface border border-line text-subtle text-xs font-medium font-mono">
                <span className="size-2 rounded-full bg-emerald-500" />
                <span>{activeStaff} حساب نشط</span>
              </span>
            </h1>
            <p className="text-xs text-subtle">
              إدارة حسابات الموظفين، الأدوار الوظيفية، ومصفوفة الصلاحيات الموحدة
            </p>
          </div>
        </div>

        {/* Tab Switcher - Segmented Pills */}
        <div className="flex items-center gap-1.5 p-1 rounded-xl bg-surface border border-line">
          {showUsers && (
            <button
              type="button"
              onClick={() => setTab("users")}
              className={cn(
                "flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors",
                tab === "users"
                  ? "bg-panel text-white border border-line shadow-xs"
                  : "text-subtle hover:text-white hover:bg-panel/50 border border-transparent"
              )}
            >
              <Users className="size-3.5" />
              <span>{t("nav.users")}</span>
              <span className="font-mono text-[11px] px-1.5 py-0.5 rounded bg-surface-elevated text-subtle">
                {totalUsers}
              </span>
            </button>
          )}

          {showPerms && (
            <button
              type="button"
              onClick={() => setTab("permissions")}
              className={cn(
                "flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors",
                tab === "permissions"
                  ? "bg-panel text-white border border-line shadow-xs"
                  : "text-subtle hover:text-white hover:bg-panel/50 border border-transparent"
              )}
            >
              <ShieldCheck className="size-3.5" />
              <span>{t("nav.permissions")}</span>
              <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-surface-elevated text-subtle">
                {PERMS.length} صلاحية
              </span>
            </button>
          )}
        </div>
      </div>

      {/* Staff KPI Strip (4 KPI cards) */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {/* Card 1: Active Staff */}
        <div className="rounded-xl border border-line bg-panel p-3.5 transition-colors hover:border-line-strong">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-subtle">كادر العمل النشط</span>
            <div className="size-6 rounded-lg bg-surface text-subtle grid place-items-center">
              <UserCheck className="size-3.5" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="tabnum font-mono text-2xl font-semibold text-white">
              {activeStaff}
            </span>
            <span className="text-[11px] text-muted">من إجمالي {totalUsers}</span>
          </div>
          <div className="mt-1 flex items-center gap-1.5 text-[11px] text-muted">
            <span className="size-1.5 rounded-full bg-emerald-500" />
            <span>حسابات مفعلة بالمنظومة</span>
          </div>
        </div>

        {/* Card 2: Roles Count */}
        <div className="rounded-xl border border-line bg-panel p-3.5 transition-colors hover:border-line-strong">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-subtle">الأدوار الموزعة</span>
            <div className="size-6 rounded-lg bg-surface text-subtle grid place-items-center">
              <ShieldCheck className="size-3.5" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="tabnum font-mono text-2xl font-semibold text-white">
              4
            </span>
            <span className="text-[11px] text-muted">أدوار نظامية ({uniqueRolesCount} مستخدمة)</span>
          </div>
          <div className="mt-1 flex items-center gap-1 text-[11px] text-muted">
            <Users className="size-3" />
            <span>مالك • مدير • استقبال • مدرب</span>
          </div>
        </div>

        {/* Card 3: Online / Recent Sessions */}
        <div className="rounded-xl border border-line bg-panel p-3.5 transition-colors hover:border-line-strong">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-subtle">الجلسات الأخيرة</span>
            <div className="size-6 rounded-lg bg-surface text-subtle grid place-items-center">
              <Activity className="size-3.5" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="tabnum font-mono text-2xl font-semibold text-white">
              {onlineSessions}
            </span>
            <span className="text-[11px] text-muted">نشط مؤخراً</span>
          </div>
          <div className="mt-1 flex items-center gap-1.5 text-[11px] text-muted">
            <span className="size-1.5 rounded-full bg-primary" />
            <span>تسجيل دخول خلال 24 ساعة</span>
          </div>
        </div>

        {/* Card 4: Security Status / Inactive Accounts */}
        <div className="rounded-xl border border-line bg-panel p-3.5 transition-colors hover:border-line-strong">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-subtle">حالات الإيقاف والأمان</span>
            <div className="size-6 rounded-lg bg-surface text-subtle grid place-items-center">
              <KeyRound className="size-3.5" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className={cn(
              "tabnum font-mono text-2xl font-semibold",
              lockedOrInactive > 0 ? "text-amber-400" : "text-white"
            )}>
              {lockedOrInactive}
            </span>
            <span className="text-[11px] text-muted">حساب معطل</span>
          </div>
          <div className="mt-1 flex items-center gap-1 text-[11px] text-muted">
            <ShieldAlert className="size-3" />
            <span>{lockedOrInactive === 0 ? "كافة الحسابات آمنة ونشطة" : "حسابات موقوفة تتطلب مراجعة"}</span>
          </div>
        </div>
      </div>

      {/* Main Tab Content */}
      {tab === "users" && showUsers && <UsersTab />}
      {tab === "permissions" && showPerms && <PermissionsTab />}
    </div>
  );
}
