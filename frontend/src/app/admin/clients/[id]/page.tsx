"use client";

import { PageHeader } from "@/components/layout/PageHeader";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { EmptyState } from "@/components/ui/EmptyState";
import { Skeleton } from "@/components/ui/Skeleton";
import { useClient } from "@/lib/hooks";
import { titleCase } from "@/lib/utils";
import type { AdjudicationCase, Company, User } from "@/types";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { use } from "react";
import { ArrowLeft, Briefcase, Mail, MapPin, Phone, Users } from "lucide-react";

export default function ClientDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const router = useRouter();
  const { data, isLoading } = useClient(id);

  if (isLoading || !data) {
    return <Skeleton className="h-96 w-full" />;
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
      <Link href="/admin/clients" className="mb-4 inline-flex items-center gap-1.5 text-sm text-muted hover:text-fg">
        <ArrowLeft className="h-4 w-4" /> Clients
      </Link>
      <PageHeader
        title={client.name}
        description={`${cases.length} case(s) · ${users.length} user(s)`}
      />

      <div className="grid gap-6 lg:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle>Company details</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <Detail icon={Mail} label="Email" value={client.contact_email} />
            <Detail icon={Phone} label="Phone" value={client.contact_phone} />
            <Detail icon={MapPin} label="Location" value={[client.city, client.country].filter(Boolean).join(", ")} />
            <Detail icon={Briefcase} label="Reg. number" value={client.registration_number} />
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Cases</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <div className="p-4">
              <DataTable
                columns={caseColumns}
                rows={cases}
                onRowClick={(c) => router.push(`/admin/cases/${c.id}`)}
                empty={<EmptyState icon={Briefcase} title="No cases" description="This client has no cases yet." />}
              />
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="mt-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2"><Users className="h-4 w-4" /> Portal users</CardTitle>
          </CardHeader>
          <CardContent>
            {users.length === 0 ? (
              <p className="text-sm text-muted">No portal users yet.</p>
            ) : (
              <ul className="divide-y divide-border">
                {users.map((u) => (
                  <li key={u.id} className="flex items-center justify-between py-2.5 text-sm">
                    <div>
                      <p className="font-medium">{u.name}</p>
                      <p className="text-xs text-muted">{u.email}</p>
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
      <Icon className="h-4 w-4 text-muted" />
      <div>
        <p className="text-xs text-muted">{label}</p>
        <p className="font-medium">{value || "—"}</p>
      </div>
    </div>
  );
}
