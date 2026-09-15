import { cn } from "@/lib/utils";
import { forwardRef } from "react";

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ className, label, error, id, ...props }, ref) => {
    return (
      <div className="space-y-1.5">
        {label && (
          <label htmlFor={id} className="text-sm font-medium text-fg">
            {label}
          </label>
        )}
        <input
          ref={ref}
          id={id}
          className={cn(
            "w-full h-10 rounded-lg border border-border bg-surface px-3 text-sm text-fg placeholder:text-muted transition-colors focus:outline-none focus:ring-2 focus:ring-fg/30 focus:border-transparent",
            "disabled:cursor-not-allowed disabled:border-border/60 disabled:bg-panel/60 disabled:text-muted disabled:opacity-100",
            error && "border-danger focus:ring-danger/40",
            className
          )}
          {...props}
        />
        {error && <p className="text-xs text-danger">{error}</p>}
      </div>
    );
  }
);
Input.displayName = "Input";

interface TextareaProps
  extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  error?: string;
}

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ className, label, error, id, ...props }, ref) => {
    return (
      <div className="space-y-1.5">
        {label && (
          <label htmlFor={id} className="text-sm font-medium text-fg">
            {label}
          </label>
        )}
        <textarea
          ref={ref}
          id={id}
          className={cn(
            "w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm text-fg placeholder:text-muted transition-colors focus:outline-none focus:ring-2 focus:ring-fg/30 focus:border-transparent",
            "disabled:cursor-not-allowed disabled:border-border/60 disabled:bg-panel/60 disabled:text-muted disabled:opacity-100",
            error && "border-danger focus:ring-danger/40",
            className
          )}
          {...props}
        />
        {error && <p className="text-xs text-danger">{error}</p>}
      </div>
    );
  }
);
Textarea.displayName = "Textarea";
