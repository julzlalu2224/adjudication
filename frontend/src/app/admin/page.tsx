"use client";

import { PageHeader } from "@/components/layout/PageHeader";
import { ActivityFeed } from "@/components/dashboard/ActivityFeed";
import { NeedsAttentionPanel } from "@/components/dashboard/NeedsAttentionPanel";
import { WaitingOnPanel } from "@/components/dashboard/WaitingOnPanel";
import { MyWorkPanel } from "@/components/dashboard/MyWorkPanel";
import { UpcomingDecisionsPanel } from "@/components/dashboard/UpcomingDecisionsPanel";
import { RecentUploadsPanel } from "@/components/dashboard/RecentUploadsPanel";
import { DashboardNotificationsPanel } from "@/components/dashboard/DashboardNotificationsPanel";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { Skeleton } from "@/components/ui/Skeleton";
import { useAdminDashboard } from "@/lib/hooks";
import { Activity } from "lucide-react";

export default function AdminDashboardPage() {
  const { data, isLoading } = useAdminDashboard();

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
        title="Dashboard"
        description="What needs your attention right now."
      />

      <div className="space-y-6">
        <NeedsAttentionPanel data={data.needs_attention} basePath="/admin/cases" />

        <div className="grid gap-6 lg:grid-cols-2">
          <WaitingOnPanel data={data.waiting_on} basePath="/admin/cases" />
          <MyWorkPanel data={data.my_work} basePath="/admin/cases" />
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          <UpcomingDecisionsPanel items={data.upcoming_decisions} basePath="/admin/cases" />
          <RecentUploadsPanel documents={data.recent_client_uploads} basePath="/admin/cases" />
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
            isStaff
            viewAllHref="/admin/notifications"
          />
        </div>
      </div>
    </div>
  );
}
