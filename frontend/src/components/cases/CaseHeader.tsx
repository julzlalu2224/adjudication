import { StatusBadge } from "@/components/ui/StatusBadge";
import { cn, formatDate, formatMoney, titleCase } from "@/lib/utils";
import type { AdjudicationCase, CaseIntelligence } from "@/types";
import { Gavel, Layers, Flag, Scale, CalendarClock, User, UserCheck } from "lucide-react";

const priorityTone: Record<string, "default" | "amber" | "red"> = {
  critical: "red",
  attention: "amber",
  healthy: "default",
};

function MetaBadge({
  icon: Icon,
  label,
  value,
  tone,
}: {
  icon: typeof Gavel;
  label: string;
  value: string;
  tone?: "default" | "amber" | "red";
}) {
  return (
    <div className="inline-flex items-center gap-2 rounded-xl border border-border bg-surface px-3 py-1.5 shadow-sm">
      <Icon className="h-3.5 w-3.5 text-muted" />
      <span className="text-xs text-muted">{label}</span>
      <span
        className={cn(
          "text-xs font-semibold",
          tone === "amber" && "text-amber-600 dark:text-amber-400",
          tone === "red" && "text-red-600 dark:text-red-400",
          (!tone || tone === "default") && "text-fg"
        )}
      >
        {value}
      </span>
    </div>
  );
}

export function CaseHeader({
  caseData: c,
  priority,
  waitingOn,
  action,
  decisionTone,
}: {
  caseData: AdjudicationCase;
  priority: CaseIntelligence["priority"];
  /** Who currently owns the next action — from ResponsibilityService. */
  waitingOn?: string | null;
  action?: React.ReactNode;
  decisionTone?: "default" | "amber" | "red";
}) {
  const priorityToneValue = priorityTone[priority.level] ?? "default";
  const versus =
    c.claimant_name && c.respondent_name
      ? `${c.claimant_name} v ${c.respondent_name}`
      : c.title;

  return (
    <div className="rounded-2xl border border-border bg-surface p-6 shadow-sm">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="rounded-lg bg-panel px-2 py-0.5 font-mono text-xs font-medium text-muted">
              {c.case_reference}
            </span>
            <StatusBadge status={c.status} />
          </div>
          <h1 className="mt-2 text-2xl font-semibold tracking-tight text-fg">{c.title}</h1>
          {c.claimant_name && c.respondent_name && (
            <p className="mt-1 text-sm text-muted">{versus}</p>
          )}
        </div>
        {action && <div className="shrink-0">{action}</div>}
      </div>

      {/* Meta badges */}
      <div className="mt-5 flex flex-wrap gap-2">
        <MetaBadge icon={Layers} label="Stage" value={titleCase(c.stage)} />
        <MetaBadge icon={Flag} label="Priority" value={priority.label} tone={priorityToneValue} />
        {c.dispute_type && <MetaBadge icon={Scale} label="Type" value={c.dispute_type} />}
        {c.decision_due_date && (
          <MetaBadge
            icon={CalendarClock}
            label="Decision due"
            value={formatDate(c.decision_due_date)}
            tone={decisionTone}
          />
        )}
        {c.amount_in_dispute && (
          <MetaBadge icon={Gavel} label="In dispute" value={formatMoney(c.amount_in_dispute, c.currency)} />
        )}
        {c.assigned_admin?.name && (
          <MetaBadge icon={User} label="Assigned" value={c.assigned_admin.name} />
        )}
        {waitingOn && (
          <MetaBadge icon={UserCheck} label="Waiting on" value={waitingOn} tone="amber" />
        )}
      </div>
    </div>
  );
}
