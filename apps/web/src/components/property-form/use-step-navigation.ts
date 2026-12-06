"use client";

import { useCallback, useEffect, useRef, useState, type MutableRefObject } from "react";
import { TOTAL_STEPS } from "./form-values";

export type StepDirection = "fwd" | "back";

/**
 * Current step plus browser-history integration: every step change can be pushed to history so
 * Back/Forward walk the steps instead of leaving the form. `onStepChange` resets per-step UI state.
 */
export function useStepNavigation({
  onStepChange,
  doneRef,
}: {
  onStepChange: () => void;
  doneRef: MutableRefObject<boolean>;
}) {
  const [step, setStepState] = useState(1);
  const stepRef = useRef(1);
  const [direction, setDirection] = useState<StepDirection>("fwd");
  const [editingFromReview, setEditingFromReview] = useState(false);

  /** Applies a step change in the UI; optionally records it in browser history. */
  const applyStep = useCallback(
    (n: number, push: boolean) => {
      const next = Math.min(Math.max(n, 1), TOTAL_STEPS);
      if (next === stepRef.current) return;
      setDirection(next > stepRef.current ? "fwd" : "back");
      stepRef.current = next;
      setStepState(next);
      onStepChange();
      if (push && typeof window !== "undefined") {
        try {
          window.history.pushState({ hbStep: next }, "");
        } catch {
          /* ignore */
        }
      }
    },
    [onStepChange],
  );

  /** Sets the initial step (after draft / deep link hydration) without touching history entries. */
  const setInitialStep = useCallback((n: number) => {
    stepRef.current = n;
    setStepState(n);
    try {
      window.history.replaceState({ ...(window.history.state ?? {}), hbStep: n }, "");
    } catch {
      /* ignore */
    }
  }, []);

  useEffect(() => {
    const onPop = (e: PopStateEvent) => {
      const s = (e.state as { hbStep?: unknown } | null)?.hbStep;
      if (typeof s !== "number" || doneRef.current) return;
      setEditingFromReview(false);
      applyStep(s, false);
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, [applyStep, doneRef]);

  const goTo = useCallback(
    (n: number, fromReview = false) => {
      setEditingFromReview(fromReview);
      applyStep(n, true);
    },
    [applyStep],
  );

  const goPrev = useCallback(() => {
    setEditingFromReview(false);
    applyStep(stepRef.current - 1, true);
  }, [applyStep]);

  return {
    step,
    stepRef,
    direction,
    editingFromReview,
    setEditingFromReview,
    applyStep,
    setInitialStep,
    goTo,
    goPrev,
  };
}
