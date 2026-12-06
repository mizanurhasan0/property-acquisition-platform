"use client";
import * as React from "react";
import { useRouter } from "next/navigation";
import { Trash2 } from "lucide-react";
import type { LeadDto } from "@huurbaken/shared";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { deleteLead } from "@/lib/api/admin";
import { Panel } from "../panel";
import { Spinner } from "../ui/spinner";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "../ui/dialog";
import { useToast } from "../ui/toast";
import { clearLeadNav } from "../lead-nav";
import { errorMessage } from "../use-async";

export function DeleteLead({ lead }: { lead: LeadDto }) {
  const router = useRouter();
  const toast = useToast();
  const [open, setOpen] = React.useState(false);
  const [typed, setTyped] = React.useState("");
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const inflight = React.useRef(false);
  const match = typed.trim() === lead.leadNumber;

  async function confirm(e: React.FormEvent) {
    e.preventDefault();
    if (!match || busy || inflight.current) return;
    inflight.current = true;
    setBusy(true);
    setError(null);
    try {
      await deleteLead(lead._id);
      clearLeadNav();
      toast.success(`${lead.leadNumber} was permanently deleted.`);
      router.replace("/admin/leads");
    } catch (err) {
      const m = errorMessage(err, "Could not delete the lead.");
      setError(m);
      toast.error(m);
      inflight.current = false;
      setBusy(false);
    }
  }

  return (
    <Panel
      id="danger"
      title="Delete lead"
      description="GDPR erasure request"
      className="border-danger/30 print:hidden"
    >
      <p className="text-sm text-muted">
        Permanently removes this lead, its notes and activity history. Uploaded files are no longer
        reachable from the admin. This cannot be undone.
      </p>
      <Button
        variant="danger"
        size="sm"
        className="mt-4"
        onClick={() => {
          setTyped("");
          setError(null);
          setOpen(true);
        }}
      >
        <Trash2 aria-hidden className="size-4" /> Delete permanently
      </Button>
      <Dialog
        open={open}
        onOpenChange={(o) => {
          if (!busy) setOpen(o);
        }}
      >
        <DialogContent>
          <DialogTitle>Delete {lead.leadNumber}?</DialogTitle>
          <DialogDescription className="mt-2 text-sm text-muted">
            This permanently erases the personal data of {lead.owner.firstName}{" "}
            {lead.owner.lastName}. It cannot be undone.
          </DialogDescription>
          <form method="post" onSubmit={confirm}>
            <label htmlFor="del-confirm" className="mb-1 mt-4 block text-sm text-ink">
              Type <strong className="font-mono">{lead.leadNumber}</strong> to confirm
            </label>
            <Input
              id="del-confirm"
              value={typed}
              onChange={(e) => setTyped(e.target.value)}
              autoComplete="off"
              autoCapitalize="characters"
              spellCheck={false}
              className="h-10 font-mono text-sm"
              aria-invalid={typed.length > 0 && !match}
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
                onClick={() => setOpen(false)}
                disabled={busy}
              >
                Cancel
              </Button>
              <Button type="submit" variant="danger" size="sm" disabled={!match || busy}>
                {busy ? (
                  <>
                    <Spinner /> Deleting…
                  </>
                ) : (
                  "Delete permanently"
                )}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </Panel>
  );
}
