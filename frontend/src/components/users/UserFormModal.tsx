"use client";

import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { Modal } from "@/components/ui/Modal";
import { api } from "@/lib/api";
import { USER_ROLES } from "@/lib/constants";
import { useClients } from "@/lib/hooks";
import type { User } from "@/types";
import { useState } from "react";

const emptyForm = {
  name: "",
  email: "",
  role: "client",
  company_id: "",
  password: "",
  job_title: "",
  phone: "",
};

export function UserFormModal({
  open,
  onClose,
  user,
  onSaved,
}: {
  open: boolean;
  onClose: () => void;
  /** Present = edit; absent/null = create. */
  user?: User | null;
  onSaved?: () => void;
}) {
  // The parent remounts this component (via `key`) whenever it opens for a
  // different user, so deriving initial state once from props is safe here —
  // same convention as PartyFormModal.
  const [form, setForm] = useState(() =>
    user
      ? {
          name: user.name,
          email: user.email,
          role: user.role ?? "client",
          company_id: user.company_id ? String(user.company_id) : "",
          password: "",
          job_title: user.job_title ?? "",
          phone: user.phone ?? "",
        }
      : emptyForm
  );
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<Record<string, string[]>>({});
  // Only relevant when role === "client" — staff are auto-assigned to the
  // service-provider company server-side, so no picker is shown for them.
  const { data: clients } = useClients();

  function fieldError(key: string): string | undefined {
    return errors[key]?.[0];
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setErrors({});
    try {
      const payload: Record<string, unknown> = {
        name: form.name,
        email: form.email,
        role: form.role,
        job_title: form.job_title || null,
        phone: form.phone || null,
      };
      if (form.role === "client") {
        payload.company_id = form.company_id ? Number(form.company_id) : null;
      }
      if (!user) {
        payload.password = form.password;
      }

      if (user) {
        await api.put(`/admin/users/${user.id}`, payload);
      } else {
        await api.post("/admin/users", payload);
      }
      onSaved?.();
      onClose();
    } catch (err: unknown) {
      const e2 = err as { response?: { data?: { errors?: Record<string, string[]>; message?: string } } };
      setErrors(e2.response?.data?.errors ?? { user: [e2.response?.data?.message ?? "Something went wrong."] });
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal open={open} onClose={onClose} title={user ? "Edit user" : "New user"}>
      <form onSubmit={submit} className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label="Name"
            required
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            error={fieldError("name")}
          />
          <Input
            label="Email"
            type="email"
            required
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            error={fieldError("email")}
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Select
              label="Role"
              value={form.role}
              onChange={(e) => setForm({ ...form, role: e.target.value, company_id: "" })}
              options={USER_ROLES.map((r) => ({ ...r }))}
            />
            {fieldError("role") && <p className="text-xs text-danger">{fieldError("role")}</p>}
          </div>
          {form.role === "client" && (
            <div className="space-y-1.5">
              <Select
                label="Client company"
                value={form.company_id}
                onChange={(e) => setForm({ ...form, company_id: e.target.value })}
                options={[
                  { value: "", label: "Select a company…" },
                  ...(clients ?? []).map((c) => ({ value: String(c.id), label: c.name })),
                ]}
              />
              {fieldError("company_id") && <p className="text-xs text-danger">{fieldError("company_id")}</p>}
            </div>
          )}
        </div>

        {!user && (
          <Input
            label="Temporary password"
            type="password"
            required
            minLength={8}
            value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
            error={fieldError("password")}
          />
        )}

        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label="Job title"
            value={form.job_title}
            onChange={(e) => setForm({ ...form, job_title: e.target.value })}
          />
          <Input
            label="Phone"
            value={form.phone}
            onChange={(e) => setForm({ ...form, phone: e.target.value })}
          />
        </div>

        {fieldError("user") && <p className="text-sm text-danger">{fieldError("user")}</p>}

        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" loading={saving}>
            {user ? "Save changes" : "Create user"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
