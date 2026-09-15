import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { relativeTime } from "@/lib/utils";
import type { CaseDocument } from "@/types";
import { FolderUp, FileText } from "lucide-react";
import Link from "next/link";

export function RecentUploadsPanel({
  documents,
  basePath,
}: {
  documents: CaseDocument[];
  basePath: string;
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <FolderUp className="h-4 w-4 text-muted" /> Recent client uploads
        </CardTitle>
      </CardHeader>
      <CardContent>
        {documents.length === 0 ? (
          <EmptyState icon={FileText} title="No recent uploads" description="Client-uploaded evidence will appear here." />
        ) : (
          <ul className="divide-y divide-border">
            {documents.map((doc) => (
              <li key={doc.id}>
                <Link
                  href={doc.case ? `${basePath}/${doc.case.id}` : "#"}
                  className="flex items-center gap-3 rounded-xl px-1 py-2.5 transition-colors hover:bg-panel/60"
                >
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-panel">
                    <FileText className="h-3.5 w-3.5 text-muted" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-fg">{doc.original_filename}</p>
                    <p className="mt-0.5 truncate text-xs text-muted">
                      {doc.case?.case_reference}
                      {doc.workflow_stage ? ` · ${doc.workflow_stage}` : ""}
                      {doc.uploaded_by ? ` · ${doc.uploaded_by.name}` : ""}
                    </p>
                  </div>
                  <span className="shrink-0 text-xs text-subtle">{relativeTime(doc.created_at)}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
