export type Role =
  | "super_admin"
  | "admin"
  | "client"
  | "adjudicator"
  | "solicitor"
  | "expert_witness"
  | "case_manager";

export interface Company {
  id: number;
  name: string;
  slug: string;
  type: "service_provider" | "client";
  registration_number?: string | null;
  vat_number?: string | null;
  contact_email?: string | null;
  contact_phone?: string | null;
  website?: string | null;
  address_line1?: string | null;
  address_line2?: string | null;
  city?: string | null;
  postcode?: string | null;
  country?: string | null;
  is_active: boolean;
  users_count?: number;
  cases_count?: number;
  created_at?: string;
}

export interface User {
  id: number;
  name: string;
  email: string;
  phone?: string | null;
  job_title?: string | null;
  is_active: boolean;
  company_id?: number | null;
  company?: Company;
  roles?: Role[];
  role?: Role;
  last_login_at?: string | null;
  created_at?: string;
}

export type CaseStatus =
  | "draft"
  | "open"
  | "active"
  | "awaiting_client"
  | "awaiting_response"
  | "decision_pending"
  | "decided"
  | "enforcement"
  | "closed"
  | "cancelled";

export type WorkflowStatus =
  | "not_started"
  | "in_progress"
  | "waiting"
  | "completed"
  | "overdue"
  | "not_applicable";

export interface CaseParty {
  id: number;
  case_id: number;
  role: string;
  name: string;
  organisation?: string | null;
  email?: string | null;
  phone?: string | null;
  address?: string | null;
  notes?: string | null;
}

export interface WorkflowItem {
  id: number;
  case_id: number;
  stage_key: string;
  title: string;
  description?: string | null;
  status: WorkflowStatus;
  responsible_party?: string | null;
  deadline_date?: string | null;
  completed_at?: string | null;
  sort_order: number;
  notes?: string | null;
  case?: { id: number; case_reference: string; title: string };
}

export interface CaseDocument {
  id: number;
  case_id: number;
  workflow_item_id?: number | null;
  title: string;
  description?: string | null;
  category: string;
  document_type: string;
  visibility: "admin_only" | "client_visible" | "shared";
  original_filename: string;
  mime_type?: string | null;
  file_size: number;
  version: number;
  upload_status: "uploaded" | "pending_review" | "accepted" | "rejected";
  uploaded_by_id?: number | null;
  uploaded_by?: User;
  workflow_stage?: string | null;
  case?: { id: number; case_reference: string; title: string };
  download_url: string;
  created_at: string;
}

export interface ActivityLog {
  id: number;
  action: string;
  description?: string | null;
  case_id?: number | null;
  user?: User;
  created_at: string;
}

export interface AdjudicationCase {
  id: number;
  case_reference: string;
  title: string;
  description?: string | null;
  dispute_type?: string | null;
  contract_reference?: string | null;
  contract_date?: string | null;
  claimant_name?: string | null;
  respondent_name?: string | null;
  adjudicator_name?: string | null;
  status: CaseStatus;
  stage: string;
  amount_in_dispute?: string | null;
  currency: string;
  notice_date?: string | null;
  nomination_date?: string | null;
  appointment_date?: string | null;
  referral_date?: string | null;
  response_due_date?: string | null;
  reply_due_date?: string | null;
  decision_due_date?: string | null;
  decision_date?: string | null;
  outcome?: string | null;
  amount_awarded?: string | null;
  costs_awarded?: string | null;
  settlement_status?: string | null;
  case_summary?: string | null;
  client_company_id: number;
  client_company?: Company;
  assigned_admin?: User;
  parties?: CaseParty[];
  workflow_items?: WorkflowItem[];
  documents?: CaseDocument[];
  activities?: ActivityLog[];
  documents_count?: number;
  created_at?: string;
  updated_at?: string;
}

export interface Paginated<T> {
  data: T[];
  meta?: { current_page: number; last_page: number; total: number };
  links?: unknown;
}

// ── Dashboard Intelligence (Phase 4A) ──────────────────────────────────────────
export interface DashboardCaseSummary {
  case_id: number;
  case_reference: string;
  title: string;
  status: CaseStatus;
  client_company: string | null;
  stage_title: string | null;
  stage_key: string | null;
  deadline_date: string | null;
}

export interface BlockedCaseSummary extends DashboardCaseSummary {
  blocked_reasons: string[];
}

export interface ActionRequiredItem extends DashboardCaseSummary {
  action: string;
  category: string;
}

