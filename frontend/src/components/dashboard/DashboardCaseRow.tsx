import { cn } from "@/lib/utils";
import Link from "next/link";

export function DashboardCaseRow({
  href,
  title,
  reference,
  clientCompany,
  stageTitle,
  right,
  className,
}: {
  href: string;
  title: string;
  reference: string;
  clientCompany?: string | null;
  stageTitle?: string | null;
  right?: React.ReactNode;
  className?: string;
}) {
  return (
    <Link
      href={href}
      className={cn(
        "flex items-center justify-between gap-3 rounded-xl px-3 py-2.5 transition-colors hover:bg-panel/60",
        className
      )}
    >
      <div className="min-w-0">
        <p className="truncate text-sm font-medium text-fg">{title}</p>
        <p className="mt-0.5 truncate text-xs text-muted">
          {reference}
          {clientCompany ? ` · ${clientCompany}` : ""}
          {stageTitle ? ` · ${stageTitle}` : ""}
        </p>
      </div>
      {right && <div className="shrink-0">{right}</div>}
    </Link>
  );
}
