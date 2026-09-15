"use client";

import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/Button";
import { Input, Textarea } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { Skeleton } from "@/components/ui/Skeleton";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { api } from "@/lib/api";
import { useCaseAssessment } from "@/lib/hooks";
import {
  ADJUDICATION_CLAUSE_STATUSES,
  ASSESSMENT_BASES,
  ASSESSMENT_STATUSES,
  CONTRACT_REVIEW_STATUSES,
  DISPUTE_CLASSIFICATIONS,
  SEPARATE_AGREEMENT_STATUSES,
} from "@/lib/constants";
import { formatDateTime } from "@/lib/utils";
import type { CaseAssessment, CaseDocument, CaseParty } from "@/types";
import {
  AlertTriangle,
  Ban,
  CheckCircle2,
  ClipboardCheck,
  Lock,
  ShieldQuestion,
} from "lucide-react";

function SectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted">
      {children}
    </p>
  );
}

/**
 * Confirmed does NOT mean ready to proceed — a confirmed assessment may
 * still be `potential_issue_identified` or `do_not_proceed_manual_decision`,
 * both of which remain blocked from normal progression (see
 * StageValidationService on the backend). This purely picks the display
 * treatment for an already-confirmed assessment; it never changes what
 * "confirmed" means.
 */
function confirmedBannerContent(status: CaseAssessment["assessment_status"]): {
  tone: "success" | "warning" | "danger";
  icon: typeof CheckCircle2;
  headline: string;
} {
  switch (status) {
    case "ready_to_proceed":
      return { tone: "success", icon: CheckCircle2, headline: "Assessment confirmed — ready to proceed." };
    case "potential_issue_identified":
      return {
        tone: "warning",
        icon: AlertTriangle,
        headline: "Assessment confirmed — potential issue identified. This does not clear the case to progress.",
      };
    case "do_not_proceed_manual_decision":
      return {
        tone: "danger",
        icon: Ban,
        headline: "Assessment confirmed — do not proceed. Normal progression is not approved.",
      };
    default:
      // Confirming any other status isn't a normal path (see backend
      // ConfirmAssessmentRequest), but render something sensible rather
      // than nothing if it's ever reached.
      return { tone: "success", icon: ClipboardCheck, headline: "Assessment confirmed." };
  }
}

/** Local, editable copy of the staff-editable fields on the assessment. */
type Draft = Partial<CaseAssessment>;

function draftFrom(a: CaseAssessment): Draft {
  return {
    dispute_classification: a.dispute_classification,
    is_dwelling: a.is_dwelling ?? null,
    occupier_notes: a.occupier_notes ?? "",
    is_commercial_party: a.is_commercial_party ?? null,
    contract_type: a.contract_type ?? "",
    classification_notes: a.classification_notes ?? "",
    contract_review_status: a.contract_review_status ?? "not_reviewed",
    contract_document_id: a.contract_document_id ?? null,
    contract_form: a.contract_form ?? "",
    contract_date: a.contract_date ?? "",
    adjudication_clause_status: a.adjudication_clause_status ?? "not_reviewed",
    clause_reference: a.clause_reference ?? "",
    clause_summary: a.clause_summary ?? "",
    named_adjudicator: a.named_adjudicator ?? "",
    nominating_body: a.nominating_body ?? "",
    adjudication_rules: a.adjudication_rules ?? "",
    other_dispute_resolution_notes: a.other_dispute_resolution_notes ?? "",
    separate_agreement_status: a.separate_agreement_status ?? "unknown",
    separate_agreement_document_id: a.separate_agreement_document_id ?? null,
    separate_agreement_date: a.separate_agreement_date ?? "",
    separate_agreement_summary: a.separate_agreement_summary ?? "",
    separate_agreement_party_ids: a.separate_agreement_party_ids ?? [],
    assessment_basis: a.assessment_basis,
    assessment_status: a.assessment_status,
    internal_notes: a.internal_notes ?? "",
  };
}