export interface UpcomingDecisionSummary extends DashboardCaseSummary {
  decision_due_date: string;
  days_remaining: number | null;
  priority: { label: string; level: HealthLevel };
}

export interface NeedsAttention {
  overdue_stages: DashboardCaseSummary[];
  blocked_by_validation?: BlockedCaseSummary[];
  decision_due_today: DashboardCaseSummary[];
  decision_due_this_week: DashboardCaseSummary[];
}

export type WaitingOnRole =
  | "Referring Party"
  | "Responding Party"
  | "Adjudicator"
  | "Adjudicator Nominating Body"
  | "Adjudication Services";

export type WaitingOnBuckets = Record<WaitingOnRole, DashboardCaseSummary[]>;

export interface MyWork {
  owned: DashboardCaseSummary[];
  awaiting_review: DashboardCaseSummary[];
  recently_assigned: DashboardCaseSummary[];
  approaching_deadline: DashboardCaseSummary[];
}

export interface AdminDashboard {
  needs_attention: NeedsAttention;
  waiting_on: WaitingOnBuckets;
  my_work: MyWork;
  upcoming_decisions: UpcomingDecisionSummary[];
  recent_client_uploads: CaseDocument[];
  recent_activity: ActivityLog[];
  recent_notifications: AppNotification[];
}

export interface PortalDashboard {
  needs_attention: Omit<NeedsAttention, "blocked_by_validation">;
  action_required: ActionRequiredItem[];
  upcoming_decisions: UpcomingDecisionSummary[];
  recent_client_uploads: CaseDocument[];
  recent_activity: ActivityLog[];
  recent_notifications: AppNotification[];
}

// ── Case intelligence (computed server-side; single source of truth) ──────────
export type HealthLevel = "healthy" | "attention" | "critical";

export interface CaseStats {
  documents: number;
  evidence: number;
  completed_stages: number;
  total_stages: number;
  progress_pct: number;
  open_tasks: number;
  days_remaining: number | null;
}

export interface NextAction {
  label: string;
  tone: "critical" | "active" | "upcoming";
  stage_key: string | null;
}

export interface ChecklistItem {
  key: string;
  label: string;
  done: boolean;
  /** "auto" is reserved for a future AI evaluator (not present today —
   * see AGENTS/CLAUDE.md). "assessment" means the row is read directly from
   * the case's Pre-Adjudication assessment; both are non-manual but neither
   * implies AI. */
  source: "manual" | "auto" | "assessment";
}

export interface RequiredDoc {
  category: string;
  label: string;
  satisfied: boolean;
}

export interface StageState {
  summary: string;
  checklist: ChecklistItem[];
  required_documents: RequiredDoc[];
  can_complete: boolean;
  blocked_reasons: string[];
}

/** Per-stage operational state keyed by workflow item id. */
export type WorkflowState = Record<number, StageState>;

export interface Responsibility {
  current_owner: string | null;
  waiting_on: string | null;
  current_stage: string | null;
  next_stage: string | null;
  decision_due: string | null;
  decision_days_remaining: number | null;
}

export interface CaseIntelligence {
  health: { level: HealthLevel; label: string; reasons: string[] };
  priority: { label: string; level: HealthLevel };
  stats: CaseStats;
  next_actions: NextAction[];
  workflow_state: WorkflowState;
  responsibility: Responsibility;
}

/** A case detail payload with server-computed intelligence attached. */
export interface CaseDetail extends AdjudicationCase {
  intelligence?: CaseIntelligence;
}

// ── Pre-Adjudication intake & eligibility assessment ────────────────────────
// A record of FACTS and a staff-judged preliminary basis, plus the required
// human confirmation — never a system-determined legal conclusion. Clients
// receive only the minimal fields below (see CaseAdjudicationAssessmentResource);
// every other field is `undefined` for them, not merely blank.
export type DisputeClassification =
  | "commercial_construction"
  | "homeowner_residential"
  | "unsure_requires_review";

export type ContractReviewStatus = "not_reviewed" | "reviewed" | "not_available";

export type AdjudicationClauseStatus = "not_reviewed" | "present" | "absent" | "unclear";

export type SeparateAgreementStatus = "unknown" | "yes" | "no";

export type AssessmentBasis =
  | "contractual_adjudication_provision"
  | "potential_statutory_basis"
  | "separate_agreement_to_adjudicate"
  | "multiple_bases_identified"
  | "basis_not_yet_identified"
  | "further_review_required";

export type AssessmentStatus =
  | "not_started"
  | "in_review"
  | "further_information_required"
  | "potential_issue_identified"
  | "ready_to_proceed"
  | "do_not_proceed_manual_decision";

