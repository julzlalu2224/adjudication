import { cn } from "@/lib/utils";
import { Scale } from "lucide-react";

export function Logo({
  className,
  showText = true,
}: {
  className?: string;
  showText?: boolean;
}) {
  return (
    <span className={cn("flex items-center gap-2.5", className)}>
      <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-fg text-background">
        <Scale className="h-[18px] w-[18px]" />
      </span>
      {showText && (
        <span className="flex flex-col leading-none">
          <span className="text-sm font-semibold tracking-tight">
            Adjudication
          </span>
          <span className="text-[11px] font-medium tracking-wide text-muted">
            SERVICES
          </span>
        </span>
      )}
    </span>
  );
}
