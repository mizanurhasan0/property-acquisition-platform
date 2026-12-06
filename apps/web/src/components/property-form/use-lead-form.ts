"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import type { Resolver } from "react-hook-form";
import type { CreateLeadResultDto, Locale } from "@huurbaken/shared";
import { ApiError } from "@/lib/api/client";
import { createLead } from "@/lib/api/public";
import { toSubmitPayload } from "./build-lead-payload";
import type { DeepLink } from "./deep-link";
import { fingerprint, firstInvalidStep } from "./draft";
import { clearStoredSubmission, keyFor } from "./draft-storage";
import { DEFAULT_VALUES, TOTAL_STEPS, type LeadFormValues } from "./form-values";
import { mapServerErrors } from "./server-errors";
import { resolveStep } from "./step-resolver";
import { useDraftPersistence } from "./use-draft-persistence";
import { useFormHydration } from "./use-form-hydration";
import { useStepNavigation } from "./use-step-navigation";
import { useUploadSync } from "./use-upload-sync";
import { useUploads } from "./use-uploads";

export type { StepDirection } from "./use-step-navigation";
export type SubmitErrorKind = "network" | "server" | "rateLimit" | "validation" | "invalid";
export type SubmitStatus = "idle" | "submitting" | "success";
export type UploadNotice = "pending" | "failed" | null;

const UPLOAD_STEP = 7;

export function useLeadForm(locale: Locale, deepLink: DeepLink) {
  const [status, setStatus] = useState<SubmitStatus>("idle");
  const [serverError, setServerError] = useState<SubmitErrorKind | null>(null);
  const [result, setResult] = useState<CreateLeadResultDto | null>(null);
  const [uploadNotice, setUploadNotice] = useState<UploadNotice>(null);
  /** Error summary at the top of the step; `summaryRequest` bumps whenever it should grab focus. */
  const [summaryOn, setSummaryOn] = useState(false);
  const [summaryRequest, setSummaryRequest] = useState(0);
  const submittingRef = useRef(false);
  const doneRef = useRef(false);

  const uploads = useUploads();
  const { pending, needsAttention, removeFailed, reset: resetUploads } = uploads;

  const resetStepUi = useCallback(() => {
    setUploadNotice(null);
    setSummaryOn(false);
    setServerError(null);
  }, []);
  const nav = useStepNavigation({ onStepChange: resetStepUi, doneRef });
  const { stepRef, editingFromReview, setEditingFromReview, applyStep, goTo } = nav;

  const resolver = useCallback<Resolver<LeadFormValues>>(
    (values, context, options) => resolveStep(stepRef.current, values, context, options),
    [stepRef],
  );
  const form = useForm<LeadFormValues>({
    defaultValues: DEFAULT_VALUES,
    resolver,
    mode: "onTouched",
    reValidateMode: "onChange",
  });

  const { ready, deepLinked, hydratedRef } = useFormHydration({
    form,
    deepLink,
    setInitialStep: nav.setInitialStep,
  });
  useDraftPersistence({ form, stepRef, step: nav.step, ready, hydratedRef, doneRef });
  useUploadSync(form, uploads, () => setUploadNotice(null));

  // A server-reported field error goes away as soon as the visitor edits that field (it would otherwise
  // stay until the next validation pass, even for a now-valid value).
  useEffect(
    () =>
      form.subscribe({
        formState: { values: true },
        callback: ({ name, type }) => {
          const errors = form.formState.errors as Record<string, { type?: string } | undefined>;
          if (name && type && errors[name]?.type === "server") form.clearErrors(name as never);
        },
      }),
    [form],
  );

  const requestSummary = () => {
    setSummaryOn(true);
    setSummaryRequest((n) => n + 1);
  };

  const goNext = async () => {
    const ok = await form.trigger(undefined, { shouldFocus: false });
    if (!ok) {
      // Re-validate the failed fields on every change from now on. Otherwise a corrected value only clears its
      // error on blur, which collapses the summary under the pointer and swallows the first click on "Next".
      for (const name of Object.keys(form.formState.errors) as (keyof LeadFormValues)[]) {
        form.setValue(name, form.getValues(name), { shouldTouch: true });
      }
      requestSummary();
      return false;
    }
    setSummaryOn(false);
    if (stepRef.current === UPLOAD_STEP) {
      if (pending) {
        setUploadNotice("pending");
        return false;
      }
      // First press only warns about failed uploads; pressing again continues without those files.
      if (needsAttention && uploadNotice !== "failed") {
        setUploadNotice("failed");
        return false;
      }
      removeFailed();
    }
    const to = editingFromReview ? TOTAL_STEPS : stepRef.current + 1;
    setEditingFromReview(false);
    applyStep(to, true);
    return true;
  };

  /** Puts API field errors on their fields and jumps to the first step that has one. Returns true if any mapped. */
  const applyServerErrors = (details: Record<string, string[]> | undefined): boolean => {
    const mapped = mapServerErrors(details);
    if (mapped.firstStep === null) return false;
    for (const { field, message } of mapped.fields)
      form.setError(field as never, { type: "server", message });
    // Rejected attachments are cleared so the visitor can add them again or continue without.
    if (mapped.fields.some((f) => f.field === "files")) resetUploads();
    if (mapped.firstStep !== stepRef.current) goTo(mapped.firstStep, true);
    requestSummary();
    return true;
  };

  const submit = async () => {
    if (submittingRef.current || doneRef.current) return; // duplicate-submission guard
    if (pending) return;
    submittingRef.current = true;
    try {
      setServerError(null);
      if (!(await form.trigger(undefined, { shouldFocus: true }))) return;
      const values = form.getValues();
      const bad = firstInvalidStep(values);
      if (bad) {
        goTo(bad, true);
        await form.trigger();
        requestSummary();
        return;
      }
      const parsed = toSubmitPayload(values, locale);
      if (!parsed.success) {
        setServerError("invalid");
        return;
      }
      setStatus("submitting");
      const key = keyFor(fingerprint(parsed.data));
      try {
        const res = await createLead(parsed.data, key);
        doneRef.current = true;
        clearStoredSubmission();
        setResult(res);
        setStatus("success");
        form.reset(DEFAULT_VALUES);
        resetUploads();
      } catch (e) {
        setStatus("idle");
        if (!(e instanceof ApiError)) setServerError("server");
        else if (e.status === 0) setServerError("network");
        else if (e.status === 429) setServerError("rateLimit");
        else if (e.status === 400 || e.status === 422) {
          if (!applyServerErrors(e.details)) setServerError("validation");
        } else setServerError("server");
      }
    } finally {
      submittingRef.current = false;
    }
  };

  return {
    form,
    step: nav.step,
    direction: nav.direction,
    ready,
    deepLinked,
    totalSteps: TOTAL_STEPS,
    editingFromReview,
    status,
    serverError,
    result,
    uploads,
    uploadNotice,
    summaryOn,
    summaryRequest,
    goTo,
    goNext,
    goPrev: nav.goPrev,
    submit,
  };
}
