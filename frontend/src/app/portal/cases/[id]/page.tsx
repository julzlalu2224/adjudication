"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { Skeleton } from "@/components/ui/Skeleton";
import { Timeline } from "@/components/cases/Timeline";
import { CaseProgress } from "@/components/cases/CaseProgress";
import { CaseHeader } from "@/components/cases/CaseHeader";
import { QuickStats } from "@/components/cases/QuickStats";
import { NextActions } from "@/components/cases/NextActions";
import { DocumentGroups } from "@/components/cases/DocumentGroups";
import { PartyCards } from "@/components/cases/PartyCards";
import { CaseSidebar } from "@/components/cases/CaseSidebar";
import { LifecycleBar } from "@/components/cases/LifecycleBar";
import { StageWorkspace } from "@/components/cases/StageWorkspace";
import { DocumentUpload } from "@/components/documents/DocumentUpload";
import { usePortalCase } from "@/lib/hooks";
import { formatMoney, titleCase } from "@/lib/utils";
import { useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { use, useState } from "react";
import { ArrowLeft, GitBranch, FileText, Users, ListTodo, LayoutGrid, Gavel } from "lucide-react";

export default function PortalCaseDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const qc = useQueryClient();
  const { data: c, isLoading } = usePortalCase(id);
  const [selectedStageId, setSelectedStageId] = useState<number | null>(null);

  function refresh() {
    qc.invalidateQueries({ queryKey: ["portal", "case", id] });
  }

  if (isLoading || !c || !c.intelligence) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-6 w-24 rounded-lg" />
        <Skeleton className="h-40 w-full rounded-2xl" />
        <div className="grid gap-6 lg:grid-cols-3">
          <Skeleton className="h-96 rounded-2xl lg:col-span-2" />
          <Skeleton className="h-96 rounded-2xl" />
        </div>
      </div>
    );
  }

  const { priority, stats, next_actions: actions, workflow_state, responsibility } = c.intelligence;
  const items = c.workflow_items ?? [];
  const currentStage = items.find((i) => i.status === "in_progress");
  const activeId = selectedStageId ?? currentStage?.id ?? items[0]?.id ?? null;
  const activeItem = items.find((i) => i.id === activeId) ?? null;
  const activeState = activeId !== null ? workflow_state?.[activeId] : undefined;
  const days = stats.days_remaining;
  const decisionTone: "default" | "amber" | "red" =
    days === null ? "default" : days < 0 ? "red" : days <= 7 ? "amber" : "default";

  return (
    <div>
      <Link
        href="/portal/cases"
        className="mb-5 inline-flex items-center gap-1.5 text-sm text-muted transition-colors hover:text-fg"
      >
        <ArrowLeft className="h-3.5 w-3.5" /> My Cases
      </Link>

      <CaseHeader
        caseData={c}
        priority={priority}
        waitingOn={responsibility.waiting_on}
        decisionTone={decisionTone}
      />

      <div className="mt-6">
        <CaseProgress items={c.workflow_items ?? []} />
      </div>

      <div className="mt-6">
        <QuickStats stats={stats} />
      </div>

      <div className="mt-6">
        <LifecycleBar
          items={items}
          selectedId={activeId ?? undefined}
          onSelect={setSelectedStageId}
        />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          {/* Outcome — only shown once a decision has been recorded */}
          {c.outcome && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Gavel className="h-4 w-4 text-muted" /> Decision outcome
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 text-sm">
                <p className="font-medium text-fg">{titleCase(c.outcome)}</p>
                {c.amount_awarded && (
                  <p className="text-muted">
                    Amount awarded: <span className="font-medium text-fg">{formatMoney(c.amount_awarded, c.currency)}</span>
                  </p>
                )}
                {c.case_summary && <p className="text-muted">{c.case_summary}</p>}
              </CardContent>
            </Card>
          )}

          {/* What happens next — client-facing required actions */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <ListTodo className="h-4 w-4 text-muted" /> What happens next
              </CardTitle>
            </CardHeader>
            <CardContent>
              <NextActions actions={actions} />
            </CardContent>
          </Card>

          {/* Stage workspace (read-only for clients) */}
          {activeItem && activeState && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <LayoutGrid className="h-4 w-4 text-muted" /> Stage detail
                </CardTitle>
              </CardHeader>
              <CardContent>
                <StageWorkspace
                  item={activeItem}
                  state={activeState}
                  documents={c.documents ?? []}
                  parties={c.parties ?? []}
                  caseId={c.id}
                  canUpload
                  onChanged={refresh}
                />
              </CardContent>
            </Card>
          )}

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <GitBranch className="h-4 w-4 text-muted" /> Workflow timeline
              </CardTitle>
              <span className="text-xs text-muted">
                {stats.completed_stages}/{stats.total_stages} complete
              </span>
            </CardHeader>
            <CardContent>
              <Timeline items={c.workflow_items ?? []} />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <FileText className="h-4 w-4 text-muted" /> Documents
              </CardTitle>
              <DocumentUpload caseId={c.id} onUploaded={refresh} label="Upload" defaultCategory="evidence" />
            </CardHeader>
            <CardContent>
              <DocumentGroups documents={c.documents ?? []} canManage={false} onChange={refresh} />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Users className="h-4 w-4 text-muted" /> Parties
              </CardTitle>
            </CardHeader>
            <CardContent>
              <PartyCards parties={c.parties ?? []} />
            </CardContent>
          </Card>
        </div>

        <CaseSidebar caseData={c} responsibility={responsibility} />
      </div>
    </div>
  );
}
