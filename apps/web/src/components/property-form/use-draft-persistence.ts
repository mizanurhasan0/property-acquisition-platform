"use client";

import { useCallback, useEffect, type MutableRefObject } from "react";
import type { UseFormReturn } from "react-hook-form";
import { NON_PERSISTED } from "./draft";
import { writeDraft } from "./draft-storage";
import type { LeadFormValues } from "./form-values";

/** Persists the draft (debounced) on every change and on step change. Uploads, descriptors and consents are never written. */
export function useDraftPersistence({
  form,
  stepRef,
  step,
  ready,
  hydratedRef,
  doneRef,
}: {
  form: UseFormReturn<LeadFormValues>;
  stepRef: MutableRefObject<number>;
  step: number;
  ready: boolean;
  hydratedRef: MutableRefObject<boolean>;
  doneRef: MutableRefObject<boolean>;
}) {
  const saveDraft = useCallback(() => {
    if (!hydratedRef.current || doneRef.current) return;
    const all = form.getValues();
    const values: Record<string, unknown> = {};
    (Object.keys(all) as (keyof LeadFormValues)[]).forEach((k) => {
      if (!NON_PERSISTED.has(k)) values[k] = all[k];
    });
    writeDraft(stepRef.current, values);
  }, [form, stepRef, hydratedRef, doneRef]);

  useEffect(() => {
    let t: ReturnType<typeof setTimeout> | undefined;
    const unsubscribe = form.subscribe({
      formState: { values: true },
      callback: () => {
        clearTimeout(t);
        t = setTimeout(saveDraft, 300);
      },
    });
    return () => {
      clearTimeout(t);
      unsubscribe();
    };
  }, [form, saveDraft]);

  useEffect(() => {
    if (ready) saveDraft();
  }, [step, ready, saveDraft]);
}
