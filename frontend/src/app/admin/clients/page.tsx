"use client";

import { PageHeader } from "@/components/layout/PageHeader";
import { Button } from "@/components/ui/Button";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { Input } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import { EmptyState } from "@/components/ui/EmptyState";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { TableRowSkeleton } from "@/components/ui/Skeleton";
import { useClientsList } from "@/lib/hooks";
import { api } from "@/lib/api";
import type { Company } from "@/types";
import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Building2, ChevronLeft, ChevronRight, Plus } from "lucide-react";

export default function ClientsPage() {
  const router = useRouter();
  const qc = useQueryClient();
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const { data, isLoading } = useClientsList(search, page);
  const clients = data?.data ?? [];
  const currentPage = data?.meta.current_page ?? 1;
  const lastPage = data?.meta.last_page ?? 1;

  function changeSearch(value: string) {
    setSearch(value);
    setPage(1); // a new search always starts back at page 1
  }
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ name: "", contact_email: "", contact_phone: "", city: "" });
  const [saving, setSaving] = useState(false);

  async function createClient(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      await api.post("/admin/clients", form);
      setOpen(false);
      setForm({ name: "", contact_email: "", contact_phone: "", city: "" });
      // Broad prefix so both this list's cache key (["admin","clients","list",...])
      // and the flat useClients() dropdown cache used elsewhere (Cases/Reports
      // filters, UserFormModal) refresh too.
      qc.invalidateQueries({ queryKey: ["admin", "clients"] });
    } finally {
      setSaving(false);
    }
  }

  const columns: Column<Company>[] = [
    {
      key: "name",
      header: "Company",
      render: (c) => (
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-fg/5">
            <Building2 className="h-4 w-4 text-muted" />
          </div>
          <div>
            <p className="font-medium">{c.name}</p>
            <p className="text-xs text-muted">{c.contact_email ?? "—"}</p>
          </div>
        </div>
      ),
    },
    { key: "city", header: "Location", render: (c) => c.city ?? "—" },
    { key: "cases_count", header: "Cases", render: (c) => c.cases_count ?? 0 },
    { key: "users_count", header: "Users", render: (c) => c.users_count ?? 0 },
    {
      key: "is_active",
      header: "Status",
      render: (c) => (
        <StatusBadge status={c.is_active ? "active" : "closed"} label={c.is_active ? "Active" : "Inactive"} />
      ),
    },
  ];

  return (
    <div>
      <PageHeader
        title="Clients"
        description="Construction companies using the portal."
        action={
          <Button onClick={() => setOpen(true)}>
            <Plus className="h-4 w-4" /> New client
          </Button>
        }
      />

      <div className="mb-4 max-w-xs">
        <Input
          placeholder="Search clients…"
          value={search}
          onChange={(e) => changeSearch(e.target.value)}
        />
      </div>

      {isLoading ? (
        <div className="overflow-hidden rounded-2xl border border-border bg-surface shadow-sm">
          {Array.from({ length: 7 }).map((_, i) => (
            <TableRowSkeleton key={i} cols={5} />
          ))}
        </div>
      ) : (
        <DataTable
          columns={columns}
          rows={clients}
          onRowClick={(c) => router.push(`/admin/clients/${c.id}`)}
          empty={
            <EmptyState
              icon={Building2}
              title="No clients found"
              description="Add a client company to start managing their cases."
              action={<Button onClick={() => setOpen(true)}><Plus className="h-4 w-4" /> New client</Button>}
            />
          }
        />
      )}

      {lastPage > 1 && (
        <div className="mt-4 flex items-center justify-between text-sm">
          <Button
            variant="secondary"
            size="sm"
            disabled={currentPage <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
          >
            <ChevronLeft className="h-4 w-4" /> Previous
          </Button>
          <span className="text-muted">
            Page {currentPage} of {lastPage}
          </span>
          <Button
            variant="secondary"
            size="sm"
            disabled={currentPage >= lastPage}
            onClick={() => setPage((p) => Math.min(lastPage, p + 1))}
          >
            Next <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      )}

      <Modal open={open} onClose={() => setOpen(false)} title="New client company">
        <form onSubmit={createClient} className="space-y-4">
          <Input
            label="Company name"
            required
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
          />
          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Contact email"
              type="email"
              value={form.contact_email}
              onChange={(e) => setForm({ ...form, contact_email: e.target.value })}
            />
            <Input
              label="Contact phone"
              value={form.contact_phone}
              onChange={(e) => setForm({ ...form, contact_phone: e.target.value })}
            />
          </div>
          <Input
            label="City"
            value={form.city}
            onChange={(e) => setForm({ ...form, city: e.target.value })}
          />
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={saving}>
              Create client
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
