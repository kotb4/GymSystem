import { useMemo, useState, useEffect, useCallback } from "react";
import { useSearchParams } from "react-router-dom";
import {
  Trophy,
  CalendarDays,
  CheckCircle2,
  Users,
  Plus,
  Dumbbell,
  Sparkles,
  Coins,
} from "lucide-react";
import { useAuth } from "@/contexts/auth-context";
import { useT } from "@/i18n";
import { cn } from "@/utils/cn";
import { api } from "@/api";
import { todayKey } from "@/core/dates";
import { Button } from "@/components/ui/button";
import { ClassesTab } from "@/components/classes/classes-tab";
import { ScheduleTab } from "@/components/classes/schedule-tab";
import { TrainersTab } from "@/components/classes/trainers-tab";
import { PlansTab } from "@/components/classes/plans-tab";
import { ClassProfitsTab } from "@/components/classes/class-profits-tab";
import { PageHeader } from "@/components/ui/page-header";
import { PlanFormModal } from "@/components/subscriptions/plan-form-modal";

export function ClassesPage({ initialTab }: { initialTab?: string } = {}) {
  const t = useT();
  const [searchParams, setSearchParams] = useSearchParams();
  const { hasPermission } = useAuth();
  const canClasses = hasPermission("classes.view");
  const canTrainers = hasPermission("trainers.view");
  const canManagePlans = hasPermission("plans.create") || hasPermission("classes.manage");
  const [tab, setTab] = useState(initialTab ?? (canTrainers ? "trainers" : "classes"));
  const [createPlanOpen, setCreatePlanOpen] = useState(false);

  const [metrics, setMetrics] = useState({
    totalClasses: 0,
    todaySessions: 0,
    consumesSessions: 0,
    totalCapacity: 0,
  });

  const reloadMetrics = useCallback(() => {
    if (!canClasses) return;
    Promise.all([
      api.classes.list({}),
      api.classes.listSessions({ fromDate: todayKey(), toDate: todayKey(), status: "all", limit: 150 }),
    ])
      .then(([classes, sessions]) => {
        setMetrics({
          totalClasses: classes.length,
          todaySessions: sessions.length,
          consumesSessions: classes.filter((c) => c.consumesSession).length,
          totalCapacity: classes.reduce((sum, c) => sum + (c.capacity || 0), 0),
        });
      })
      .catch(console.error);
  }, [canClasses]);

  useEffect(() => {
    const requestedTab = searchParams.get("tab") || initialTab;
    if (requestedTab && ["trainers", "schedule", "classes", "profits", "plans"].includes(requestedTab)) {
      setTab(requestedTab);
    }
  }, [searchParams, initialTab]);

  useEffect(() => {
    reloadMetrics();
  }, [reloadMetrics, tab]);

  const onTabChange = (val: string) => {
    setTab(val);
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      next.set("tab", val);
      return next;
    });
  };

  const items = useMemo(() => {
    const list: Array<{ value: string; label: string; icon: any; badge?: string | number }> = [];
    if (canTrainers) {
      list.push({ value: "trainers", label: "المدربون ومستحقاتهم", icon: Dumbbell });
    }
    if (canClasses) {
      list.push({ value: "schedule", label: "جدول المواعيد الأسبوعي", icon: CalendarDays, badge: metrics.todaySessions ? `${metrics.todaySessions} اليوم` : undefined });
      list.push({ value: "classes", label: "سجل الحضور والكشوفات", icon: Users, badge: metrics.totalClasses || undefined });
      list.push({ value: "profits", label: "التقارير المالية والأرباح", icon: Coins });
    }
    if (tab === "plans") {
      list.push({ value: "plans", label: t("cls.tabMemberPlans"), icon: Sparkles });
    }
    return list;
  }, [canClasses, canTrainers, metrics, tab, t]);

  const active = items.some((i) => i.value === tab) ? tab : items[0]?.value ?? "trainers";

  return (
    <div className="space-y-5">
      {/* 1. UNIFIED PAGE HEADER */}
      <PageHeader
        icon={Trophy}
        title="منظومة الأكاديميات والحصص والتمارين الجماعية"
        subtitle="إدارة الحصص القتالية واللياقة، جداول المواعيد الأسبوعية، كشوفات الحضور الفورية، وأرباح ومستحقات المدربين"
        actions={
          canManagePlans && (
            <Button
              size="sm"
              onClick={() => setCreatePlanOpen(true)}
              className="bg-primary text-white font-medium gap-1.5 text-xs"
            >
              <Plus className="size-4" />
              <span>إضافة باقة أكاديمية جديدة</span>
            </Button>
          )
        }
      />

      {/* KPI Summary Cards */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <button
          type="button"
          onClick={() => onTabChange("classes")}
          className={cn(
            "p-3.5 rounded-xl border text-start transition-colors cursor-pointer bg-panel",
            active === "classes"
              ? "border-primary/50 text-white"
              : "border-line hover:border-line-strong",
          )}
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-medium text-subtle">إجمالي الأكاديميات</span>
            <span className="grid size-7 place-items-center rounded-lg bg-surface text-subtle">
              <Trophy className="size-4" />
            </span>
          </div>
          <div className="mt-2 flex items-baseline gap-1.5">
            <span className="text-2xl font-semibold text-white tabnum">{metrics.totalClasses}</span>
            <span className="text-[10px] text-muted">نشاط مسجل</span>
          </div>
        </button>

        <button
          type="button"
          onClick={() => onTabChange("schedule")}
          className={cn(
            "p-3.5 rounded-xl border text-start transition-colors cursor-pointer bg-panel",
            active === "schedule"
              ? "border-primary/50 text-white"
              : "border-line hover:border-line-strong",
          )}
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-medium text-subtle">حصص اليوم المجدولة</span>
            <span className="grid size-7 place-items-center rounded-lg bg-surface text-subtle">
              <CalendarDays className="size-4" />
            </span>
          </div>
          <div className="mt-2 flex items-baseline gap-1.5">
            <span className="text-2xl font-semibold text-white tabnum">{metrics.todaySessions}</span>
            <span className="text-[10px] text-muted">جلسة اليوم</span>
          </div>
        </button>

        <button
          type="button"
          onClick={() => onTabChange("classes")}
          className="p-3.5 rounded-xl border border-line bg-panel text-start hover:border-line-strong transition-colors cursor-pointer"
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-medium text-subtle">تستهلك رصيد اشتراكات</span>
            <span className="grid size-7 place-items-center rounded-lg bg-surface text-subtle">
              <CheckCircle2 className="size-4" />
            </span>
          </div>
          <div className="mt-2 flex items-baseline gap-1.5">
            <span className="text-2xl font-semibold text-white tabnum">{metrics.consumesSessions}</span>
            <span className="text-[10px] text-muted">حصة مرتبطة</span>
          </div>
        </button>

        <button
          type="button"
          onClick={() => onTabChange("schedule")}
          className="p-3.5 rounded-xl border border-line bg-panel text-start hover:border-line-strong transition-colors cursor-pointer"
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-medium text-subtle">السعة الاستيعابية</span>
            <span className="grid size-7 place-items-center rounded-lg bg-surface text-subtle">
              <Users className="size-4" />
            </span>
          </div>
          <div className="mt-2 flex items-baseline gap-1.5">
            <span className="text-2xl font-semibold text-white tabnum">{metrics.totalCapacity}</span>
            <span className="text-[10px] text-muted">متدرب كحد أقصى</span>
          </div>
        </button>
      </div>

      {/* Clean Segmented Tab Strip */}
      <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-line bg-surface p-1">
        {items.map((item) => {
          const isActive = active === item.value;
          const Icon = item.icon;
          return (
            <button
              key={item.value}
              type="button"
              onClick={() => onTabChange(item.value)}
              className={cn(
                "flex items-center gap-2 rounded-lg px-3.5 py-1.5 text-xs font-medium transition-colors",
                isActive
                  ? "bg-panel text-white border border-line shadow-xs"
                  : "text-subtle hover:text-white hover:bg-panel/50 border border-transparent",
              )}
            >
              <Icon className={cn("size-4", isActive ? "text-primary" : "text-subtle")} />
              <span>{item.label}</span>
              {item.badge !== undefined && (
                <span className="ms-1 rounded bg-surface-elevated px-1.5 py-0.5 text-[10px] font-mono text-subtle">
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Tab Panels */}
      {active === "trainers" ? (
        <TrainersTab />
      ) : active === "schedule" ? (
        <ScheduleTab />
      ) : active === "profits" ? (
        <ClassProfitsTab />
      ) : active === "plans" ? (
        <PlansTab />
      ) : (
        <ClassesTab />
      )}

      {createPlanOpen && (
        <PlanFormModal
          open={createPlanOpen}
          defaultCategory="academy"
          onClose={() => setCreatePlanOpen(false)}
          onSaved={() => {
            setCreatePlanOpen(false);
            reloadMetrics();
          }}
        />
      )}
    </div>
  );
}