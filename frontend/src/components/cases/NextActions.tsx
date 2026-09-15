import { cn } from "@/lib/utils";
import type { NextAction } from "@/types";
import { ArrowRight, AlertTriangle, Circle, Clock } from "lucide-react";

const toneConfig = {
  critical: { icon: AlertTriangle, cls: "text-red-600 dark:text-red-400" },
  active: { icon: Clock, cls: "text-blue-600 dark:text-blue-400" },
  upcoming: { icon: Circle, cls: "text-muted" },
} as const;

export function NextActions({ actions }: { actions: NextAction[] }) {
  return (
    <ul className="space-y-1">
      {actions.map((a, i) => {
        const cfg = toneConfig[a.tone];
        const Icon = cfg.icon;
        return (
          <li
            key={i}
            className="group flex items-center gap-3 rounded-xl px-2 py-2 transition-colors hover:bg-panel/60"
          >
            <Icon className={cn("h-4 w-4 shrink-0", cfg.cls)} />
            <span className="min-w-0 flex-1 truncate text-sm text-fg">{a.label}</span>
            <ArrowRight className="h-3.5 w-3.5 shrink-0 text-subtle opacity-0 transition-opacity group-hover:opacity-100" />
          </li>
        );
      })}
    </ul>
  );
}
