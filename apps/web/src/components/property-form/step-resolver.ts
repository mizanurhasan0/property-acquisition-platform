import type { FieldErrors, Resolver } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { STEP_SCHEMAS, toSchemaInput, type LeadFormValues } from "./form-values";

/**
 * Validates ONLY the given step with the shared step schema (the form uses one resolver for all steps).
 * Empty values report `validation.required` instead of the schema's type error.
 */
export async function resolveStep(
  step: number,
  ...[values, context, options]: Parameters<Resolver<LeadFormValues>>
): Promise<Awaited<ReturnType<Resolver<LeadFormValues>>>> {
  const res = await zodResolver(STEP_SCHEMAS[step])(
    toSchemaInput(values) as never,
    context as never,
    options as never,
  );
  const errors = res.errors as Record<string, { message?: string }>;
  if (!errors || Object.keys(errors).length === 0) return { values, errors: {} };
  const fixed: Record<string, unknown> = {};
  for (const [k, e] of Object.entries(errors)) {
    const raw = (values as unknown as Record<string, unknown>)[k];
    const empty = raw === "" || raw === undefined || raw === null;
    fixed[k] = empty && k !== "privacyAccepted" ? { ...e, message: "validation.required" } : e;
  }
  return { values: {}, errors: fixed as FieldErrors<LeadFormValues> };
}
