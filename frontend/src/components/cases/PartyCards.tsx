import { cn } from "@/lib/utils";
import { PARTY_ROLE_ORDER, partyRoleLabel } from "@/lib/case";
import type { CaseParty } from "@/types";
import { EmptyState } from "@/components/ui/EmptyState";
import { Users, Mail, Phone, Building2, Scale, Gavel, UserCog, Briefcase, User, Pencil, Trash2 } from "lucide-react";

const roleConfig: Record<string, { icon: typeof User; accent: string }> = {
  claimant: { icon: Scale, accent: "bg-blue-100 text-blue-700 dark:bg-blue-500/15 dark:text-blue-400" },
  respondent: { icon: Scale, accent: "bg-violet-100 text-violet-700 dark:bg-violet-500/15 dark:text-violet-400" },
  adjudicator: { icon: Gavel, accent: "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-400" },
  representative: { icon: UserCog, accent: "bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-400" },
  solicitor: { icon: Briefcase, accent: "bg-indigo-100 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-400" },
  expert_witness: { icon: User, accent: "bg-cyan-100 text-cyan-700 dark:bg-cyan-500/15 dark:text-cyan-400" },
  other: { icon: User, accent: "bg-panel text-muted" },
};

export function PartyCards({
  parties,
  canManage,
  onEdit,
  onDelete,
}: {
  parties: CaseParty[];
  canManage?: boolean;
  onEdit?: (party: CaseParty) => void;
  onDelete?: (party: CaseParty) => void;
}) {
  if (parties.length === 0) {
    return (
      <EmptyState
        icon={Users}
        title="No parties recorded"
        description="Parties involved in this adjudication will appear here."
      />
    );
  }

  const sorted = [...parties].sort(
    (a, b) => PARTY_ROLE_ORDER.indexOf(a.role as never) - PARTY_ROLE_ORDER.indexOf(b.role as never)
  );

  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {sorted.map((p) => {
        const cfg = roleConfig[p.role] ?? roleConfig.other;
        const Icon = cfg.icon;
        return (
          <div key={p.id} className="group relative rounded-2xl border border-border bg-surface p-4 shadow-sm">
            {canManage && (
              <div className="absolute right-3 top-3 flex items-center gap-1 opacity-0 transition-opacity group-hover:opacity-100">
                <button
                  onClick={() => onEdit?.(p)}
                  aria-label="Edit party"
                  className="rounded-lg p-1.5 text-muted transition-colors hover:bg-panel hover:text-fg cursor-pointer"
                >
                  <Pencil className="h-3.5 w-3.5" />
                </button>
                <button
                  onClick={() => onDelete?.(p)}
                  aria-label="Remove party"
                  className="rounded-lg p-1.5 text-muted transition-colors hover:bg-panel hover:text-red-600 cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            )}
            <div className="flex items-start gap-3">
              <div className={cn("flex h-10 w-10 shrink-0 items-center justify-center rounded-xl", cfg.accent)}>
                <Icon className="h-5 w-5" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-medium uppercase tracking-wide text-muted">
                  {partyRoleLabel(p.role)}
                </p>
                <p className="truncate pr-12 text-sm font-semibold text-fg">{p.name}</p>
                {p.organisation && (
                  <p className="mt-0.5 flex items-center gap-1.5 text-xs text-muted">
                    <Building2 className="h-3 w-3 shrink-0" />
                    <span className="truncate">{p.organisation}</span>
                  </p>
                )}
                <div className="mt-2 space-y-1">
                  {p.email && (
                    <a
                      href={`mailto:${p.email}`}
                      className="flex items-center gap-1.5 text-xs text-muted transition-colors hover:text-fg"
                    >
                      <Mail className="h-3 w-3 shrink-0" />
                      <span className="truncate">{p.email}</span>
                    </a>
                  )}
                  {p.phone && (
                    <p className="flex items-center gap-1.5 text-xs text-muted">
                      <Phone className="h-3 w-3 shrink-0" />
                      {p.phone}
                    </p>
                  )}
                </div>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
