"use client";

import { useEffect, useMemo } from "react";
import type { UseFormReturn } from "react-hook-form";
import type { LeadFormValues } from "./form-values";
import type { useUploads } from "./use-uploads";

/** Keeps the form's `files` in sync with finished uploads and guards against leaving mid-upload. */
export function useUploadSync(
  form: UseFormReturn<LeadFormValues>,
  uploads: ReturnType<typeof useUploads>,
  clearNotice: () => void,
) {
  const { pending, descriptors, items } = uploads;

  useEffect(() => {
    form.setValue("files", descriptors, { shouldDirty: true });
  }, [form, descriptors]);

  // Warn before leaving only while a file is still uploading (nothing else is lost: the draft is saved).
  useEffect(() => {
    if (!pending) return;
    const warn = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [pending]);

  // A changed upload state invalidates a shown notice.
  const uploadSignature = useMemo(() => items.map((i) => `${i.id}:${i.status}`).join("|"), [items]);
  useEffect(() => {
    clearNotice();
  }, [uploadSignature, clearNotice]);
}
