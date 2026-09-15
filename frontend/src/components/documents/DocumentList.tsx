"use client";

import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { api, API_URL, getToken } from "@/lib/api";
import { fileSize, formatDate, titleCase } from "@/lib/utils";
import type { CaseDocument } from "@/types";
import { Download, FileText, Trash2 } from "lucide-react";

export function DocumentList({
  documents,
  canManage,
  onChange,
}: {
  documents: CaseDocument[];
  canManage?: boolean;
  onChange?: () => void;
}) {
  async function download(doc: CaseDocument) {
    // Stream the protected download with the bearer token.
    const res = await fetch(`${API_URL}/documents/${doc.id}/download`, {
      headers: { Authorization: `Bearer ${getToken()}` },
    });
    if (!res.ok) return;
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = doc.original_filename;
    a.click();
    URL.revokeObjectURL(url);
  }

  async function remove(doc: CaseDocument) {
    if (!confirm(`Delete "${doc.title}"?`)) return;
    await api.delete(`/documents/${doc.id}`);
    onChange?.();
  }

  if (documents.length === 0) {
    return (
      <EmptyState
        icon={FileText}
        title="No documents"
        description="Documents uploaded to this case will appear here."
      />
    );
  }

  return (
    <ul className="divide-y divide-border">
      {documents.map((doc) => (
        <li key={doc.id} className="flex items-center gap-3 py-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-fg/5">
            <FileText className="h-4 w-4 text-muted" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium">{doc.title}</p>
            <p className="text-xs text-muted">
              {titleCase(doc.category)} · {fileSize(doc.file_size)} ·{" "}
              {formatDate(doc.created_at)}
            </p>
          </div>
          <StatusBadge
            status="neutral"
            label={titleCase(doc.visibility)}
            className="hidden sm:inline-flex"
          />
          <Button variant="ghost" size="icon" onClick={() => download(doc)} aria-label="Download">
            <Download className="h-4 w-4" />
          </Button>
          {canManage && (
            <Button variant="ghost" size="icon" onClick={() => remove(doc)} aria-label="Delete">
              <Trash2 className="h-4 w-4 text-danger" />
            </Button>
          )}
        </li>
      ))}
    </ul>
  );
}
