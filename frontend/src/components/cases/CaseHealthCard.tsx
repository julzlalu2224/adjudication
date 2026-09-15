import { cn } from "@/lib/utils";
import type { CaseIntelligence } from "@/types";
import { ShieldCheck, AlertTriangle, AlertOctagon } from "lucide-react";

type Health = CaseIntelligence["health"];

const config = {
  healthy: {
    icon: ShieldCheck,
    ring: "border-emerald-200 dark:border-emerald-500/25",
    chip: "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400",
    dot: "bg-emerald-500",
    iconWrap: "bg-emerald-100 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400",
  },
  attention: {
    icon: AlertTriangle,
    ring: "border-amber-200 dark:border-amber-500/25",
    chip: "bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-400",
    dot: "bg-amber-500",
    iconWrap: "bg-amber-100 text-amber-600 dark:bg-amber-500/15 dark:text-amber-400",
  },
  critical: {
    icon: AlertOctagon,
    ring: "border-red-200 dark:border-red-500/25",
    chip: "bg-red-50 text-red-700 dark:bg-red-500/10 dark:text-red-400",
    dot: "bg-red-500",
    iconWrap: "bg-red-100 text-red-600 dark:bg-red-500/15 dark:text-red-400",
  },
} as const;

export function CaseHealthCard({ health }: { health: Health }) {
  const c = config[health.level];
  const Icon = c.icon;

  return (
    <div className={cn("rounded-2xl border bg-surface p-5 shadow-sm", c.ring)}>
      <div className="flex items-center gap-3">
        <div className={cn("flex h-10 w-10 shrink-0 items-center justify-center rounded-xl", c.iconWrap)}>
          <Icon className="h-5 w-5" />
        </div>
        <div>
          <p className="text-xs font-medium uppercase tracking-wide text-muted">Case health</p>
          <p className="text-lg font-semibold leading-tight text-fg">{health.label}</p>
        </div>
      </div>
      <ul className="mt-4 space-y-1.5">
        {health.reasons.slice(0, 4).map((r, i) => (
          <li key={i} className="flex items-start gap-2 text-sm text-muted">
            <span className={cn("mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full", c.dot)} />
            {r}
          </li>
        ))}
      </ul>
    </div>
  );
}
