"use client";

import { PageHeader } from "@/components/layout/PageHeader";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { EmptyState } from "@/components/ui/EmptyState";
import { TableRowSkeleton } from "@/components/ui/Skeleton";
import { useAdminCases } from "@/lib/hooks";
import type { AdjudicationCase } from "@/types";
import { useRouter } from "next/navigation";
import { FileText } from "lucide-react";

export default function AdminDocumentsPage() {
  const router = useRouter();
  const { data, isLoading } = useAdminCases();

  const columns: Column<AdjudicationCase>[] = [
    { key: "case_reference", header: "Case", render: (c) => <span className="font-medium">{c.case_reference}</span> },
    { key: "title", header: "Title", render: (c) => c.title },
    { key: "client", header: "Client", render: (c) => c.client_company?.name ?? "—" },
    {
      key: "documents_count",
      header: "Documents",
      render: (c) => (
        <span className="inline-flex items-center gap-2">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-panel">
            <FileText className="h-3.5 w-3.5 text-muted" />
          </span>
          <span className="font-medium">{c.documents_count ?? 0}</span>
        </span>
      ),
    },
  ];

  return (
    <div>
      <PageHeader
        title="Documents"
        description="Documents are organised by case. Open a case to upload or download."
      />
      {isLoading ? (
        <div className="overflow-hidden rounded-2xl border border-border bg-surface shadow-sm">
          {Array.from({ length: 6 }).map((_, i) => (
            <TableRowSkeleton key={i} cols={4} />
          ))}
        </div>
      ) : (
        <DataTable
          columns={columns}
          rows={data ?? []}
          onRowClick={(c) => router.push(`/admin/cases/${c.id}`)}
          empty={<EmptyState icon={FileText} title="No documents yet" description="Documents will appear once cases are created." />}
        />
      )}
    </div>
  );
}
