"use client";
import { Mail } from "lucide-react";
import { CONTACT_MESSAGE_STATUSES, type ContactMessageStatus } from "@huurbaken/shared";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { Panel } from "../panel";
import { EmptyState } from "../empty-state";
import { ErrorState } from "../error-state";
import { Skeleton } from "../ui/skeleton";
import { PageNav, RowsPerPage } from "../pagination";
import { CONTACT_STATUS_LABELS, formatNumber } from "../labels";
import { MessageDrawer } from "./message-drawer";
import { MessageList } from "./message-list";
import { LIMITS, useMessagesList } from "./use-messages-list";
import { useMessageActions } from "./use-message-actions";

export function MessagesView() {
  const { status, limit, setParams, state, reload, meta } = useMessagesList();
  const { items, open, openIdx, pending, unreadCount, setStatus, openMessage, step, closeMessage } =
    useMessageActions(state.data?.items);
  const loading = state.status === "loading";

  return (
    <div className="space-y-4">
      <Panel bodyClassName="p-4 sm:p-5">
        <div className="flex flex-wrap items-end gap-3">
          <div
            role="group"
            aria-label="Filter by status"
            className="inline-flex flex-wrap gap-1 rounded-full border border-line bg-cream p-0.5"
          >
            {([undefined, ...CONTACT_MESSAGE_STATUSES] as (ContactMessageStatus | undefined)[]).map(
              (s) => (
                <button
                  key={s ?? "all"}
                  type="button"
                  aria-pressed={status === s}
                  onClick={() => setParams({ status: s })}
                  className={cn(
                    "rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors",
                    status === s ? "bg-ink text-cream" : "text-muted hover:text-ink",
                  )}
                >
                  {s ? CONTACT_STATUS_LABELS[s] : "All"}
                  {s === "new" && unreadCount ? (
                    <span className="ml-1.5 rounded-full bg-brand px-1.5 py-0.5 text-[10px] text-white">
                      {unreadCount}
                    </span>
                  ) : null}
                </button>
              ),
            )}
          </div>
          {meta && (
            <p className="ml-auto text-sm text-muted" aria-live="polite">
              {formatNumber(meta.total)} message{meta.total === 1 ? "" : "s"}
            </p>
          )}
        </div>
      </Panel>

      <Panel bodyClassName="p-0 sm:p-0" className="overflow-hidden">
        <div aria-live="polite" aria-busy={loading}>
          {state.status === "error" && !state.data ? (
            <ErrorState message={state.error} onRetry={reload} title="Could not load messages" />
          ) : !state.data ? (
            <div role="status" aria-label="Loading messages" className="divide-y divide-line">
              {[0, 1, 2, 3, 4].map((i) => (
                <div key={i} className="space-y-2 p-5">
                  <Skeleton className="h-4 w-48" />
                  <Skeleton className="h-4 w-full max-w-md" />
                </div>
              ))}
            </div>
          ) : items.length === 0 ? (
            <EmptyState
              icon={<Mail className="size-5" />}
              title={
                status
                  ? `No ${CONTACT_STATUS_LABELS[status].toLowerCase()} messages`
                  : "No messages yet"
              }
              description={
                status
                  ? "Try another filter."
                  : "Messages sent through the website contact form will appear here."
              }
              action={
                status ? (
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => setParams({ status: undefined })}
                  >
                    Show all
                  </Button>
                ) : undefined
              }
            />
          ) : (
            <MessageList items={items} loading={loading} onOpen={openMessage} />
          )}
        </div>
        {meta && meta.total > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line px-4 py-3 text-sm">
            <RowsPerPage
              value={limit}
              options={LIMITS}
              onChange={(next) => setParams({ limit: next === "20" ? undefined : next })}
            />
            <PageNav
              meta={meta}
              onPage={(page) => setParams({ page: page > 1 ? String(page) : undefined })}
            />
          </div>
        )}
      </Panel>

      <MessageDrawer
        open={open}
        openIdx={openIdx}
        count={items.length}
        pending={pending}
        onClose={closeMessage}
        onSetStatus={setStatus}
        onStep={step}
      />
    </div>
  );
}
