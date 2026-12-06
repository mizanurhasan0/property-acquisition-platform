"use client";

import { useFormContext } from "react-hook-form";
import type { LeadFormValues, StringFieldName } from "./form-values";
import { useFieldError } from "./use-field-error";

/** Form context plus the translated error and DOM id of one text-like field. */
export function useFormField(name: StringFieldName) {
  const ctx = useFormContext<LeadFormValues>();
  const error = useFieldError()(ctx.formState.errors[name] as { message?: string } | undefined);
  return { ...ctx, error, id: `f-${name}` };
}
