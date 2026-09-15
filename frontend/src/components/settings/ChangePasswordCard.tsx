"use client";

import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { api } from "@/lib/api";
import { useAuthStore } from "@/store/authStore";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ShieldCheck } from "lucide-react";

const emptyForm = { current_password: "", new_password: "", new_password_confirmation: "" };

/**
 * Real self-service password change, shared by /admin/settings and
 * /portal/settings — the same endpoint and rule applies to every role
 * (client/admin/super_admin) changing their own password.
 */
export function ChangePasswordCard() {
  const router = useRouter();
  const [form, setForm] = useState(emptyForm);
  const [errors, setErrors] = useState<Record<string, string[]>>({});
  const [saving, setSaving] = useState(false);
  const [done, setDone] = useState(false);

  function fieldError(name: string) {
    return errors[name]?.[0];
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setErrors({});
    try {
      await api.put("/auth/password", form);
      setDone(true);
      // The backend has just revoked every token for this account, including
      // the one this request itself used — there is nothing left to keep
      // signed in with, so clear local state and send the user back to
      // /login the same way a normal logout does.
      setTimeout(async () => {
        await useAuthStore.getState().logout();
        router.replace("/login");
      }, 1500);
    } catch (err: unknown) {
      const e2 = err as { response?: { status?: number; data?: { errors?: Record<string, string[]>; message?: string } } };
      if (e2.response?.status === 422) {
        setErrors(e2.response?.data?.errors ?? {});
      } else {
        setErrors({ current_password: [e2.response?.data?.message ?? "Something went wrong. Please try again."] });
      }
    } finally {
      setSaving(false);
    }
  }

  if (done) {
    return (
      <Card>
        <CardHeader><CardTitle>Security</CardTitle></CardHeader>
        <CardContent>
          <div className="flex items-center gap-3 rounded-xl border border-border bg-panel/60 p-4">
            <ShieldCheck className="h-5 w-5 shrink-0 text-accent" />
            <p className="text-sm text-fg">
              Password changed successfully. Please sign in again.
            </p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader><CardTitle>Security</CardTitle></CardHeader>
      <CardContent>
        <form onSubmit={submit} className="space-y-4">
          <Input
            label="Current password"
            type="password"
            autoComplete="current-password"
            required
            value={form.current_password}
            onChange={(e) => setForm({ ...form, current_password: e.target.value })}
            error={fieldError("current_password")}
          />
          <Input
            label="New password"
            type="password"
            autoComplete="new-password"
            required
            minLength={8}
            value={form.new_password}
            onChange={(e) => setForm({ ...form, new_password: e.target.value })}
            error={fieldError("new_password")}
          />
          <Input
            label="Confirm new password"
            type="password"
            autoComplete="new-password"
            required
            minLength={8}
            value={form.new_password_confirmation}
            onChange={(e) => setForm({ ...form, new_password_confirmation: e.target.value })}
          />
          <p className="text-xs text-muted">
            You will be signed out of all devices and need to sign in again with your new password.
          </p>
          <Button type="submit" loading={saving}>
            Change password
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
