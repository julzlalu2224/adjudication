import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { notificationLink, notificationTypeIcon } from "@/lib/notifications";
import { cn, relativeTime } from "@/lib/utils";
import type { AppNotification } from "@/types";
import { Bell, Info } from "lucide-react";
import Link from "next/link";

export function DashboardNotificationsPanel({
  notifications,
  isStaff,
  viewAllHref,
}: {
  notifications: AppNotification[];
  isStaff: boolean;
  viewAllHref: string;
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Bell className="h-4 w-4 text-muted" /> Recent notifications
        </CardTitle>
        <Link href={viewAllHref} className="text-xs font-medium text-muted transition-colors hover:text-fg">
          View all
        </Link>
      </CardHeader>
      <CardContent>
        {notifications.length === 0 ? (
          <EmptyState icon={Bell} title="No notifications" description="You're all caught up." />
        ) : (
          <ul className="space-y-0.5">
            {notifications.map((n) => {
              const Icon = notificationTypeIcon[n.type] ?? Info;
              const href = notificationLink(n, isStaff);
              const row = (
                <div
                  className={cn(
                    "flex items-start gap-3 rounded-xl px-2 py-2 transition-colors",
                    href && "hover:bg-panel/60",
                    !n.is_read && "bg-accent-subtle/30"
                  )}
                >
                  <div
                    className={cn(
                      "mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg",
                      n.is_read ? "bg-panel text-muted" : "bg-accent-subtle text-accent"
                    )}
                  >
                    <Icon className="h-3.5 w-3.5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className={cn("truncate text-sm", n.is_read ? "text-fg" : "font-semibold text-fg")}>
                      {n.title}
                    </p>
                    <p className="text-xs text-subtle">{relativeTime(n.created_at)}</p>
                  </div>
                </div>
              );
              return <li key={n.id}>{href ? <Link href={href}>{row}</Link> : row}</li>;
            })}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
