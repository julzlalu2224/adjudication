import { API_URL, getToken } from "@/lib/api";
import type { CaseDocument } from "@/types";

/**
 * Stream a document through the protected download endpoint and save it via
 * a blob URL. Never exposes the raw storage path — the browser only ever
 * sees this short-lived object URL.
 */
export async function downloadDocument(doc: CaseDocument): Promise<void> {
  const res = await fetch(`${API_URL}/documents/${doc.id}/download`, {
    headers: { Authorization: `Bearer ${getToken()}` },
  });
  if (!res.ok) return;
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const a = window.document.createElement("a");
  a.href = url;
  a.download = doc.original_filename;
  a.click();
  URL.revokeObjectURL(url);
}

/** Fetch a document's bytes as a short-lived blob URL, for inline preview. */
export async function fetchDocumentBlobUrl(doc: CaseDocument): Promise<string | null> {
  const res = await fetch(`${API_URL}/documents/${doc.id}/download`, {
    headers: { Authorization: `Bearer ${getToken()}` },
  });
  if (!res.ok) return null;
  const blob = await res.blob();
  return URL.createObjectURL(blob);
}

export function isPreviewable(doc: Pick<CaseDocument, "mime_type">): boolean {
  return doc.mime_type === "application/pdf" || (doc.mime_type?.startsWith("image/") ?? false);
}
