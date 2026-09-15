"use client";

import { PageHeader } from "@/components/layout/PageHeader";
import { StatCard } from "@/components/dashboard/StatCard";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { CardSkeleton } from "@/components/ui/Skeleton";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { EmptyState } from "@/components/ui/EmptyState";
import { DocumentList } from "@/components/documents/DocumentList";
import { usePortalDashboard } from "@/lib/hooks";
import { useAuthStore } from "@/store/authStore";
import { formatDate, titleCase } from "@/lib/utils";
import Link from "next/link";
import {
  Briefcase,
  Gavel,
  Layers,
  CalendarClock,
  ArrowRight,
} from "lucide-react";
import { motion, useReducedMotion } from "framer-motion";

export default function PortalDashboardPage() {
  const { data, isLoading } = usePortalDashboard();
  const { user } = useAuthStore();
  const reduce = useReducedMotion();

  const firstName = user?.name?.split(" ")[0] ?? "";

  return (
    <div>
      <PageHeader
        title={`Welcome back${firstName ? `, ${firstName}` : ""}`}
        description={
          user?.company?.name
            ? `${user.company.name} · Your adjudication cases at a glance.`
            : "Your adjudication cases at a glance."
        }
      />

      {/* Stats */}
      <div className="grid gap-4 sm:grid-cols-3">
        {isLoading || !data ? (
          Array.from({ length: 3 }).map((_, i) => <CardSkeleton key={i} />)
        ) : (
          <>
            {[
              { label: "Active cases", value: data.stats.active_cases, icon: Briefcase, accent: "blue" as const },
              { label: "Decisions pending", value: data.stats.decisions_pending, icon: Gavel, accent: "purple" as const },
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
            <CardTitle>Your cases</CardTitle>
            <Link
              href="/portal/cases"
              className="flex items-center gap-1 text-xs font-medium text-muted hover:text-fg transition-colors"
            >
              View all <ArrowRight className="h-3 w-3" />
            </Link>
          </CardHeader>
          <CardContent className="p-0">
            {data && data.cases.length === 0 ? (
              <div className="p-6">
                <EmptyState
                  title="No cases yet"
                  description="Your adjudication cases will appear here."
                />
              </div>
            ) : (
              <ul className="divide-y divide-border">
                {data?.cases.map((c) => (
                  <li key={c.id}>
                    <Link
                      href={`/portal/cases/${c.id}`}
                      className="flex items-center justify-between gap-4 px-6 py-4 hover:bg-panel/50 transition-colors"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-fg">
                          {c.title}
                        </p>
                        <p className="mt-0.5 text-xs text-muted">
                          {c.case_reference} · {titleCase(c.stage)}
                        </p>
                      </div>
                      <StatusBadge status={c.status} />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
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

      {/* Documents */}
      <div className="mt-6">
        <Card>
          <CardHeader>
            <CardTitle>Recent documents</CardTitle>
          </CardHeader>
          <CardContent>
            <DocumentList documents={data?.recent_documents ?? []} />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
