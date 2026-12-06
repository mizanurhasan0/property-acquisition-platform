import type {
  ContactMethod,
  LeadActivityAction,
  LeadSource,
  LeadStatus,
  OwnerType,
  PropertyCondition,
  PropertyType,
} from "@huurbaken/shared";

export const STATUS_LABELS: Record<LeadStatus, string> = {
  new: "New",
  under_review: "Under review",
  contacted: "Contacted",
  qualified: "Qualified",
  negotiation: "Negotiation",
  converted: "Converted",
  rejected: "Rejected",
  closed: "Closed",
};

/**
 * Pipeline stages are ordered, so they use one terracotta ramp (light to dark) plus two neutrals for the
 * terminal "rejected"/"closed" states. Every use also carries a text label, so colour is never the only cue.
 */
export const STATUS_TONES: Record<
  LeadStatus,
  { bg: string; text: string; dot: string; chart: string }
> = {
  new: { bg: "bg-[#fbe6d6]", text: "text-[#7d3419]", dot: "bg-[#e0a07a]", chart: "#e0a07a" },
  under_review: {
    bg: "bg-[#f9e0cc]",
    text: "text-[#7d3419]",
    dot: "bg-[#d4824f]",
    chart: "#d4824f",
  },
  contacted: { bg: "bg-[#f6d6bd]", text: "text-[#7d3419]", dot: "bg-[#c76a3c]", chart: "#c76a3c" },
  qualified: { bg: "bg-[#f3cbae]", text: "text-[#6e2c14]", dot: "bg-[#b8512f]", chart: "#b8512f" },
  negotiation: {
    bg: "bg-[#e9b99a]",
    text: "text-[#5e2410]",
    dot: "bg-[#94391f]",
    chart: "#94391f",
  },
  converted: { bg: "bg-ink", text: "text-cream", dot: "bg-brand-soft", chart: "#5c2415" },
  rejected: { bg: "bg-[#eadfd7]", text: "text-[#5a4538]", dot: "bg-[#8a7a70]", chart: "#8a7a70" },
  closed: { bg: "bg-[#efe6dd]", text: "text-[#5a4538]", dot: "bg-[#c4b5a8]", chart: "#c4b5a8" },
};

export const PROPERTY_TYPE_LABELS: Record<PropertyType, string> = {
  apartment: "Apartment",
  house: "House",
  multi_family: "Multi-family building",
  other: "Other",
};

export const CONDITION_LABELS: Record<PropertyCondition, string> = {
  excellent: "Excellent",
  good: "Good",
  fair: "Fair",
  needs_renovation: "Needs renovation",
};

export const OWNER_TYPE_LABELS: Record<OwnerType, string> = {
  individual: "Individual owner",
  multiple_owners: "Multiple owners",
  company: "Company",
  representative: "Representative",
};

export const CONTACT_METHOD_LABELS: Record<ContactMethod, string> = {
  email: "Email",
  phone: "Phone",
  either: "Email or phone",
};

export const SOURCE_LABELS: Record<LeadSource, string> = {
  website: "Website",
  contact_form: "Contact form",
  referral: "Referral",
  other: "Other",
};

export const ACTIVITY_LABELS: Record<LeadActivityAction, string> = {
  created: "Lead created",
  status_changed: "Status changed",
  note_added: "Note added",
  follow_up: "Follow-up flagged",
};

/** Label for an analytics bucket key given its dimension; falls back to a humanised key. */
function humanize(key: string): string {
  const s = key.replace(/_/g, " ");
  return s.charAt(0).toUpperCase() + s.slice(1);
}
export const propertyTypeLabel = (k: string) =>
  k in PROPERTY_TYPE_LABELS ? PROPERTY_TYPE_LABELS[k as PropertyType] : humanize(k);
export const sourceLabel = (k: string) =>
  k in SOURCE_LABELS ? SOURCE_LABELS[k as LeadSource] : humanize(k);

export const CONTACT_STATUS_LABELS = { new: "New", read: "Read", answered: "Answered" } as const;

const dateFmt = new Intl.DateTimeFormat("en-GB", {
  day: "2-digit",
  month: "short",
  year: "numeric",
});
const dateTimeFmt = new Intl.DateTimeFormat("en-GB", {
  day: "2-digit",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
});
export const formatDate = (iso?: string) =>
  iso && !Number.isNaN(Date.parse(iso)) ? dateFmt.format(new Date(iso)) : "—";
export const formatDateTime = (iso?: string) =>
  iso && !Number.isNaN(Date.parse(iso)) ? dateTimeFmt.format(new Date(iso)) : "—";
export const formatNumber = (n: number) =>
  new Intl.NumberFormat("en-GB", { maximumFractionDigits: 2 }).format(n);
export const formatEuro = (n: number) =>
  new Intl.NumberFormat("en-GB", {
    style: "currency",
    currency: "EUR",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(n);
export const formatBytes = (n: number) =>
  n >= 1048576 ? `${(n / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`;
export const formatPercent = (n: number) =>
  `${new Intl.NumberFormat("en-GB", { maximumFractionDigits: 1 }).format(n)}%`;

/** Relative time like "3 days ago" (falls back to a date for old items). */
export function timeAgo(iso?: string): string {
  if (!iso || Number.isNaN(Date.parse(iso))) return "—";
  const s = Math.round((Date.now() - Date.parse(iso)) / 1000);
  if (s < 60) return "just now";
  const m = Math.round(s / 60);
  if (m < 60) return `${m} min ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h} h ago`;
  const d = Math.round(h / 24);
  if (d < 14) return `${d} day${d === 1 ? "" : "s"} ago`;
  return formatDate(iso);
}
