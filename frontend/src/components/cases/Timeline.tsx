"use client";

import { cn, formatDate } from "@/lib/utils";
import type { WorkflowItem } from "@/types";
import { Check, Clock, AlertTriangle, MinusCircle, Circle, User } from "lucide-react";
import { motion, useReducedMotion } from "framer-motion";

const statusConfig: Record<
  string,
  {
    dot: string;
    badge: string;
    label: string;
    icon: typeof Check;
  }
> = {
  completed: {
    dot: "bg-emerald-500 border-emerald-500 text-white shadow-emerald-200 dark:shadow-emerald-900",
    badge: "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-500/10 dark:text-emerald-400 dark:border-emerald-500/20",
    label: "Completed",
    icon: Check,
  },
  in_progress: {
    dot: "bg-blue-500 border-blue-500 text-white shadow-blue-200 dark:shadow-blue-900",
    badge: "bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-500/10 dark:text-blue-400 dark:border-blue-500/20",
    label: "In Progress",
    icon: Clock,
  },
  waiting: {
    dot: "bg-amber-400 border-amber-400 text-white shadow-amber-100 dark:shadow-amber-900",
    badge: "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-500/10 dark:text-amber-400 dark:border-amber-500/20",
    label: "Waiting",
    icon: Clock,
  },
  overdue: {
    dot: "bg-red-500 border-red-500 text-white shadow-red-200 dark:shadow-red-900",
    badge: "bg-red-50 text-red-700 border-red-200 dark:bg-red-500/10 dark:text-red-400 dark:border-red-500/20",
    label: "Overdue",
    icon: AlertTriangle,
  },
  not_applicable: {
    dot: "bg-surface border-border text-muted",
    badge: "bg-panel text-muted border-border",
    label: "N/A",
    icon: MinusCircle,
  },
  not_started: {
    dot: "bg-surface border-border text-subtle",
    badge: "bg-panel text-muted border-border",
    label: "Not started",
    icon: Circle,
  },
};

function getConfig(status: string) {
  return statusConfig[status] ?? statusConfig.not_started;
}

function isActiveStatus(status: string) {
  return status === "in_progress" || status === "waiting" || status === "overdue";
}

export function Timeline({
  items,
  onComplete,
  canManage,
}: {
  items: WorkflowItem[];
  onComplete?: (item: WorkflowItem) => void;
  canManage?: boolean;
}) {
  const reduce = useReducedMotion();

  return (
    <ol className="relative space-y-0">
      {items.map((item, idx) => {
        const cfg = getConfig(item.status);
        const Icon = cfg.icon;
        const isLast = idx === items.length - 1;
        const active = isActiveStatus(item.status);
        const done = item.status === "completed";
        const na = item.status === "not_applicable";

        return (
          <motion.li
            key={item.id}
            className="relative flex gap-5"
            initial={reduce ? false : { opacity: 0, y: 10 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.1 }}
            transition={{ duration: 0.4, delay: idx * 0.06, ease: [0.16, 1, 0.3, 1] }}
          >
            {/* Connector */}
            <div className="relative flex flex-col items-center">
              {/* Dot */}
              <div
                className={cn(
                  "z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-2 shadow-sm transition-colors",
                  cfg.dot,
                  active && "ring-4 ring-offset-2 ring-offset-background",
                  active && item.status === "in_progress" && "ring-blue-200 dark:ring-blue-900",
                  active && item.status === "waiting" && "ring-amber-100 dark:ring-amber-900",
                  active && item.status === "overdue" && "ring-red-200 dark:ring-red-900",
                )}
              >
                <Icon className="h-3.5 w-3.5" />
              </div>
              {/* Line */}
              {!isLast && (
                <div className={cn(
                  "mt-1 w-px flex-1 min-h-[2rem]",
                  done ? "bg-emerald-300 dark:bg-emerald-700" : "bg-border"
                )} />
              )}
            </div>

            {/* Card */}
            <div
              className={cn(
                "mb-4 flex-1 rounded-2xl border p-4 transition-colors",
                active
                  ? "border-border bg-surface shadow-sm"
                  : done
                  ? "border-border bg-surface"
                  : na
                  ? "border-dashed border-border bg-background opacity-60"
                  : "border-border bg-surface/60"
              )}
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <p
                      className={cn(
                        "text-sm font-semibold leading-snug",
                        na ? "text-muted line-through" : "text-fg"
                      )}
                    >
                      {item.title}
                    </p>
                    {item.status === "in_progress" && (
                      <span className="rounded-full bg-fg px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-background">
                        Current
                      </span>
                    )}
                  </div>
                </div>
                <span
                  className={cn(
                    "inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium",
                    cfg.badge
                  )}
                >
                  <span className="h-1.5 w-1.5 rounded-full bg-current opacity-80" />
                  {cfg.label}
                </span>
              </div>

              {/* Meta chips */}
              <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1">
                {item.deadline_date && (
                  <span
                    className={cn(
                      "inline-flex items-center gap-1 text-xs",
                      item.status === "overdue"
                        ? "text-red-600 dark:text-red-400 font-medium"
                        : "text-muted"
                    )}
                  >
                    <Clock className="h-3 w-3" />
                    Deadline: {formatDate(item.deadline_date)}
                  </span>
                )}
                {item.completed_at && (
                  <span className="inline-flex items-center gap-1 text-xs text-emerald-600 dark:text-emerald-400">
                    <Check className="h-3 w-3" />
                    {formatDate(item.completed_at)}
                  </span>
                )}
                {item.responsible_party && (
                  <span className="inline-flex items-center gap-1 text-xs text-muted">
                    <User className="h-3 w-3" />
                    {item.responsible_party}
                  </span>
                )}
              </div>

              {item.notes && (
                <p className="mt-2 text-xs text-muted leading-relaxed border-t border-border pt-2">
                  {item.notes}
                </p>
              )}

              {canManage &&
                onComplete &&
                item.status !== "completed" &&
                item.status !== "not_applicable" && (
                  <button
                    onClick={() => onComplete(item)}
                    className="mt-3 inline-flex items-center gap-1 rounded-lg border border-border bg-panel px-3 py-1.5 text-xs font-medium text-fg transition-colors hover:bg-fg hover:text-background hover:border-fg cursor-pointer"
                  >
                    <Check className="h-3 w-3" />
                    Mark complete
                  </button>
                )}
            </div>
          </motion.li>
        );
      })}
    </ol>
  );
}
