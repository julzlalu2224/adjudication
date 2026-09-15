"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { ActivityFeed } from "@/components/dashboard/ActivityFeed";
import { cn, formatDate, formatMoney } from "@/lib/utils";
import { daysUntil } from "@/lib/case";
import type { AdjudicationCase, Responsibility } from "@/types";
import { CalendarClock, UserCheck } from "lucide-react";

interface Deadline {
  id: string;
  title: string;
  date: string;
}

function collectDeadlines(c: AdjudicationCase): Deadline[] {
  const list: Deadline[] = [];
  for (const i of c.workflow_items ?? []) {
    if (i.deadline_date && i.status !== "completed" && i.status !== "not_applicable") {
      list.push({ id: `wf-${i.id}`, title: i.title, date: i.deadline_date });
    }
  }
  if (c.decision_due_date) {
    list.push({ id: "decision", title: "Decision due", date: c.decision_due_date });
  }
  return list
    .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
    .slice(0, 5);
}

function DeadlineChip({ date }: { date: string }) {
  const d = daysUntil(date);
  const tone =
    d === null ? "muted" : d < 0 ? "red" : d <= 7 ? "amber" : "muted";
  const text =
    d === null ? formatDate(date) : d < 0 ? `${Math.abs(d)}d ago` : d === 0 ? "Today" : `${d}d`;
  return (
    <span
      className={cn(
        "shrink-0 rounded-lg px-2 py-0.5 text-xs font-medium tabular-nums",
        tone === "red" && "bg-red-50 text-red-700 dark:bg-red-500/10 dark:text-red-400",
        tone === "amber" && "bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-400",
        tone === "muted" && "bg-panel text-muted"
      )}
    >
      {text}
    </span>
  );
}

function SummaryRow({ label, value }: { label: string; value?: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <dt className="text-xs text-muted">{label}</dt>
      <dd className="truncate text-right text-sm font-medium text-fg">
        {value || <span className="font-normal text-subtle">—</span>}
      </dd>
    </div>
  );
}

export function CaseSidebar({
  caseData: c,
  responsibility,
  quickActions,
  showActivity = true,
}: {
  caseData: AdjudicationCase;
  responsibility?: Responsibility;
  quickActions?: React.ReactNode;
  showActivity?: boolean;
}) {
  const deadlines = collectDeadlines(c);
  const activities = (c.activities ?? []).slice(0, 5);

  return (
    <div className="space-y-6 lg:sticky lg:top-20">
      {responsibility && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <UserCheck className="h-4 w-4 text-muted" /> Responsibility
            </CardTitle>
          </CardHeader>
          <CardContent>
            <dl className="space-y-3">
              <SummaryRow
                label="Current owner"
                value={
                  responsibility.current_owner ? (
                    <span className="rounded-full bg-accent-subtle px-2 py-0.5 text-xs font-semibold text-accent">
                      {responsibility.current_owner}
                    </span>
                  ) : undefined
                }
              />
              <SummaryRow label="Waiting on" value={responsibility.waiting_on} />
              <SummaryRow label="Current stage" value={responsibility.current_stage} />
              <SummaryRow label="Next stage" value={responsibility.next_stage} />
              <SummaryRow
                label="Decision due"
                value={
                  responsibility.decision_due ? (
                    <span
                      className={cn(
                        responsibility.decision_days_remaining !== null &&
                          responsibility.decision_days_remaining < 0 &&
                          "text-red-600 dark:text-red-400",
                        responsibility.decision_days_remaining !== null &&
                          responsibility.decision_days_remaining >= 0 &&
                          responsibility.decision_days_remaining <= 7 &&
                          "text-amber-600 dark:text-amber-400"
                      )}
                    >
                      {formatDate(responsibility.decision_due)}
                    </span>
                  ) : undefined
                }
              />
            </dl>
          </CardContent>
        </Card>
      )}

      {quickActions && (
        <Card>
          <CardHeader>
            <CardTitle>Quick actions</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-2">{quickActions}</CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Case summary</CardTitle>
        </CardHeader>
        <CardContent>
          <dl className="space-y-3">
            <SummaryRow label="Reference" value={c.case_reference} />
            <SummaryRow label="Client" value={c.client_company?.name} />
            <SummaryRow label="Dispute" value={c.dispute_type} />
            <SummaryRow label="Amount" value={formatMoney(c.amount_in_dispute, c.currency)} />
            <SummaryRow label="Adjudicator" value={c.adjudicator_name} />
            <SummaryRow label="Assigned" value={c.assigned_admin?.name} />
            <SummaryRow label="Notice" value={formatDate(c.notice_date)} />
            <SummaryRow label="Referral" value={formatDate(c.referral_date)} />
          </dl>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Upcoming deadlines</CardTitle>
          <CalendarClock className="h-4 w-4 text-muted" />
        </CardHeader>
        <CardContent>
          {deadlines.length === 0 ? (
            <p className="text-sm text-muted">No upcoming deadlines.</p>
          ) : (
            <ul className="space-y-3">
              {deadlines.map((d) => (
                <li key={d.id} className="flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-fg">{d.title}</p>
                    <p className="text-xs text-muted">{formatDate(d.date)}</p>
                  </div>
                  <DeadlineChip date={d.date} />
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      {showActivity && (
        <Card>
          <CardHeader>
            <CardTitle>Recent activity</CardTitle>
          </CardHeader>
          <CardContent>
            <ActivityFeed items={activities} />
          </CardContent>
        </Card>
      )}
    </div>
  );
}
