"use client";

import { useQuery } from "@tanstack/react-query";
import { api } from "./api";
import type {
  ActivityLogEntry,
  AdjudicationCase,
  AdminDashboard,
  AppNotification,
  CaseAssessment,
  CasesByClientRow,
  CasesByReferringPartyRow,
  CasesByRespondingPartyRow,
  CaseDetail,
  CaseIntelligence,
  Company,
  DecisionOutcomes,
  OpenCasesSummary,
  OverdueWorkflowRow,
  PortalDashboard,
  ReportFilters,
  SearchResults,
  UpcomingDecisionReportRow,
  User,
  WorkflowDistributionRow,
} from "@/types";

export function useAdminDashboard() {
  return useQuery({
    queryKey: ["admin", "dashboard"],
    queryFn: async () => (await api.get<AdminDashboard>("/admin/dashboard")).data,
  });
}

export function usePortalDashboard() {
  return useQuery({
    queryKey: ["portal", "dashboard"],
    queryFn: async () =>
      (await api.get<PortalDashboard>("/portal/dashboard")).data,
  });
}

export function useAdminCases(params?: Record<string, string>) {
  return useQuery({
    queryKey: ["admin", "cases", params],
    queryFn: async () =>
      (await api.get<{ data: AdjudicationCase[] }>("/admin/cases", { params }))
        .data.data,
  });
}

export function useAdminCase(id: string) {
  return useQuery({
    queryKey: ["admin", "case", id],
    queryFn: async (): Promise<CaseDetail> => {
      const { data } = await api.get<{ data: AdjudicationCase; meta: CaseIntelligence }>(
        `/admin/cases/${id}`
      );
      return { ...data.data, intelligence: data.meta };
    },
    enabled: !!id,
  });
}

export function useClients(search?: string) {
  return useQuery({
    queryKey: ["admin", "clients", search],
    queryFn: async () =>
      (
        await api.get<{ data: Company[] }>("/admin/clients", {
          params: search ? { search } : undefined,
        })
      ).data.data,
  });
}

export interface PaginatedMeta {
  current_page: number;
  last_page: number;
  total: number;
}

/**
 * Paginated Clients list for the /admin/clients management page. Kept
 * separate from useClients() above — that flat-array hook is used elsewhere
 * (Cases filter, Reports filter, UserFormModal's company select) purely to
 * populate a dropdown, and none of those call sites expect a paginator
 * envelope; this one surfaces the same server-side pagination the backend
 * already applies (ClientController::index -> paginate(20)) so the admin
 * list page itself can reach every record, not only the first 20.
 */
export function useClientsList(search: string, page: number) {
  return useQuery({
    queryKey: ["admin", "clients", "list", search, page],
    queryFn: async () =>
      (
        await api.get<{ data: Company[]; meta: PaginatedMeta }>("/admin/clients", {
          params: { ...(search ? { search } : {}), page },
        })
      ).data,
  });
}

export function useClient(id: string) {
  return useQuery({
    queryKey: ["admin", "client", id],
    queryFn: async () => (await api.get(`/admin/clients/${id}`)).data,
    enabled: !!id,
  });
}

export function useUsers(search: string, page: number) {
  return useQuery({
    queryKey: ["admin", "users", search, page],
    queryFn: async () =>
      (
        await api.get<{ data: User[]; meta: PaginatedMeta }>("/admin/users", {
          params: { ...(search ? { search } : {}), page },
        })
      ).data,
  });
}

export function usePortalCases() {
  return useQuery({
    queryKey: ["portal", "cases"],
    queryFn: async () =>
      (await api.get<{ data: AdjudicationCase[] }>("/portal/cases")).data.data,
  });
}

export function usePortalCase(id: string) {
  return useQuery({
    queryKey: ["portal", "case", id],
    queryFn: async (): Promise<CaseDetail> => {
      const { data } = await api.get<{ data: AdjudicationCase; meta: CaseIntelligence }>(
        `/portal/cases/${id}`
      );
      return { ...data.data, intelligence: data.meta };
    },
    enabled: !!id,
  });
}

/**
 * The Pre-Adjudication assessment for a case. One shared endpoint for both
 * admin and portal — the backend resource itself returns the limited
 * client-facing shape for non-staff users, so no `base` split is needed here.
 */
export function useCaseAssessment(caseId: number | string | undefined) {
  return useQuery({
    queryKey: ["case-assessment", caseId],
    queryFn: async () =>
      (await api.get<{ data: CaseAssessment }>(`/cases/${caseId}/assessment`)).data.data,
    enabled: !!caseId,
  });
}

