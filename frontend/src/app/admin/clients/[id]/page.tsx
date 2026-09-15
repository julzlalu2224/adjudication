"use client";

import { PageHeader } from "@/components/layout/PageHeader";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { EmptyState } from "@/components/ui/EmptyState";
import { Skeleton } from "@/components/ui/Skeleton";
import { ClientFormModal } from "@/components/clients/ClientFormModal";
import { useClient } from "@/lib/hooks";
import { initials, titleCase } from "@/lib/utils";
import type { AdjudicationCase, Company, User } from "@/types";
import { useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { use, useState } from "react";
import { ArrowLeft, Briefcase, Mail, MapPin, Pencil, Phone, Users } from "lucide-react";

export default function ClientDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const router = useRouter();
  const qc = useQueryClient();
  const { data, isLoading } = useClient(id);
  const [editOpen, setEditOpen] = useState(false);

  if (isLoading || !data) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-9 w-64 rounded-xl" />
        <div className="grid gap-6 lg:grid-cols-3">
          <Skeleton className="h-64 rounded-2xl" />
          <Skeleton className="h-64 rounded-2xl lg:col-span-2" />
        </div>
      </div>
    );
  }

  const client = data.data as Company;
  const users = data.users as User[];
  const cases = data.cases as AdjudicationCase[];

  const caseColumns: Column<AdjudicationCase>[] = [
    { key: "case_reference", header: "Reference", render: (c) => <span className="font-medium">{c.case_reference}</span> },
    { key: "title", header: "Title" },
    { key: "stage", header: "Stage", render: (c) => titleCase(c.stage) },
    { key: "status", header: "Status", render: (c) => <StatusBadge status={c.status} /> },
  ];

  return (
    <div>
      <Link
        href="/admin/clients"
        className="mb-5 inline-flex items-center gap-1.5 text-sm text-muted hover:text-fg transition-colors"
      >
        <ArrowLeft className="h-3.5 w-3.5" /> Clients
      </Link>
      <PageHeader
        title={client.name}
        description={`${cases.length} case${cases.length === 1 ? "" : "s"} · ${users.length} portal user${users.length === 1 ? "" : "s"}`}
        action={
          <Button variant="secondary" onClick={() => setEditOpen(true)}>
            <Pencil className="h-4 w-4" /> Edit
          </Button>
        }
      />

      <ClientFormModal
        key={String(editOpen)}
        open={editOpen}
        onClose={() => setEditOpen(false)}
        client={client}
        onSaved={() => qc.invalidateQueries({ queryKey: ["admin", "client", id] })}
      />

      <div className="grid gap-6 lg:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle>Company details</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <Detail icon={Mail} label="Email" value={client.contact_email} />
            <Detail icon={Phone} label="Phone" value={client.contact_phone} />
            <Detail icon={MapPin} label="Location" value={[client.city, client.country].filter(Boolean).join(", ")} />
            <Detail icon={Briefcase} label="Registration no." value={client.registration_number} />
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Cases</CardTitle>
          </CardHeader>
          <CardContent className="p-4">
            <DataTable
              columns={caseColumns}
              rows={cases}
              onRowClick={(c) => router.push(`/admin/cases/${c.id}`)}
              empty={<EmptyState icon={Briefcase} title="No cases" description="This client has no cases yet." />}
            />
          </CardContent>
        </Card>
      </div>

      <div className="mt-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Users className="h-4 w-4 text-muted" /> Portal users
            </CardTitle>
          </CardHeader>
          <CardContent>
            {users.length === 0 ? (
              <p className="text-sm text-muted">No portal users yet.</p>
            ) : (
              <ul className="-mx-6 divide-y divide-border">
                {users.map((u) => (
                  <li key={u.id} className="flex items-center justify-between gap-4 px-6 py-3.5">
                    <div className="flex items-center gap-3">
                      <div className="flex h-9 w-9 items-center justify-center rounded-full bg-panel text-xs font-semibold text-muted">
                        {initials(u.name)}
                      </div>
                      <div>
                        <p className="text-sm font-medium text-fg">{u.name}</p>
                        <p className="mt-0.5 text-xs text-muted">{u.email}</p>
                      </div>
                    </div>
                    <StatusBadge status="neutral" label={titleCase(u.role)} />
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function Detail({
  icon: Icon,
  label,
  value,
}: {
  icon: typeof Mail;
  label: string;
  value?: string | null;
}) {
  return (
    <div className="flex items-center gap-3">
      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-panel">
        <Icon className="h-4 w-4 text-muted" />
      </div>
      <div className="min-w-0">
        <p className="text-xs font-medium uppercase tracking-wide text-muted">{label}</p>
        <p className="truncate font-medium text-fg">{value || <span className="font-normal text-subtle">—</span>}</p>
      </div>
    </div>
  );
}
