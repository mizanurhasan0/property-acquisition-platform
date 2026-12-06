import {
  CONTACT_METHODS,
  OWNER_TYPES,
  PROPERTY_CONDITIONS,
  PROPERTY_TYPES,
} from "@huurbaken/shared";
import {
  DEFAULT_VALUES,
  STEP_SCHEMAS,
  TOTAL_STEPS,
  toSchemaInput,
  type LeadFormValues,
} from "./form-values";

export interface Draft {
  step: number;
  values: Partial<LeadFormValues>;
}

/** Never persisted or restored: uploaded-file descriptors, consents, honeypot. */
export const NON_PERSISTED: ReadonlySet<keyof LeadFormValues> = new Set([
  "files",
  "privacyAccepted",
  "marketingAccepted",
  "website",
]);

const MAX_LEN = 4000;
const ENUMS: Partial<Record<keyof LeadFormValues, readonly string[]>> = {
  type: PROPERTY_TYPES,
  condition: PROPERTY_CONDITIONS,
  ownerType: OWNER_TYPES,
  preferredContactMethod: CONTACT_METHODS,
  isRented: ["yes", "no"],
};

/**
 * Turns whatever is in storage into a safe draft. Unknown keys, wrong types and out-of-range enum
 * values are dropped, so a stale or tampered draft can never crash or pollute the form.
 */
export function sanitizeDraft(raw: unknown): Draft | null {
  if (!raw || typeof raw !== "object") return null;
  const d = raw as { step?: unknown; values?: unknown };
  if (!d.values || typeof d.values !== "object" || Array.isArray(d.values)) return null;
  const src = d.values as Record<string, unknown>;
  const values: Record<string, string> = {};
  for (const key of Object.keys(DEFAULT_VALUES) as (keyof LeadFormValues)[]) {
    if (NON_PERSISTED.has(key)) continue;
    const v = src[key];
    if (typeof v !== "string") continue;
    const allowed = ENUMS[key];
    if (allowed) {
      if (v === "" || allowed.includes(v)) values[key] = v;
      continue;
    }
    values[key] = v.slice(0, MAX_LEN);
  }
  if (Object.keys(values).length === 0) return null;
  const n = typeof d.step === "number" && Number.isFinite(d.step) ? Math.trunc(d.step) : 1;
  return { step: Math.min(Math.max(n, 1), TOTAL_STEPS), values: values as Partial<LeadFormValues> };
}

/** First step (1..7) whose schema does not accept the values, or null when all are fine. */
export function firstInvalidStep(values: LeadFormValues): number | null {
  const input = toSchemaInput(values);
  for (let s = 1; s < TOTAL_STEPS; s += 1) if (!STEP_SCHEMAS[s].safeParse(input).success) return s;
  return null;
}

/** A restored draft may not land beyond the first step that is still incomplete/invalid. */
export function clampStepToValid(values: LeadFormValues, step: number): number {
  const bad = firstInvalidStep(values);
  return bad !== null && bad < step ? bad : step;
}

/** Small stable hash of the payload, so a retry of the SAME submission can reuse its idempotency key. */
export function fingerprint(payload: unknown): string {
  const s = JSON.stringify(payload);
  let h = 5381;
  for (let i = 0; i < s.length; i += 1) h = ((h << 5) + h + s.charCodeAt(i)) | 0;
  return `${s.length}:${(h >>> 0).toString(36)}`;
}
