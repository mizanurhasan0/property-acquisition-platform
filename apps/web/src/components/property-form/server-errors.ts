import { STEP_FIELDS, TOTAL_STEPS, type LeadFormValues } from "./form-values";

export const stepOfField = (field: string): number | null => {
  for (let s = 1; s <= TOTAL_STEPS; s += 1)
    if ((STEP_FIELDS[s] as string[]).includes(field)) return s;
  return null;
};

/** Maps API detail paths ("property.address.street", "owner.type") to flat form field names. */
export function serverPathToField(path: string): keyof LeadFormValues | null {
  const [root, second, third] = path.split(".");
  const known = (f?: string): keyof LeadFormValues | null =>
    f && stepOfField(f) ? (f as keyof LeadFormValues) : null;
  switch (root) {
    case "property":
      return second === "address" ? known(third) : second === "type" ? "type" : known(second);
    case "rental":
      return known(second);
    case "owner":
      return second === "type" ? "ownerType" : known(second);
    case "consents":
      return known(second);
    case "message":
    case "files":
      return root;
    default:
      return null;
  }
}

export interface MappedServerErrors {
  /** One entry per form field (first message wins), in the order the form shows them. */
  fields: { field: keyof LeadFormValues; message: string }[];
  /** Earliest step that contains an error, or null when nothing could be mapped to a field. */
  firstStep: number | null;
  /** True when some details could not be mapped to any field. */
  hasUnmapped: boolean;
}

export function mapServerErrors(details: Record<string, string[]> | undefined): MappedServerErrors {
  const byField = new Map<keyof LeadFormValues, string>();
  let hasUnmapped = false;
  for (const [path, msgs] of Object.entries(details ?? {})) {
    const field = serverPathToField(path);
    if (!field) {
      hasUnmapped = true;
      continue;
    }
    if (!byField.has(field)) byField.set(field, msgs?.[0] ?? "validation.invalid");
  }
  const fields: MappedServerErrors["fields"] = [];
  let firstStep: number | null = null;
  for (let s = 1; s <= TOTAL_STEPS; s += 1) {
    for (const f of STEP_FIELDS[s]) {
      const message = byField.get(f);
      if (message === undefined) continue;
      fields.push({ field: f, message });
      firstStep ??= s;
    }
  }
  return { fields, firstStep, hasUnmapped };
}
