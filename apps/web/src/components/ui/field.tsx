import * as React from "react";
import { cn } from "@/lib/utils";

/**
 * Accessible label + control + hint/error wrapper. Pass the control as children; give it id={id}.
 * `optionalLabel` (e.g. "optional") renders a quiet suffix instead of a required asterisk.
 */
export function Field({
  id,
  label,
  error,
  hint,
  required,
  optionalLabel,
  className,
  children,
}: {
  id: string;
  label: string;
  error?: string;
  hint?: string;
  required?: boolean;
  optionalLabel?: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div className={cn("space-y-1.5", className)}>
      <label htmlFor={id} className="block text-sm font-medium text-ink">
        {label}
        {required && (
          <span aria-hidden className="text-danger">
            {" "}
            *
          </span>
        )}
        {optionalLabel && <span className="ml-1.5 font-normal text-muted">({optionalLabel})</span>}
      </label>
      {children}
      {hint && !error && (
        <p id={`${id}-hint`} className="text-[13px] leading-snug text-muted">
          {hint}
        </p>
      )}
      {error && (
        <p
          id={`${id}-error`}
          role="alert"
          className="flex items-start gap-1.5 text-[13px] font-medium leading-snug text-danger"
        >
          {error}
        </p>
      )}
    </div>
  );
}
