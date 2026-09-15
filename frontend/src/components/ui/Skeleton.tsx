import { cn } from "@/lib/utils";

export function Skeleton({ className }: { className?: string }) {
  return (
    <div
      className={cn("rounded-lg", className)}
      style={{
        background:
          "linear-gradient(90deg, var(--panel) 25%, color-mix(in srgb, var(--border) 60%, transparent) 50%, var(--panel) 75%)",
        backgroundSize: "200% 100%",
        animation: "shimmer 1.6s infinite linear",
      }}
    />
  );
}

export function CardSkeleton() {
  return (
    <div className="rounded-2xl border border-border bg-surface p-5 space-y-3">
      <Skeleton className="h-4 w-1/3" />
      <Skeleton className="h-8 w-1/2" />
      <Skeleton className="h-3 w-2/3" />
    </div>
  );
}

export function TableRowSkeleton({ cols = 4 }: { cols?: number }) {
  const widths = ["w-2/5", "w-1/4", "w-1/5", "w-1/6", "w-1/3"];
  return (
    <div className="flex items-center gap-4 px-6 py-4 border-b border-border last:border-0">
      {Array.from({ length: cols }).map((_, i) => (
        <Skeleton key={i} className={cn("h-4 flex-1", widths[i % widths.length])} />
      ))}
    </div>
  );
}
