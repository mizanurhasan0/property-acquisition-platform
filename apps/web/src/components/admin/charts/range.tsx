"use client";
import * as React from "react";
import { cn } from "@/lib/utils";

export type Range = 3 | 6 | 12;
const RANGES: Range[] = [3, 6, 12];
const RANGE_KEY = "hb_admin_range";

export function useRange(): [Range, (r: Range) => void] {
  const [range, setRange] = React.useState<Range>(12);
  React.useEffect(() => {
    const v = Number(window.localStorage.getItem(RANGE_KEY));
    // eslint-disable-next-line react-hooks/set-state-in-effect -- localStorage is only readable after hydration
    if (v === 3 || v === 6 || v === 12) setRange(v);
  }, []);
  return [
    range,
    (r) => {
      setRange(r);
      try {
        window.localStorage.setItem(RANGE_KEY, String(r));
      } catch {
        /* ignore */
      }
    },
  ];
}

export function RangeSelector({ value, onChange }: { value: Range; onChange: (r: Range) => void }) {
  return (
    <div
      role="group"
      aria-label="Time range"
      className="inline-flex rounded-full border border-line bg-cream p-0.5"
    >
      {RANGES.map((r) => (
        <button
          key={r}
          type="button"
          aria-pressed={value === r}
          onClick={() => onChange(r)}
          className={cn(
            "rounded-full px-3 py-1 text-xs font-medium transition-colors",
            value === r ? "bg-ink text-cream" : "text-muted hover:text-ink",
          )}
        >
          {r} months
        </button>
      ))}
    </div>
  );
}
