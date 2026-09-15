import { cn } from "@/lib/utils";
import type { WorkflowItem } from "@/types";

export function CaseProgress({
  items,
  className,
}: {
  items: WorkflowItem[];
  className?: string;
}) {
  const total = items.length || 1;
  const completed = items.filter((i) => i.status === "completed").length;
  const pct = Math.round((completed / total) * 100);

  return (
    <div className={cn("space-y-2", className)}>
      <div className="flex items-center justify-between text-sm">
        <span className="font-medium text-fg">Case progress</span>
        <span className="tabular-nums text-muted">
          {completed}/{total} stages &middot; {pct}%
        </span>
      </div>
      <div className="h-1.5 w-full overflow-hidden rounded-full bg-fg/8">
        <div
          className="h-full rounded-full bg-fg transition-[width] duration-700 ease-out"
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}
