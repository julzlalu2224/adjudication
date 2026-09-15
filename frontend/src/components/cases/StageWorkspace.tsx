"use client";

import { Button } from "@/components/ui/Button";
import { Textarea } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { DocumentUpload } from "@/components/documents/DocumentUpload";
import { DocumentPreviewModal } from "@/components/documents/DocumentPreviewModal";
import { PreAdjudicationAssessmentPanel } from "@/components/cases/PreAdjudicationAssessmentPanel";
import { api } from "@/lib/api";
import { downloadDocument, isPreviewable } from "@/lib/documents";
import { cn, fileSize, formatDate, formatDateTime, initials, titleCase } from "@/lib/utils";
import type { CaseDocument, CaseParty, StageState, WorkflowItem } from "@/types";
import {
  Check,
  X,
  Circle,
  FileText,
  Download,
  Eye,
  AlertTriangle,
  CheckCircle2,
  ClipboardCheck,
  Sparkles,
  ShieldAlert,
} from "lucide-react";
import { useState } from "react";

function SectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted">
      {children}
    </p>
  );
}

export function StageWorkspace({
  item,
  state,
  documents,
  parties,
  caseId,
  canManage,
  canUpload,
  onChanged,
}: {
  item: WorkflowItem;
  state: StageState;
  documents: CaseDocument[];
  /** Case parties — used by the Pre-Adjudication assessment's "parties to
   * separate agreement" picker. Optional; defaults to none. */
  parties?: CaseParty[];
  caseId: number;
  canManage?: boolean;
  /** Narrower than canManage: allows uploading to this stage without granting
   * checklist/notes/completion abilities (e.g. a client contributing evidence). */
  canUpload?: boolean;
  onChanged?: () => void;
}) {
  const [notes, setNotes] = useState(item.notes ?? "");
  const [savingNotes, setSavingNotes] = useState(false);
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [completing, setCompleting] = useState(false);
  const [overrideOpen, setOverrideOpen] = useState(false);
  const [overrideReason, setOverrideReason] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [previewDoc, setPreviewDoc] = useState<CaseDocument | null>(null);

  const completed = item.status === "completed";
  const stageDocs = documents.filter((d) => d.workflow_item_id === item.id);

  async function toggleCheck(key: string, done: boolean) {
    setBusyKey(key);
    try {
      await api.post(`/case-workflow-items/${item.id}/checklist`, {
        checklist: { [key]: done },
      });
      onChanged?.();
    } finally {
      setBusyKey(null);
    }
  }

  async function saveNotes() {
    setSavingNotes(true);
    try {
      await api.put(`/case-workflow-items/${item.id}`, { notes });
      onChanged?.();
    } finally {
      setSavingNotes(false);
    }
  }

  async function complete() {
    setCompleting(true);
    setError(null);
    try {
      await api.put(`/case-workflow-items/${item.id}`, { status: "completed" });
      onChanged?.();
    } catch (e: unknown) {
      const err = e as { response?: { data?: { message?: string } } };
      setError(err.response?.data?.message ?? "Could not complete this stage.");
    } finally {
      setCompleting(false);
    }
  }

  async function forceComplete() {
    if (!overrideReason.trim()) return;
    setCompleting(true);
    setError(null);
    try {
      await api.put(`/case-workflow-items/${item.id}`, {
        status: "completed",
        force: true,
        override_reason: overrideReason.trim(),
      });
      setOverrideOpen(false);
      setOverrideReason("");
      onChanged?.();
    } catch (e: unknown) {
      const err = e as { response?: { data?: { message?: string } } };
      setError(err.response?.data?.message ?? "Override failed.");
    } finally {
      setCompleting(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Header / Overview */}
      <div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-lg font-semibold text-fg">{item.title}</h3>
          <StatusBadge status={item.status} />
        </div>
        {state.summary && (
          <p className="mt-1 text-sm text-muted">{state.summary}</p>
        )}
      </div>

      {/* Pre-Adjudication intake & eligibility assessment */}
      {item.stage_key === "pre_adjudication" && (
        <PreAdjudicationAssessmentPanel
          caseId={caseId}
          documents={documents}
          parties={parties ?? []}
          canManage={!!canManage}
        />
      )}

      {/* Completion status banner */}
      {completed ? (
        <Banner tone="success" icon={CheckCircle2}>
          Stage completed{item.completed_at ? ` on ${formatDate(item.completed_at)}` : ""}.
        </Banner>
      ) : state.can_complete ? (
        <Banner tone="success" icon={CheckCircle2}>
          All requirements met — this stage is ready to complete.
        </Banner>
      ) : (
        <Banner tone="warning" icon={AlertTriangle}>
          <span className="font-medium">Completion blocked:</span>
          <ul className="mt-1 list-inside list-disc space-y-0.5">
            {state.blocked_reasons.map((r, i) => (
              <li key={i}>{r}</li>
            ))}
          </ul>
        </Banner>
      )}

      {/* Checklist */}
      {state.checklist.length > 0 && (
        <div>
          <SectionLabel>Checklist</SectionLabel>
          <ul className="space-y-1">
            {state.checklist.map((c) => (
              <li key={c.key}>
                <button
                  type="button"
                  disabled={!canManage || completed || busyKey === c.key || c.source !== "manual"}
                  onClick={() => toggleCheck(c.key, !c.done)}
                  className={cn(
                    "flex w-full items-center gap-3 rounded-xl px-2 py-2 text-left text-sm transition-colors",
                    canManage && !completed && c.source === "manual" ? "hover:bg-panel/60 cursor-pointer" : "cursor-default"
                  )}
                >
                  <span
                    className={cn(
                      "flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition-colors",
                      c.done
                        ? "border-emerald-500 bg-emerald-500 text-white"
                        : "border-border bg-surface text-transparent"
                    )}
                  >
                    <Check className="h-3.5 w-3.5" />
                  </span>
                  <span className={cn("flex-1", c.done && "text-muted line-through")}>
                    {c.label}
                  </span>
                  {c.source === "auto" && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-accent-subtle px-1.5 py-0.5 text-[10px] font-medium text-accent">
                      <Sparkles className="h-3 w-3" /> AI
                    </span>
                  )}
                  {c.source === "assessment" && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-fg/5 px-1.5 py-0.5 text-[10px] font-medium text-muted">
                      <ClipboardCheck className="h-3 w-3" /> Assessment
                    </span>
                  )}
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Required documents */}
      {state.required_documents.length > 0 && (
        <div>
          <SectionLabel>Required documents</SectionLabel>
          <ul className="space-y-1.5">
            {state.required_documents.map((r) => (
              <li key={r.category} className="flex items-center gap-2.5 text-sm">
                <span
                  className={cn(
                    "flex h-5 w-5 shrink-0 items-center justify-center rounded-full",
                    r.satisfied
                      ? "bg-emerald-100 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400"
                      : "bg-red-100 text-red-600 dark:bg-red-500/15 dark:text-red-400"
                  )}
                >
                  {r.satisfied ? <Check className="h-3 w-3" /> : <X className="h-3 w-3" />}
                </span>
                <span className={cn(r.satisfied ? "text-fg" : "text-muted")}>{r.label}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Stage documents & evidence */}
      <div>
        <div className="mb-2 flex items-center justify-between">
          <SectionLabel>Documents &amp; evidence</SectionLabel>
          {(canManage || canUpload) && !completed && (
            <DocumentUpload
              caseId={caseId}
              workflowItemId={item.id}
              onUploaded={onChanged}
              label="Add to stage"
            />
          )}
        </div>
        {stageDocs.length === 0 ? (
          <p className="rounded-xl border border-dashed border-border px-3 py-4 text-center text-xs text-muted">
            No documents linked to this stage yet.
          </p>
        ) : (
          <ul className="divide-y divide-border rounded-xl border border-border">
            {stageDocs.map((d) => (
              <li key={d.id} className="flex items-center gap-3 px-3 py-2.5">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-panel">
                  <FileText className="h-3.5 w-3.5 text-muted" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-fg">{d.title}</p>
                  <p className="text-xs text-muted">
                    {fileSize(d.file_size)} · {formatDate(d.created_at)}
                  </p>
                  {d.uploaded_by && (
                    <p className="mt-0.5 flex items-center gap-1.5 text-xs text-muted">
                      <span className="flex h-4 w-4 items-center justify-center rounded-full bg-panel text-[8px] font-semibold">
                        {initials(d.uploaded_by.name)}
                      </span>
                      {d.uploaded_by.name} ({titleCase(d.uploaded_by.role)}) · {formatDateTime(d.created_at)}
                    </p>
                  )}
                </div>
                {isPreviewable(d) && (
                  <button
                    onClick={() => setPreviewDoc(d)}
                    className="rounded-lg p-1.5 text-muted transition-colors hover:bg-panel hover:text-fg cursor-pointer"
                    aria-label="Preview"
                  >
                    <Eye className="h-4 w-4" />
                  </button>
                )}
                <button
                  onClick={() => downloadDocument(d)}
                  className="rounded-lg p-1.5 text-muted transition-colors hover:bg-panel hover:text-fg cursor-pointer"
                  aria-label="Download"
                >
                  <Download className="h-4 w-4" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      <DocumentPreviewModal doc={previewDoc} onClose={() => setPreviewDoc(null)} />

      {/* Notes */}
      <div>
        <SectionLabel>Notes</SectionLabel>
        {canManage ? (
          <div className="space-y-2">
            <Textarea
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Add notes for this stage…"
            />
            <div className="flex justify-end">
              <Button
                size="sm"
                variant="secondary"
                loading={savingNotes}
                disabled={notes === (item.notes ?? "")}
                onClick={saveNotes}
              >
                Save notes
              </Button>
            </div>
          </div>
        ) : item.notes ? (
          <p className="text-sm text-muted">{item.notes}</p>
        ) : (
          <p className="text-sm text-subtle">No notes.</p>
        )}
      </div>

      {/* Actions */}
      {canManage && !completed && (
        <div className="flex flex-wrap items-center gap-2 border-t border-border pt-4">
          {state.can_complete ? (
            <Button loading={completing} onClick={complete}>
              <CheckCircle2 className="h-4 w-4" /> Mark stage complete
            </Button>
          ) : (
            <>
              <Button disabled>
                <Circle className="h-4 w-4" /> Complete (requirements unmet)
              </Button>
              <Button variant="danger" onClick={() => setOverrideOpen(true)}>
                <ShieldAlert className="h-4 w-4" /> Force complete
              </Button>
            </>
          )}
          {error && <span className="text-sm text-danger">{error}</span>}
        </div>
      )}

      {/* Override modal */}
      <Modal
        open={overrideOpen}
        onClose={() => setOverrideOpen(false)}
        title="Force-complete stage"
        description="Requirements are not met. This override will be recorded in the case activity log."
      >
        <div className="space-y-4">
          <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800 dark:border-amber-500/25 dark:bg-amber-500/10 dark:text-amber-300">
            <ul className="list-inside list-disc space-y-0.5">
              {state.blocked_reasons.map((r, i) => (
                <li key={i}>{r}</li>
              ))}
            </ul>
          </div>
          <Textarea
            label="Reason for override (required)"
            rows={3}
            value={overrideReason}
            onChange={(e) => setOverrideReason(e.target.value)}
            placeholder="Explain why this stage is being completed despite unmet requirements…"
          />
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setOverrideOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="danger"
              loading={completing}
              disabled={!overrideReason.trim()}
              onClick={forceComplete}
            >
              Force complete
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}

function Banner({
  tone,
  icon: Icon,
  children,
}: {
  tone: "success" | "warning";
  icon: typeof Check;
  children: React.ReactNode;
}) {
  return (
    <div
      className={cn(
        "flex items-start gap-2.5 rounded-xl border p-3 text-sm",
        tone === "success"
          ? "border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-500/25 dark:bg-emerald-500/10 dark:text-emerald-300"
          : "border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-500/25 dark:bg-amber-500/10 dark:text-amber-300"
      )}
    >
      <Icon className="mt-0.5 h-4 w-4 shrink-0" />
      <div>{children}</div>
    </div>
  );
}
