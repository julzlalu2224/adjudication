"use client";

import { PageHeader } from "@/components/layout/PageHeader";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { DocumentList } from "@/components/documents/DocumentList";
import { EmptyState } from "@/components/ui/EmptyState";
import { Skeleton } from "@/components/ui/Skeleton";
import { usePortalCases } from "@/lib/hooks";
import { api } from "@/lib/api";
import type { CaseDocument } from "@/types";
import { useQueries } from "@tanstack/react-query";
import { FileText } from "lucide-react";

export default function PortalDocumentsPage() {
  const { data: cases, isLoading } = usePortalCases();

  const docQueries = useQueries({
    queries: (cases ?? []).map((c) => ({
      queryKey: ["portal", "case-docs", c.id],
      queryFn: async () =>
        (await api.get<{ data: CaseDocument[] }>(`/cases/${c.id}/documents`))
          .data.data,
    })),
  });

  const allDocs = docQueries.flatMap((q) => q.data ?? []);
  const loading = isLoading || docQueries.some((q) => q.isLoading);

  return (
    <div>
      <PageHeader
        title="Documents"
        description="Documents shared with you across all your cases."
      />
      <Card>
        <CardHeader>
          <CardTitle>All documents</CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="space-y-3">
              {Array.from({ length: 4 }).map((_, i) => (
                <Skeleton key={i} className="h-14 w-full rounded-xl" />
              ))}
            </div>
          ) : allDocs.length === 0 ? (
            <EmptyState icon={FileText} title="No documents" description="Documents shared with you will appear here." />
          ) : (
            <DocumentList documents={allDocs} />
          )}
        </CardContent>
      </Card>
    </div>
  );
}
