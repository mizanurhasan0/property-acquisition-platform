import mongoose from "mongoose";
import type {
  ContactMessageDto,
  ContactMessageInput,
  ContactMessageStatus,
  ListContactQuery,
  PaginationMeta,
} from "@huurbaken/shared";
import { AppError } from "../../utils/app-error";
import { iso } from "../../utils/dates";
import { paginationMeta } from "../../utils/respond";
import { notifyContactMessage } from "../notifications/notification.service";
import { ContactMessageModel } from "./contact-message.model";

export async function createContactMessage(input: ContactMessageInput): Promise<void> {
  const doc = await ContactMessageModel.create({
    name: input.name,
    email: input.email.toLowerCase(),
    subject: input.subject,
    message: input.message,
    privacyAcceptedAt: new Date(),
  });
  notifyContactMessage({
    id: String(doc._id),
    name: doc.name,
    email: doc.email,
    subject: doc.subject,
    message: doc.message,
  });
}

/* eslint-disable @typescript-eslint/no-explicit-any */
// Explicit field picking: privacyAcceptedAt / __v / updatedAt never leave the API.
const toContactDto = (m: any): ContactMessageDto => ({
  _id: String(m._id),
  name: m.name,
  email: m.email,
  subject: m.subject,
  message: m.message,
  status: m.status as ContactMessageStatus,
  createdAt: iso(m.createdAt),
});

export async function listContactMessages(
  q: ListContactQuery,
): Promise<{ items: ContactMessageDto[]; meta: PaginationMeta }> {
  const filter = q.status ? { status: q.status } : {};
  const [items, total] = await Promise.all([
    ContactMessageModel.find(filter)
      .sort({ createdAt: -1, _id: -1 })
      .skip((q.page - 1) * q.limit)
      .limit(q.limit)
      .lean(),
    ContactMessageModel.countDocuments(filter),
  ]);
  return { items: items.map(toContactDto), meta: paginationMeta(q.page, q.limit, total) };
}

export const unreadCount = (): Promise<number> =>
  ContactMessageModel.countDocuments({ status: "new" });

function assertId(id: string): void {
  if (!mongoose.isValidObjectId(id)) throw AppError.notFound("Message not found");
}

export async function getContactMessage(id: string): Promise<ContactMessageDto> {
  assertId(id);
  const m = await ContactMessageModel.findById(id).lean();
  if (!m) throw AppError.notFound("Message not found");
  return toContactDto(m);
}

export async function updateContactStatus(
  id: string,
  status: ContactMessageStatus,
): Promise<ContactMessageDto> {
  assertId(id);
  const m = await ContactMessageModel.findByIdAndUpdate(
    id,
    { $set: { status } },
    { new: true },
  ).lean();
  if (!m) throw AppError.notFound("Message not found");
  return toContactDto(m);
}
