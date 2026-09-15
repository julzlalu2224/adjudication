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

export const DOCUMENT_VISIBILITY = [
  "admin_only",
  "client_visible",
  "shared",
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
