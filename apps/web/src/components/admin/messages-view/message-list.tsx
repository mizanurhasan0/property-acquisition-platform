import type { ContactMessageDto } from "@huurbaken/shared";
import { cn } from "@/lib/utils";
import { formatDateTime, timeAgo } from "../labels";
import { StatusPill } from "./status-pill";

export function MessageList({
  items,
  loading,
  onOpen,
}: {
  items: ContactMessageDto[];
  loading: boolean;
  onOpen: (m: ContactMessageDto) => void;
}) {
  return (
    <ul className={cn("divide-y divide-line transition-opacity", loading && "opacity-60")}>
      {items.map((m) => (
        <li key={m._id}>
          <button
            type="button"
            onClick={() => onOpen(m)}
            className="flex w-full items-start gap-3 px-4 py-3.5 text-left transition-colors hover:bg-sand/60 sm:px-6"
          >
            <span
              aria-hidden
              className={cn(
                "mt-2 size-2 shrink-0 rounded-full",
                m.status === "new" ? "bg-brand" : "bg-transparent",
              )}
            />
            <span className="min-w-0 flex-1">
              <span className="flex flex-wrap items-baseline gap-x-2">
                <span
                  className={cn(
                    "truncate text-sm",
                    m.status === "new" ? "font-semibold text-ink" : "text-ink",
                  )}
                >
                  {m.name}
                </span>
                <span className="truncate text-xs text-muted">{m.email}</span>
              </span>
              <span
                className={cn(
                  "block truncate text-sm",
                  m.status === "new" ? "font-medium text-ink" : "text-ink/80",
                )}
              >
                {m.subject}
              </span>
              <span className="block truncate text-xs text-muted">{m.message}</span>
            </span>
            <span className="flex shrink-0 flex-col items-end gap-1.5">
              <span className="text-xs text-muted" title={formatDateTime(m.createdAt)}>
                {timeAgo(m.createdAt)}
              </span>
              <StatusPill status={m.status} />
            </span>
          </button>
        </li>
      ))}
    </ul>
  );
}
