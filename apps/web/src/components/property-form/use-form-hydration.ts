"use client";

import { useEffect, useRef, useState } from "react";
import type { UseFormReturn } from "react-hook-form";
import { readDraft } from "./draft-storage";
import { deepLinkStartStep, hasDeepLink, type DeepLink } from "./deep-link";
import { clampStepToValid } from "./draft";
import { DEFAULT_VALUES, type LeadFormValues } from "./form-values";

/** Hydrates once on the client: the saved draft first, then the deep link on top of it. */
export function useFormHydration({
  form,
  deepLink,
  setInitialStep,
}: {
  form: UseFormReturn<LeadFormValues>;
  deepLink: DeepLink;
  setInitialStep: (step: number) => void;
}) {
  const [ready, setReady] = useState(false);
  const [deepLinked, setDeepLinked] = useState(false);
  const hydratedRef = useRef(false);

  // Runs its body once: later runs (deepLink identity changes) hit the hydratedRef guard.
  /* eslint-disable react-hooks/set-state-in-effect -- one-time client hydration from sessionStorage/URL (unavailable during SSR) */
  useEffect(() => {
    if (hydratedRef.current) return;
    hydratedRef.current = true;
    const draft = readDraft();
    const link = deepLink;
    let values: LeadFormValues = { ...DEFAULT_VALUES, ...(draft?.values ?? {}) };
    let start = draft ? clampStepToValid(values, draft.step) : 1;
    if (hasDeepLink(link)) {
      values = {
        ...values,
        ...(link.type ? { type: link.type } : {}),
        ...(link.postalCode ? { postalCode: link.postalCode } : {}),
      };
      start = deepLinkStartStep(link);
      setDeepLinked(true);
      // Consume the params so a reload restores the draft instead of replaying the link.
      try {
        window.history.replaceState(window.history.state, "", window.location.pathname);
      } catch {
        /* ignore */
      }
    }
    if (draft || hasDeepLink(link)) form.reset(values);
    setInitialStep(start);
    setReady(true);
  }, [form, deepLink, setInitialStep]);
  /* eslint-enable react-hooks/set-state-in-effect */

  return { ready, deepLinked, hydratedRef };
}
