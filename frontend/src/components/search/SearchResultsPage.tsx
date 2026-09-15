"use client";

import { PageHeader } from "@/components/layout/PageHeader";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { Skeleton } from "@/components/ui/Skeleton";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { SEARCH_MIN_LENGTH, useGlobalSearch } from "@/lib/hooks";
import { highlightMatch } from "@/lib/highlight";
import type {
  SearchCaseResult,
  SearchCompanyResult,
  SearchDocumentResult,
  SearchPartyResult,
} from "@/types";
import { Briefcase, Building2, FileText, Search, Users } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";

export function SearchResultsPage({ basePath }: { basePath: string }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialQuery = searchParams.get("q") ?? "";
  const [query, setQuery] = useState(initialQuery);

  const { data, isLoading } = useGlobalSearch(initialQuery, 20);
  const trimmed = initialQuery.trim();

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    router.push(`${basePath}/search?q=${encodeURIComponent(query.trim())}`);
  }

  return (
    <div>
      <PageHeader title="Search" description="Find cases, documents, parties, and companies." />

      <form onSubmit={onSubmit} className="mb-6">
        <div className="relative max-w-lg">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search cases, documents, parties…"
            className="h-10 w-full rounded-lg border border-border bg-surface pl-9 pr-3 text-sm text-fg placeholder:text-muted focus:outline-none focus:ring-2 focus:ring-accent/40"
          />
        </div>
      </form>

      {trimmed.length < SEARCH_MIN_LENGTH ? (
        <EmptyState
          icon={Search}
          title="Start typing to search"
          description="Enter at least two characters to search across cases, documents, parties, and companies."
        />
      ) : isLoading ? (
        <div className="space-y-4">
          <Skeleton className="h-40 w-full rounded-2xl" />
          <Skeleton className="h-40 w-full rounded-2xl" />
        </div>
      ) : (
        <div className="space-y-6">
          <ResultGroup
            icon={Briefcase}
            title="Cases"
            empty="No matching cases."
            count={data?.cases.length ?? 0}
          >
            {data?.cases.map((c) => (
              <CaseRow key={c.id} item={c} basePath={basePath} query={trimmed} />
            ))}
          </ResultGroup>

          <ResultGroup
            icon={FileText}
            title="Documents"
            empty="No matching documents."
            count={data?.documents.length ?? 0}
          >
            {data?.documents.map((d) => (
              <DocumentRow key={d.id} item={d} basePath={basePath} query={trimmed} />
            ))}
          </ResultGroup>

          <ResultGroup
            icon={Users}
            title="Parties"
            empty="No matching parties."
            count={data?.parties.length ?? 0}
          >
            {data?.parties.map((p) => (
              <PartyRow key={p.id} item={p} basePath={basePath} query={trimmed} />
            ))}
          </ResultGroup>

          {data && data.companies.length > 0 && (
            <ResultGroup icon={Building2} title="Companies" empty="No matching companies." count={data.companies.length}>
              {data.companies.map((co) => (
                <CompanyRow key={co.id} item={co} query={trimmed} />
              ))}
            </ResultGroup>
          )}

          {data && Object.values(data).every((v) => !Array.isArray(v) || v.length === 0) && (
            <p className="text-center text-xs text-subtle">
              Nothing matched &ldquo;{trimmed}&rdquo; — try refining your search.
            </p>
          )}
        </div>
      )}
    </div>
  );
}

function ResultGroup({
  icon: Icon,
  title,
  empty,
  count,
  children,
}: {
  icon: typeof Briefcase;
  title: string;
  empty: string;
  count: number;
  children?: React.ReactNode;
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Icon className="h-4 w-4 text-muted" /> {title}
          <span className="text-xs font-normal text-subtle">({count})</span>
        </CardTitle>
      </CardHeader>
      <CardContent>
        {count === 0 ? (
          <p className="py-2 text-sm text-muted">{empty}</p>
        ) : (
          <ul className="divide-y divide-border">{children}</ul>
        )}
      </CardContent>
    </Card>
  );
}

function CaseRow({ item, basePath, query }: { item: SearchCaseResult; basePath: string; query: string }) {
  return (
    <li>
      <Link href={`${basePath}/cases/${item.id}`} className="flex items-start justify-between gap-3 rounded-xl px-1 py-3 transition-colors hover:bg-panel/60">
        <div className="min-w-0">
          <p className="truncate text-sm font-medium text-fg">{highlightMatch(item.title, query)}</p>
          <p className="mt-0.5 truncate text-xs text-muted">
            {highlightMatch(item.case_reference, query)}
            {item.client_company ? ` · ${item.client_company}` : ""}
          </p>
          {item.match_context && (
            <p className="mt-1 truncate text-xs text-subtle">{highlightMatch(item.match_context, query)}</p>
          )}
        </div>
        <StatusBadge status={item.status} className="shrink-0" />
      </Link>
    </li>
  );
}

function DocumentRow({ item, basePath, query }: { item: SearchDocumentResult; basePath: string; query: string }) {
  return (
    <li>
      <Link href={`${basePath}/cases/${item.case_id}`} className="flex items-center gap-3 rounded-xl px-1 py-3 transition-colors hover:bg-panel/60">
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium text-fg">{highlightMatch(item.filename, query)}</p>
          <p className="mt-0.5 truncate text-xs text-muted">
            {item.case_reference}
            {item.workflow_stage ? ` · ${item.workflow_stage}` : ""}
            {item.uploaded_by ? ` · ${item.uploaded_by}` : ""}
          </p>
        </div>
      </Link>
    </li>
  );
}

function PartyRow({ item, basePath, query }: { item: SearchPartyResult; basePath: string; query: string }) {
  return (
    <li>
      <Link href={`${basePath}/cases/${item.case_id}`} className="flex items-center gap-3 rounded-xl px-1 py-3 transition-colors hover:bg-panel/60">
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium text-fg">{highlightMatch(item.name, query)}</p>
          <p className="mt-0.5 truncate text-xs text-muted">
            {item.organisation ? `${highlightMatch(item.organisation, query)} · ` : ""}
            {item.role} · {item.case_reference}
          </p>
        </div>
      </Link>
    </li>
  );
}

function CompanyRow({ item, query }: { item: SearchCompanyResult; query: string }) {
  return (
    <li>
      <Link href={`/admin/clients/${item.id}`} className="flex items-center gap-3 rounded-xl px-1 py-3 transition-colors hover:bg-panel/60">
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium text-fg">{highlightMatch(item.name, query)}</p>
        </div>
      </Link>
    </li>
  );
}
