export const CASE_STATUSES = [
  "draft",
  "open",
  "active",
  "awaiting_client",
  "awaiting_response",
  "decision_pending",
  "decided",
  "enforcement",
  "closed",
  "cancelled",
] as const;

export const WORKFLOW_STATUSES = [
  "not_started",
  "in_progress",
  "waiting",
  "completed",
  "overdue",
  "not_applicable",
] as const;

export const DOCUMENT_CATEGORIES = [
  "notice",
  "nomination",
  "referral",
  "response",
  "reply",
  "rejoinder",
  "surrejoinder",
  "evidence",
  "decision",
  "enforcement",
  "correspondence",
  "general",
] as const;

/**
 * Categories a client (external collaborator) may upload against. Mirrors
 * CaseDocumentController::CLIENT_ALLOWED_CATEGORIES on the backend, which is
 * the actual enforcement point — this list only drives what the client sees.
 */
export const CLIENT_UPLOAD_CATEGORIES = [
  "response",
  "reply",
  "rejoinder",
  "surrejoinder",
  "evidence",
  "general",
] as const;

export const DOCUMENT_VISIBILITY = [
  "admin_only",
  "client_visible",
  "shared",
] as const;

// Only the roles the product actually uses today. Reserved roles
// (adjudicator, solicitor, expert_witness, case_manager) exist in the seeder
// but have no permissions/UI and are deliberately not offered here — mirrors
// StoreUserRequest/UpdateUserRequest on the backend.
export const USER_ROLES = [
  { value: "super_admin", label: "Super Admin" },
  { value: "admin", label: "Admin" },
  { value: "client", label: "Client" },
] as const;

export const PARTY_ROLES = [
  { value: "claimant", label: "Referring Party" },
  { value: "respondent", label: "Responding Party" },
  { value: "adjudicator", label: "Adjudicator" },
  { value: "representative", label: "Representative" },
  { value: "solicitor", label: "Solicitor" },
  { value: "expert_witness", label: "Expert" },
  { value: "other", label: "Other" },
] as const;

export const OUTCOME_OPTIONS = [
  { value: "", label: "Not yet determined" },
  { value: "claimant_success", label: "Referring Party successful" },
  { value: "respondent_success", label: "Responding Party successful" },
  { value: "partial_success", label: "Partial success" },
  { value: "settled", label: "Settled" },
  { value: "withdrawn", label: "Withdrawn" },
  { value: "other", label: "Other" },
];

export const SETTLEMENT_STATUS_OPTIONS = [
  { value: "none", label: "No settlement" },
  { value: "in_discussion", label: "In discussion" },
  { value: "settled", label: "Settled" },
  { value: "withdrawn", label: "Withdrawn" },
];

// ── Pre-Adjudication intake & eligibility assessment ───────────────────────
// These record FACTS and a staff-judged preliminary basis — never a
// system-determined legal conclusion. See CaseAdjudicationAssessment (backend).
export const DISPUTE_CLASSIFICATIONS = [
  { value: "commercial_construction", label: "Commercial construction" },
  { value: "homeowner_residential", label: "Homeowner / residential" },
  { value: "unsure_requires_review", label: "Unsure / requires review" },
] as const;

export const CONTRACT_REVIEW_STATUSES = [
  { value: "not_reviewed", label: "Not yet reviewed" },
  { value: "reviewed", label: "Reviewed" },
  { value: "not_available", label: "Not available" },
] as const;

export const ADJUDICATION_CLAUSE_STATUSES = [
  { value: "not_reviewed", label: "Not yet reviewed" },
  { value: "present", label: "Present" },
  { value: "absent", label: "Absent" },
  { value: "unclear", label: "Unclear" },
] as const;

export const SEPARATE_AGREEMENT_STATUSES = [
  { value: "unknown", label: "Unknown" },
  { value: "yes", label: "Yes" },
  { value: "no", label: "No" },
] as const;

export const ASSESSMENT_BASES = [
  { value: "contractual_adjudication_provision", label: "Contractual adjudication provision" },
  { value: "potential_statutory_basis", label: "Potential statutory basis" },
  { value: "separate_agreement_to_adjudicate", label: "Separate agreement to adjudicate" },
  { value: "multiple_bases_identified", label: "Multiple bases identified" },
  { value: "basis_not_yet_identified", label: "Basis not yet identified" },
  { value: "further_review_required", label: "Further review required" },
] as const;

export const ASSESSMENT_STATUSES = [
  { value: "not_started", label: "Not started" },
  { value: "in_review", label: "In review" },
  { value: "further_information_required", label: "Further information required" },
  { value: "potential_issue_identified", label: "Potential issue identified" },
  { value: "ready_to_proceed", label: "Ready to proceed" },
  { value: "do_not_proceed_manual_decision", label: "Do not proceed — manual decision" },
] as const;

export const DEFAULT_STAGES = [
  "Pre-Adjudication",
  "Notice of Adjudication",
  "Nomination",
  "Adjudicator Appointment",
  "Referral",
  "Jurisdiction Challenge",
  "Response",
  "Reply",
  "Rejoinder",
  "Surrejoinder",
  "Decision",
  "Payment Demand",
  "Enforcement",
  "Closed",
];
