import { API_URL, getToken } from "@/lib/api";
import type { ReportFilters } from "@/types";

/** Row-level reports that support CSV export — matches the backend's exportable() map. */
export const EXPORTABLE_REPORTS = [
  "cases-by-client",
  "cases-by-referring-party",
  "cases-by-responding-party",
  "upcoming-decisions",
  "overdue-workflow",
] as const;

export type ExportableReport = (typeof EXPORTABLE_REPORTS)[number];

/** Streams a report's CSV export via a manual fetch (bearer auth, not cookies) and saves it as a file. */
export async function downloadReportCsv(report: ExportableReport, filters: ReportFilters): Promise<void> {
  const params = new URLSearchParams(
    Object.entries(filters).filter(([, v]) => v !== undefined && v !== "") as [string, string][]
  );
  const res = await fetch(`${API_URL}/admin/reports/${report}/export?${params.toString()}`, {
    headers: { Authorization: `Bearer ${getToken()}` },
  });
  if (!res.ok) return;
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${report}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}
