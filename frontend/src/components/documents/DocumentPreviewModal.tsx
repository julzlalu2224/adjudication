"use client";

import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { downloadDocument, fetchDocumentBlobUrl, isPreviewable } from "@/lib/documents";
import { fileSize } from "@/lib/utils";
import type { CaseDocument } from "@/types";
import { Download, FileWarning, Loader2 } from "lucide-react";
import { useEffect, useState } from "react";

export function DocumentPreviewModal({
  doc,
  onClose,
}: {
  doc: CaseDocument | null;
  onClose: () => void;
}) {
  // Result is tagged with the document id it belongs to, so switching `doc`
  // never shows a stale preview: if the tag doesn't match the current doc,
  // we're still "loading" for it — no synchronous setState needed in the
  // effect body, state only ever changes inside the fetch's .then().
  const [result, setResult] = useState<
    { id: number; url: string } | { id: number; failed: true } | null
  >(null);

  useEffect(() => {
    let cancelled = false;
    let objectUrl: string | null = null;

    if (doc && isPreviewable(doc)) {
      fetchDocumentBlobUrl(doc).then((u) => {
        if (cancelled) return;
        if (u) {
          objectUrl = u;
          setResult({ id: doc.id, url: u });
        } else {
          setResult({ id: doc.id, failed: true });
        }
      });
    }

    return () => {
      cancelled = true;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [doc]);

  const previewable = doc ? isPreviewable(doc) : false;
  const isPdf = doc?.mime_type === "application/pdf";
  const current = doc && result?.id === doc.id ? result : null;
  const url = current && "url" in current ? current.url : null;
  const loading = previewable && !current;
  const failed = previewable && !!current && "failed" in current;

  return (
    <Modal
      open={!!doc}
      onClose={onClose}
      title={doc?.title}
      description={doc ? `${doc.original_filename} · ${fileSize(doc.file_size)}` : undefined}
      className="max-w-3xl"
    >
      <div className="flex min-h-[50vh] flex-col">
        <div className="flex-1 overflow-hidden rounded-xl border border-border bg-panel">
          {!previewable ? (
            <div className="flex h-[50vh] flex-col items-center justify-center gap-2 text-center">
              <FileWarning className="h-8 w-8 text-muted" />
              <p className="text-sm font-medium text-fg">Preview not available for this file type</p>
              <p className="text-xs text-muted">Download the file to view it.</p>
            </div>
          ) : loading ? (
            <div className="flex h-[50vh] items-center justify-center">
              <Loader2 className="h-6 w-6 animate-spin text-muted" />
            </div>
          ) : failed ? (
            <div className="flex h-[50vh] flex-col items-center justify-center gap-2 text-center">
              <FileWarning className="h-8 w-8 text-muted" />
              <p className="text-sm font-medium text-fg">Couldn&apos;t load a preview</p>
            </div>
          ) : url && isPdf ? (
            <iframe src={url} title={doc?.title} className="h-[70vh] w-full" />
          ) : url ? (
            // eslint-disable-next-line @next/next/no-img-element -- short-lived blob URL, not a static asset
            <img src={url} alt={doc?.title ?? ""} className="mx-auto max-h-[70vh] w-auto object-contain" />
          ) : null}
        </div>
        <div className="mt-4 flex justify-end">
          <Button variant="secondary" onClick={() => doc && downloadDocument(doc)}>
            <Download className="h-4 w-4" /> Download
          </Button>
        </div>
      </div>
    </Modal>
  );
}
