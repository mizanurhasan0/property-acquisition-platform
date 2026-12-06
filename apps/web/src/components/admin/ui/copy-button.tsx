"use client";
import * as React from "react";
import { Check, Copy } from "lucide-react";
import { useToast } from "./toast";

/** Copies `value` to the clipboard (with a textarea fallback for non-secure contexts). */
export function CopyButton({ value, label }: { value: string; label: string }) {
  const toast = useToast();
  const [done, setDone] = React.useState(false);
  React.useEffect(() => {
    if (!done) return;
    const t = window.setTimeout(() => setDone(false), 1800);
    return () => window.clearTimeout(t);
  }, [done]);
  async function copy() {
    try {
      if (navigator.clipboard && window.isSecureContext) await navigator.clipboard.writeText(value);
      else {
        const ta = document.createElement("textarea");
        ta.value = value;
        ta.setAttribute("readonly", "");
        ta.style.position = "fixed";
        ta.style.opacity = "0";
        document.body.appendChild(ta);
        ta.select();
        const ok = document.execCommand("copy");
        ta.remove();
        if (!ok) throw new Error("copy failed");
      }
      setDone(true);
    } catch {
      toast.error("Could not copy to the clipboard.");
    }
  }
  return (
    <button
      type="button"
      onClick={copy}
      aria-label={done ? `${label} copied` : `Copy ${label}`}
      title={`Copy ${label}`}
      className="inline-flex size-7 shrink-0 items-center justify-center rounded-full text-muted transition-colors hover:bg-sand hover:text-ink print:hidden"
    >
      {done ? (
        <Check aria-hidden className="size-3.5 text-success" />
      ) : (
        <Copy aria-hidden className="size-3.5" />
      )}
    </button>
  );
}
