import { z } from "zod";
import {
  CONTACT_METHODS,
  LEAD_STATUSES,
  OWNER_TYPES,
  PROPERTY_CONDITIONS,
  PROPERTY_TYPES,
} from "../constants";

/**
 * Error messages are i18n KEYS (e.g. "validation.required"), resolved by the web app via next-intl.
 * The API returns the same keys; clients translate them.
 */
const req = "validation.required";
const str = (max = 200) =>
  z.string({ required_error: req }).trim().min(1, req).max(max, "validation.tooLong");
const optStr = (max = 2000) =>
  z.string().trim().max(max, "validation.tooLong").optional().or(z.literal(""));

export const uploadedFileSchema = z.object({
  url: z.string().url(),
  publicId: z.string().min(1),
  kind: z.enum(["image", "document"]),
  originalName: z.string().max(255),
  mimeType: z.string().max(100),
  size: z.number().int().nonnegative(),
});
export type UploadedFileInput = z.infer<typeof uploadedFileSchema>;

// ---- Step schemas (used step-by-step in the web form and merged for the API) ----
export const propertyTypeStepSchema = z.object({
  type: z.enum(PROPERTY_TYPES, { errorMap: () => ({ message: req }) }),
});

export const locationStepSchema = z.object({
  street: str(120),
  houseNumber: str(20),
  postalCode: z
    .string()
    .trim()
    .regex(/^\d{5}$/, "validation.postalCode"),
  city: str(100),
  country: z.string().trim().min(2, req).max(80).default("Deutschland"),
});

const currentYear = new Date().getFullYear();
export const detailsStepSchema = z.object({
  livingArea: z.coerce
    .number({ invalid_type_error: "validation.number" })
    .positive("validation.positive")
    .max(100000, "validation.tooLarge"),
  unitCount: z.coerce
    .number({ invalid_type_error: "validation.number" })
    .int("validation.integer")
    .min(1, "validation.positive")
    .max(1000, "validation.tooLarge"),
  constructionYear: z.coerce
    .number({ invalid_type_error: "validation.number" })
    .int("validation.integer")
    .min(1500, "validation.year")
    .max(currentYear, "validation.year"),
  condition: z.enum(PROPERTY_CONDITIONS, { errorMap: () => ({ message: req }) }),
  description: optStr(2000),
});

export const rentalStepSchema = z
  .object({
    isRented: z.boolean({ required_error: req }),
    tenantCount: z.coerce.number().int("validation.integer").min(0).max(1000).optional(),
    monthlyRent: z.coerce
      .number()
      .min(0, "validation.positive")
      .max(10_000_000, "validation.tooLarge")
      .optional(),
    agreementInformation: optStr(2000),
  })
  .superRefine((v, ctx) => {
    if (v.isRented) {
      if (v.tenantCount === undefined || Number.isNaN(v.tenantCount) || v.tenantCount < 1)
        ctx.addIssue({ code: "custom", path: ["tenantCount"], message: req });
      if (v.monthlyRent === undefined || Number.isNaN(v.monthlyRent))
        ctx.addIssue({ code: "custom", path: ["monthlyRent"], message: req });
      else if (v.monthlyRent <= 0)
        ctx.addIssue({ code: "custom", path: ["monthlyRent"], message: "validation.positive" });
    }
  });

export const ownershipStepSchema = z.object({
  ownerType: z.enum(OWNER_TYPES, { errorMap: () => ({ message: req }) }),
});

export const contactStepSchema = z.object({
  firstName: str(80),
  lastName: str(80),
  email: z
    .string()
    .trim()
    .min(1, req)
    .email("validation.email")
    .max(254, "validation.tooLong")
    .transform((s) => s.toLowerCase()),
  phone: z
    .string()
    .trim()
    .min(1, req)
    .regex(/^[+()\d\s\-/]{6,25}$/, "validation.phone"),
  preferredContactMethod: z.enum(CONTACT_METHODS, { errorMap: () => ({ message: req }) }),
});

export const additionalStepSchema = z.object({
  message: optStr(3000),
  files: z.array(uploadedFileSchema).max(15).default([]),
});

export const consentsSchema = z.object({
  privacyAccepted: z.literal(true, { errorMap: () => ({ message: "validation.privacyRequired" }) }),
  marketingAccepted: z.boolean().default(false),
});

/** Full payload for POST /leads. */
export const createLeadSchema = z.object({
  property: z.object({
    type: propertyTypeStepSchema.shape.type,
    address: locationStepSchema,
    livingArea: detailsStepSchema.shape.livingArea,
    unitCount: detailsStepSchema.shape.unitCount,
    constructionYear: detailsStepSchema.shape.constructionYear,
    condition: detailsStepSchema.shape.condition,
    description: detailsStepSchema.shape.description,
  }),
  rental: rentalStepSchema,
  owner: contactStepSchema.extend({ type: ownershipStepSchema.shape.ownerType }),
  message: additionalStepSchema.shape.message,
  files: additionalStepSchema.shape.files,
  consents: consentsSchema,
  locale: z.enum(["nl", "en"]).default("nl"),
  /** Honeypot: must be empty. */
  website: z.string().max(0).optional(),
});
export type CreateLeadInput = z.infer<typeof createLeadSchema>;
export type CreateLeadFormValues = z.input<typeof createLeadSchema>;

// ---- Admin ----
export const updateLeadStatusSchema = z.object({
  status: z.enum(LEAD_STATUSES),
  note: z.string().trim().max(2000, "validation.tooLong").optional(),
});
export type UpdateLeadStatusInput = z.infer<typeof updateLeadStatusSchema>;

export const addLeadNoteSchema = z.object({
  text: z.string().trim().min(1, req).max(2000, "validation.tooLong"),
  isFollowUp: z.boolean().default(false),
});
export type AddLeadNoteInput = z.infer<typeof addLeadNoteSchema>;

export const listLeadsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  search: z.string().trim().max(100).optional(),
  status: z.enum(LEAD_STATUSES).optional(),
  propertyType: z.enum(PROPERTY_TYPES).optional(),
  city: z.string().trim().max(100).optional(),
  from: z.coerce.date().optional(),
  to: z.coerce.date().optional(),
  sortBy: z.enum(["createdAt", "leadNumber", "status", "city"]).default("createdAt"),
  sortDir: z.enum(["asc", "desc"]).default("desc"),
});
export type ListLeadsQuery = z.infer<typeof listLeadsQuerySchema>;