/** Strip empty-string values back to null/undefined before sending to the API. */
function toPayload(d: Draft): Record<string, unknown> {
  const out: Record<string, unknown> = { ...d };
  for (const key of Object.keys(out)) {
    if (out[key] === "") out[key] = null;
  }
  return out;
}

export function PreAdjudicationAssessmentPanel({
  caseId,
  documents,
  parties,
  canManage,
}: {
  caseId: number;
  documents: CaseDocument[];
  parties: CaseParty[];
  /** Staff only. Clients always get the read-only, limited status view. */
  canManage: boolean;
}) {
  const qc = useQueryClient();
  const { data: assessment, isLoading } = useCaseAssessment(caseId);
  const [draft, setDraft] = useState<Draft | null>(null);
  // Tracks which server version `draft` was derived from, so a fresh fetch
  // (initial load, or after save/confirm/reopen) resets the local draft —
  // computed during render rather than in an effect, per React's guidance for
  // "adjusting state when a prop/query result changes".
  const [draftFor, setDraftFor] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (assessment && draftFor !== assessment.updated_at) {
    setDraft(draftFrom(assessment));
    setDraftFor(assessment.updated_at);
  }

  function refresh() {
    qc.invalidateQueries({ queryKey: ["case-assessment", caseId] });
  }

  function set<K extends keyof Draft>(key: K, value: Draft[K]) {
    setDraft((d) => (d ? { ...d, [key]: value } : d));
  }

  async function save() {
    if (!draft) return;
    setSaving(true);
    setError(null);
    try {
      await api.put(`/cases/${caseId}/assessment`, toPayload(draft));
      refresh();
    } catch (e: unknown) {
      const err = e as { response?: { data?: { message?: string } } };
      setError(err.response?.data?.message ?? "Could not save the assessment.");
    } finally {
      setSaving(false);
    }
  }

  async function confirm() {
    setConfirming(true);
    setError(null);
    try {
      await api.post(`/cases/${caseId}/assessment/confirm`);
      refresh();
    } catch (e: unknown) {
      const err = e as { response?: { data?: { message?: string } } };
      setError(err.response?.data?.message ?? "Could not confirm the assessment.");
    } finally {
      setConfirming(false);
    }
  }

  async function reopen() {
    setConfirming(true);
    setError(null);
    try {
      await api.post(`/cases/${caseId}/assessment/reopen`);
      refresh();
    } finally {
      setConfirming(false);
    }
  }

  if (isLoading || !assessment) {
    return (
      <div className="space-y-6" aria-busy="true" aria-label="Loading assessment">
        <div className="flex items-center justify-between gap-2">
          <Skeleton className="h-5 w-56" />
          <Skeleton className="h-5 w-24 rounded-full" />
        </div>
        <Skeleton className="h-16 w-full" />
        <div className="grid gap-3 sm:grid-cols-2">
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-10 w-full" />
        </div>
        <Skeleton className="h-20 w-full" />
      </div>
    );
  }

  // ── Client-facing view: status only, never internal legal reasoning ──────
  if (!canManage) {
    return (
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <SectionLabel>Pre-Adjudication Review</SectionLabel>
          <StatusBadge
            status={assessment.assessment_status}
            label={ASSESSMENT_STATUSES.find((s) => s.value === assessment.assessment_status)?.label}
          />
        </div>
        {assessment.dispute_classification === "homeowner_residential" && (
          <Banner tone="warning">
            Residential/homeowner disputes may require additional review before adjudication
            can proceed.
          </Banner>
        )}
        {!assessment.is_confirmed ? (
          <Banner tone="info">
            Adjudication Services is reviewing this case before it proceeds. We may request
            further information or documents.
          </Banner>
        ) : (
          (() => {
            const { tone } = confirmedBannerContent(assessment.assessment_status);
            // The client view intentionally never states an internal outcome
            // like "potential issue identified" — only whether Adjudication
            // Services has finished reviewing, and whether that clears the
            // case to proceed normally.
            return (
              <Banner tone={tone}>
                {tone === "success"
                  ? "Adjudication Services has completed its review."
                  : "Adjudication Services has completed its review. This case is not currently cleared to proceed — we will be in touch."}
              </Banner>
            );
          })()
        )}
      </div>
    );
  }

  if (!draft) return null;

  const locked = assessment.is_confirmed;

  const partyOptions = parties.filter((p) => ["claimant", "respondent"].includes(p.role) || true);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-lg font-semibold text-fg">Pre-Adjudication Assessment</h3>
          <p className="mt-0.5 text-sm text-muted">
            System data below records facts and a preliminary basis. Final confirmation is a
            human decision made by an authorised Adjudication Services staff member — this
            screen never determines legal eligibility automatically.
          </p>
        </div>
        <StatusBadge
          status={assessment.assessment_status}
          label={ASSESSMENT_STATUSES.find((s) => s.value === assessment.assessment_status)?.label}
        />
      </div>

      {locked ? (
        (() => {
          const { tone, icon, headline } = confirmedBannerContent(assessment.assessment_status);
          return (
            <Banner tone={tone} icon={icon}>
              <span className="font-medium">{headline}</span>
              {assessment.reviewed_by && ` Reviewed by ${assessment.reviewed_by.name}`}
              {assessment.reviewed_at && ` on ${formatDateTime(assessment.reviewed_at)}`}.
              Reopen it to make further changes.
            </Banner>
          );
        })()
      ) : (
        <Banner tone="warning" icon={ShieldQuestion}>
          <span className="font-medium">Staff assessment — not yet confirmed.</span> Record
          what is known below; partial information can be saved while further review is
          gathered.
        </Banner>
      )}

      {/* 1. Dispute Classification */}
      <div>
        <SectionLabel>1 · Dispute Classification</SectionLabel>
        <div className="grid gap-3 sm:grid-cols-2">
          <Select
            label="Classification"
            disabled={locked}
            value={draft.dispute_classification ?? ""}
            onChange={(e) => set("dispute_classification", (e.target.value || null) as Draft["dispute_classification"])}
            options={[{ value: "", label: "Not yet classified" }, ...DISPUTE_CLASSIFICATIONS.map((o) => ({ ...o }))]}
          />
          <Input
            label="Contract / arrangement type"
            disabled={locked}
            value={draft.contract_type ?? ""}
            onChange={(e) => set("contract_type", e.target.value)}
            placeholder="e.g. JCT Minor Works"
          />
        </div>
        {draft.dispute_classification === "homeowner_residential" && (
          <Banner tone="warning" className="mt-3">
            Residential/homeowner disputes may require additional review before adjudication
            can proceed.
          </Banner>
        )}
        <Textarea
          className="mt-3"
          label="Classification notes"
          disabled={locked}
          rows={2}
          value={draft.classification_notes ?? ""}
          onChange={(e) => set("classification_notes", e.target.value)}
          placeholder="Facts relevant to classification — e.g. property is a dwelling, occupier intends to reside, commercial party involved…"
        />
      </div>

      {/* 2. Contract Review */}
      <div>
        <SectionLabel>2 · Contract Review</SectionLabel>
        <div className="grid gap-3 sm:grid-cols-2">
          <Select
            label="Contract reviewed"
            disabled={locked}
            value={draft.contract_review_status ?? "not_reviewed"}
            onChange={(e) => set("contract_review_status", e.target.value as Draft["contract_review_status"])}
            options={CONTRACT_REVIEW_STATUSES.map((o) => ({ ...o }))}
          />
          <Select
            label="Relevant contract document"
            disabled={locked}
            value={draft.contract_document_id?.toString() ?? ""}
            onChange={(e) => set("contract_document_id", e.target.value ? Number(e.target.value) : null)}
            options={[
              { value: "", label: "Not selected" },
              ...documents.map((d) => ({ value: String(d.id), label: d.title })),
            ]}
          />
          <Input
            label="Contract / form"
            disabled={locked}
            value={draft.contract_form ?? ""}
            onChange={(e) => set("contract_form", e.target.value)}
          />
          <Input
            label="Contract date"
            type="date"
            disabled={locked}
            value={draft.contract_date ?? ""}
            onChange={(e) => set("contract_date", e.target.value)}
          />
        </div>
      </div>

      {/* 3. Adjudication Provision */}
      <div>
        <SectionLabel>3 · Adjudication Provision</SectionLabel>
        <div className="grid gap-3 sm:grid-cols-2">
          <Select
            label="Adjudication clause identified"
            disabled={locked}
            value={draft.adjudication_clause_status ?? "not_reviewed"}
            onChange={(e) => set("adjudication_clause_status", e.target.value as Draft["adjudication_clause_status"])}
            options={ADJUDICATION_CLAUSE_STATUSES.map((o) => ({ ...o }))}
          />
          <Input
            label="Clause reference"
            disabled={locked}
            value={draft.clause_reference ?? ""}
            onChange={(e) => set("clause_reference", e.target.value)}
            placeholder="e.g. Clause 9A"
          />
          <Input
            label="Named adjudicator (if stated)"
            disabled={locked}
            value={draft.named_adjudicator ?? ""}
            onChange={(e) => set("named_adjudicator", e.target.value)}
          />
          <Input
            label="Nominating body (if stated)"
            disabled={locked}
            value={draft.nominating_body ?? ""}
            onChange={(e) => set("nominating_body", e.target.value)}
          />
          <Input
            label="Referenced rules / Scheme"
            disabled={locked}
            value={draft.adjudication_rules ?? ""}
            onChange={(e) => set("adjudication_rules", e.target.value)}
            className="sm:col-span-2"
          />
        </div>
        <Textarea
          className="mt-3"
          label="Relevant clause wording / summary"
          disabled={locked}
          rows={2}
          value={draft.clause_summary ?? ""}
          onChange={(e) => set("clause_summary", e.target.value)}
        />
        <Textarea
          className="mt-3"
          label="Other relevant dispute-resolution wording"
          disabled={locked}
          rows={2}
          value={draft.other_dispute_resolution_notes ?? ""}
          onChange={(e) => set("other_dispute_resolution_notes", e.target.value)}
        />
      </div>

      {/* 4. Separate Agreement */}
      <div>
        <SectionLabel>4 · Separate Agreement to Adjudicate</SectionLabel>
        <div className="grid gap-3 sm:grid-cols-2">
          <Select
            label="Separate adjudication agreement"
            disabled={locked}
            value={draft.separate_agreement_status ?? "unknown"}
            onChange={(e) => set("separate_agreement_status", e.target.value as Draft["separate_agreement_status"])}
            options={SEPARATE_AGREEMENT_STATUSES.map((o) => ({ ...o }))}
          />
          <Select
            label="Agreement document"
            disabled={locked}
            value={draft.separate_agreement_document_id?.toString() ?? ""}
            onChange={(e) => set("separate_agreement_document_id", e.target.value ? Number(e.target.value) : null)}
            options={[
              { value: "", label: "Not selected" },
              ...documents.map((d) => ({ value: String(d.id), label: d.title })),
            ]}
          />
          <Input
            label="Agreement date"
            type="date"
            disabled={locked}
            value={draft.separate_agreement_date ?? ""}
            onChange={(e) => set("separate_agreement_date", e.target.value)}
          />
        </div>
        {partyOptions.length > 0 && (
          <div className="mt-3">
            <p className="mb-1.5 text-sm font-medium text-fg">Parties to agreement</p>
            <div className="flex flex-wrap gap-2">
              {partyOptions.map((p) => {
                const checked = (draft.separate_agreement_party_ids ?? []).includes(p.id);
                return (
                  <button
                    key={p.id}
                    type="button"
                    disabled={locked}
                    aria-pressed={checked}
                    onClick={() =>
                      set(
                        "separate_agreement_party_ids",
                        checked
                          ? (draft.separate_agreement_party_ids ?? []).filter((id) => id !== p.id)
                          : [...(draft.separate_agreement_party_ids ?? []), p.id]
                      )
                    }
                    className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                      checked
                        ? "border-fg bg-fg text-background"
                        : "border-border bg-surface text-muted hover:text-fg"
                    }`}
                  >
                    {p.name}
                  </button>
                );
              })}
            </div>
          </div>
        )}
        <Textarea
          className="mt-3"
          label="Summary / relevant wording"
          disabled={locked}
          rows={2}
          value={draft.separate_agreement_summary ?? ""}
          onChange={(e) => set("separate_agreement_summary", e.target.value)}
        />
      </div>

      {/* 5. Assessment Basis */}
      <div>
        <SectionLabel>5 · Assessment Basis</SectionLabel>
        <Select
          label="Preliminary basis identified"
          disabled={locked}
          value={draft.assessment_basis ?? ""}
          onChange={(e) => set("assessment_basis", (e.target.value || null) as Draft["assessment_basis"])}
          options={[{ value: "", label: "Not yet recorded" }, ...ASSESSMENT_BASES.map((o) => ({ ...o }))]}
        />
      </div>

      {/* 6 & 7. Staff Review / Outcome */}
      <div>
        <SectionLabel>6 · Staff Review &amp; Outcome</SectionLabel>
        <Select
          label="Assessment status"
          disabled={locked}
          value={draft.assessment_status ?? "not_started"}
          onChange={(e) => set("assessment_status", e.target.value as Draft["assessment_status"])}
          options={ASSESSMENT_STATUSES.map((o) => ({ ...o }))}
        />
        <Textarea
          className="mt-3"
          label="Internal notes (staff only — never shown to the client)"
          disabled={locked}
          rows={3}
          value={draft.internal_notes ?? ""}
          onChange={(e) => set("internal_notes", e.target.value)}
        />
      </div>

      {/* 7. Confirmation / Next Step */}
      <div>
        <SectionLabel>7 · Confirmation / Next Step</SectionLabel>
        {error && (
          <p className="mb-2 flex items-center gap-1.5 text-sm text-danger">
            <AlertTriangle className="h-4 w-4" /> {error}
          </p>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2 border-t border-border pt-4">
        {locked ? (
          <Button variant="secondary" loading={confirming} onClick={reopen}>
            <Lock className="h-4 w-4" /> Reopen for editing
          </Button>
        ) : (
          <>
            <Button variant="secondary" loading={saving} onClick={save}>
              Save assessment
            </Button>
            <Button loading={confirming} onClick={confirm}>
              <CheckCircle2 className="h-4 w-4" /> Confirm assessment
            </Button>
          </>
        )}
      </div>
    </div>
  );
}

function Banner({
  tone,
  icon: Icon,
  children,
  className,
}: {
  tone: "success" | "warning" | "info" | "danger";
  icon?: typeof AlertTriangle;
  children: React.ReactNode;
  className?: string;
}) {
  const tones = {
    success:
      "border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-500/25 dark:bg-emerald-500/10 dark:text-emerald-300",
    warning:
      "border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-500/25 dark:bg-amber-500/10 dark:text-amber-300",
    info: "border-blue-200 bg-blue-50 text-blue-800 dark:border-blue-500/25 dark:bg-blue-500/10 dark:text-blue-300",
    danger:
      "border-red-200 bg-red-50 text-red-800 dark:border-red-500/25 dark:bg-red-500/10 dark:text-red-300",
  };
  return (
    <div className={`flex items-start gap-2.5 rounded-xl border p-3 text-sm ${tones[tone]} ${className ?? ""}`}>
      {Icon && <Icon className="mt-0.5 h-4 w-4 shrink-0" />}
      <div>{children}</div>
    </div>
  );
}
