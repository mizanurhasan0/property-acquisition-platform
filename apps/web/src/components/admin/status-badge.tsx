import type { LeadStatus } from "@huurbaken/shared";
import { cn } from "@/lib/utils";
import { STATUS_LABELS, STATUS_TONES } from "./labels";

export function StatusBadge({ status, className }: { status: LeadStatus; className?: string }) {
  const t = STATUS_TONES[status];
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-medium",
        t.bg,
        t.text,
        className,
      )}
    >
      <span
        aria-hidden
        className={cn("size-1.5 rounded-full", status === "converted" ? "bg-brand-soft" : t.dot)}
      />
      {STATUS_LABELS[status]}
    </span>
  );
}
