import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { cn, formatDate } from "@/lib/utils";
import type { UpcomingDecisionSummary } from "@/types";
import { Gavel } from "lucide-react";
import Link from "next/link";

export function UpcomingDecisionsPanel({
  items,
  basePath,
}: {
  items: UpcomingDecisionSummary[];
  basePath: string;
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Gavel className="h-4 w-4 text-muted" /> Upcoming decisions
        </CardTitle>
      </CardHeader>
      <CardContent>
        {items.length === 0 ? (
          <p className="py-4 text-center text-sm text-muted">No decisions due soon.</p>
        ) : (
          <ul className="space-y-1">
            {items.map((item) => (
              <li key={item.case_id}>
                <Link
                  href={`${basePath}/${item.case_id}`}
                  className="flex items-center justify-between gap-3 rounded-xl px-3 py-2.5 transition-colors hover:bg-panel/60"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-fg">{item.case_reference}</p>
                    <p className="mt-0.5 truncate text-xs text-muted">{item.client_company}</p>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <StatusBadge status="neutral" label={item.priority.label} />
                    <span
                      className={cn(
                        "rounded-lg px-2 py-0.5 text-xs font-semibold tabular-nums",
                        item.days_remaining !== null && item.days_remaining <= 3
                          ? "bg-red-50 text-red-700 dark:bg-red-500/10 dark:text-red-400"
                          : "bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-400"
                      )}
                    >
                      {item.days_remaining === 0 ? "Today" : `${item.days_remaining}d`}
                    </span>
                  </div>
                </Link>
                <p className="px-3 text-xs text-subtle">{formatDate(item.decision_due_date)}</p>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
