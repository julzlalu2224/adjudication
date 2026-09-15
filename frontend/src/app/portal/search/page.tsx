"use client";

import { SearchResultsPage } from "@/components/search/SearchResultsPage";
import { Skeleton } from "@/components/ui/Skeleton";
import { Suspense } from "react";

export default function PortalSearchPage() {
  return (
    <Suspense fallback={<Skeleton className="h-40 w-full rounded-2xl" />}>
      <SearchResultsPage basePath="/portal" />
    </Suspense>
  );
}
