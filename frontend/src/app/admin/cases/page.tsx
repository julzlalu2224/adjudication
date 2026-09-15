"use client";

import { PageHeader } from "@/components/layout/PageHeader";
import { Button } from "@/components/ui/Button";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { Input, Textarea } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { Modal } from "@/components/ui/Modal";
import { EmptyState } from "@/components/ui/EmptyState";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { TableRowSkeleton } from "@/components/ui/Skeleton";
import { useAdminCases, useClients } from "@/lib/hooks";
import { api } from "@/lib/api";
import { CASE_STATUSES } from "@/lib/constants";
import { formatDate, formatMoney, titleCase } from "@/lib/utils";
import type { AdjudicationCase } from "@/types";
import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Briefcase, Plus } from "lucide-react";

export default function CasesPage() {
  const router = useRouter();
  const qc = useQueryClient();
  const [status, setStatus] = useState("");
  const [search, setSearch] = useState("");
  const params: Record<string, string> = {};
  if (status) params.status = status;
  if (search) params.search = search;
  const { data, isLoading } = useAdminCases(params);
  const { data: clients } = useClients();

  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    title: "",
    client_company_id: "",
    dispute_type: "",
    claimant_name: "",
    respondent_name: "",
    amount_in_dispute: "",
    description: "",
  });

  async function createCase(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const { data: created } = await api.post("/admin/cases", {
        ...form,
        amount_in_dispute: form.amount_in_dispute || null,
      });
      setOpen(false);
      qc.invalidateQueries({ queryKey: ["admin", "cases"] });
      router.push(`/admin/cases/${created.data.id}`);
    } finally {
      setSaving(false);
    }
  }

  const columns: Column<AdjudicationCase>[] = [
    { key: "case_reference", header: "Reference", render: (c) => <span className="font-medium">{c.case_reference}</span> },
    {
      key: "title",
      header: "Case",
      render: (c) => (
        <div>
          <p className="font-medium">{c.title}</p>
          <p className="text-xs text-muted">{c.client_company?.name}</p>
        </div>
      ),
    },
    { key: "stage", header: "Stage", render: (c) => titleCase(c.stage) },
    { key: "amount", header: "Amount", render: (c) => formatMoney(c.amount_in_dispute, c.currency) },
    { key: "decision_due_date", header: "Decision due", render: (c) => formatDate(c.decision_due_date) },
    { key: "status", header: "Status", render: (c) => <StatusBadge status={c.status} /> },
  ];

  return (
    <div>
      <PageHeader
        title="Cases"
        description="All adjudication cases managed by Adjudication Services."
        action={
          <Button onClick={() => setOpen(true)}>
            <Plus className="h-4 w-4" /> New case
          </Button>
        }
      />

      <div className="mb-4 flex flex-col gap-3 sm:flex-row">
        <div className="max-w-xs flex-1">
          <Input placeholder="Search cases…" value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <div className="w-44">
          <Select
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            options={[
              { value: "", label: "All statuses" },
              ...CASE_STATUSES.map((s) => ({ value: s, label: titleCase(s) })),
            ]}
          />
        </div>
      </div>

      {isLoading ? (
        <div className="overflow-hidden rounded-2xl border border-border bg-surface shadow-sm">
          {Array.from({ length: 7 }).map((_, i) => (
            <TableRowSkeleton key={i} cols={6} />
          ))}
        </div>
      ) : (
        <DataTable
          columns={columns}
          rows={data ?? []}
          onRowClick={(c) => router.push(`/admin/cases/${c.id}`)}
          empty={
            <EmptyState
              icon={Briefcase}
              title="No cases found"
              description="Create a new adjudication case to get started."
              action={<Button onClick={() => setOpen(true)}><Plus className="h-4 w-4" /> New case</Button>}
            />
          }
        />
      )}

      <Modal open={open} onClose={() => setOpen(false)} title="New adjudication case" className="max-w-2xl">
        <form onSubmit={createCase} className="space-y-4">
          <Input label="Case title" required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
          <div className="grid gap-4 sm:grid-cols-2">
            <Select
              label="Client company"
              required
              value={form.client_company_id}
              onChange={(e) => setForm({ ...form, client_company_id: e.target.value })}
              options={[
                { value: "", label: "Select client…" },
                ...(clients ?? []).map((c) => ({ value: String(c.id), label: c.name })),
              ]}
            />
            <Input label="Dispute type" value={form.dispute_type} onChange={(e) => setForm({ ...form, dispute_type: e.target.value })} />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Input label="Referring Party" value={form.claimant_name} onChange={(e) => setForm({ ...form, claimant_name: e.target.value })} />
            <Input label="Responding Party" value={form.respondent_name} onChange={(e) => setForm({ ...form, respondent_name: e.target.value })} />
          </div>
          <Input label="Amount in dispute (£)" type="number" value={form.amount_in_dispute} onChange={(e) => setForm({ ...form, amount_in_dispute: e.target.value })} />
          <Textarea label="Description" rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit" loading={saving}>Create case</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
