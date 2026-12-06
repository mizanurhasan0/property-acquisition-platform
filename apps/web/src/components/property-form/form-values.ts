import {
  additionalStepSchema,
  consentsSchema,
  contactStepSchema,
  detailsStepSchema,
  locationStepSchema,
  ownershipStepSchema,
  propertyTypeStepSchema,
  rentalStepSchema,
  type ContactMethod,
  type OwnerType,
  type PropertyCondition,
  type PropertyType,
  type UploadedFileInput,
} from "@huurbaken/shared";
import type { ZodTypeAny } from "zod";

/** Flat form state. Numeric inputs are kept as strings (what the user typed). */
export interface LeadFormValues {
  type: PropertyType | "";
  street: string;
  houseNumber: string;
  postalCode: string;
  city: string;
  country: string;
  livingArea: string;
  unitCount: string;
  constructionYear: string;
  condition: PropertyCondition | "";
  description: string;
  isRented: "yes" | "no" | "";
  tenantCount: string;
  monthlyRent: string;
  agreementInformation: string;
  ownerType: OwnerType | "";
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  preferredContactMethod: ContactMethod | "";
  message: string;
  files: UploadedFileInput[];
  privacyAccepted: boolean;
  marketingAccepted: boolean;
  /** Honeypot. */
  website: string;
}

export type StringFieldName = {
  [K in keyof LeadFormValues]: LeadFormValues[K] extends string ? K : never;
}[keyof LeadFormValues];

export const TOTAL_STEPS = 8;

export const DEFAULT_VALUES: LeadFormValues = {
  type: "",
  street: "",
  houseNumber: "",
  postalCode: "",
  city: "",
  /** Not asked in the form: Huurbaken only buys properties in Germany (postcodes are 5-digit German ones). */
  country: "Deutschland",
  livingArea: "",
  unitCount: "",
  constructionYear: "",
  condition: "",
  description: "",
  isRented: "",
  tenantCount: "",
  monthlyRent: "",
  agreementInformation: "",
  ownerType: "",
  firstName: "",
  lastName: "",
  email: "",
  phone: "",
  preferredContactMethod: "either",
  message: "",
  files: [],
  privacyAccepted: false,
  marketingAccepted: false,
  website: "",
};

export const STEP_FIELDS: Record<number, (keyof LeadFormValues)[]> = {
  1: ["type"],
  2: ["street", "houseNumber", "postalCode", "city", "country"],
  3: ["livingArea", "unitCount", "constructionYear", "condition", "description"],
  4: ["isRented", "tenantCount", "monthlyRent", "agreementInformation"],
  5: ["ownerType"],
  6: ["firstName", "lastName", "email", "phone", "preferredContactMethod"],
  7: ["message", "files"],
  8: ["privacyAccepted", "marketingAccepted"],
};

export const STEP_KEYS = [
  "type",
  "location",
  "details",
  "rental",
  "ownership",
  "contact",
  "additional",
  "review",
] as const;

export const STEP_SCHEMAS: Record<number, ZodTypeAny> = {
  1: propertyTypeStepSchema,
  2: locationStepSchema,
  3: detailsStepSchema,
  4: rentalStepSchema,
  5: ownershipStepSchema,
  6: contactStepSchema,
  7: additionalStepSchema,
  8: consentsSchema,
};

/** Parses what a (German/Dutch/English) user typed: "85,5", "1.250,00", "1 250". */
export function parseNumberInput(raw: string | undefined): number | undefined {
  if (raw === undefined) return undefined;
  let t = String(raw).trim().replace(/\s/g, "");
  if (!t) return undefined;
  if (t.includes(",")) t = t.replace(/\./g, "").replace(",", ".");
  else if (/^\d{1,3}(\.\d{3})+$/.test(t)) t = t.replace(/\./g, "");
  const n = Number(t);
  return Number.isFinite(n) ? n : Number.NaN;
}

/** Maps form state to the shape the shared step schemas expect. */
export function toSchemaInput(v: LeadFormValues) {
  const rented = v.isRented === "yes";
  return {
    type: v.type || undefined,
    street: v.street,
    houseNumber: v.houseNumber,
    postalCode: v.postalCode,
    city: v.city,
    country: v.country,
    livingArea: parseNumberInput(v.livingArea),
    unitCount: parseNumberInput(v.unitCount),
    constructionYear: parseNumberInput(v.constructionYear),
    condition: v.condition || undefined,
    description: v.description,
    isRented: v.isRented === "" ? undefined : rented,
    tenantCount: rented ? parseNumberInput(v.tenantCount) : undefined,
    monthlyRent: rented ? parseNumberInput(v.monthlyRent) : undefined,
    agreementInformation: rented ? v.agreementInformation : undefined,
    ownerType: v.ownerType || undefined,
    firstName: v.firstName,
    lastName: v.lastName,
    email: v.email,
    phone: v.phone,
    preferredContactMethod: v.preferredContactMethod || undefined,
    message: v.message,
    files: v.files,
    privacyAccepted: v.privacyAccepted,
    marketingAccepted: v.marketingAccepted,
  };
}
