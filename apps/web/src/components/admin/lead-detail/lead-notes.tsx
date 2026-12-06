"use client";
import * as React from "react";
import { Flag, MessageSquarePlus } from "lucide-react";
import { addLeadNoteSchema, type LeadDto } from "@huurbaken/shared";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/input";
import { addLeadNote } from "@/lib/api/admin";
import { ApiError } from "@/lib/api/client";
import { Panel } from "../panel";
import { Spinner } from "../ui/spinner";
import { useToast } from "../ui/toast";
import { errorMessage } from "../use-async";
import { formatDateTime } from "../labels";

export function LeadNotes({ lead, onChanged }: { lead: LeadDto; onChanged: () => Promise<void> }) {
  const toast = useToast();
  const [text, setText] = React.useState("");
  const [isFollowUp, setFollowUp] = React.useState(false);
  const [busy, setBusy] = React.useState(false);
  const inflight = React.useRef(false);
  const [error, setError] = React.useState<string | null>(null);
  const notes = [...lead.notes].sort((a, b) => +new Date(b.createdAt) - +new Date(a.createdAt));

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (busy || inflight.current) return;
    const parsed = addLeadNoteSchema.safeParse({ text, isFollowUp });
    if (!parsed.success) {
      setError(text.trim() ? "Note is too long (max 2000 characters)." : "Write a note first.");
      return;
    }
    inflight.current = true;
    setBusy(true);
    setError(null);
    try {
      await addLeadNote(lead._id, parsed.data);
      setText("");
      setFollowUp(false);
      toast.success("Note added.");
      await onChanged();
    } catch (e) {
      const m =
        e instanceof ApiError && e.status === 400
          ? "The note was rejected. Check its length and try again."
          : errorMessage(e, "Could not add the note.");
      setError(m);
      toast.error(m);
    } finally {
      inflight.current = false;
      setBusy(false);
    }
  }

  return (
    <Panel id="notes" title="Internal notes" description="Only visible to the team">
      <form method="post" onSubmit={submit} className="space-y-3 print:hidden">
        <div>
          <label htmlFor="note-text" className="sr-only">
            New internal note
          </label>
          <Textarea
            id="note-text"
            value={text}
            maxLength={2000}
            onChange={(e) => setText(e.target.value)}
            className="min-h-24 text-sm"
            placeholder="Add an internal note…"
            aria-invalid={!!error}
          />
        </div>
        <label className="flex items-center gap-2 text-sm text-ink">
          <input
            type="checkbox"
            checked={isFollowUp}
            onChange={(e) => setFollowUp(e.target.checked)}
            className="size-4 accent-[#b8512f]"
          />
          Flag as follow-up
        </label>
        {error && (
          <p role="alert" className="text-sm text-danger">
            {error}
          </p>
        )}
        <Button type="submit" size="sm" disabled={busy || !text.trim()}>
          {busy ? (
            <>
              <Spinner /> Adding…
            </>
          ) : (
            <>
              <MessageSquarePlus aria-hidden className="size-4" /> Add note
            </>
          )}
        </Button>
      </form>
      <ul className="mt-5 space-y-3 print:mt-0">
        {notes.length === 0 && <li className="text-sm text-muted">No notes yet.</li>}
        {notes.map((n) => (
          <li key={n._id} className="rounded-xl border border-line bg-cream p-3">
            <p className="whitespace-pre-wrap break-words text-sm text-ink">{n.text}</p>
            <p className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted">
              <span>{n.authorName}</span>
              <span aria-hidden>·</span>
              <span>{formatDateTime(n.createdAt)}</span>
              {n.isFollowUp && (
                <span className="inline-flex items-center gap-1 rounded-full bg-brand-soft px-2 py-0.5 font-medium text-[#7d3419]">
                  <Flag aria-hidden className="size-3" /> Follow-up
                </span>
              )}
            </p>
          </li>
        ))}
      </ul>
    </Panel>
  );
}
