"use client";

import { Button } from "@/components/ui/Button";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { EmptyState } from "@/components/ui/EmptyState";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { DocumentPreviewModal } from "@/components/documents/DocumentPreviewModal";
import { api } from "@/lib/api";
import { downloadDocument, isPreviewable } from "@/lib/documents";
import { fileSize, formatDateTime, initials, titleCase } from "@/lib/utils";
import { useAuthStore } from "@/store/authStore";
import type { CaseDocument } from "@/types";
import { Download, Eye, FileText, Trash2 } from "lucide-react";
import { useState } from "react";

export function DocumentList({
  documents,
  canManage,
  onChange,
}: {
  documents: CaseDocument[];
  canManage?: boolean;
  onChange?: () => void;
}) {
  const currentUser = useAuthStore((s) => s.user);
  const [previewDoc, setPreviewDoc] = useState<CaseDocument | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<CaseDocument | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  async function confirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    setDeleteError(null);
    try {
      await api.delete(`/documents/${deleteTarget.id}`);
      setDeleteTarget(null);
      onChange?.();
    } catch {
      setDeleteError("This document can no longer be deleted — its stage has already been completed.");
    } finally {
      setDeleting(false);
    }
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
    <>
      <ul className="divide-y divide-border">
        {documents.map((doc) => {
          const canDelete = canManage || (currentUser && doc.uploaded_by_id === currentUser.id);
          return (
            <li key={doc.id} className="flex items-center gap-3 py-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-fg/5">
                <FileText className="h-4 w-4 text-muted" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium">{doc.title}</p>
                <p className="text-xs text-muted">
                  {titleCase(doc.category)} · {fileSize(doc.file_size)}
                </p>
                {doc.uploaded_by && (
                  <p className="mt-0.5 flex items-center gap-1.5 text-xs text-muted">
                    <span className="flex h-4 w-4 items-center justify-center rounded-full bg-panel text-[8px] font-semibold">
                      {initials(doc.uploaded_by.name)}
                    </span>
                    {doc.uploaded_by.name} ({titleCase(doc.uploaded_by.role)}) · {formatDateTime(doc.created_at)}
                  </p>
                )}
              </div>
              <StatusBadge
                status="neutral"
                label={titleCase(doc.visibility)}
                className="hidden sm:inline-flex"
              />
              {isPreviewable(doc) && (
                <Button variant="ghost" size="icon" onClick={() => setPreviewDoc(doc)} aria-label="Preview">
                  <Eye className="h-4 w-4" />
                </Button>
              )}
              <Button variant="ghost" size="icon" onClick={() => downloadDocument(doc)} aria-label="Download">
                <Download className="h-4 w-4" />
              </Button>
              {canDelete && (
                <Button variant="ghost" size="icon" onClick={() => setDeleteTarget(doc)} aria-label="Delete">
                  <Trash2 className="h-4 w-4 text-danger" />
                </Button>
              )}
            </li>
          );
        })}
      </ul>

      <DocumentPreviewModal doc={previewDoc} onClose={() => setPreviewDoc(null)} />

      <ConfirmDialog
        open={!!deleteTarget}
        onClose={() => {
          setDeleteTarget(null);
          setDeleteError(null);
        }}
        onConfirm={confirmDelete}
        loading={deleting}
        title="Delete document"
        description={deleteError ?? `Delete "${deleteTarget?.title}"? This cannot be undone.`}
        confirmLabel="Delete"
      />
    </>
  );
}
