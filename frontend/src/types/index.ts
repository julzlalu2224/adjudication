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
  title: string;
  description?: string | null;
  category: string;
  document_type: string;
  visibility: "admin_only" | "client_visible" | "shared";
  original_filename: string;
  mime_type?: string | null;
  file_size: number;
  version: number;
  uploaded_by?: User;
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

export interface AdminDashboard {
  stats: {
    active_cases: number;
    awaiting_response: number;
    decisions_due_soon: number;
    total_cases: number;
  };
  recent_cases: AdjudicationCase[];
  upcoming_deadlines: WorkflowItem[];
  recent_activity: ActivityLog[];
}

export interface PortalDashboard {
  stats: {
    active_cases: number;
    total_cases: number;
    decisions_pending: number;
  };
  cases: AdjudicationCase[];
  upcoming_deadlines: WorkflowItem[];
  recent_documents: CaseDocument[];
}
