"use client";

import { PageHeader } from "@/components/layout/PageHeader";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { Skeleton } from "@/components/ui/Skeleton";
import { api } from "@/lib/api";
import { type NotificationFilter, useNotificationsList } from "@/lib/hooks";
import { notificationLink, notificationTypeIcon } from "@/lib/notifications";
import { cn, formatDateTime } from "@/lib/utils";
import { useAuthStore } from "@/store/authStore";
import type { AppNotification } from "@/types";
import { useQueryClient } from "@tanstack/react-query";
import { Bell, CheckCheck, ChevronLeft, ChevronRight, Info } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

const TABS: { value: NotificationFilter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "unread", label: "Unread" },
  { value: "read", label: "Read" },
];

export function NotificationsPageContent() {
  const qc = useQueryClient();
  const isStaff = useAuthStore((s) => s.isStaff());
  const [filter, setFilter] = useState<NotificationFilter>("all");
  const [page, setPage] = useState(1);
  const { data, isLoading } = useNotificationsList(filter, page);

  const notifications = data?.data ?? [];
  const unread = data?.meta.unread_count ?? 0;
  const currentPage = data?.meta.current_page ?? 1;
  const lastPage = data?.meta.last_page ?? 1;

  function changeFilter(next: NotificationFilter) {
    setFilter(next);
    setPage(1);
  }

  async function markRead(n: AppNotification) {
    if (n.is_read) return;
    await api.post(`/notifications/${n.id}/read`);
    qc.invalidateQueries({ queryKey: ["notifications"] });
  }

  async function markAllRead() {
    await api.post("/notifications/read-all");
    qc.invalidateQueries({ queryKey: ["notifications"] });
  }

  return (
    <div>
      <PageHeader
        title="Notifications"
        description="Case activity, deadlines and updates relevant to you."
        action={
          unread > 0 ? (
            <Button variant="secondary" size="sm" onClick={markAllRead}>
              <CheckCheck className="h-4 w-4" /> Mark all read
            </Button>
          ) : undefined
        }
      />

      <div className="mb-4 flex gap-1 border-b border-border">
        {TABS.map((t) => (
          <button
            key={t.value}
            onClick={() => changeFilter(t.value)}
            className={cn(
              "relative px-4 py-2.5 text-sm font-medium whitespace-nowrap transition-colors cursor-pointer",
              filter === t.value ? "text-fg" : "text-muted hover:text-fg"
            )}
          >
            {t.label}
            {t.value === "unread" && unread > 0 && (
              <span className="ml-1.5 rounded-full bg-panel px-1.5 py-0.5 text-xs text-muted">
                {unread}
              </span>
            )}
            {filter === t.value && (
              <span className="absolute inset-x-3 -bottom-px h-0.5 rounded-full bg-fg" />
            )}
          </button>
        ))}
      </div>

      {isLoading ? (
        <div className="space-y-2">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-16 w-full rounded-xl" />
          ))}
        </div>
      ) : notifications.length === 0 ? (
        <Card className="p-2">
          <EmptyState
            icon={Bell}
            title={filter === "unread" ? "No unread notifications" : "No notifications"}
            description="Notifications about your cases will appear here."
          />
        </Card>
      ) : (
        <Card className="overflow-hidden p-0">
          <ul className="divide-y divide-border">
            {notifications.map((n) => {
              const Icon = notificationTypeIcon[n.type] ?? Info;
              const href = notificationLink(n, isStaff);
              const content = (
                <div
                  className={cn(
                    "flex w-full items-start gap-3 px-5 py-4 text-left transition-colors",
                    href && "hover:bg-panel/60 cursor-pointer",
                    !n.is_read && "bg-accent-subtle/40"
                  )}
                  onClick={() => markRead(n)}
                >
                  <div
                    className={cn(
                      "mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg",
                      n.is_read ? "bg-panel text-muted" : "bg-accent-subtle text-accent"
                    )}
                  >
                    <Icon className="h-4 w-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className={cn("text-sm leading-snug", n.is_read ? "text-fg" : "font-semibold text-fg")}>
                      {n.title}
                    </p>
                    {n.body && <p className="mt-0.5 text-sm text-muted">{n.body}</p>}
                    <p className="mt-1.5 text-xs text-subtle">{formatDateTime(n.created_at)}</p>
                  </div>
                  {!n.is_read && (
                    <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-accent" aria-label="Unread" />
                  )}
                </div>
              );

              return (
                <li key={n.id}>
                  {href ? (
                    <Link href={href} onClick={() => markRead(n)} className="block">
                      {content}
                    </Link>
                  ) : (
                    <button type="button" className="block w-full" onClick={() => markRead(n)}>
                      {content}
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
        </Card>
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
    </div>
  );
}
