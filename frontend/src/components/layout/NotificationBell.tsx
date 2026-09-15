"use client";

import { api } from "@/lib/api";
import { useNotifications } from "@/lib/hooks";
import { notificationTypeIcon } from "@/lib/notifications";
import { cn, relativeTime } from "@/lib/utils";
import { useAuthStore } from "@/store/authStore";
import type { AppNotification } from "@/types";
import { useQueryClient } from "@tanstack/react-query";
import { Bell, CheckCheck, Info } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";

export function NotificationBell() {
  const qc = useQueryClient();
  const isStaff = useAuthStore((s) => s.isStaff());
  const { data } = useNotifications();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  const notifications = data?.data ?? [];
  const unread = data?.meta.unread_count ?? 0;

  useEffect(() => {
    function onClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    if (open) document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, [open]);

  async function markRead(n: AppNotification) {
    if (!n.is_read) {
      await api.post(`/notifications/${n.id}/read`);
      qc.invalidateQueries({ queryKey: ["notifications"] });
    }
  }

  async function markAllRead() {
    await api.post("/notifications/read-all");
    qc.invalidateQueries({ queryKey: ["notifications"] });
  }

  return (
    <div className="relative" ref={ref}>
      <button
        onClick={() => setOpen((o) => !o)}
        aria-label="Notifications"
        className="relative flex h-9 w-9 items-center justify-center rounded-lg border border-border text-muted transition-colors hover:bg-background hover:text-fg cursor-pointer"
      >
        <Bell className="h-4 w-4" />
        {unread > 0 && (
          <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-semibold text-white">
            {unread > 9 ? "9+" : unread}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 top-11 z-50 w-80 origin-top-right overflow-hidden rounded-2xl border border-border bg-surface shadow-xl sm:w-96">
          <div className="flex items-center justify-between border-b border-border px-4 py-3">
            <div className="flex items-center gap-2">
              <p className="text-sm font-semibold text-fg">Notifications</p>
              {unread > 0 && (
                <span className="rounded-full bg-panel px-1.5 py-0.5 text-xs font-medium text-muted">
                  {unread} new
                </span>
              )}
            </div>
            {unread > 0 && (
              <button
                onClick={markAllRead}
                className="inline-flex items-center gap-1 text-xs font-medium text-muted transition-colors hover:text-fg cursor-pointer"
              >
                <CheckCheck className="h-3.5 w-3.5" /> Mark all read
              </button>
            )}
          </div>

          <div className="max-h-96 overflow-y-auto">
            {notifications.length === 0 ? (
              <div className="flex flex-col items-center justify-center px-6 py-12 text-center">
                <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-panel">
                  <Bell className="h-5 w-5 text-muted" />
                </div>
                <p className="text-sm font-medium text-fg">You&apos;re all caught up</p>
                <p className="mt-1 text-xs text-muted">
                  New notifications will appear here.
                </p>
              </div>
            ) : (
              <ul className="divide-y divide-border">
                {notifications.map((n) => {
                  const Icon = notificationTypeIcon[n.type] ?? Info;
                  return (
                    <li key={n.id}>
                      <button
                        onClick={() => markRead(n)}
                        className={cn(
                          "flex w-full items-start gap-3 px-4 py-3 text-left transition-colors hover:bg-panel/60 cursor-pointer",
                          !n.is_read && "bg-accent-subtle/40"
                        )}
                      >
                        <div
                          className={cn(
                            "mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg",
                            n.is_read ? "bg-panel text-muted" : "bg-accent-subtle text-accent"
                          )}
                        >
                          <Icon className="h-4 w-4" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className={cn("text-sm leading-snug", n.is_read ? "text-fg" : "font-semibold text-fg")}>
                            {n.title}
                          </p>
                          {n.body && (
                            <p className="mt-0.5 line-clamp-2 text-xs text-muted">{n.body}</p>
                          )}
                          <p className="mt-1 text-[11px] text-subtle">{relativeTime(n.created_at)}</p>
                        </div>
                        {!n.is_read && (
                          <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-accent" />
                        )}
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          <Link
            href={isStaff ? "/admin/notifications" : "/portal/notifications"}
            onClick={() => setOpen(false)}
            className="block border-t border-border px-4 py-3 text-center text-xs font-medium text-muted transition-colors hover:bg-panel/60 hover:text-fg"
          >
            View all notifications
          </Link>
        </div>
      )}
    </div>
  );
}
