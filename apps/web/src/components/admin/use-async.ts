/* eslint-disable react-hooks/set-state-in-effect, react-hooks/refs -- intentional client-side data/hydration patterns */
"use client";
import * as React from "react";
import { ApiError } from "@/lib/api/client";

export type AsyncState<T> =
  | { status: "loading"; data: T | null }
  | { status: "success"; data: T }
  | { status: "error"; data: T | null; error: string };

export function errorMessage(
  e: unknown,
  fallback = "Something went wrong. Please try again.",
): string {
  if (e instanceof ApiError) {
    if (e.code === "NETWORK_ERROR") return "Could not reach the server. Check your connection.";
    if (e.status === 429) return "Too many requests. Please wait a moment and try again.";
    if (e.status === 403) return "You do not have permission to do that.";
    if (e.status === 404) return "Not found.";
    if (e.status >= 500) return "The server had a problem. Please try again shortly.";
    return e.message || fallback;
  }
  return fallback;
}

/** Runs `fn` on mount and whenever `deps` change; cancels stale results. Returns state plus reload + setData. */
export function useAsync<T>(
  fn: (signal: AbortSignal) => Promise<T>,
  deps: React.DependencyList,
  enabled = true,
) {
  const [state, setState] = React.useState<AsyncState<T>>({ status: "loading", data: null });
  const [tick, setTick] = React.useState(0);
  const fnRef = React.useRef(fn);
  fnRef.current = fn;
  React.useEffect(() => {
    if (!enabled) return;
    const ctrl = new AbortController();
    setState((s) => ({ status: "loading", data: s.data }));
    fnRef.current(ctrl.signal).then(
      (data) => {
        if (!ctrl.signal.aborted) setState({ status: "success", data });
      },
      (e: unknown) => {
        if (ctrl.signal.aborted || (e instanceof DOMException && e.name === "AbortError")) return;
        setState((s) => ({ status: "error", data: s.data, error: errorMessage(e) }));
      },
    );
    return () => ctrl.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, tick, enabled]);
  const reload = React.useCallback(() => setTick((t) => t + 1), []);
  const setData = React.useCallback((data: T) => setState({ status: "success", data }), []);
  return { state, reload, setData };
}
