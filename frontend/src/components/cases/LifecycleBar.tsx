"use client";

import { cn } from "@/lib/utils";
import type { WorkflowItem } from "@/types";
import { Check, Clock, AlertTriangle, MinusCircle, Circle } from "lucide-react";

const statusDot: Record<string, string> = {
  completed: "bg-emerald-500 border-emerald-500 text-white",
  in_progress: "bg-blue-500 border-blue-500 text-white",
  waiting: "bg-amber-400 border-amber-400 text-white",
  overdue: "bg-red-500 border-red-500 text-white",
  not_applicable: "bg-surface border-border text-subtle",
  not_started: "bg-surface border-border text-subtle",
};

const statusIcon: Record<string, typeof Check> = {
  completed: Check,
  in_progress: Clock,
  waiting: Clock,
  overdue: AlertTriangle,
  not_applicable: MinusCircle,
  not_started: Circle,
};

export function LifecycleBar({
  items,
  selectedId,
  onSelect,
}: {
  items: WorkflowItem[];
  selectedId?: number;
  onSelect: (id: number) => void;
}) {
  return (
    <div className="overflow-x-auto rounded-2xl border border-border bg-surface p-4 shadow-sm">
      <ol className="flex min-w-max items-start gap-0">
        {items.map((item, idx) => {
          const Icon = statusIcon[item.status] ?? Circle;
          const isLast = idx === items.length - 1;
          const selected = item.id === selectedId;
          const done = item.status === "completed";
          return (
            <li key={item.id} className="flex items-start">
              <button
                onClick={() => onSelect(item.id)}
                className="group flex w-24 flex-col items-center gap-2 text-center cursor-pointer"
              >
                <span
                  className={cn(
                    "flex h-8 w-8 items-center justify-center rounded-full border-2 transition-transform group-hover:scale-110",
                    statusDot[item.status] ?? statusDot.not_started,
                    selected && "ring-2 ring-fg ring-offset-2 ring-offset-surface"
                  )}
                >
                  <Icon className="h-4 w-4" />
                </span>
                <span
                  className={cn(
                    "line-clamp-2 text-[11px] leading-tight transition-colors",
                    selected ? "font-semibold text-fg" : "text-muted group-hover:text-fg"
                  )}
                >
                  {item.title}
                </span>
              </button>
              {!isLast && (
                <span
                  className={cn(
                    "mt-4 h-0.5 w-6 shrink-0 rounded-full",
                    done ? "bg-emerald-400 dark:bg-emerald-600" : "bg-border"
                  )}
                />
              )}
            </li>
          );
        })}
      </ol>
    </div>
  );
}
