export const PROPERTY_TYPES = ["apartment", "house", "multi_family", "other"] as const;
export type PropertyType = (typeof PROPERTY_TYPES)[number];

export const PROPERTY_CONDITIONS = ["excellent", "good", "fair", "needs_renovation"] as const;
export type PropertyCondition = (typeof PROPERTY_CONDITIONS)[number];

export const OWNER_TYPES = ["individual", "multiple_owners", "company", "representative"] as const;
export type OwnerType = (typeof OWNER_TYPES)[number];

export const CONTACT_METHODS = ["email", "phone", "either"] as const;
export type ContactMethod = (typeof CONTACT_METHODS)[number];

export const LEAD_STATUSES = [
  "new",
  "under_review",
  "contacted",
  "qualified",
  "negotiation",
  "converted",
  "rejected",
  "closed",
] as const;
export type LeadStatus = (typeof LEAD_STATUSES)[number];

export const LEAD_SOURCES = ["website", "contact_form", "referral", "other"] as const;
export type LeadSource = (typeof LEAD_SOURCES)[number];

export const CONTACT_MESSAGE_STATUSES = ["new", "read", "answered"] as const;
export type ContactMessageStatus = (typeof CONTACT_MESSAGE_STATUSES)[number];

export const ADMIN_ROLES = ["admin", "agent"] as const;
export type AdminRole = (typeof ADMIN_ROLES)[number];

export const LEAD_ACTIVITY_ACTIONS = [
  "created",
  "status_changed",
  "note_added",
  "follow_up",
] as const;
export type LeadActivityAction = (typeof LEAD_ACTIVITY_ACTIONS)[number];

export const UPLOAD_KINDS = ["image", "document"] as const;
export type UploadKind = (typeof UPLOAD_KINDS)[number];

export const UPLOAD_LIMITS = {
  maxFileBytes: 10 * 1024 * 1024,
  maxImages: 10,
  maxDocuments: 5,
  imageMimeTypes: ["image/jpeg", "image/png", "image/webp"],
  imageExtensions: [".jpg", ".jpeg", ".png", ".webp"],
  documentMimeTypes: ["application/pdf"],
  documentExtensions: [".pdf"],
} as const;

export const LOCALES = ["nl", "en"] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = "nl";

export const IDEMPOTENCY_HEADER = "idempotency-key";
export const CSRF_HEADER = "x-csrf-token";
export const CSRF_COOKIE = "hb_csrf";
export const SESSION_COOKIE = "hb_session";
