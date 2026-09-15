"use client";

import { PageHeader } from "@/components/layout/PageHeader";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { useAuthStore } from "@/store/authStore";

export default function PortalSettingsPage() {
  const { user } = useAuthStore();

  return (
    <div>
      <PageHeader title="Settings" description="Your account and company details." />
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader><CardTitle>Your account</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <Input label="Name" defaultValue={user?.name} readOnly />
            <Input label="Email" defaultValue={user?.email} readOnly />
            <Input label="Job title" defaultValue={user?.job_title ?? ""} readOnly />
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle>Your company</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <Input label="Company" defaultValue={user?.company?.name ?? ""} readOnly />
            <Input label="Contact email" defaultValue={user?.company?.contact_email ?? ""} readOnly />
            <p className="text-xs text-muted">
              To update your details, please contact your case manager.
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
