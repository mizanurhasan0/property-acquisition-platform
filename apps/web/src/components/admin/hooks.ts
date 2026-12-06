/* eslint-disable react-hooks/set-state-in-effect -- intentional client-side data/hydration patterns */
"use client";
import * as React from "react";

export function useDebounced<T>(value: T, ms: number): T {
  const [v, setV] = React.useState(value);
  React.useEffect(() => {
    const t = window.setTimeout(() => setV(value), ms);
    return () => window.clearTimeout(t);
  }, [value, ms]);
  return v;
}

export function usePrefersReducedMotion(): boolean {
  const [r, setR] = React.useState(false);
  React.useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setR(mq.matches);
    const on = () => setR(mq.matches);
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);
  return r;
}

/** Counts up from 0 to `target` once real data is available (`target` null = not loaded yet). Instant under reduced motion. */
export function useCountUp(target: number | null | undefined, duration = 900): number | null {
  const reduced = usePrefersReducedMotion();
  const [val, setVal] = React.useState<number | null>(null);
  React.useEffect(() => {
    if (target === null || target === undefined) {
      setVal(null);
      return;
    }
    if (reduced || target === 0) {
      setVal(target);
      return;
    }
    let raf = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      setVal(Math.round(target * (1 - Math.pow(1 - t, 3))));
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, reduced, duration]);
  return val;
}
