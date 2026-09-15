"use client";

import { cn, fileSize, formatDateTime, initials, titleCase } from "@/lib/utils";
import { groupDocuments } from "@/lib/case";
import type { CaseDocument } from "@/types";
import { api } from "@/lib/api";
import { downloadDocument, isPreviewable } from "@/lib/documents";
import { useAuthStore } from "@/store/authStore";
import { EmptyState } from "@/components/ui/EmptyState";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { DocumentPreviewModal } from "@/components/documents/DocumentPreviewModal";
import {
  FileText,
  Download,
  Eye,
  Trash2,
  ChevronDown,
  Bell,
  Send,
  Reply,
  FolderOpen,
  Gavel,
  Files,
} from "lucide-react";
import { useState } from "react";

const groupIcons: Record<string, typeof FileText> = {
  notice: Bell,
  referral: Send,
  response: Reply,
  evidence: FolderOpen,
  decision: Gavel,
  general: Files,
};

function mimeSummary(documents: CaseDocument[]): string {
  const pdfs = documents.filter((d) => d.mime_type === "application/pdf").length;
  const images = documents.filter((d) => d.mime_type?.startsWith("image/")).length;
  const parts: string[] = [];
  if (pdfs) parts.push(`${pdfs} PDF${pdfs === 1 ? "" : "s"}`);
  if (images) parts.push(`${images} image${images === 1 ? "" : "s"}`);
  return parts.join(" · ");
}

export function DocumentGroups({
  documents,
  canManage,
  onChange,
}: {
  documents: CaseDocument[];
  canManage?: boolean;
  onChange?: () => void;
}) {
  const currentUser = useAuthStore((s) => s.user);
  const groups = groupDocuments(documents);
  const [open, setOpen] = useState<string | null>(null);
  const [previewDoc, setPreviewDoc] = useState<CaseDocument | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<CaseDocument | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  if (documents.length === 0) {
    return (
      <EmptyState
        icon={FileText}
        title="No documents yet"
        description="Uploaded documents will be organised into groups here."
      />
    );
  }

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

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {groups.map((g) => {
          const Icon = groupIcons[g.key] ?? Files;
          const isOpen = open === g.key;
          const empty = g.documents.length === 0;
          const mimes = mimeSummary(g.documents);
          return (
            <button
              key={g.key}
              type="button"
              disabled={empty}
              onClick={() => setOpen(isOpen ? null : g.key)}
              className={cn(
                "flex flex-col items-start rounded-2xl border p-4 text-left transition-all",
                empty
                  ? "cursor-default border-dashed border-border bg-background opacity-60"
                  : "border-border bg-surface shadow-sm hover:-translate-y-0.5 hover:shadow-md cursor-pointer",
                isOpen && "ring-2 ring-fg/10"
              )}
            >
              <div className="flex w-full items-center justify-between">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-panel">
                  <Icon className="h-4 w-4 text-muted" />
                </div>
                <span className="text-lg font-semibold tabular-nums text-fg">
                  {g.documents.length}
                </span>
              </div>
              <p className="mt-2 text-sm font-medium text-fg">{g.label}</p>
              <p className="mt-0.5 text-xs text-muted">
                {empty
                  ? "None yet"
                  : [mimes, g.latest ? `Latest by ${g.latest.uploaded_by?.name ?? "—"}` : null]
                      .filter(Boolean)
                      .join(" · ")}
              </p>
              {!empty && (
                <span className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-muted">
                  {isOpen ? "Hide" : "View"}
                  <ChevronDown
                    className={cn("h-3 w-3 transition-transform", isOpen && "rotate-180")}
                  />
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Expanded group list */}
      {open && (
        <div className="rounded-2xl border border-border bg-surface p-2 shadow-sm">
          <ul className="divide-y divide-border">
            {groups
              .find((g) => g.key === open)
              ?.documents.map((doc) => {
                const canDelete = canManage || (currentUser && doc.uploaded_by_id === currentUser.id);
                return (
                  <li key={doc.id} className="flex items-center gap-3 px-3 py-2.5">
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-panel">
                      <FileText className="h-3.5 w-3.5 text-muted" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-fg">{doc.title}</p>
                      <p className="text-xs text-muted">
                        {fileSize(doc.file_size)} · {formatDateTime(doc.created_at)}
                      </p>
                      {doc.uploaded_by && (
                        <p className="mt-0.5 flex items-center gap-1.5 text-xs text-muted">
                          <span className="flex h-4 w-4 items-center justify-center rounded-full bg-panel text-[8px] font-semibold">
                            {initials(doc.uploaded_by.name)}
                          </span>
                          {doc.uploaded_by.name} ({titleCase(doc.uploaded_by.role)})
                        </p>
                      )}
                    </div>
                    {isPreviewable(doc) && (
                      <button
                        onClick={() => setPreviewDoc(doc)}
                        className="rounded-lg p-1.5 text-muted transition-colors hover:bg-panel hover:text-fg cursor-pointer"
                        aria-label="Preview"
                      >
                        <Eye className="h-4 w-4" />
                      </button>
                    )}
                    <button
                      onClick={() => downloadDocument(doc)}
                      className="rounded-lg p-1.5 text-muted transition-colors hover:bg-panel hover:text-fg cursor-pointer"
                      aria-label="Download"
                    >
                      <Download className="h-4 w-4" />
                    </button>
                    {canDelete && (
                      <button
                        onClick={() => setDeleteTarget(doc)}
                        className="rounded-lg p-1.5 text-muted transition-colors hover:bg-panel hover:text-red-600 cursor-pointer"
                        aria-label="Delete"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </li>
                );
              })}
          </ul>
        </div>
      )}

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
    </div>
  );
}
