import type { ReactNode } from "react";
import { ArrowDownRight, ArrowUpRight } from "lucide-react";
import { cn } from "@/utils/cn";
import { ACCENT_TINTS, type Accent } from "./accent";
import { Card } from "./card";

export interface StatCardProps {
  title: string;
  value: string;
  icon: ReactNode;
  accent: Accent;
  subtitle?: ReactNode;
  delta?: string;
  deltaDir?: "up" | "down";
  trendLabel?: string;
}

export function StatCard({ title, value, icon, accent, subtitle, delta, deltaDir = "up", trendLabel }: StatCardProps) {
  const up = deltaDir === "up";

  return (
    <Card interactive className="p-4 sm:p-5 relative overflow-hidden group border-line bg-panel hover:border-line-strong transition-colors">
      <div className="flex items-start justify-between gap-3">
        <span
          aria-hidden
          className={cn(
            "grid size-9 sm:size-10 place-items-center rounded-xl border border-white/10 shadow-xs",
            ACCENT_TINTS[accent]
          )}
        >
          {icon}
        </span>
        {delta && (
          <span
            className={cn(
              "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] sm:text-[11px] font-bold tabnum border",
              up
                ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/20"
                : "bg-red/10 text-red border-red/20"
            )}
          >
            <bdi dir="ltr" className="inline-flex items-center gap-0.5">
              {up ? <ArrowUpRight className="size-3" /> : <ArrowDownRight className="size-3" />}
              {delta}
            </bdi>
          </span>
        )}
      </div>

      <p className="mt-3 text-2xl sm:text-3xl font-extrabold tracking-tight tabnum text-white">{value}</p>
      
      <p className="mt-1 flex items-baseline gap-1.5 text-xs sm:text-sm text-subtle">
        <span className="font-medium text-slate-300">{title}</span>
        {trendLabel && <span className="text-[10px] sm:text-[11px] text-muted font-normal">• {trendLabel}</span>}
      </p>
      {subtitle && <p className="mt-0.5 text-[10px] sm:text-[11px] font-medium text-muted">{subtitle}</p>}
    </Card>
  );
}
