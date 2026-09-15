"use client";

import { PageHeader } from "@/components/layout/PageHeader";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { EmptyState } from "@/components/ui/EmptyState";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { TableRowSkeleton } from "@/components/ui/Skeleton";
import { UserFormModal } from "@/components/users/UserFormModal";
import { useUsers } from "@/lib/hooks";
import { api } from "@/lib/api";
import { useAuthStore } from "@/store/authStore";
import { formatDate, initials, titleCase } from "@/lib/utils";
import type { User } from "@/types";
import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Users, Plus, Pencil, Ban, CheckCircle2, ChevronLeft, ChevronRight } from "lucide-react";

export default function UsersPage() {
  const qc = useQueryClient();
  const { user: me } = useAuthStore();
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const { data, isLoading, isError } = useUsers(search, page);
  const users = data?.data ?? [];
  const currentPage = data?.meta.current_page ?? 1;
  const lastPage = data?.meta.last_page ?? 1;

  function changeSearch(value: string) {
    setSearch(value);
    setPage(1); // a new search always starts back at page 1
  }
  const [formOpen, setFormOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [toggleTarget, setToggleTarget] = useState<User | null>(null);
  const [toggling, setToggling] = useState(false);
  const [toggleError, setToggleError] = useState<string | null>(null);

  const iAmSuperAdmin = me?.role === "super_admin";

  function refresh() {
    qc.invalidateQueries({ queryKey: ["admin", "users"] });
  }

  function addUser() {
    setEditingUser(null);
    setFormOpen(true);
  }

  function editUser(u: User) {
    setEditingUser(u);
    setFormOpen(true);
  }

  async function confirmToggle() {
    if (!toggleTarget) return;
    setToggling(true);
    setToggleError(null);
    try {
      const action = toggleTarget.is_active ? "deactivate" : "activate";
      await api.post(`/admin/users/${toggleTarget.id}/${action}`);
      setToggleTarget(null);
      refresh();
    } catch (err: unknown) {
      const e = err as { response?: { data?: { message?: string } } };
      setToggleError(e.response?.data?.message ?? "Could not update this user.");
    } finally {
      setToggling(false);
    }
  }

  // A plain admin cannot touch a Super Admin's account at all (server-side
  // policy) — reflect that here so the row's actions aren't offered only to
  // 403 when clicked.
  function canManage(u: User): boolean {
    return iAmSuperAdmin || u.role !== "super_admin";
  }

  const columns: Column<User>[] = [
    {
      key: "name",
      header: "User",
      render: (u) => (
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-panel text-xs font-semibold text-muted">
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
    {
      key: "actions",
      header: "",
      render: (u) =>
        canManage(u) ? (
          <div className="flex items-center justify-end gap-1.5">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                editUser(u);
              }}
              className="rounded-lg p-1.5 text-muted transition-colors hover:bg-panel hover:text-fg cursor-pointer"
              aria-label={`Edit ${u.name}`}
            >
              <Pencil className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setToggleError(null);
                setToggleTarget(u);
              }}
              className="rounded-lg p-1.5 text-muted transition-colors hover:bg-panel hover:text-fg cursor-pointer"
              aria-label={u.is_active ? `Deactivate ${u.name}` : `Activate ${u.name}`}
            >
              {u.is_active ? <Ban className="h-4 w-4" /> : <CheckCircle2 className="h-4 w-4" />}
            </button>
          </div>
        ) : null,
    },
  ];

  return (
    <div>
      <PageHeader
        title="Users"
        description="All platform and client users."
        action={
          <Button onClick={addUser}>
            <Plus className="h-4 w-4" /> New user
          </Button>
        }
      />

      <div className="mb-4 max-w-xs">
        <Input
          placeholder="Search users…"
          value={search}
          onChange={(e) => changeSearch(e.target.value)}
        />
      </div>

      {isLoading ? (
        <div className="overflow-hidden rounded-2xl border border-border bg-surface shadow-sm">
          {Array.from({ length: 6 }).map((_, i) => (
            <TableRowSkeleton key={i} cols={6} />
          ))}
        </div>
      ) : isError ? (
        <div className="rounded-2xl border border-danger/30 bg-danger/5 p-6 text-center text-sm text-danger">
          Could not load users. Please try again.
        </div>
      ) : (
        <DataTable
          columns={columns}
          rows={users}
          empty={<EmptyState icon={Users} title="No users" description="Create a user to get started." />}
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

      <UserFormModal
        key={`${formOpen}-${editingUser?.id ?? "new"}`}
        open={formOpen}
        onClose={() => setFormOpen(false)}
        user={editingUser}
        onSaved={refresh}
      />

      <ConfirmDialog
        open={!!toggleTarget}
        onClose={() => setToggleTarget(null)}
        onConfirm={confirmToggle}
        loading={toggling}
        danger={!!toggleTarget?.is_active}
        title={toggleTarget?.is_active ? "Deactivate user" : "Activate user"}
        description={
          toggleError ??
          (toggleTarget?.is_active
            ? `"${toggleTarget?.name}" will no longer be able to sign in, and any existing session will be signed out immediately.`
            : `"${toggleTarget?.name}" will be able to sign in again.`)
        }
        confirmLabel={toggleTarget?.is_active ? "Deactivate" : "Activate"}
      />
    </div>
  );
}