export interface CaseAssessment {
  id: number;
  case_id: number;
  dispute_classification: DisputeClassification | null;
  assessment_status: AssessmentStatus;
  is_confirmed: boolean;
  reviewed_at: string | null;
  updated_at: string;

  // Staff-only — absent (not merely null) from the client-facing view.
  is_dwelling?: boolean | null;
  occupier_notes?: string | null;
  is_commercial_party?: boolean | null;
  contract_type?: string | null;
  classification_notes?: string | null;
  contract_review_status?: ContractReviewStatus;
  contract_document_id?: number | null;
  contract_form?: string | null;
  contract_date?: string | null;
  adjudication_clause_status?: AdjudicationClauseStatus;
  clause_reference?: string | null;
  clause_summary?: string | null;
  dispute_resolution_provisions_reviewed?: boolean | null;
  named_adjudicator?: string | null;
  nominating_body?: string | null;
  adjudication_rules?: string | null;
  other_dispute_resolution_notes?: string | null;
  separate_agreement_status?: SeparateAgreementStatus;
  separate_agreement_document_id?: number | null;
  separate_agreement_date?: string | null;
  separate_agreement_summary?: string | null;
  separate_agreement_party_ids?: number[] | null;
  assessment_basis?: AssessmentBasis | null;
  internal_notes?: string | null;
  reviewed_by?: User | null;
  blocked_reasons?: string[];
  can_complete?: boolean;
  created_at?: string;
}

// ── Global search ────────────────────────────────────────────────────────────
export interface SearchCaseResult {
  id: number;
  type: "case";
  case_reference: string;
  title: string;
  status: CaseStatus;
  client_company: string | null;
  match_context: string | null;
}

export interface SearchDocumentResult {
  id: number;
  type: "document";
  filename: string;
  category: string;
  workflow_stage: string | null;
  case_id: number;
  case_reference: string | null;
  uploaded_by: string | null;
}

export interface SearchPartyResult {
  id: number;
  type: "party";
  name: string;
  organisation: string | null;
  role: string;
  case_id: number;
  case_reference: string | null;
}

export interface SearchCompanyResult {
  id: number;
  type: "company";
  name: string;
  company_type: string;
}

export interface SearchResults {
  query: string;
  cases: SearchCaseResult[];
  documents: SearchDocumentResult[];
  parties: SearchPartyResult[];
  companies: SearchCompanyResult[];
}

// ── Operational reporting ────────────────────────────────────────────────────
export interface ReportFilters {
  date_from?: string;
  date_to?: string;
  client_id?: string;
  status?: string;
  stage_key?: string;
  priority?: string;
  decision_status?: string;
  sort?: string;
  direction?: "asc" | "desc";
}

export interface OpenCasesSummary {
  total: number;
  by_status: Record<string, number>;
  by_stage: Record<string, number>;
  by_priority: Record<string, number>;
}

export interface CasesByClientRow {
  client_id: number | null;
  client: string | null;
  open_cases: number;
  closed_cases: number;
  decision_due: number;
  overdue: number;
}

export interface CasesByReferringPartyRow {
  name: string;
  active_cases: number;
  recently_closed: number;
}

export interface CasesByRespondingPartyRow {
  name: string;
  active_cases: number;
  waiting_responses: number;
}

export interface UpcomingDecisionReportRow {
  case_id: number;
  case_reference: string;
  title: string;
  client_company: string | null;
  decision_due_date: string;
  days_remaining: number | null;
  priority: { label: string; level: HealthLevel };
  bucket: "due_today" | "due_this_week" | "due_this_month" | "later";
}

export interface OverdueWorkflowRow {
  case_id: number;
  case_reference: string;
  client_company: string | null;
  current_stage: string;
  responsible_party: string | null;
  days_overdue: number | null;
}

export interface WorkflowDistributionRow {
  stage_key: string;
  title: string;
  count: number;
}

export type DecisionOutcomes = Record<string, number>;

// ── Activity (staff-only, cross-case operational history) ────────────────────
export interface ActivityLogEntry {
  id: number;
  action: string;
  description: string | null;
  case_id: number | null;
  case: { id: number; case_reference: string } | null;
  user: User | Record<string, never>;
  created_at: string;
}

// ── Notifications ─────────────────────────────────────────────────────────────
export interface AppNotification {
  id: number;
  type: string;
  title: string;
  body?: string | null;
  link?: string | null;
  case_id?: number | null;
  read_at?: string | null;
  is_read: boolean;
  created_at: string;
}