export interface NotificationsPayload {
  data: AppNotification[];
  meta: {
    unread_count: number;
    current_page?: number;
    last_page?: number;
    total?: number;
  };
}

export function useNotifications() {
  return useQuery({
    queryKey: ["notifications"],
    queryFn: async () =>
      (await api.get<NotificationsPayload>("/notifications")).data,
    refetchInterval: 60_000,
  });
}

export type NotificationFilter = "all" | "unread" | "read";

export function useNotificationsList(filter: NotificationFilter, page: number) {
  return useQuery({
    queryKey: ["notifications", "list", filter, page],
    queryFn: async () =>
      (
        await api.get<NotificationsPayload>("/notifications", {
          params: { filter, page, per_page: 15 },
        })
      ).data,
  });
}

export interface ActivityPayload {
  data: ActivityLogEntry[];
  meta: { current_page: number; last_page: number; total: number };
}

/** Staff-only cross-case activity feed. See ActivityController on the backend. */
export function useActivity(page: number) {
  return useQuery({
    queryKey: ["admin", "activity", page],
    queryFn: async () =>
      (await api.get<ActivityPayload>("/admin/activity", { params: { page, per_page: 20 } })).data,
  });
}

export const SEARCH_MIN_LENGTH = 2;

export function useGlobalSearch(query: string, limit: 5 | 20 = 5) {
  const trimmed = query.trim();
  return useQuery({
    queryKey: ["search", trimmed, limit],
    queryFn: async () =>
      (
        await api.get<SearchResults>("/search", { params: { q: trimmed, limit } })
      ).data,
    enabled: trimmed.length >= SEARCH_MIN_LENGTH,
    staleTime: 10_000,
  });
}

function cleanParams(filters: ReportFilters): Record<string, string> {
  return Object.fromEntries(
    Object.entries(filters).filter(([, v]) => v !== undefined && v !== "")
  ) as Record<string, string>;
}

export function useOpenCasesReport(filters: ReportFilters) {
  return useQuery({
    queryKey: ["admin", "reports", "open-cases", filters],
    queryFn: async () =>
      (await api.get<OpenCasesSummary>("/admin/reports/open-cases", { params: cleanParams(filters) })).data,
  });
}

export function useCasesByClientReport(filters: ReportFilters) {
  return useQuery({
    queryKey: ["admin", "reports", "cases-by-client", filters],
    queryFn: async () =>
      (await api.get<CasesByClientRow[]>("/admin/reports/cases-by-client", { params: cleanParams(filters) })).data,
  });
}

export function useCasesByReferringPartyReport(filters: ReportFilters) {
  return useQuery({
    queryKey: ["admin", "reports", "cases-by-referring-party", filters],
    queryFn: async () =>
      (await api.get<CasesByReferringPartyRow[]>("/admin/reports/cases-by-referring-party", { params: cleanParams(filters) })).data,
  });
}

export function useCasesByRespondingPartyReport(filters: ReportFilters) {
  return useQuery({
    queryKey: ["admin", "reports", "cases-by-responding-party", filters],
    queryFn: async () =>
      (await api.get<CasesByRespondingPartyRow[]>("/admin/reports/cases-by-responding-party", { params: cleanParams(filters) })).data,
  });
}

export function useUpcomingDecisionsReport(filters: ReportFilters) {
  return useQuery({
    queryKey: ["admin", "reports", "upcoming-decisions", filters],
    queryFn: async () =>
      (await api.get<UpcomingDecisionReportRow[]>("/admin/reports/upcoming-decisions", { params: cleanParams(filters) })).data,
  });
}

export function useOverdueWorkflowReport(filters: ReportFilters) {
  return useQuery({
    queryKey: ["admin", "reports", "overdue-workflow", filters],
    queryFn: async () =>
      (await api.get<OverdueWorkflowRow[]>("/admin/reports/overdue-workflow", { params: cleanParams(filters) })).data,
  });
}

export function useWorkflowDistributionReport(filters: ReportFilters) {
  return useQuery({
    queryKey: ["admin", "reports", "workflow-distribution", filters],
    queryFn: async () =>
      (await api.get<WorkflowDistributionRow[]>("/admin/reports/workflow-distribution", { params: cleanParams(filters) })).data,
  });
}

export function useDecisionOutcomesReport(filters: ReportFilters) {
  return useQuery({
    queryKey: ["admin", "reports", "decision-outcomes", filters],
    queryFn: async () =>
      (await api.get<DecisionOutcomes>("/admin/reports/decision-outcomes", { params: cleanParams(filters) })).data,
  });
}
