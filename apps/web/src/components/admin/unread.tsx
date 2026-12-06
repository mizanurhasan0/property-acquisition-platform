"use client";
import * as React from "react";
import { unreadContactCount } from "@/lib/api/admin";

interface Ctx {
  count: number | null;
  refresh: () => void;
}
const UnreadCtx = React.createContext<Ctx>({ count: null, refresh: () => {} });

/** Lightweight unread-message count (status=new) for the sidebar badge; refreshes every minute and on window focus. */
export function UnreadProvider({ children }: { children: React.ReactNode }) {
  const [count, setCount] = React.useState<number | null>(null);
  const ctrl = React.useRef<AbortController | null>(null);
  const refresh = React.useCallback(() => {
    ctrl.current?.abort();
    const c = new AbortController();
    ctrl.current = c;
    unreadContactCount(c.signal).then(
      (n) => {
        if (!c.signal.aborted) setCount(n);
      },
      () => {},
    );
  }, []);
  React.useEffect(() => {
    refresh();
    const iv = window.setInterval(() => {
      if (document.visibilityState === "visible") refresh();
    }, 60_000);
    const onFocus = () => refresh();
    window.addEventListener("focus", onFocus);
    return () => {
      window.clearInterval(iv);
      window.removeEventListener("focus", onFocus);
      ctrl.current?.abort();
    };
  }, [refresh]);
  const value = React.useMemo(() => ({ count, refresh }), [count, refresh]);
  return <UnreadCtx.Provider value={value}>{children}</UnreadCtx.Provider>;
}
export const useUnread = () => React.useContext(UnreadCtx);
