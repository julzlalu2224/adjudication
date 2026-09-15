import { cn } from "@/lib/utils";
import type { CaseStats } from "@/types";
import type { LucideIcon } from "lucide-react";
import { FileText, FolderOpen, ListChecks, CheckCircle2, CircleDot, CalendarClock } from "lucide-react";

function Stat({
  icon: Icon,
  label,
  value,
  sub,
  tone,
}: {
  icon: LucideIcon;
  label: string;
  value: string | number;
  sub?: string;
  tone?: "default" | "amber" | "red";
}) {
  return (
    <div className="flex items-center gap-3 rounded-2xl border border-border bg-surface p-4 shadow-sm">
      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-panel">
        <Icon className="h-4 w-4 text-muted" />
      </div>
      <div className="min-w-0">
        <p className="text-xs font-medium uppercase tracking-wide text-muted">{label}</p>
        <p
          className={cn(
            "text-lg font-semibold leading-tight tabular-nums",
            tone === "amber" && "text-amber-600 dark:text-amber-400",
            tone === "red" && "text-red-600 dark:text-red-400",
            (!tone || tone === "default") && "text-fg"
          )}
        >
          {value}
          {sub && <span className="ml-1 text-xs font-normal text-muted">{sub}</span>}
        </p>
      </div>
    </div>
  );
}

export function QuickStats({ stats }: { stats: CaseStats }) {
  const days = stats.days_remaining;
  const daysValue =
    days === null ? "—" : days < 0 ? `${Math.abs(days)}` : `${days}`;
  const daysSub =
    days === null ? "" : days < 0 ? "days overdue" : "days left";
  const daysTone: "default" | "amber" | "red" =
    days === null ? "default" : days < 0 ? "red" : days <= 7 ? "amber" : "default";

  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
      <Stat icon={FileText} label="Documents" value={stats.documents} />
      <Stat icon={FolderOpen} label="Evidence" value={stats.evidence} />
      <Stat icon={ListChecks} label="Progress" value={`${stats.progress_pct}%`} />
      <Stat
        icon={CheckCircle2}
        label="Stages"
        value={stats.completed_stages}
        sub={`/ ${stats.total_stages}`}
      />
      <Stat icon={CircleDot} label="Open tasks" value={stats.open_tasks} />
      <Stat
        icon={CalendarClock}
        label="Decision"
        value={daysValue}
        sub={daysSub}
        tone={daysTone}
      />
    </div>
  );
}
