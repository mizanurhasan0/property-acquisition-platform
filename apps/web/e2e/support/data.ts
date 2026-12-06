import crypto from "node:crypto";

/** Short random token: keeps data of parallel tests apart (cities, e-mails, subjects). */
export const uid = (): string => crypto.randomBytes(4).toString("hex");

export interface LeadInput {
  type: "apartment" | "house" | "multi_family" | "other";
  street: string;
  houseNumber: string;
  postalCode: string;
  city: string;
  livingArea: number;
  unitCount: number;
  constructionYear: number;
  condition: "excellent" | "good" | "fair" | "needs_renovation";
  description?: string;
  rented: boolean;
  tenantCount?: number;
  monthlyRent?: number;
  agreementInformation?: string;
  ownerType: "individual" | "multiple_owners" | "company" | "representative";
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  contactMethod: "email" | "phone" | "either";
  message?: string;
}

/** A valid lead; every call yields a unique city/e-mail so tests can find "their" lead among others. */
export function makeLead(overrides: Partial<LeadInput> = {}): LeadInput {
  const id = uid();
  return {
    type: "apartment",
    street: "Teststraße",
    houseNumber: "12a",
    postalCode: "10115",
    city: `Teststadt ${id}`,
    livingArea: 85.5,
    unitCount: 2,
    constructionYear: 1998,
    condition: "good",
    rented: false,
    ownerType: "individual",
    firstName: "Anna",
    lastName: `Tester-${id}`,
    email: `anna.${id}@example.test`,
    phone: "+49 30 1234567",
    contactMethod: "email",
    ...overrides,
  };
}

/** Maps LeadInput to the POST /leads body (same shape the web form submits). */
export function toApiPayload(l: LeadInput, locale: "nl" | "en" = "nl") {
  return {
    property: {
      type: l.type,
      address: {
        street: l.street,
        houseNumber: l.houseNumber,
        postalCode: l.postalCode,
        city: l.city,
        country: "Deutschland",
      },
      livingArea: l.livingArea,
      unitCount: l.unitCount,
      constructionYear: l.constructionYear,
      condition: l.condition,
      description: l.description,
    },
    rental: l.rented
      ? {
          isRented: true,
          tenantCount: l.tenantCount,
          monthlyRent: l.monthlyRent,
          agreementInformation: l.agreementInformation,
        }
      : { isRented: false },
    owner: {
      type: l.ownerType,
      firstName: l.firstName,
      lastName: l.lastName,
      email: l.email,
      phone: l.phone,
      preferredContactMethod: l.contactMethod,
    },
    message: l.message,
    files: [],
    consents: { privacyAccepted: true, marketingAccepted: false },
    locale,
  };
}

export const NL = {
  type: {
    apartment: "Appartement",
    house: "Woonhuis",
    multi_family: "Meergezinswoning",
    other: "Anders",
  },
  condition: {
    excellent: "Uitstekend",
    good: "Goed",
    fair: "Redelijk",
    needs_renovation: "Renovatie nodig",
  },
  owner: {
    individual: "Eén eigenaar",
    multiple_owners: "Meerdere eigenaren",
    company: "Bedrijf",
    representative: "Gemachtigde",
  },
  contact: { email: "E-mail", phone: "Telefoon", either: "Geen voorkeur" },
} as const;
