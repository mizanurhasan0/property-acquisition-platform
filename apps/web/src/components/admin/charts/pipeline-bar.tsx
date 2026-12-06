"use client";
import * as React from "react";
import { LEAD_STATUSES, type CountBucket } from "@huurbaken/shared";
import { cn } from "@/lib/utils";
import { EmptyState } from "../empty-state";
import { usePrefersReducedMotion } from "../hooks";
import { STATUS_LABELS, STATUS_TONES } from "../labels";

/** Stacked pipeline bar in funnel order with a labelled legend (counts + share). */
export function PipelineBar({ buckets }: { buckets: CountBucket[] }) {
  const reduced = usePrefersReducedMotion();
  const [shown, setShown] = React.useState(false);
  React.useEffect(() => {
    const t = requestAnimationFrame(() => setShown(true));
    return () => cancelAnimationFrame(t);
  }, []);
  const map = new Map(buckets.map((b) => [b.key, b.count]));
  const items = LEAD_STATUSES.map((s) => ({ s, n: map.get(s) ?? 0 }));
  const total = items.reduce((a, b) => a + b.n, 0);
  if (total === 0)
    return (
      <EmptyState
        title="No leads yet"
        description="The pipeline fills in as leads are submitted."
      />
    );
  return (
    <figure className="m-0">
      <div
        role="img"
        aria-label={`Pipeline: ${items
          .filter((i) => i.n)
          .map((i) => `${STATUS_LABELS[i.s]} ${i.n}`)
          .join(", ")}`}
        className="flex h-6 w-full gap-0.5 overflow-hidden rounded-full"
      >
        {items
          .filter((i) => i.n > 0)
          .map(({ s, n }) => (
            <div
              key={s}
              title={`${STATUS_LABELS[s]}: ${n}`}
              style={{
                width: shown || reduced ? `${(n / total) * 100}%` : "0%",
                background: STATUS_TONES[s].chart,
                transition: reduced ? undefined : "width 800ms cubic-bezier(.2,.7,.2,1)",
              }}
            />
          ))}
      </div>
      <ul className="mt-4 grid grid-cols-2 gap-x-4 gap-y-2 text-sm sm:grid-cols-4">
        {items.map(({ s, n }) => (
          <li key={s} className={cn("flex items-center gap-2", n === 0 && "opacity-75")}>
            <span
              aria-hidden
              className="size-2.5 shrink-0 rounded-full"
              style={{ background: STATUS_TONES[s].chart }}
            />
            <span className="min-w-0 truncate text-ink">{STATUS_LABELS[s]}</span>
            <span className="ml-auto tabular-nums text-muted">
              {n}
              <span className="sr-only"> leads</span>
            </span>
          </li>
        ))}
      </ul>
    </figure>
  );
}
