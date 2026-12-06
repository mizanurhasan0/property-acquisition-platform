"use client";
import * as React from "react";
import { Button } from "@/components/ui/button";
import { handleUnauthorized, logout, me } from "@/lib/api/admin";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "./ui/dialog";

export const IDLE_MINUTES = 30;
const IDLE_MS_DEFAULT = IDLE_MINUTES * 60_000;
const WARN_MS_DEFAULT = 2 * 60_000;

/** Dev-only override for manual testing: `localStorage.hb_idle_ms = '20000'` shortens the idle timeout. Ignored in production builds. */
function idleMs(): number {
  if (process.env.NODE_ENV === "production") return IDLE_MS_DEFAULT;
  const v = Number(window.localStorage.getItem("hb_idle_ms"));
  return Number.isFinite(v) && v >= 5000 ? v : IDLE_MS_DEFAULT;
}

/** Signs the user out after 30 minutes without interaction; warns 2 minutes before. Also re-checks the session when the tab regains focus. */
export function IdleGuard() {
  const last = React.useRef(0);
  const warnedRef = React.useRef(false);
  const [warn, setWarn] = React.useState(false);
  const [left, setLeft] = React.useState(0);

  React.useEffect(() => {
    const IDLE_MS = idleMs();
    const WARN_MS = Math.min(WARN_MS_DEFAULT, Math.floor(IDLE_MS / 2));
    last.current = Date.now();
    const bump = () => {
      if (!warnedRef.current) last.current = Date.now();
    };
    const evts = ["pointerdown", "keydown", "scroll", "touchstart"] as const;
    evts.forEach((e) => window.addEventListener(e, bump, { passive: true }));
    const iv = window.setInterval(() => {
      const idle = Date.now() - last.current;
      if (idle >= IDLE_MS) {
        window.clearInterval(iv);
        logout()
          .catch(() => {})
          .finally(() => handleUnauthorized("idle"));
      } else if (idle >= IDLE_MS - WARN_MS) {
        warnedRef.current = true;
        setWarn(true);
        setLeft(Math.ceil((IDLE_MS - idle) / 1000));
      }
    }, 1000);
    // A tab that slept past its session expiry: verify on return (401 redirects to login).
    const onVis = () => {
      if (document.visibilityState === "visible") me().catch(() => {});
    };
    document.addEventListener("visibilitychange", onVis);
    return () => {
      evts.forEach((e) => window.removeEventListener(e, bump));
      window.clearInterval(iv);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, []);

  function stay() {
    last.current = Date.now();
    warnedRef.current = false;
    setWarn(false);
    me().catch(() => {});
  }
  return (
    <Dialog
      open={warn}
      onOpenChange={(o) => {
        if (!o) stay();
      }}
    >
      <DialogContent>
        <DialogTitle>Still there?</DialogTitle>
        <DialogDescription className="mt-2 text-sm text-muted">
          For your security you will be signed out in {Math.floor(left / 60)}:
          {String(left % 60).padStart(2, "0")} because of inactivity.
        </DialogDescription>
        <div className="mt-5 flex justify-end">
          <Button size="sm" onClick={stay}>
            Stay signed in
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
