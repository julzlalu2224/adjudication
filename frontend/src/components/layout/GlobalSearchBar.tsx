"use client";

import { SEARCH_MIN_LENGTH, useGlobalSearch } from "@/lib/hooks";
import { highlightMatch } from "@/lib/highlight";
import { cn } from "@/lib/utils";
import { useAuthStore } from "@/store/authStore";
import type {
  SearchCaseResult,
  SearchCompanyResult,
  SearchDocumentResult,
  SearchPartyResult,
  SearchResults,
} from "@/types";
import {
  Briefcase,
  Building2,
  FileText,
  Search,
  Users,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";

type FlatResult =
  | { group: "cases"; item: SearchCaseResult }
  | { group: "documents"; item: SearchDocumentResult }
  | { group: "parties"; item: SearchPartyResult }
  | { group: "companies"; item: SearchCompanyResult };

const GROUP_LABELS: Record<FlatResult["group"], string> = {
  cases: "Cases",
  documents: "Documents",
  parties: "Parties",
  companies: "Companies",
};

const GROUP_ICONS: Record<FlatResult["group"], typeof Briefcase> = {
  cases: Briefcase,
  documents: FileText,
  parties: Users,
  companies: Building2,
};

function flattenResults(data?: SearchResults): FlatResult[] {
  if (!data) return [];
  return [
    ...data.cases.map((item): FlatResult => ({ group: "cases", item })),
    ...data.documents.map((item): FlatResult => ({ group: "documents", item })),
    ...data.parties.map((item): FlatResult => ({ group: "parties", item })),
    ...data.companies.map((item): FlatResult => ({ group: "companies", item })),
  ];
}

export function GlobalSearchBar() {
  const router = useRouter();
  const isStaff = useAuthStore((s) => s.isStaff());
  const basePath = isStaff ? "/admin" : "/portal";

  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const ref = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const { data, isFetching } = useGlobalSearch(query, 5);
  const flat = useMemo(() => flattenResults(data), [data]);

  useEffect(() => {
    function onClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    if (open) document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, [open]);

  function hrefFor(result: FlatResult): string {
    switch (result.group) {
      case "cases":
        return `${basePath}/cases/${result.item.id}`;
      case "documents":
      case "parties":
        return `${basePath}/cases/${result.item.case_id}`;
      case "companies":
        return `/admin/clients/${result.item.id}`;
    }
  }

  function go(result: FlatResult) {
    setOpen(false);
    setQuery("");
    router.push(hrefFor(result));
  }

  function onKeyDown(e: React.KeyboardEvent) {
    if (e.key === "Escape") {
      setOpen(false);
      inputRef.current?.blur();
      return;
    }
    if (!open || flat.length === 0) return;

    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIndex((i) => (i + 1) % flat.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex((i) => (i - 1 + flat.length) % flat.length);
    } else if (e.key === "Enter" && activeIndex >= 0) {
      e.preventDefault();
      go(flat[activeIndex]);
    }
  }

  const trimmed = query.trim();
  const showDropdown = open && trimmed.length >= SEARCH_MIN_LENGTH;
  const totalCount = data
    ? data.cases.length + data.documents.length + data.parties.length + data.companies.length
    : 0;

  let runningIndex = -1;

  return (
    <div className="relative w-full max-w-sm" ref={ref}>
      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
        <input
          ref={inputRef}
          type="text"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setActiveIndex(-1);
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={onKeyDown}
          placeholder="Search cases, documents, parties…"
          className="h-9 w-full rounded-lg border border-border bg-background pl-9 pr-3 text-sm text-fg placeholder:text-muted focus:outline-none focus:ring-2 focus:ring-accent/40"
        />
      </div>

      {showDropdown && (
        <div className="absolute left-0 top-11 z-50 max-h-[28rem] w-full min-w-[22rem] overflow-y-auto rounded-2xl border border-border bg-surface shadow-xl">
          {isFetching && flat.length === 0 ? (
            <p className="px-4 py-6 text-center text-sm text-muted">Searching…</p>
          ) : totalCount === 0 ? (
            <div className="px-4 py-8 text-center">
              <p className="text-sm font-medium text-fg">No results for &ldquo;{trimmed}&rdquo;</p>
              <p className="mt-1 text-xs text-muted">Try a case reference, filename, or contact name.</p>
            </div>
          ) : (
            (["cases", "documents", "parties", "companies"] as const).map((group) => {
              const items = data?.[group] ?? [];
              if (items.length === 0) return null;
              const Icon = GROUP_ICONS[group];

              return (
                <div key={group} className="border-b border-border py-2 last:border-b-0">
                  <div className="flex items-center gap-1.5 px-4 py-1 text-xs font-semibold uppercase tracking-wide text-subtle">
                    <Icon className="h-3 w-3" /> {GROUP_LABELS[group]}
                    <span className="text-subtle/70">({items.length})</span>
                  </div>
                  <ul>
                    {items.map((item) => {
                      const result = { group, item } as FlatResult;
                      runningIndex += 1;
                      const index = runningIndex;
                      return (
                        <li key={`${group}-${item.id}`}>
                          <button
                            onClick={() => go(result)}
                            onMouseEnter={() => setActiveIndex(index)}
                            className={cn(
                              "flex w-full flex-col gap-0.5 px-4 py-2 text-left transition-colors cursor-pointer",
                              index === activeIndex ? "bg-panel" : "hover:bg-panel/60"
                            )}
                          >
                            <SearchResultRow group={group} item={item} query={trimmed} />
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              );
            })
          )}

          {totalCount > 0 && (
            <button
              onClick={() => {
                setOpen(false);
                router.push(`${basePath}/search?q=${encodeURIComponent(trimmed)}`);
              }}
              className="block w-full border-t border-border px-4 py-3 text-center text-xs font-medium text-muted transition-colors hover:bg-panel/60 hover:text-fg cursor-pointer"
            >
              View all results for &ldquo;{trimmed}&rdquo;
            </button>
          )}
        </div>
      )}
    </div>
  );
}

function SearchResultRow({
  group,
  item,
  query,
}: {
  group: FlatResult["group"];
  item: SearchCaseResult | SearchDocumentResult | SearchPartyResult | SearchCompanyResult;
  query: string;
}) {
  if (group === "cases") {
    const c = item as SearchCaseResult;
    return (
      <>
        <p className="truncate text-sm font-medium text-fg">
          {highlightMatch(c.title, query)}
        </p>
        <p className="truncate text-xs text-muted">
          {highlightMatch(c.case_reference, query)}
          {c.client_company ? ` · ${c.client_company}` : ""}
        </p>
        {c.match_context && (
          <p className="truncate text-xs text-subtle">{highlightMatch(c.match_context, query)}</p>
        )}
      </>
    );
  }

  if (group === "documents") {
    const d = item as SearchDocumentResult;
    return (
      <>
        <p className="truncate text-sm font-medium text-fg">
          {highlightMatch(d.filename, query)}
        </p>
        <p className="truncate text-xs text-muted">
          {d.case_reference}
          {d.workflow_stage ? ` · ${d.workflow_stage}` : ""}
        </p>
      </>
    );
  }

  if (group === "parties") {
    const p = item as SearchPartyResult;
    return (
      <>
        <p className="truncate text-sm font-medium text-fg">
          {highlightMatch(p.name, query)}
        </p>
        <p className="truncate text-xs text-muted">
          {p.organisation ? `${highlightMatch(p.organisation, query)} · ` : ""}
          {p.role} · {p.case_reference}
        </p>
      </>
    );
  }

  const co = item as SearchCompanyResult;
  return <p className="truncate text-sm font-medium text-fg">{highlightMatch(co.name, query)}</p>;
}
