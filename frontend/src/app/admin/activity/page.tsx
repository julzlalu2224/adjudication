"use client";

import { PageHeader } from "@/components/layout/PageHeader";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { Skeleton } from "@/components/ui/Skeleton";
import { useActivity } from "@/lib/hooks";
import { formatDateTime } from "@/lib/utils";
import { ChevronLeft, ChevronRight, History } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

export default function AdminActivityPage() {
  const [page, setPage] = useState(1);
  const { data, isLoading, isError } = useActivity(page);

  const entries = data?.data ?? [];
  const currentPage = data?.meta.current_page ?? 1;
  const lastPage = data?.meta.last_page ?? 1;

  return (
    <div>
      <PageHeader
        title="Activity"
        description="A chronological record of case, document, workflow and account actions across the platform."
      />

      {isLoading ? (
        <div className="space-y-2">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-16 w-full rounded-xl" />
          ))}
        </div>
      ) : isError ? (
        <Card className="p-2">
          <EmptyState
            icon={History}
            title="Couldn't load activity"
            description="Something went wrong loading the activity feed. Please try again."
          />
        </Card>
      ) : entries.length === 0 ? (
        <Card className="p-2">
          <EmptyState
            icon={History}
            title="No activity yet"
            description="Actions taken across cases and accounts will appear here."
          />
        </Card>
      ) : (
        <Card className="overflow-hidden p-0">
          <ul className="divide-y divide-border">
            {entries.map((entry) => (
              <li key={entry.id} className="flex items-start gap-3 px-5 py-4">
                <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-panel text-muted">
                  <History className="h-4 w-4" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm leading-snug text-fg">
                    {entry.description ?? entry.action}
                  </p>
                  <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-subtle">
                    {entry.user?.name && <span>{entry.user.name}</span>}
                    {entry.case && (
                      <>
                        {entry.user?.name && <span aria-hidden>·</span>}
                        <Link
                          href={`/admin/cases/${entry.case.id}`}
                          className="font-medium text-muted transition-colors hover:text-accent"
                        >
                          {entry.case.case_reference}
                        </Link>
                      </>
                    )}
                    <span aria-hidden>·</span>
                    <span>{formatDateTime(entry.created_at)}</span>
                  </div>
                </div>
              </li>
            ))}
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
