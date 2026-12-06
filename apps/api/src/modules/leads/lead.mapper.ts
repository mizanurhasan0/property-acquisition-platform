import type { LeadActivityDto, LeadDto, LeadListItemDto, LeadStatus } from "@huurbaken/shared";
import { iso } from "../../utils/dates";

/* eslint-disable @typescript-eslint/no-explicit-any */
// Mappers take lean() documents; explicit field picking guarantees nothing internal leaks
// (idempotencyKey, authorId, __v).

export function toLeadDto(l: any): LeadDto {
  const p = l.property;
  const r = l.rental;
  const o = l.owner;
  return {
    _id: String(l._id),
    leadNumber: l.leadNumber,
    status: l.status,
    source: l.source,
    property: {
      type: p.type,
      address: {
        street: p.address.street,
        houseNumber: p.address.houseNumber,
        postalCode: p.address.postalCode,
        city: p.address.city,
        country: p.address.country,
      },
      livingArea: p.livingArea,
      unitCount: p.unitCount,
      constructionYear: p.constructionYear,
      condition: p.condition,
      ...(p.description ? { description: p.description } : {}),
    },
    rental: {
      isRented: r.isRented,
      ...(r.tenantCount !== undefined && r.tenantCount !== null
        ? { tenantCount: r.tenantCount }
        : {}),
      ...(r.monthlyRent !== undefined && r.monthlyRent !== null
        ? { monthlyRent: r.monthlyRent }
        : {}),
      ...(r.agreementInformation ? { agreementInformation: r.agreementInformation } : {}),
    },
    owner: {
      type: o.type,
      firstName: o.firstName,
      lastName: o.lastName,
      email: o.email,
      phone: o.phone,
      preferredContactMethod: o.preferredContactMethod,
    },
    ...(l.message ? { message: l.message } : {}),
    files: (l.files ?? []).map((f: any) => ({
      url: f.url,
      publicId: f.publicId,
      kind: f.kind,
      originalName: f.originalName,
      mimeType: f.mimeType,
      size: f.size,
    })),
    notes: (l.notes ?? []).map((n: any) => ({
      _id: String(n._id),
      text: n.text,
      isFollowUp: Boolean(n.isFollowUp),
      authorName: n.authorName,
      createdAt: iso(n.createdAt),
    })),
    consents: {
      privacyAccepted: l.consents.privacyAccepted,
      marketingAccepted: Boolean(l.consents.marketingAccepted),
      acceptedAt: iso(l.consents.acceptedAt),
    },
    statusHistory: (l.statusHistory ?? []).map((s: any) => ({
      from: (s.from ?? null) as LeadStatus | null,
      to: s.to as LeadStatus,
      changedBy: s.changedBy,
      ...(s.note ? { note: s.note } : {}),
      at: iso(s.at),
    })),
    createdAt: iso(l.createdAt),
    updatedAt: iso(l.updatedAt),
  };
}

export function toLeadListItem(l: any): LeadListItemDto {
  return {
    _id: String(l._id),
    leadNumber: l.leadNumber,
    status: l.status,
    createdAt: iso(l.createdAt),
    propertyType: l.property.type,
    city: l.property.address.city,
    ownerName: `${l.owner.firstName} ${l.owner.lastName}`.trim(),
    ownerEmail: l.owner.email,
  };
}

export function toActivityDto(a: any): LeadActivityDto {
  return {
    _id: String(a._id),
    leadId: String(a.leadId),
    action: a.action,
    ...(a.previousStatus ? { previousStatus: a.previousStatus } : {}),
    ...(a.newStatus ? { newStatus: a.newStatus } : {}),
    ...(a.note ? { note: a.note } : {}),
    performedBy: a.performedBy,
    createdAt: iso(a.createdAt),
  };
}
