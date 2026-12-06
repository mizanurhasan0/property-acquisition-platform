import type * as React from "react";
import type { LeadActivityDto } from "@huurbaken/shared";
import { ACTIVITY_LABELS, STATUS_LABELS } from "../labels";

export function Timeline({
  items,
}: {
  items: { key: string; title: React.ReactNode; detail?: string; meta: string }[];
}) {
  return (
    <ol className="relative space-y-4 border-l border-line pl-5">
      {items.map((i) => (
        <li key={i.key} className="relative">
          <span
            aria-hidden
            className="absolute -left-[25px] top-1.5 size-2 rounded-full bg-brand ring-4 ring-cream"
          />
          <p className="text-sm text-ink">{i.title}</p>
          {i.detail && (
            <p className="mt-0.5 whitespace-pre-wrap break-words text-sm text-muted">{i.detail}</p>
          )}
          <p className="mt-0.5 text-xs text-muted">{i.meta}</p>
        </li>
      ))}
    </ol>
  );
}

export function activityTitle(a: LeadActivityDto): React.ReactNode {
  if (a.action === "status_changed" && a.newStatus)
    return (
      <>
        Status{" "}
        {a.previousStatus ? (
          <>
            from <b className="font-medium">{STATUS_LABELS[a.previousStatus]}</b>{" "}
          </>
        ) : null}
        to <b className="font-medium">{STATUS_LABELS[a.newStatus]}</b>
      </>
    );
  return ACTIVITY_LABELS[a.action] ?? a.action;
}
