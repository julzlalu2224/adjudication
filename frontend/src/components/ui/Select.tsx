import { cn } from "@/lib/utils";
import { ChevronDown } from "lucide-react";
import { forwardRef } from "react";

interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  options: { value: string; label: string }[];
}

export const Select = forwardRef<HTMLSelectElement, SelectProps>(
  ({ className, label, options, id, ...props }, ref) => {
    return (
      <div className="space-y-1.5">
        {label && (
          <label htmlFor={id} className="text-sm font-medium text-fg">
            {label}
          </label>
        )}
        <div className="relative">
          <select
            ref={ref}
            id={id}
            className={cn(
              "peer w-full h-10 appearance-none rounded-lg border border-border bg-surface pl-3 pr-9 text-sm text-fg transition-colors focus:outline-none focus:ring-2 focus:ring-accent focus:border-transparent",
              "disabled:cursor-not-allowed disabled:border-border/60 disabled:bg-panel/60 disabled:text-muted disabled:opacity-100",
              className
            )}
            {...props}
          >
            {options.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
          <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted peer-disabled:opacity-60" />
        </div>
      </div>
    );
  }
);
Select.displayName = "Select";
