"use client";

import { PageHeader } from "@/components/layout/PageHeader";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { EmptyState } from "@/components/ui/EmptyState";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { Skeleton } from "@/components/ui/Skeleton";
import { useUsers } from "@/lib/hooks";
import { formatDate, initials, titleCase } from "@/lib/utils";
import type { User } from "@/types";
import { Users } from "lucide-react";

export default function UsersPage() {
  const { data, isLoading } = useUsers();

  const columns: Column<User>[] = [
    {
      key: "name",
      header: "User",
      render: (u) => (
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-fg/5 text-xs font-semibold">
            {initials(u.name)}
          </div>
          <div>
            <p className="font-medium">{u.name}</p>
            <p className="text-xs text-muted">{u.email}</p>
          </div>
        </div>
      ),
    },
    { key: "company", header: "Company", render: (u) => u.company?.name ?? "—" },
    { key: "role", header: "Role", render: (u) => <StatusBadge status="neutral" label={titleCase(u.role)} /> },
    {
      key: "is_active",
      header: "Status",
      render: (u) => <StatusBadge status={u.is_active ? "active" : "closed"} label={u.is_active ? "Active" : "Inactive"} />,
    },
    { key: "last_login_at", header: "Last login", render: (u) => formatDate(u.last_login_at) },
  ];

  return (
    <div>
      <PageHeader title="Users" description="All platform and client users." />
      {isLoading ? (
        <Skeleton className="h-64 w-full" />
      ) : (
        <DataTable
          columns={columns}
          rows={data ?? []}
          empty={<EmptyState icon={Users} title="No users" />}
        />
      )}
    </div>
  );
}
