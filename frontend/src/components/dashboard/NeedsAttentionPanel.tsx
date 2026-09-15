"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { DashboardCaseRow } from "@/components/dashboard/DashboardCaseRow";
import { formatDate } from "@/lib/utils";
import type { BlockedCaseSummary, DashboardCaseSummary, NeedsAttention } from "@/types";
import { AlertTriangle, ShieldAlert, CalendarClock, CalendarDays } from "lucide-react";
import { useState } from "react";

interface Section {
  key: string;
  label: string;
  icon: typeof AlertTriangle;
  items: DashboardCaseSummary[];
  tone: "red" | "amber";
  renderRight?: (item: DashboardCaseSummary) => React.ReactNode;
  renderDetail?: (item: DashboardCaseSummary) => React.ReactNode;
}

export function NeedsAttentionPanel({
  data,
  basePath,
}: {
  data: NeedsAttention;
  basePath: string;
}) {
  const [open, setOpen] = useState<string | null>(null);

  const sections: Section[] = [
    {
      key: "overdue",
      label: "Overdue stages",
      icon: AlertTriangle,
      items: data.overdue_stages,
      tone: "red",
      renderRight: (i) => (
        <span className="text-xs font-medium text-red-600 dark:text-red-400">
          {i.deadline_date ? formatDate(i.deadline_date) : "Overdue"}
        </span>
      ),
    },
    ...(data.blocked_by_validation
      ? [
          {
            key: "blocked",
            label: "Blocked by validation",
            icon: ShieldAlert,
            items: data.blocked_by_validation,
            tone: "amber" as const,
            renderDetail: (i: DashboardCaseSummary) => {
              const reasons = (i as BlockedCaseSummary).blocked_reasons;
              return (
                <p className="truncate px-3 pb-1.5 text-xs text-muted">
                  {reasons[0]}
                  {reasons.length > 1 ? ` +${reasons.length - 1} more` : ""}
                </p>
              );
            },
          },
        ]
      : []),
    {
      key: "today",
      label: "Decision due today",
      icon: CalendarClock,
      items: data.decision_due_today,
      tone: "red",
    },
    {
      key: "week",
      label: "Decision due this week",
      icon: CalendarDays,
      items: data.decision_due_this_week,
      tone: "amber",
    },
  ];

  const totalCount = sections.reduce((sum, s) => sum + s.items.length, 0);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <AlertTriangle className="h-4 w-4 text-muted" /> Needs attention
        </CardTitle>
        <span className="text-xs text-muted">{totalCount} item{totalCount === 1 ? "" : "s"}</span>
      </CardHeader>
      <CardContent className="space-y-1">
        {totalCount === 0 ? (
          <p className="py-4 text-center text-sm text-muted">
            Nothing needs attention right now — you&apos;re all caught up.
          </p>
        ) : (
          sections.map((s) => {
            if (s.items.length === 0) return null;
            const Icon = s.icon;
            const isOpen = open === s.key;
            return (
              <div key={s.key}>
                <button
                  onClick={() => setOpen(isOpen ? null : s.key)}
                  className="flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left transition-colors hover:bg-panel/60 cursor-pointer"
                >
                  <span className="flex items-center gap-2 text-sm font-medium text-fg">
                    <Icon
                      className={
                        s.tone === "red"
                          ? "h-4 w-4 text-red-500"
                          : "h-4 w-4 text-amber-500"
                      }
                    />
                    {s.label}
                  </span>
                  <span
                    className={
                      s.tone === "red"
                        ? "rounded-full bg-red-50 px-2 py-0.5 text-xs font-semibold text-red-700 dark:bg-red-500/10 dark:text-red-400"
                        : "rounded-full bg-amber-50 px-2 py-0.5 text-xs font-semibold text-amber-700 dark:bg-amber-500/10 dark:text-amber-400"
                    }
                  >
                    {s.items.length}
                  </span>
                </button>
                {isOpen && (
                  <div className="max-h-64 space-y-0.5 overflow-y-auto pb-2 pl-2">
                    {s.items.map((item) => (
                      <div key={item.case_id}>
                        <DashboardCaseRow
                          href={`${basePath}/${item.case_id}`}
                          title={item.title}
                          reference={item.case_reference}
                          clientCompany={item.client_company}
                          stageTitle={item.stage_title}
                          right={s.renderRight?.(item)}
                        />
                        {s.renderDetail?.(item)}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })
        )}
      </CardContent>
    </Card>
  );
}
