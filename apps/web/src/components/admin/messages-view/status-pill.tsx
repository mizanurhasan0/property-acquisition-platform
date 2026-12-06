import type { ContactMessageStatus } from "@huurbaken/shared";
import { cn } from "@/lib/utils";
import { CONTACT_STATUS_LABELS } from "../labels";

const TONE: Record<ContactMessageStatus, string> = {
  new: "bg-brand text-white",
  read: "bg-sand text-ink",
  answered: "bg-[#dfe8d8] text-[#33502f]",
};

export function StatusPill({ status }: { status: ContactMessageStatus }) {
  return (
    <span
      className={cn(
        "inline-flex whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-medium",
        TONE[status],
      )}
    >
      {CONTACT_STATUS_LABELS[status]}
    </span>
  );
}
