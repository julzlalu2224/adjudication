"use client";

import { initials, relativeTime, titleCase } from "@/lib/utils";
import type { ActivityLog } from "@/types";
import { EmptyState } from "@/components/ui/EmptyState";
import { Activity } from "lucide-react";
import { motion, useReducedMotion } from "framer-motion";

const avatarColors = [
  "bg-blue-100 text-blue-700 dark:bg-blue-500/20 dark:text-blue-400",
  "bg-violet-100 text-violet-700 dark:bg-violet-500/20 dark:text-violet-400",
  "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-400",
  "bg-amber-100 text-amber-700 dark:bg-amber-500/20 dark:text-amber-400",
  "bg-rose-100 text-rose-700 dark:bg-rose-500/20 dark:text-rose-400",
  "bg-cyan-100 text-cyan-700 dark:bg-cyan-500/20 dark:text-cyan-400",
];

function avatarColor(name?: string) {
  if (!name) return "bg-panel text-muted";
  const code = name.charCodeAt(0) + (name.charCodeAt(1) || 0);
  return avatarColors[code % avatarColors.length];
}

export function ActivityFeed({ items }: { items: ActivityLog[] }) {
  const reduce = useReducedMotion();

  if (!items.length) {
    return (
      <EmptyState
        icon={Activity}
        title="No activity yet"
        description="Activity on cases will appear here."
      />
    );
  }

  return (
    <ul className="space-y-0">
      {items.map((item, idx) => (
        <motion.li
          key={item.id}
          className="relative flex gap-3 pb-5 last:pb-0"
          initial={reduce ? false : { opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{
            duration: 0.35,
            delay: idx * 0.05,
            ease: [0.16, 1, 0.3, 1],
          }}
        >
          {/* Connector line */}
          {idx < items.length - 1 && (
            <span className="absolute left-[15px] top-8 bottom-0 w-px bg-border" />
          )}

          {/* Avatar */}
          <div
            className={`relative z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[10px] font-semibold ${avatarColor(item.user?.name)}`}
          >
            {initials(item.user?.name)}
          </div>

          {/* Content */}
          <div className="min-w-0 flex-1 pt-1">
            <p className="text-sm text-fg leading-snug">
              {item.description ?? titleCase(item.action)}
            </p>
            <p className="mt-0.5 text-xs text-muted">
              <span className="font-medium text-fg/80">
                {item.user?.name ?? "System"}
              </span>
              {" · "}
              {relativeTime(item.created_at)}
            </p>
          </div>
        </motion.li>
      ))}
    </ul>
  );
}
