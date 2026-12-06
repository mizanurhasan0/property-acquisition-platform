import type { CreateLeadInput, CreateLeadResultDto } from "@huurbaken/shared";
import { env } from "../../config/env";
import { logger } from "../../config/logger";
import { AppError } from "../../utils/app-error";
import { notifyNewLead } from "../notifications/notification.service";
import { nextSequence } from "./counter.model";
import { LeadActivityModel } from "./lead-activity.model";
import { LeadModel } from "./lead.model";

const LEAD_NUMBER_PAD = 6;

async function generateLeadNumber(): Promise<string> {
  const year = new Date().getUTCFullYear();
  const seq = await nextSequence(`lead-${year}`);
  return `HB-${year}-${String(seq).padStart(LEAD_NUMBER_PAD, "0")}`;
}

/** Uploaded files must come from our own Cloudinary account (prevents arbitrary URLs in the admin UI). */
function assertTrustedFiles(files: CreateLeadInput["files"]): void {
  for (const f of files) {
    let ok = false;
    try {
      const u = new URL(f.url);
      ok =
        u.protocol === "https:" &&
        u.hostname === "res.cloudinary.com" &&
        f.publicId.startsWith("huurbaken/") &&
        (!env.CLOUDINARY_CLOUD_NAME || u.pathname.startsWith(`/${env.CLOUDINARY_CLOUD_NAME}/`));
    } catch {
      ok = false;
    }
    if (!ok)
      throw AppError.badRequest("VALIDATION_ERROR", "Validation failed", {
        files: ["validation.invalidFile"],
      });
  }
}

const dto = (leadNumber: string, createdAt: Date): CreateLeadResultDto => ({
  leadNumber,
  createdAt: createdAt.toISOString(),
});

const clean = (s?: string): string | undefined => (s && s.trim() ? s.trim() : undefined);

/** The persisted lead for a validated submission (blank optionals dropped, rental figures only when rented). */
function newLeadDocument(input: CreateLeadInput, leadNumber: string, idempotencyKey: string) {
  const now = new Date();
  const { property, rental, owner, consents } = input;
  return {
    leadNumber,
    status: "new" as const,
    source: "website" as const,
    property: { ...property, description: clean(property.description) },
    rental: {
      ...rental,
      agreementInformation: clean(rental.agreementInformation),
      ...(rental.isRented ? {} : { tenantCount: undefined, monthlyRent: undefined }),
    },
    owner,
    message: clean(input.message),
    files: input.files,
    consents: {
      privacyAccepted: true,
      marketingAccepted: consents.marketingAccepted,
      acceptedAt: now,
    },
    statusHistory: [{ from: null, to: "new" as const, changedBy: "system", at: now }],
    idempotencyKey,
    locale: input.locale,
  };
}

export async function createLead(
  input: CreateLeadInput,
  idempotencyKey: string,
): Promise<{ result: CreateLeadResultDto; replay: boolean }> {
  const existing = await LeadModel.findOne({ idempotencyKey })
    .select("leadNumber createdAt")
    .lean();
  if (existing) return { result: dto(existing.leadNumber, existing.createdAt), replay: true };

  assertTrustedFiles(input.files);

  const leadNumber = await generateLeadNumber();
  const { property, owner } = input;

  let lead;
  try {
    lead = await LeadModel.create(newLeadDocument(input, leadNumber, idempotencyKey));
  } catch (err) {
    // Concurrent request with the same key won the race: return its lead.
    if (
      (err as { code?: number }).code === 11000 &&
      String((err as { message?: string }).message).includes("idempotencyKey")
    ) {
      const winner = await LeadModel.findOne({ idempotencyKey })
        .select("leadNumber createdAt")
        .lean();
      if (winner) return { result: dto(winner.leadNumber, winner.createdAt), replay: true };
    }
    throw err;
  }

  try {
    await LeadActivityModel.create({
      leadId: lead._id,
      action: "created",
      newStatus: "new",
      performedBy: "system",
    });
  } catch (err) {
    logger.error({ err, leadId: String(lead._id) }, "failed to write created activity");
  }

  // Fire-and-forget AFTER save; failures are logged inside and never affect the response.
  notifyNewLead({
    id: String(lead._id),
    leadNumber: lead.leadNumber,
    propertyType: property.type,
    city: property.address.city,
    ownerFirstName: owner.firstName,
    ownerLastName: owner.lastName,
    ownerEmail: owner.email,
    locale: input.locale,
  });

  return { result: dto(lead.leadNumber, lead.createdAt), replay: false };
}
