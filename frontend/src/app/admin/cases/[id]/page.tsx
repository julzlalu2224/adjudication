"use client";

import { PageHeader } from "@/components/layout/PageHeader";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { Select } from "@/components/ui/Select";
import { Skeleton } from "@/components/ui/Skeleton";
import { Timeline } from "@/components/cases/Timeline";
import { CaseProgress } from "@/components/cases/CaseProgress";
import { ActivityFeed } from "@/components/dashboard/ActivityFeed";
import { DocumentList } from "@/components/documents/DocumentList";
import { DocumentUpload } from "@/components/documents/DocumentUpload";
import { useAdminCase } from "@/lib/hooks";
import { api } from "@/lib/api";
import { CASE_STATUSES } from "@/lib/constants";
import { cn, formatDate, formatMoney, titleCase } from "@/lib/utils";
import type { WorkflowItem } from "@/types";
import { useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { use, useState } from "react";
import { ArrowLeft, Users } from "lucide-react";

const TABS = ["Overview", "Workflow", "Parties", "Documents", "Activity"] as const;
type Tab = (typeof TABS)[number];

export default function AdminCaseDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const qc = useQueryClient();
  const { data: c, isLoading } = useAdminCase(id);
  const [tab, setTab] = useState<Tab>("Overview");

  function refresh() {
    qc.invalidateQueries({ queryKey: ["admin", "case", id] });
  }

  async function changeStatus(status: string) {
    await api.put(`/admin/cases/${id}`, { status });
    refresh();
  }

  async function completeItem(item: WorkflowItem) {
    await api.put(`/case-workflow-items/${item.id}`, { status: "completed" });
    refresh();
  }

  if (isLoading || !c) {
    return <Skeleton className="h-96 w-full rounded-2xl" />;
  }

  return (
    <div>
      {/* Back link */}
      <Link
        href="/admin/cases"
        className="mb-5 inline-flex items-center gap-1.5 text-sm text-muted hover:text-fg transition-colors"
      >
        <ArrowLeft className="h-3.5 w-3.5" /> Cases
      </Link>

      {/* Header */}
      <PageHeader
        title={c.title}
        description={`${c.case_reference}${c.client_company?.name ? ` · ${c.client_company.name}` : ""}`}
        action={
          <div className="w-48">
            <Select
              value={c.status}
              onChange={(e) => changeStatus(e.target.value)}
              options={CASE_STATUSES.map((s) => ({
                value: s,
                label: titleCase(s),
              }))}
            />
          </div>
        }
      />

      {/* Progress bar */}
      <div className="mb-6">
        <CaseProgress items={c.workflow_items ?? []} />
      </div>

      {/* Tabs */}
      <div className="mb-6 flex gap-0.5 overflow-x-auto border-b border-border">
        {TABS.map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={cn(
              "relative px-4 py-2.5 text-sm font-medium whitespace-nowrap transition-colors cursor-pointer",
              tab === t ? "text-fg" : "text-muted hover:text-fg"
            )}
          >
            {t}
            {tab === t && (
              <span className="absolute inset-x-3 -bottom-px h-0.5 rounded-full bg-fg" />
            )}
          </button>
        ))}
      </div>

      {/* Overview */}
      {tab === "Overview" && (
        <div className="grid gap-6 lg:grid-cols-3">
          <Card className="lg:col-span-2">
            <CardHeader>
              <CardTitle>Case details</CardTitle>
            </CardHeader>
            <CardContent>
              <dl className="grid grid-cols-2 gap-x-6 gap-y-5 text-sm sm:grid-cols-3">
                <Field label="Status" value={<StatusBadge status={c.status} />} />
                <Field label="Stage" value={titleCase(c.stage)} />
                <Field label="Dispute type" value={c.dispute_type} />
                <Field label="Claimant" value={c.claimant_name} />
                <Field label="Respondent" value={c.respondent_name} />
                <Field label="Adjudicator" value={c.adjudicator_name} />
                <Field
                  label="Amount in dispute"
                  value={formatMoney(c.amount_in_dispute, c.currency)}
                />
                <Field label="Contract reference" value={c.contract_reference} />
                <Field label="Assigned to" value={c.assigned_admin?.name} />
                {c.description && (
                  <div className="col-span-full pt-2 border-t border-border">
                    <dt className="text-xs font-medium uppercase tracking-wide text-muted mb-1.5">
                      Description
                    </dt>
                    <dd className="text-sm text-fg leading-relaxed">
                      {c.description}
                    </dd>
                  </div>
                )}
              </dl>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Key dates</CardTitle>
            </CardHeader>
            <CardContent>
              <dl className="space-y-3.5 text-sm">
                <Field label="Notice of adjudication" value={formatDate(c.notice_date)} />
                <Field label="Nomination" value={formatDate(c.nomination_date)} />
                <Field label="Appointment" value={formatDate(c.appointment_date)} />
                <Field label="Referral" value={formatDate(c.referral_date)} />
                <Field label="Response due" value={formatDate(c.response_due_date)} />
                <Field label="Decision due" value={formatDate(c.decision_due_date)} />
                <Field label="Decision" value={formatDate(c.decision_date)} />
              </dl>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Workflow */}
      {tab === "Workflow" && (
        <Card>
          <CardHeader>
            <CardTitle>Workflow timeline</CardTitle>
          </CardHeader>
          <CardContent>
            <Timeline
              items={c.workflow_items ?? []}
              canManage
              onComplete={completeItem}
            />
          </CardContent>
        </Card>
      )}

      {/* Parties */}
      {tab === "Parties" && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Users className="h-4 w-4 text-muted" />
              Parties
            </CardTitle>
          </CardHeader>
          <CardContent>
            {(c.parties ?? []).length === 0 ? (
              <p className="text-sm text-muted">No parties recorded.</p>
            ) : (
              <ul className="divide-y divide-border -mx-6">
                {c.parties?.map((p) => (
                  <li
                    key={p.id}
                    className="flex items-center justify-between gap-4 px-6 py-3.5"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-fg">{p.name}</p>
                      <p className="mt-0.5 text-xs text-muted">
                        {p.organisation}
                        {p.email ? ` · ${p.email}` : ""}
                      </p>
                    </div>
                    <StatusBadge status="neutral" label={titleCase(p.role)} />
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      )}

      {/* Documents */}
      {tab === "Documents" && (
        <Card>
          <CardHeader>
            <CardTitle>Documents</CardTitle>
            <DocumentUpload caseId={c.id} onUploaded={refresh} />
          </CardHeader>
          <CardContent>
            <DocumentList
              documents={c.documents ?? []}
              canManage
              onChange={refresh}
            />
          </CardContent>
        </Card>
      )}

      {/* Activity */}
      {tab === "Activity" && (
        <Card>
          <CardHeader>
            <CardTitle>Activity</CardTitle>
          </CardHeader>
          <CardContent>
            <ActivityFeed items={c.activities ?? []} />
          </CardContent>
        </Card>
      )}
    </div>
  );
}

function Field({
  label,
  value,
}: {
  label: string;
  value?: React.ReactNode;
}) {
  return (
    <div>
      <dt className="text-xs font-medium uppercase tracking-wide text-muted mb-1">
        {label}
      </dt>
      <dd className="font-medium text-fg">{value || <span className="text-subtle font-normal">—</span>}</dd>
    </div>
  );
}
