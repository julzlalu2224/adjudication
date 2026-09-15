"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Select } from "@/components/ui/Select";
import { Skeleton } from "@/components/ui/Skeleton";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { Timeline } from "@/components/cases/Timeline";
import { CaseProgress } from "@/components/cases/CaseProgress";
import { CaseHeader } from "@/components/cases/CaseHeader";
import { CaseHealthCard } from "@/components/cases/CaseHealthCard";
import { QuickStats } from "@/components/cases/QuickStats";
import { NextActions } from "@/components/cases/NextActions";
import { DocumentGroups } from "@/components/cases/DocumentGroups";
import { PartyCards } from "@/components/cases/PartyCards";
import { PartyFormModal } from "@/components/cases/PartyFormModal";
import { CaseOutcomeCard } from "@/components/cases/CaseOutcomeCard";
import { CaseSidebar } from "@/components/cases/CaseSidebar";
import { LifecycleBar } from "@/components/cases/LifecycleBar";
import { StageWorkspace } from "@/components/cases/StageWorkspace";
import { DocumentUpload } from "@/components/documents/DocumentUpload";
import { ActivityFeed } from "@/components/dashboard/ActivityFeed";
import { useAdminCase } from "@/lib/hooks";
import { api } from "@/lib/api";
import { CASE_STATUSES } from "@/lib/constants";
import { titleCase } from "@/lib/utils";
import type { CaseParty, WorkflowItem } from "@/types";
import { useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { use, useState } from "react";
import { ArrowLeft, CheckCircle2, GitBranch, FileText, Users, Activity, Zap, LayoutGrid, Plus } from "lucide-react";

export default function AdminCaseDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const qc = useQueryClient();
  const { data: c, isLoading } = useAdminCase(id);
  const [selectedStageId, setSelectedStageId] = useState<number | null>(null);
  const [partyModalOpen, setPartyModalOpen] = useState(false);
  const [editingParty, setEditingParty] = useState<CaseParty | null>(null);
  const [deletePartyTarget, setDeletePartyTarget] = useState<CaseParty | null>(null);
  const [deletingParty, setDeletingParty] = useState(false);

  function refresh() {
    qc.invalidateQueries({ queryKey: ["admin", "case", id] });
  }

  function addParty() {
    setEditingParty(null);
    setPartyModalOpen(true);
  }

  function editParty(party: CaseParty) {
    setEditingParty(party);
    setPartyModalOpen(true);
  }

  function deleteParty(party: CaseParty) {
    setDeletePartyTarget(party);
  }

  async function confirmDeleteParty() {
    if (!deletePartyTarget) return;
    setDeletingParty(true);
    try {
      await api.delete(`/parties/${deletePartyTarget.id}`);
      setDeletePartyTarget(null);
      refresh();
    } finally {
      setDeletingParty(false);
    }
  }

  async function changeStatus(status: string) {
    await api.put(`/admin/cases/${id}`, { status });
    refresh();
  }

  async function completeItem(item: WorkflowItem) {
    await api.put(`/case-workflow-items/${item.id}`, { status: "completed" });
    refresh();
  }

  if (isLoading || !c || !c.intelligence) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-6 w-24 rounded-lg" />
        <Skeleton className="h-40 w-full rounded-2xl" />
        <Skeleton className="h-20 w-full rounded-2xl" />
        <div className="grid gap-6 lg:grid-cols-3">
          <Skeleton className="h-96 rounded-2xl lg:col-span-2" />
          <Skeleton className="h-96 rounded-2xl" />
        </div>
      </div>
    );
  }

  const { health, priority, stats, next_actions: actions, workflow_state, responsibility } = c.intelligence;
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
      {/* Back link */}
      <Link
        href="/admin/cases"
        className="mb-5 inline-flex items-center gap-1.5 text-sm text-muted transition-colors hover:text-fg"
      >
        <ArrowLeft className="h-3.5 w-3.5" /> Cases
      </Link>

      {/* Executive header */}
      <CaseHeader
        caseData={c}
        priority={priority}
        waitingOn={responsibility.waiting_on}
        decisionTone={decisionTone}
        action={
          <div className="w-full lg:w-52">
            <Select
              label="Case status"
              value={c.status}
              onChange={(e) => changeStatus(e.target.value)}
              options={CASE_STATUSES.map((s) => ({ value: s, label: titleCase(s) }))}
            />
          </div>
        }
      />

      {/* Progress */}
      <div className="mt-6">
        <CaseProgress items={c.workflow_items ?? []} />
      </div>

      {/* Quick stats */}
      <div className="mt-6">
        <QuickStats stats={stats} />
      </div>

      {/* Lifecycle bar */}
      <div className="mt-6">
        <LifecycleBar
          items={items}
          selectedId={activeId ?? undefined}
          onSelect={setSelectedStageId}
        />
      </div>

      {/* Workspace grid: 70 / 30 */}
      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        {/* Main column */}
        <div className="space-y-6 lg:col-span-2">
          {/* Health + Next actions */}
          <div className="grid gap-6 sm:grid-cols-2">
            <CaseHealthCard health={health} />
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Zap className="h-4 w-4 text-muted" /> Next actions
                </CardTitle>
              </CardHeader>
              <CardContent>
                <NextActions actions={actions} />
              </CardContent>
            </Card>
          </div>

          {/* Stage workspace (selected stage) */}
          {activeItem && activeState && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <LayoutGrid className="h-4 w-4 text-muted" /> Stage workspace
                </CardTitle>
              </CardHeader>
              <CardContent>
                <StageWorkspace
                  item={activeItem}
                  state={activeState}
                  documents={c.documents ?? []}
                  parties={c.parties ?? []}
                  caseId={c.id}
                  canManage
                  onChanged={refresh}
                />
              </CardContent>
            </Card>
          )}

          {/* Workflow timeline */}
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
              <Timeline items={c.workflow_items ?? []} canManage onComplete={completeItem} />
            </CardContent>
          </Card>

          {/* Documents */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <FileText className="h-4 w-4 text-muted" /> Documents &amp; evidence
              </CardTitle>
              <DocumentUpload caseId={c.id} onUploaded={refresh} />
            </CardHeader>
            <CardContent>
              <DocumentGroups documents={c.documents ?? []} canManage onChange={refresh} />
            </CardContent>
          </Card>

          {/* Parties */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Users className="h-4 w-4 text-muted" /> Parties
              </CardTitle>
              <Button size="sm" onClick={addParty}>
                <Plus className="h-4 w-4" /> Add party
              </Button>
            </CardHeader>
            <CardContent>
              <PartyCards
                parties={c.parties ?? []}
                canManage
                onEdit={editParty}
                onDelete={deleteParty}
              />
            </CardContent>
          </Card>

          {/* Decision & outcome */}
          <CaseOutcomeCard caseData={c} onSaved={refresh} />

          {/* Activity */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Activity className="h-4 w-4 text-muted" /> Activity history
              </CardTitle>
            </CardHeader>
            <CardContent>
              <ActivityFeed items={c.activities ?? []} />
            </CardContent>
          </Card>
        </div>

        {/* Sticky sidebar */}
        <CaseSidebar
          caseData={c}
          responsibility={responsibility}
          quickActions={
            <>
              <DocumentUpload caseId={c.id} onUploaded={refresh} />
              {currentStage && (
                <Button
                  variant="secondary"
                  className="w-full justify-start"
                  onClick={() => completeItem(currentStage)}
                >
                  <CheckCircle2 className="h-4 w-4" />
                  Complete: {currentStage.title}
                </Button>
              )}
            </>
          }
        />
      </div>

      <PartyFormModal
        key={`${partyModalOpen}-${editingParty?.id ?? "new"}`}
        open={partyModalOpen}
        onClose={() => setPartyModalOpen(false)}
        caseId={c.id}
        party={editingParty}
        onSaved={refresh}
      />

      <ConfirmDialog
        open={!!deletePartyTarget}
        onClose={() => setDeletePartyTarget(null)}
        onConfirm={confirmDeleteParty}
        loading={deletingParty}
        title="Remove party"
        description={`Remove "${deletePartyTarget?.name}" from this case?`}
        confirmLabel="Remove"
      />
    </div>
  );
}
