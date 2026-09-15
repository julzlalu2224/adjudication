import type { CaseDocument } from "@/types";
import { titleCase } from "@/lib/utils";

/**
 * Presentation-only helpers for the case workspace.
 *
 * NOTE: Case health, priority, stats and next-actions are computed server-side
 * (CaseHealthService / NextActionService) and delivered in the case payload's
 * `intelligence` field — they are intentionally NOT recomputed here to keep a
 * single source of truth. What remains below is pure display formatting.
 */

/** Whole-day difference from today. Negative = in the past. Used for date chips. */
export function daysUntil(date?: string | null): number | null {
  if (!date) return null;
  const target = new Date(date);
  if (Number.isNaN(target.getTime())) return null;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  target.setHours(0, 0, 0, 0);
  return Math.round((target.getTime() - today.getTime()) / 86_400_000);
}

export interface DocumentGroup {
  key: string;
  label: string;
  documents: CaseDocument[];
  latest?: CaseDocument;
}

// Canonical display order for document groups.
const GROUP_ORDER: { key: string; label: string; categories: string[] }[] = [
  { key: "notice", label: "Notice", categories: ["notice", "nomination"] },
  { key: "referral", label: "Referral", categories: ["referral"] },
  { key: "response", label: "Response", categories: ["response", "reply", "rejoinder", "surrejoinder"] },
  { key: "evidence", label: "Evidence", categories: ["evidence"] },
  { key: "decision", label: "Decision", categories: ["decision", "enforcement"] },
  { key: "general", label: "General", categories: ["correspondence", "general"] },
];

export function groupDocuments(documents: CaseDocument[]): DocumentGroup[] {
  return GROUP_ORDER.map((g) => {
    const inGroup = documents.filter((d) => g.categories.includes(d.category));
    const latest = [...inGroup].sort(
      (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
    )[0];
    return { key: g.key, label: g.label, documents: inGroup, latest };
  });
}

/** Canonical role order for the party cards. */
export const PARTY_ROLE_ORDER = [
  "claimant",
  "respondent",
  "adjudicator",
  "representative",
  "solicitor",
  "expert_witness",
  "other",
] as const;

/**
 * Display label for a party role, using official UK adjudication terminology
 * for the legal roles. The stored role value ("claimant"/"respondent") is
 * unchanged — this only affects what's shown on screen.
 */
export function partyRoleLabel(role: string): string {
  if (role === "claimant") return "Referring Party";
  if (role === "respondent") return "Responding Party";
  return titleCase(role);
}
