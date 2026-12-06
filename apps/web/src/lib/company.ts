/**
 * SINGLE SOURCE of the company details shown on the legal notice and privacy policy.
 * The values below are fictional placeholders (the company is fictional). To go live, replace them here
 * and set `fictional: false` (this hides the "demonstration website" banner and the "(fictional demo company)"
 * suffix). Also review the wording in src/messages/{nl,en}/legal.json (retention periods, dispute statement).
 */
export const COMPANY = {
  fictional: true,
  name: "Huurbaken",
  street: "Musterstraße 1",
  postalCode: "10115",
  city: "Berlin",
  representative: "Max Mustermann",
  register: "Amtsgericht Berlin (Charlottenburg), HRB 000000",
  vat: "DE 000 000 000",
  email: "demo@huurbaken.example",
  phone: "+49 30 0000 0000",
  /** Month the legal texts were last reviewed (YYYY-MM); rendered per locale. */
  legalUpdated: "2026-12",
} as const;

export const companyAddress = `${COMPANY.street}, ${COMPANY.postalCode} ${COMPANY.city}`;

/** "December 2026" / "december 2026" for the given locale. */
export function legalUpdatedLabel(locale: string): string {
  const [y, m] = COMPANY.legalUpdated.split("-").map(Number);
  return new Intl.DateTimeFormat(locale, {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(Date.UTC(y!, m! - 1, 1)));
}
