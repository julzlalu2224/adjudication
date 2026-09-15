"use client";

import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { Modal } from "@/components/ui/Modal";
import { api } from "@/lib/api";
import { DOCUMENT_CATEGORIES, DOCUMENT_VISIBILITY } from "@/lib/constants";
import { titleCase } from "@/lib/utils";
import { useState } from "react";
import { Upload } from "lucide-react";

export function DocumentUpload({
  caseId,
  onUploaded,
}: {
  caseId: number;
  onUploaded?: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [form, setForm] = useState({
    title: "",
    category: "general",
    visibility: "admin_only",
  });

  async function upload(e: React.FormEvent) {
    e.preventDefault();
    if (!file) return;
    setSaving(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("title", form.title || file.name);
      fd.append("category", form.category);
      fd.append("document_type", form.category);
      fd.append("visibility", form.visibility);
      await api.post(`/cases/${caseId}/documents`, fd, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      setOpen(false);
      setFile(null);
      setForm({ title: "", category: "general", visibility: "admin_only" });
      onUploaded?.();
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <Button size="sm" onClick={() => setOpen(true)}>
        <Upload className="h-4 w-4" /> Upload
      </Button>
      <Modal open={open} onClose={() => setOpen(false)} title="Upload document">
        <form onSubmit={upload} className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-sm font-medium">File</label>
            <input
              type="file"
              required
              onChange={(e) => setFile(e.target.files?.[0] ?? null)}
              className="block w-full text-sm text-muted file:mr-3 file:rounded-lg file:border file:border-border file:bg-surface file:px-3 file:py-2 file:text-sm file:font-medium file:text-fg hover:file:bg-background cursor-pointer"
            />
          </div>
          <Input
            label="Title"
            placeholder="e.g. Referral submission"
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
          />
          <div className="grid gap-4 sm:grid-cols-2">
            <Select
              label="Category"
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
              options={DOCUMENT_CATEGORIES.map((c) => ({ value: c, label: titleCase(c) }))}
            />
            <Select
              label="Visibility"
              value={form.visibility}
              onChange={(e) => setForm({ ...form, visibility: e.target.value })}
              options={DOCUMENT_VISIBILITY.map((v) => ({ value: v, label: titleCase(v) }))}
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit" loading={saving}>Upload</Button>
          </div>
        </form>
      </Modal>
    </>
  );
}
