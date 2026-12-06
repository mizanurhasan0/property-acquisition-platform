"use client";
import * as React from "react";
import { CheckCircle2, AlertCircle, X } from "lucide-react";
import { cn } from "@/lib/utils";

type Tone = "success" | "error";
interface ToastItem {
  id: number;
  tone: Tone;
  message: string;
}
const ToastCtx = React.createContext<((tone: Tone, message: string) => void) | null>(null);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = React.useState<ToastItem[]>([]);
  const idRef = React.useRef(0);
  const timers = React.useRef(new Map<number, number>());
  const dismiss = React.useCallback((id: number) => {
    const t = timers.current.get(id);
    if (t) window.clearTimeout(t);
    timers.current.delete(id);
    setItems((s) => s.filter((x) => x.id !== id));
  }, []);
  const push = React.useCallback(
    (tone: Tone, message: string) => {
      const id = ++idRef.current;
      setItems((s) => [...s.filter((x) => x.message !== message).slice(-3), { id, tone, message }]);
      timers.current.set(
        id,
        window.setTimeout(() => dismiss(id), tone === "error" ? 8000 : 4500),
      );
    },
    [dismiss],
  );
  React.useEffect(() => {
    const m = timers.current;
    return () => m.forEach((t) => window.clearTimeout(t));
  }, []);
  return (
    <ToastCtx.Provider value={push}>
      {children}
      <div
        aria-live="polite"
        role="status"
        className="pointer-events-none fixed inset-x-4 bottom-4 z-[80] flex flex-col items-end gap-2 sm:left-auto sm:w-96 print:hidden"
      >
        {items.map((t) => (
          <div
            key={t.id}
            role={t.tone === "error" ? "alert" : undefined}
            className={cn(
              "pointer-events-auto flex w-full animate-fade-up items-start gap-3 rounded-2xl border bg-white p-3.5 text-sm shadow-lg",
              t.tone === "success" ? "border-success/40" : "border-danger/40",
            )}
          >
            {t.tone === "success" ? (
              <CheckCircle2 aria-hidden className="mt-0.5 size-4 shrink-0 text-success" />
            ) : (
              <AlertCircle aria-hidden className="mt-0.5 size-4 shrink-0 text-danger" />
            )}
            <p className="flex-1 text-ink">{t.message}</p>
            <button
              type="button"
              onClick={() => dismiss(t.id)}
              aria-label="Dismiss notification"
              className="-m-1 rounded-full p-1.5 text-muted hover:bg-sand"
            >
              <X aria-hidden className="size-4" />
            </button>
          </div>
        ))}
      </div>
    </ToastCtx.Provider>
  );
}

export function useToast() {
  const push = React.useContext(ToastCtx);
  if (!push) throw new Error("useToast must be used inside ToastProvider");
  return React.useMemo(
    () => ({ success: (m: string) => push("success", m), error: (m: string) => push("error", m) }),
    [push],
  );
}
