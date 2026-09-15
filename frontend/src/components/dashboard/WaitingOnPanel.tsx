import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { DashboardCaseRow } from "@/components/dashboard/DashboardCaseRow";
import type { WaitingOnBuckets, WaitingOnRole } from "@/types";
import { Users } from "lucide-react";

const ROLE_ORDER: WaitingOnRole[] = [
  "Referring Party",
  "Responding Party",
  "Adjudicator",
  "Adjudicator Nominating Body",
  "Adjudication Services",
];

export function WaitingOnPanel({
  data,
  basePath,
}: {
  data: WaitingOnBuckets;
  basePath: string;
}) {
  const nonEmpty = ROLE_ORDER.filter((role) => data[role]?.length > 0);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Users className="h-4 w-4 text-muted" /> Waiting on
        </CardTitle>
      </CardHeader>
      <CardContent>
        {nonEmpty.length === 0 ? (
          <p className="py-4 text-center text-sm text-muted">No active cases to show.</p>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2">
            {nonEmpty.map((role) => {
              const items = data[role];
              return (
                <div key={role} className="rounded-xl border border-border p-3">
                  <div className="mb-1.5 flex items-center justify-between">
                    <p className="text-xs font-semibold uppercase tracking-wide text-muted">{role}</p>
                    <span className="rounded-full bg-panel px-1.5 py-0.5 text-xs font-medium text-muted">
                      {items.length}
                    </span>
                  </div>
                  <div className="space-y-0.5">
                    {items.slice(0, 3).map((item) => (
                      <DashboardCaseRow
                        key={item.case_id}
                        href={`${basePath}/${item.case_id}`}
                        title={item.title}
                        reference={item.case_reference}
                        stageTitle={item.stage_title}
                        className="px-1.5 py-1.5"
                      />
                    ))}
                    {items.length > 3 && (
                      <p className="px-1.5 pt-1 text-xs text-subtle">+{items.length - 3} more</p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
