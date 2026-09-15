"use client";

import { PageHeader } from "@/components/layout/PageHeader";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { Skeleton } from "@/components/ui/Skeleton";
import { Timeline } from "@/components/cases/Timeline";
import { CaseProgress } from "@/components/cases/CaseProgress";
import { DocumentList } from "@/components/documents/DocumentList";
import { usePortalCase } from "@/lib/hooks";
import { formatDate, formatMoney, titleCase } from "@/lib/utils";
import Link from "next/link";
import { use } from "react";
import { ArrowLeft } from "lucide-react";

export default function PortalCaseDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const { data: c, isLoading } = usePortalCase(id);

  if (isLoading || !c) {
    return <Skeleton className="h-96 w-full" />;
  }

  const deadlines = (c.workflow_items ?? []).filter(
    (i) => i.deadline_date && i.status !== "completed"
  );

  return (
    <div>
      <Link href="/portal/cases" className="mb-4 inline-flex items-center gap-1.5 text-sm text-muted hover:text-fg">
        <ArrowLeft className="h-4 w-4" /> My Cases
      </Link>
      <PageHeader
        title={c.title}
        description={c.case_reference}
        action={<StatusBadge status={c.status} />}
      />

      <div className="mb-6">
        <CaseProgress items={c.workflow_items ?? []} />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader><CardTitle>Workflow timeline</CardTitle></CardHeader>
          <CardContent>
            <Timeline items={c.workflow_items ?? []} />
          </CardContent>
        </Card>

        <div className="space-y-6">
          <Card>
            <CardHeader><CardTitle>Overview</CardTitle></CardHeader>
            <CardContent className="space-y-3 text-sm">
              <Field label="Stage" value={titleCase(c.stage)} />
              <Field label="Dispute type" value={c.dispute_type} />
              <Field label="Amount in dispute" value={formatMoney(c.amount_in_dispute, c.currency)} />
              <Field label="Adjudicator" value={c.adjudicator_name} />
              <Field label="Case manager" value={c.assigned_admin?.name} />
              <Field label="Decision due" value={formatDate(c.decision_due_date)} />
              <Field label="Decision date" value={formatDate(c.decision_date)} />
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle>Upcoming deadlines</CardTitle></CardHeader>
            <CardContent>
              {deadlines.length === 0 ? (
                <p className="text-sm text-muted">No upcoming deadlines.</p>
              ) : (
                <ul className="space-y-3">
                  {deadlines.map((d) => (
                    <li key={d.id} className="flex items-center justify-between gap-3 text-sm">
                      <span className="truncate font-medium">{d.title}</span>
                      <span className="shrink-0 text-xs text-muted">{formatDate(d.deadline_date)}</span>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      <div className="mt-6">
        <Card>
          <CardHeader><CardTitle>Documents</CardTitle></CardHeader>
          <CardContent>
            <DocumentList documents={c.documents ?? []} />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function Field({ label, value }: { label: string; value?: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <span className="text-xs text-muted">{label}</span>
      <span className="font-medium text-right">{value || "—"}</span>
    </div>
  );
}
