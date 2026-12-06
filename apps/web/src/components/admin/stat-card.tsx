"use client";
import * as React from "react";
import { cn } from "@/lib/utils";
import { useCountUp } from "./hooks";
import { Skeleton } from "./ui/skeleton";

/** KPI tile. Pass `count` (real data) to animate the number; pass `value` for pre-formatted text. */
export function StatCard({
  label,
  value,
  count,
  format,
  hint,
  accent,
  loading,
}: {
  label: string;
  value?: React.ReactNode;
  count?: number | null;
  format?: (n: number) => string;
  hint?: string;
  accent?: boolean;
  loading?: boolean;
}) {
  const animated = useCountUp(loading ? null : count);
  const shown =
    count !== undefined
      ? animated === null
        ? null
        : format
          ? format(animated)
          : String(animated)
      : value;
  const busy = loading || shown === null;
  return (
    <div
      className={cn(
        "relative overflow-hidden rounded-2xl border p-4 sm:p-5",
        accent ? "border-ink-deep bg-ink-deep text-cream" : "border-line bg-white/70",
      )}
    >
      <dt
        className={cn(
          "text-[11px] font-medium uppercase tracking-[0.12em]",
          accent ? "text-brand-soft" : "text-muted",
        )}
      >
        {label}
      </dt>
      <dd className="mt-3">
        {busy ? (
          <Skeleton className={cn("h-10 w-20", accent && "bg-ink/60")} />
        ) : (
          <span
            className={cn(
              "font-heading lining-nums text-4xl font-semibold tabular-nums sm:text-5xl",
              accent ? "text-cream" : "text-ink",
            )}
          >
            {shown}
          </span>
        )}
        {hint && !busy && (
          <span className={cn("mt-1 block text-xs", accent ? "text-brand-soft/80" : "text-muted")}>
            {hint}
          </span>
        )}
      </dd>
      {!accent && <span aria-hidden className="absolute inset-x-5 top-0 h-px bg-brand/40" />}
    </div>
  );
}
