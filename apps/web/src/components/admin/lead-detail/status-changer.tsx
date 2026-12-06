"use client";
import * as React from "react";
import { LEAD_STATUSES, type LeadDto, type LeadStatus } from "@huurbaken/shared";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/input";
import { updateLeadStatus } from "@/lib/api/admin";
import { cn } from "@/lib/utils";
import { Panel } from "../panel";
import { Spinner } from "../ui/spinner";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "../ui/dialog";
import { useToast } from "../ui/toast";
import { errorMessage } from "../use-async";
import { STATUS_LABELS, STATUS_TONES } from "../labels";

export function StatusChanger({
  lead,
  onChanged,
}: {
  lead: LeadDto;
  onChanged: () => Promise<void>;
}) {
  const toast = useToast();
  const [target, setTarget] = React.useState<LeadStatus | null>(null);
  const [note, setNote] = React.useState("");
  const [busy, setBusy] = React.useState(false);
  const inflight = React.useRef(false);
  const [error, setError] = React.useState<string | null>(null);

  async function submit() {
    if (!target || busy || inflight.current) return;
    inflight.current = true;
    setBusy(true);
    setError(null);
    try {
      await updateLeadStatus(lead._id, { status: target, note: note.trim() || undefined });
      toast.success(`Status changed to "${STATUS_LABELS[target]}".`);
      setTarget(null);
      setNote("");
      await onChanged();
    } catch (e) {
      const m = errorMessage(e, "Could not update the status.");
      setError(m);
      toast.error(m);
    } finally {
      inflight.current = false;
      setBusy(false);
    }
  }

  return (
    <Panel id="status" title="Status" description="Pick a stage to move this lead">
      <div role="group" aria-label="Set status" className="flex flex-wrap gap-2">
        {LEAD_STATUSES.map((s) => {
          const current = s === lead.status;
          return (
            <button
              key={s}
              type="button"
              aria-pressed={current}
              disabled={current}
              onClick={() => {
                setTarget(s);
                setNote("");
                setError(null);
              }}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors",
                current
                  ? "border-ink bg-ink text-cream"
                  : "border-line bg-white/60 text-ink hover:border-brand hover:bg-brand-soft/50",
              )}
            >
              <span aria-hidden className={cn("size-2 rounded-full", STATUS_TONES[s].dot)} />
              {STATUS_LABELS[s]}
            </button>
          );
        })}
      </div>
      <Dialog
        open={!!target}
        onOpenChange={(o) => {
          if (!busy && !o) setTarget(null);
        }}
      >
        <DialogContent>
          <DialogTitle>Change status</DialogTitle>
          <DialogDescription className="mt-2 text-sm text-muted">
            Move <strong className="text-ink">{lead.leadNumber}</strong> from{" "}
            {STATUS_LABELS[lead.status]} to{" "}
            <strong className="text-ink">{target && STATUS_LABELS[target]}</strong>?
          </DialogDescription>
          <form
            method="post"
            onSubmit={(e) => {
              e.preventDefault();
              void submit();
            }}
          >
            <label htmlFor="status-note" className="mb-1 mt-4 block text-xs font-medium text-muted">
              Note (optional)
            </label>
            <Textarea
              id="status-note"
              value={note}
              maxLength={2000}
              onChange={(e) => setNote(e.target.value)}
              className="min-h-20 text-sm"
              placeholder="Reason or context for this change"
            />
            {error && (
              <p role="alert" className="mt-3 text-sm text-danger">
                {error}
              </p>
            )}
            <div className="mt-5 flex justify-end gap-2">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setTarget(null)}
                disabled={busy}
              >
                Cancel
              </Button>
              <Button type="submit" size="sm" disabled={busy}>
                {busy ? (
                  <>
                    <Spinner /> Saving…
                  </>
                ) : (
                  "Confirm"
                )}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </Panel>
  );
}
