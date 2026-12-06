"use client";
import { Check, CheckCheck, ChevronLeft, ChevronRight, MailOpen, Reply, X } from "lucide-react";
import * as D from "@radix-ui/react-dialog";
import type { ContactMessageDto, ContactMessageStatus } from "@huurbaken/shared";
import { Button } from "@/components/ui/button";
import { CopyButton } from "../ui/copy-button";
import { Spinner } from "../ui/spinner";
import { formatDateTime } from "../labels";
import { StatusPill } from "./status-pill";

interface MessageDrawerProps {
  open: ContactMessageDto | null;
  /** Position of `open` in the visible list, -1 when closed. */
  openIdx: number;
  count: number;
  pending: Record<string, boolean>;
  onClose: () => void;
  onSetStatus: (m: ContactMessageDto, next: ContactMessageStatus) => void;
  onStep: (delta: number) => void;
}

export function MessageDrawer({
  open,
  openIdx,
  count,
  pending,
  onClose,
  onSetStatus: setStatus,
  onStep: step,
}: MessageDrawerProps) {
  return (
    <D.Root
      open={!!open}
      onOpenChange={(o) => {
        if (!o) onClose();
      }}
    >
      <D.Portal>
        <D.Overlay className="fixed inset-0 z-50 bg-ink-deep/55 backdrop-blur-[2px]" />
        <D.Content
          aria-describedby="msg-desc"
          className="fixed inset-y-0 right-0 z-50 flex w-full max-w-xl flex-col overflow-y-auto border-l border-line bg-cream p-5 shadow-2xl sm:p-7"
        >
          {open && (
            <>
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <D.Title className="break-words font-heading text-2xl font-semibold leading-tight text-ink">
                    {open.subject}
                  </D.Title>
                  <p id="msg-desc" className="mt-1 text-xs text-muted">
                    Received {formatDateTime(open.createdAt)}
                  </p>
                </div>
                <D.Close
                  aria-label="Close message"
                  className="-mr-2 rounded-full p-2 text-muted hover:bg-sand"
                >
                  <X aria-hidden className="size-5" />
                </D.Close>
              </div>
              <div className="mt-4 flex flex-wrap items-center gap-2">
                <StatusPill status={open.status} />
              </div>
              <dl className="mt-5 divide-y divide-line/70 rounded-2xl border border-line bg-white/60 px-4 text-sm">
                <div className="flex items-center gap-2 py-2.5">
                  <dt className="w-16 text-xs uppercase tracking-[0.1em] text-muted">From</dt>
                  <dd className="min-w-0 flex-1 break-words">{open.name}</dd>
                </div>
                <div className="flex items-center gap-2 py-2.5">
                  <dt className="w-16 text-xs uppercase tracking-[0.1em] text-muted">Email</dt>
                  <dd className="min-w-0 flex-1 break-all">
                    <a href={`mailto:${open.email}`} className="text-brand underline">
                      {open.email}
                    </a>
                  </dd>
                  <CopyButton value={open.email} label="email address" />
                </div>
              </dl>
              <div className="mt-5 whitespace-pre-wrap break-words rounded-2xl border border-line bg-white/60 p-4 text-sm leading-relaxed text-ink">
                {open.message}
              </div>
              <DrawerActions
                message={open}
                pending={pending}
                canGoPrev={openIdx > 0}
                canGoNext={openIdx < count - 1}
                onSetStatus={setStatus}
                onStep={step}
              />
            </>
          )}
        </D.Content>
      </D.Portal>
    </D.Root>
  );
}

function DrawerActions({
  message,
  pending,
  canGoPrev,
  canGoNext,
  onSetStatus: setStatus,
  onStep: step,
}: {
  message: ContactMessageDto;
  pending: Record<string, boolean>;
  canGoPrev: boolean;
  canGoNext: boolean;
  onSetStatus: (m: ContactMessageDto, next: ContactMessageStatus) => void;
  onStep: (delta: number) => void;
}) {
  return (
    <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-line pt-4">
      <Button asChild size="sm">
        <a
          href={`mailto:${message.email}?subject=${encodeURIComponent(/^re:/i.test(message.subject) ? message.subject : `Re: ${message.subject}`)}`}
          onClick={() => {
            if (message.status !== "answered") void setStatus(message, "answered");
          }}
        >
          <Reply aria-hidden className="size-4" /> Reply by email
        </a>
      </Button>
      {message.status !== "answered" ? (
        <Button
          variant="secondary"
          size="sm"
          disabled={pending[message._id]}
          onClick={() => setStatus(message, "answered")}
        >
          {pending[message._id] ? <Spinner /> : <CheckCheck aria-hidden className="size-4" />} Mark
          answered
        </Button>
      ) : null}
      {message.status === "read" || message.status === "answered" ? (
        <Button
          variant="ghost"
          size="sm"
          disabled={pending[message._id]}
          onClick={() => setStatus(message, "new")}
        >
          <MailOpen aria-hidden className="size-4" /> Mark unread
        </Button>
      ) : (
        <Button
          variant="ghost"
          size="sm"
          disabled={pending[message._id]}
          onClick={() => setStatus(message, "read")}
        >
          <Check aria-hidden className="size-4" /> Mark read
        </Button>
      )}
      <span className="ml-auto flex gap-1">
        <button
          type="button"
          onClick={() => step(-1)}
          disabled={!canGoPrev}
          aria-label="Previous message"
          className="rounded-full border border-ink p-2 text-ink hover:bg-ink hover:text-cream disabled:opacity-40"
        >
          <ChevronLeft aria-hidden className="size-4" />
        </button>
        <button
          type="button"
          onClick={() => step(1)}
          disabled={!canGoNext}
          aria-label="Next message"
          className="rounded-full border border-ink p-2 text-ink hover:bg-ink hover:text-cream disabled:opacity-40"
        >
          <ChevronRight aria-hidden className="size-4" />
        </button>
      </span>
    </div>
  );
}
