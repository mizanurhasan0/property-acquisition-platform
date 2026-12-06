import {
  createLeadSchema,
  type CreateLeadFormValues,
  type CreateLeadInput,
  type Locale,
} from "@huurbaken/shared";
import { parseNumberInput, type LeadFormValues } from "./form-values";

const clean = (s: string) => s.trim();
const optional = (s: string) => (clean(s) ? clean(s) : undefined);

/** Pure mapping from flat form state to the nested createLeadSchema input shape. */
export function buildLeadPayload(v: LeadFormValues, locale: Locale): CreateLeadFormValues {
  const rented = v.isRented === "yes";
  return {
    property: {
      type: v.type as CreateLeadFormValues["property"]["type"],
      address: {
        street: clean(v.street),
        houseNumber: clean(v.houseNumber),
        postalCode: clean(v.postalCode),
        city: clean(v.city),
        country: clean(v.country),
      },
      livingArea: parseNumberInput(v.livingArea) as number,
      unitCount: parseNumberInput(v.unitCount) as number,
      constructionYear: parseNumberInput(v.constructionYear) as number,
      condition: v.condition as CreateLeadFormValues["property"]["condition"],
      description: optional(v.description),
    },
    rental: rented
      ? {
          isRented: true,
          tenantCount: parseNumberInput(v.tenantCount),
          monthlyRent: parseNumberInput(v.monthlyRent),
          agreementInformation: optional(v.agreementInformation),
        }
      : { isRented: false },
    owner: {
      type: v.ownerType as CreateLeadFormValues["owner"]["type"],
      firstName: clean(v.firstName),
      lastName: clean(v.lastName),
      email: clean(v.email),
      phone: clean(v.phone),
      preferredContactMethod:
        v.preferredContactMethod as CreateLeadFormValues["owner"]["preferredContactMethod"],
    },
    message: optional(v.message),
    files: v.files,
    consents: {
      privacyAccepted: v.privacyAccepted as true,
      marketingAccepted: v.marketingAccepted,
    },
    locale,
    website: v.website,
  };
}

/** Builds and validates the payload with the shared schema. */
export function parseLeadPayload(v: LeadFormValues, locale: Locale) {
  return createLeadSchema.safeParse(buildLeadPayload(v, locale)) as
    { success: true; data: CreateLeadInput } | { success: false; error: import("zod").ZodError };
}

/**
 * Payload for POST /leads. The honeypot is validated as empty by the shared schema, so it is validated
 * blank here and then passed through as typed: a bot that filled it gets the API's silent fake success
 * and nothing is stored, while real visitors (empty field) are unaffected.
 */
export function toSubmitPayload(v: LeadFormValues, locale: Locale) {
  const parsed = parseLeadPayload({ ...v, website: "" }, locale);
  if (!parsed.success) return parsed;
  return {
    success: true as const,
    data: v.website ? { ...parsed.data, website: v.website } : parsed.data,
  };
}
