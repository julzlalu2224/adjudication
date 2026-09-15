"use client";

import { Button } from "@/components/ui/Button";
import { Input, Textarea } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { Modal } from "@/components/ui/Modal";
import { api } from "@/lib/api";
import { PARTY_ROLES } from "@/lib/constants";
import type { CaseParty } from "@/types";
import { useState } from "react";

const emptyForm = {
  role: "other",
  name: "",
  organisation: "",
  email: "",
  phone: "",
  address: "",
  notes: "",
};

export function PartyFormModal({
  open,
  onClose,
  caseId,
  party,
  onSaved,
}: {
  open: boolean;
  onClose: () => void;
  caseId: number;
  party?: CaseParty | null;
  onSaved?: () => void;
}) {
  // The parent remounts this component (via `key`) whenever it opens for a
  // different party, so it's safe to derive initial state once from props
  // rather than syncing it with an effect.
  const [form, setForm] = useState(() =>
    party
      ? {
          role: party.role,
          name: party.name,
          organisation: party.organisation ?? "",
          email: party.email ?? "",
          phone: party.phone ?? "",
          address: party.address ?? "",
          notes: party.notes ?? "",
        }
      : emptyForm
  );
  const [saving, setSaving] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      if (party) {
        await api.put(`/parties/${party.id}`, form);
      } else {
        await api.post(`/cases/${caseId}/parties`, form);
      }
      onSaved?.();
      onClose();
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal open={open} onClose={onClose} title={party ? "Edit party" : "Add party"}>
      <form onSubmit={submit} className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Select
            label="Role"
            value={form.role}
            onChange={(e) => setForm({ ...form, role: e.target.value })}
            options={PARTY_ROLES.map((r) => ({ value: r.value, label: r.label }))}
          />
          <Input
            label="Name"
            required
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
          />
        </div>
        <Input
          label="Organisation"
          value={form.organisation}
          onChange={(e) => setForm({ ...form, organisation: e.target.value })}
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label="Email"
            type="email"
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
          />
          <Input
            label="Phone"
            value={form.phone}
            onChange={(e) => setForm({ ...form, phone: e.target.value })}
          />
        </div>
        <Textarea
          label="Notes"
          rows={2}
          value={form.notes}
          onChange={(e) => setForm({ ...form, notes: e.target.value })}
        />
        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" loading={saving}>
            {party ? "Save changes" : "Add party"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
