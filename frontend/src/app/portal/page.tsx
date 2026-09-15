"use client";

import { PageHeader } from "@/components/layout/PageHeader";
import { ActivityFeed } from "@/components/dashboard/ActivityFeed";
import { NeedsAttentionPanel } from "@/components/dashboard/NeedsAttentionPanel";
import { ActionRequiredPanel } from "@/components/dashboard/ActionRequiredPanel";
import { UpcomingDecisionsPanel } from "@/components/dashboard/UpcomingDecisionsPanel";
import { RecentUploadsPanel } from "@/components/dashboard/RecentUploadsPanel";
import { DashboardNotificationsPanel } from "@/components/dashboard/DashboardNotificationsPanel";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { Skeleton } from "@/components/ui/Skeleton";
import { usePortalDashboard } from "@/lib/hooks";
import { useAuthStore } from "@/store/authStore";
import { Activity } from "lucide-react";

export default function PortalDashboardPage() {
  const { data, isLoading } = usePortalDashboard();
  const { user } = useAuthStore();
  const firstName = user?.name?.split(" ")[0] ?? "";

  if (isLoading || !data) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-9 w-64 rounded-xl" />
        <Skeleton className="h-40 w-full rounded-2xl" />
        <div className="grid gap-6 lg:grid-cols-2">
          <Skeleton className="h-72 rounded-2xl" />
          <Skeleton className="h-72 rounded-2xl" />
        </div>
      </div>
    );
  }

  return (
    <div>
      <PageHeader
        title={`Welcome back${firstName ? `, ${firstName}` : ""}`}
        description={
          user?.company?.name
            ? `${user.company.name} · Here's what needs your attention.`
            : "Here's what needs your attention."
        }
      />

      <div className="space-y-6">
        <ActionRequiredPanel items={data.action_required} basePath="/portal/cases" />

        <NeedsAttentionPanel data={data.needs_attention} basePath="/portal/cases" />

        <div className="grid gap-6 lg:grid-cols-2">
          <UpcomingDecisionsPanel items={data.upcoming_decisions} basePath="/portal/cases" />
          <RecentUploadsPanel documents={data.recent_client_uploads} basePath="/portal/cases" />
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Activity className="h-4 w-4 text-muted" /> Recent activity
              </CardTitle>
            </CardHeader>
            <CardContent>
              <ActivityFeed items={data.recent_activity} />
            </CardContent>
          </Card>

          <DashboardNotificationsPanel
            notifications={data.recent_notifications}
            isStaff={false}
            viewAllHref="/portal/notifications"
          />
        </div>
      </div>
    </div>
  );
}
