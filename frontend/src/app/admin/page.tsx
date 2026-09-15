"use client";

import { PageHeader } from "@/components/layout/PageHeader";
import { StatCard } from "@/components/dashboard/StatCard";
import { ActivityFeed } from "@/components/dashboard/ActivityFeed";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { CardSkeleton } from "@/components/ui/Skeleton";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { EmptyState } from "@/components/ui/EmptyState";
import { useAdminDashboard } from "@/lib/hooks";
import { formatDate, titleCase } from "@/lib/utils";
import Link from "next/link";
import {
  Briefcase,
  Clock,
  Gavel,
  Layers,
  CalendarClock,
  ArrowRight,
} from "lucide-react";
import { motion, useReducedMotion } from "framer-motion";

export default function AdminDashboardPage() {
  const { data, isLoading } = useAdminDashboard();
  const reduce = useReducedMotion();

  return (
    <div>
      <PageHeader
        title="Dashboard"
        description="Overview of active cases, deadlines and recent activity."
      />

      {/* Stat cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {isLoading || !data ? (
          Array.from({ length: 4 }).map((_, i) => <CardSkeleton key={i} />)
        ) : (
          <>
            {[
              { label: "Active cases", value: data.stats.active_cases, icon: Briefcase, accent: "blue" as const },
              { label: "Awaiting response", value: data.stats.awaiting_response, icon: Clock, accent: "amber" as const },
              { label: "Decisions due (14d)", value: data.stats.decisions_due_soon, icon: Gavel, accent: "purple" as const },
              { label: "Total cases", value: data.stats.total_cases, icon: Layers, accent: "neutral" as const },
            ].map((props, i) => (
              <motion.div
                key={props.label}
                initial={reduce ? false : { opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.35, delay: i * 0.06, ease: [0.16, 1, 0.3, 1] }}
              >
                <StatCard {...props} />
              </motion.div>
            ))}
          </>
        )}
      </div>

      {/* Cases + Deadlines */}
      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Recently updated</CardTitle>
            <Link
              href="/admin/cases"
              className="flex items-center gap-1 text-xs font-medium text-muted hover:text-fg transition-colors"
            >
              View all <ArrowRight className="h-3 w-3" />
            </Link>
          </CardHeader>
          <CardContent className="p-0">
            {data && data.recent_cases.length === 0 && (
              <div className="p-6">
                <EmptyState
                  title="No cases yet"
                  description="Create your first case to get started."
                />
              </div>
            )}
            <ul className="divide-y divide-border">
              {data?.recent_cases.map((c) => (
                <li key={c.id}>
                  <Link
                    href={`/admin/cases/${c.id}`}
                    className="flex items-center justify-between gap-4 px-6 py-4 hover:bg-panel/50 transition-colors"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-fg">
                        {c.title}
                      </p>
                      <p className="mt-0.5 text-xs text-muted">
                        {c.case_reference}
                        {c.client_company?.name
                          ? ` · ${c.client_company.name}`
                          : ""}
                        {" · "}
                        {titleCase(c.stage)}
                      </p>
                    </div>
                    <StatusBadge status={c.status} />
                  </Link>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Upcoming deadlines</CardTitle>
            <CalendarClock className="h-4 w-4 text-muted" />
          </CardHeader>
          <CardContent>
            {data && data.upcoming_deadlines.length === 0 ? (
              <p className="text-sm text-muted">No upcoming deadlines.</p>
            ) : (
              <ul className="space-y-3">
                {data?.upcoming_deadlines.map((d) => (
                  <li
                    key={d.id}
                    className="flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-fg">
                        {d.title}
                      </p>
                      <p className="mt-0.5 text-xs text-muted">
                        {d.case?.case_reference}
                      </p>
                    </div>
                    <span className="shrink-0 rounded-lg bg-amber-50 dark:bg-amber-500/10 px-2 py-0.5 text-xs font-medium text-amber-700 dark:text-amber-400">
                      {formatDate(d.deadline_date)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Activity */}
      <div className="mt-6">
        <Card>
          <CardHeader>
            <CardTitle>Recent activity</CardTitle>
          </CardHeader>
          <CardContent>
            <ActivityFeed items={data?.recent_activity ?? []} />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
