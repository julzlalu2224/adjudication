"use client";

import { PageHeader } from "@/components/layout/PageHeader";
import { ReportFilterBar } from "@/components/reports/ReportFilterBar";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { Column, DataTable } from "@/components/ui/DataTable";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { Skeleton } from "@/components/ui/Skeleton";
import {
  useCasesByClientReport,
  useCasesByReferringPartyReport,
  useCasesByRespondingPartyReport,
  useClients,
  useDecisionOutcomesReport,
  useOpenCasesReport,
  useOverdueWorkflowReport,
  useUpcomingDecisionsReport,
  useWorkflowDistributionReport,
} from "@/lib/hooks";
import { downloadReportCsv } from "@/lib/reports";
import { formatDate, titleCase } from "@/lib/utils";
import type { ReportFilters } from "@/types";
import { Download } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";

const BUCKET_LABELS: Record<string, string> = {
  due_today: "Due today",
  due_this_week: "Due this week",
  due_this_month: "Due this month",
  later: "Later",
};

export default function AdminReportsPage() {
  const router = useRouter();
  const [filters, setFilters] = useState<ReportFilters>({});
  const clients = useClients();

  const openCases = useOpenCasesReport(filters);
  const casesByClient = useCasesByClientReport(filters);
  const casesByReferring = useCasesByReferringPartyReport(filters);
  const casesByResponding = useCasesByRespondingPartyReport(filters);
  const upcomingDecisions = useUpcomingDecisionsReport(filters);
  const overdueWorkflow = useOverdueWorkflowReport(filters);
  const workflowDistribution = useWorkflowDistributionReport(filters);
  const decisionOutcomes = useDecisionOutcomesReport(filters);

  return (
    <div>
      <PageHeader
        title="Reports"
        description="Operational visibility into workload, bottlenecks, and case health across the practice."
      />

      <div className="space-y-6">
        <ReportFilterBar filters={filters} onChange={setFilters} clients={clients.data ?? []} />

        {/* Open Cases summary */}
        <Card>
          <CardHeader>
            <CardTitle>Open cases</CardTitle>
          </CardHeader>
          <CardContent>
            {openCases.isLoading || !openCases.data ? (
              <Skeleton className="h-24 w-full rounded-xl" />
            ) : (
              <div className="grid gap-6 sm:grid-cols-3">
                <div>
                  <p className="text-3xl font-semibold text-fg">{openCases.data.total}</p>
                  <p className="text-xs text-muted">
                    Total open — includes decided/enforcement cases not yet closed or cancelled
                  </p>
                </div>
                <BreakdownList title="By status" data={openCases.data.by_status} labelFn={titleCase} />
                <BreakdownList title="By priority" data={openCases.data.by_priority} />
              </div>
            )}
          </CardContent>
        </Card>

        {/* Cases by Client */}
        <ReportTable
          title="Cases by client"
          isLoading={casesByClient.isLoading}
          exportKey="cases-by-client"
          filters={filters}
          columns={[
            { key: "client", header: "Client" },
            { key: "open_cases", header: "Open cases" },
            { key: "closed_cases", header: "Closed cases" },
            { key: "decision_due", header: "Decision due" },
            { key: "overdue", header: "Overdue" },
          ]}
          rows={(casesByClient.data ?? []).map((r, i) => ({ ...r, id: r.client_id ?? i }))}
          onRowClick={(row) => row.client_id && router.push(`/admin/clients/${row.client_id}`)}
        />

        <div className="grid gap-6 lg:grid-cols-2">
          <ReportTable
            title="Cases by Referring Party"
            note="Grouped by the exact name entered on each case — not a deduplicated registry."
            isLoading={casesByReferring.isLoading}
            exportKey="cases-by-referring-party"
            filters={filters}
            columns={[
              { key: "name", header: "Referring Party" },
              { key: "active_cases", header: "Active cases" },
              { key: "recently_closed", header: "Recently closed" },
            ]}
            rows={(casesByReferring.data ?? []).map((r, i) => ({ ...r, id: i }))}
          />

          <ReportTable
            title="Cases by Responding Party"
            note="Grouped by the exact name entered on each case — not a deduplicated registry."
            isLoading={casesByResponding.isLoading}
            exportKey="cases-by-responding-party"
            filters={filters}
            columns={[
              { key: "name", header: "Responding Party" },
              { key: "active_cases", header: "Active cases" },
              { key: "waiting_responses", header: "Waiting responses" },
            ]}
            rows={(casesByResponding.data ?? []).map((r, i) => ({ ...r, id: i }))}
          />
        </div>

        <ReportTable
          title="Upcoming decisions"
          isLoading={upcomingDecisions.isLoading}
          exportKey="upcoming-decisions"
          filters={filters}
          columns={[
            { key: "case_reference", header: "Case" },
            { key: "client_company", header: "Client" },
            {
              key: "bucket",
              header: "Due",
              render: (r) => `${BUCKET_LABELS[r.bucket]} (${formatDate(r.decision_due_date)})`,
            },
            { key: "days_remaining", header: "Days remaining" },
            { key: "priority", header: "Priority", render: (r) => <StatusBadge status="neutral" label={r.priority.label} /> },
          ]}
          rows={(upcomingDecisions.data ?? []).map((r) => ({ ...r, id: r.case_id }))}
          onRowClick={(row) => router.push(`/admin/cases/${row.case_id}`)}
        />

        <ReportTable
          title="Overdue workflow"
          isLoading={overdueWorkflow.isLoading}
          exportKey="overdue-workflow"
          filters={filters}
          columns={[
            { key: "case_reference", header: "Case" },
            { key: "client_company", header: "Client" },
            { key: "current_stage", header: "Current stage" },
            { key: "responsible_party", header: "Responsible party" },
            { key: "days_overdue", header: "Days overdue" },
          ]}
          rows={(overdueWorkflow.data ?? []).map((r, i) => ({ ...r, id: i }))}
          onRowClick={(row) => router.push(`/admin/cases/${row.case_id}`)}
        />

        <div className="grid gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Workflow distribution</CardTitle>
            </CardHeader>
            <CardContent>
              {workflowDistribution.isLoading ? (
                <Skeleton className="h-48 w-full rounded-xl" />
              ) : (
                <ul className="divide-y divide-border">
                  {(workflowDistribution.data ?? [])
                    .filter((s) => s.count > 0)
                    .map((s) => (
                      <li key={s.stage_key} className="flex items-center justify-between py-2 text-sm">
                        <span className="text-fg">{s.title}</span>
                        <span className="font-semibold text-muted">{s.count}</span>
                      </li>
                    ))}
                  {(workflowDistribution.data ?? []).every((s) => s.count === 0) && (
                    <p className="py-4 text-center text-sm text-muted">No open cases in any stage.</p>
                  )}
                </ul>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Decision outcomes</CardTitle>
            </CardHeader>
            <CardContent>
              {decisionOutcomes.isLoading ? (
                <Skeleton className="h-48 w-full rounded-xl" />
              ) : (
                <ul className="divide-y divide-border">
                  {Object.entries(decisionOutcomes.data ?? {}).map(([outcome, count]) => (
                    <li key={outcome} className="flex items-center justify-between py-2 text-sm">
                      <span className="text-fg">{outcome}</span>
                      <span className="font-semibold text-muted">{count}</span>
                    </li>
                  ))}
                </ul>
              )}
              <p className="mt-3 text-xs text-subtle">
                Reflects the exact outcome text recorded per case; inconsistent entries appear as separate rows.
              </p>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

function BreakdownList({
  title,
  data,
  labelFn,
}: {
  title: string;
  data: Record<string, number>;
  labelFn?: (key: string) => string;
}) {
  const entries = Object.entries(data);
  return (
    <div>
      <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-subtle">{title}</p>
      {entries.length === 0 ? (
        <p className="text-sm text-muted">None</p>
      ) : (
        <ul className="space-y-1">
          {entries.map(([key, count]) => (
            <li key={key} className="flex items-center justify-between text-sm">
              <span className="text-fg">{labelFn ? labelFn(key) : key}</span>
              <span className="font-medium text-muted">{count}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function ReportTable<T extends { id: number | string }>({
  title,
  note,
  isLoading,
  exportKey,
  filters,
  columns,
  rows,
  onRowClick,
}: {
  title: string;
  note?: string;
  isLoading: boolean;
  exportKey: Parameters<typeof downloadReportCsv>[0];
  filters: ReportFilters;
  columns: Column<T>[];
  rows: T[];
  onRowClick?: (row: T) => void;
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        <Button variant="outline" size="sm" onClick={() => downloadReportCsv(exportKey, filters)}>
          <Download className="h-3.5 w-3.5" /> Export CSV
        </Button>
      </CardHeader>
      <CardContent>
        {note && <p className="mb-3 text-xs text-subtle">{note}</p>}
        {isLoading ? (
          <Skeleton className="h-32 w-full rounded-xl" />
        ) : (
          <DataTable
            columns={columns}
            rows={rows}
            onRowClick={onRowClick}
            empty={<p className="py-8 text-center text-sm text-muted">No matching results.</p>}
          />
        )}
      </CardContent>
    </Card>
  );
}
