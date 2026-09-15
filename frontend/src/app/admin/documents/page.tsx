"use client";

import { PageHeader } from "@/components/layout/PageHeader";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { EmptyState } from "@/components/ui/EmptyState";
import { Skeleton } from "@/components/ui/Skeleton";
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
        <span className="inline-flex items-center gap-1.5">
          <FileText className="h-4 w-4 text-muted" />
          {c.documents_count ?? 0}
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
        <Skeleton className="h-64 w-full" />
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
