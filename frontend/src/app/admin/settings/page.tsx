"use client";

import { PageHeader } from "@/components/layout/PageHeader";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { ChangePasswordCard } from "@/components/settings/ChangePasswordCard";
import { useAuthStore } from "@/store/authStore";
import { titleCase } from "@/lib/utils";
import { Sparkles } from "lucide-react";

export default function SettingsPage() {
  const { user } = useAuthStore();

  return (
    <div>
      <PageHeader title="Settings" description="Platform and account configuration." />

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader><CardTitle>Your account</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <Input label="Name" defaultValue={user?.name} readOnly />
            <Input label="Email" defaultValue={user?.email} readOnly />
            <Input label="Role" defaultValue={titleCase(user?.role)} readOnly />
            <p className="text-xs text-muted">
              Profile editing will be available in a future release.
            </p>
          </CardContent>
        </Card>

        <ChangePasswordCard />

        <Card>
          <CardHeader><CardTitle>Platform</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <Input label="Organisation" defaultValue="Adjudication Services" readOnly />
            <Input label="Case reference format" defaultValue="ADJ-{YEAR}-{0000}" readOnly />
            <div className="flex items-start gap-3 rounded-xl border border-border bg-panel/60 p-4">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-accent-subtle">
                <Sparkles className="h-4 w-4 text-accent" />
              </div>
              <p className="text-sm text-muted">
                Branding, AI assistance and billing settings are planned for a
                future release.
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
