import { cn } from "@/lib/utils";
import { titleCase } from "@/lib/utils";

type Tone = "neutral" | "blue" | "green" | "amber" | "red" | "purple";

const tones: Record<Tone, string> = {
  neutral: "bg-fg/5 text-muted border-border",
  blue: "bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20",
  green: "bg-green-500/10 text-green-600 dark:text-green-400 border-green-500/20",
  amber: "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20",
  red: "bg-red-500/10 text-red-600 dark:text-red-400 border-red-500/20",
  purple: "bg-purple-500/10 text-purple-600 dark:text-purple-400 border-purple-500/20",
};

const statusTone: Record<string, Tone> = {
  // case statuses
  draft: "neutral",
  open: "blue",
  active: "blue",
  awaiting_client: "amber",
  awaiting_response: "amber",
  decision_pending: "purple",
  decided: "green",
  enforcement: "red",
  closed: "neutral",
  cancelled: "neutral",
  // workflow statuses
  not_started: "neutral",
  in_progress: "blue",
  waiting: "amber",
  completed: "green",
  overdue: "red",
  not_applicable: "neutral",
  // Pre-Adjudication assessment statuses — a staff-recorded outcome, never
  // a system-determined legal conclusion (see CaseAdjudicationAssessment).
  in_review: "blue",
  further_information_required: "amber",
  potential_issue_identified: "amber",
  ready_to_proceed: "green",
  do_not_proceed_manual_decision: "red",
};

export function StatusBadge({
  status,
  label,
  className,
}: {
  status: string;
  label?: string;
  className?: string;
}) {
  const tone = statusTone[status] ?? "neutral";
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap",
        tones[tone],
        className
      )}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current opacity-70" />
      {label ?? titleCase(status)}
    </span>
  );
}
