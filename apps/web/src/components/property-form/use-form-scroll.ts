"use client";

import { useEffect, useRef, useState, type RefObject } from "react";
import type { SubmitErrorKind } from "./use-lead-form";

/**
 * Scroll / focus behaviour around the form: scroll to the top on step change (and tell the step to take
 * focus), bring the submit-failure banner into view, and reveal the form after a quick-start deep link.
 * Returns whether the visitor has navigated yet (the first step must not steal focus on load).
 */
export function useFormScroll({
  wrapRef,
  bannerRef,
  step,
  ready,
  deepLinked,
  serverError,
}: {
  wrapRef: RefObject<HTMLDivElement | null>;
  bannerRef: RefObject<HTMLDivElement | null>;
  step: number;
  ready: boolean;
  deepLinked: boolean;
  serverError: SubmitErrorKind | null;
}) {
  const [navigated, setNavigated] = useState(false);
  const first = useRef(true);
  useEffect(() => {
    if (!ready) return;
    if (first.current) {
      first.current = false;
      return;
    }
    setNavigated(true);
    wrapRef.current?.scrollIntoView({ block: "start" });
  }, [step, ready, wrapRef]);

  // A submit failure banner sits below the review; bring it into view so it is not missed on phones.
  useEffect(() => {
    if (serverError) bannerRef.current?.scrollIntoView({ block: "center" });
  }, [serverError, bannerRef]);

  // Arriving from a quick-start link: bring the form into view (the page header is tall on phones).
  useEffect(() => {
    if (ready && deepLinked) wrapRef.current?.scrollIntoView({ block: "start" });
  }, [ready, deepLinked, wrapRef]);

  return navigated;
}
