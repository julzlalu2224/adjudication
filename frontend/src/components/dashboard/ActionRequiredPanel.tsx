import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { DashboardCaseRow } from "@/components/dashboard/DashboardCaseRow";
import type { ActionRequiredItem } from "@/types";
import { ListChecks, CheckCircle2 } from "lucide-react";

export function ActionRequiredPanel({
  items,
  basePath,
}: {
  items: ActionRequiredItem[];
  basePath: string;
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <ListChecks className="h-4 w-4 text-muted" /> Action required
        </CardTitle>
        {items.length > 0 && (
          <span className="rounded-full bg-amber-50 px-2 py-0.5 text-xs font-semibold text-amber-700 dark:bg-amber-500/10 dark:text-amber-400">
            {items.length}
          </span>
        )}
      </CardHeader>
      <CardContent>
        {items.length === 0 ? (
          <EmptyState
            icon={CheckCircle2}
            title="Nothing outstanding"
            description="You're up to date on all your cases."
          />
        ) : (
          <div className="space-y-0.5">
            {items.map((item, i) => (
              <DashboardCaseRow
                key={`${item.case_id}-${item.category}-${i}`}
                href={`${basePath}/${item.case_id}`}
                title={item.action}
                reference={item.case_reference}
                stageTitle={item.stage_title}
              />
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
