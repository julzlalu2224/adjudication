"use client";

import { PageHeader } from "@/components/layout/PageHeader";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { EmptyState } from "@/components/ui/EmptyState";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { TableRowSkeleton } from "@/components/ui/Skeleton";
import { usePortalCases } from "@/lib/hooks";
import { formatDate, titleCase } from "@/lib/utils";
import type { AdjudicationCase } from "@/types";
import { useRouter } from "next/navigation";
import { Briefcase } from "lucide-react";

export default function PortalCasesPage() {
  const router = useRouter();
  const { data, isLoading } = usePortalCases();

  const columns: Column<AdjudicationCase>[] = [
    { key: "case_reference", header: "Reference", render: (c) => <span className="font-medium">{c.case_reference}</span> },
    { key: "title", header: "Case" },
    { key: "stage", header: "Stage", render: (c) => titleCase(c.stage) },
    { key: "decision_due_date", header: "Decision due", render: (c) => formatDate(c.decision_due_date) },
    { key: "status", header: "Status", render: (c) => <StatusBadge status={c.status} /> },
  ];

  return (
    <div>
      <PageHeader title="My Cases" description="Adjudication cases for your company." />
      {isLoading ? (
        <div className="overflow-hidden rounded-2xl border border-border bg-surface shadow-sm">
          {Array.from({ length: 5 }).map((_, i) => (
            <TableRowSkeleton key={i} cols={5} />
          ))}
        </div>
      ) : (
        <DataTable
          columns={columns}
          rows={data ?? []}
          onRowClick={(c) => router.push(`/portal/cases/${c.id}`)}
          empty={<EmptyState icon={Briefcase} title="No cases" description="Your cases will appear here once created by our team." />}
        />
      )}
    </div>
  );
}
