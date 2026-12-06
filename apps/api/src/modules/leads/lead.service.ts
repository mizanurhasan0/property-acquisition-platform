import mongoose from "mongoose";
import type {
  AddLeadNoteInput,
  LeadDetailDto,
  LeadListItemDto,
  LeadStatus,
  ListLeadsQuery,
  PaginationMeta,
  UpdateLeadStatusInput,
} from "@huurbaken/shared";
import { logger } from "../../config/logger";
import { AppError } from "../../utils/app-error";
import { paginationMeta } from "../../utils/respond";
import { deleteCloudinaryAssets } from "../uploads/upload.service";
import { LeadActivityModel } from "./lead-activity.model";
import { buildLeadFilter, leadSort } from "./lead-query";
import { toActivityDto, toLeadDto, toLeadListItem } from "./lead.mapper";
import { LeadModel } from "./lead.model";

export async function listLeads(
  q: ListLeadsQuery,
): Promise<{ items: LeadListItemDto[]; meta: PaginationMeta }> {
  const filter = buildLeadFilter(q);
  const [items, total] = await Promise.all([
    LeadModel.find(filter)
      .select(
        "leadNumber status createdAt property.type property.address.city owner.firstName owner.lastName owner.email",
      )
      .sort(leadSort(q))
      .collation({ locale: "de", strength: 2 }) // case/accent-insensitive text sorts (city, status)
      .skip((q.page - 1) * q.limit)
      .limit(q.limit)
      .lean(),
    LeadModel.countDocuments(filter),
  ]);
  return { items: items.map(toLeadListItem), meta: paginationMeta(q.page, q.limit, total) };
}

function assertId(id: string): void {
  if (!mongoose.isValidObjectId(id)) throw AppError.notFound("Lead not found");
}

export async function getLeadDetail(id: string): Promise<LeadDetailDto> {
  assertId(id);
  const lead = await LeadModel.findById(id).lean();
  if (!lead) throw AppError.notFound("Lead not found");
  const activities = await LeadActivityModel.find({ leadId: lead._id })
    .sort({ createdAt: -1, _id: -1 })
    .limit(500)
    .lean();
  return { lead: toLeadDto(lead), activities: activities.map(toActivityDto) };
}

interface Actor {
  id: string;
  name: string;
}

export async function updateStatus(
  id: string,
  input: UpdateLeadStatusInput,
  actor: Actor,
): Promise<LeadDetailDto> {
  assertId(id);
  const current = await LeadModel.findById(id).select("status").lean();
  if (!current) throw AppError.notFound("Lead not found");
  const previous = current.status as LeadStatus;
  if (previous === input.status) return getLeadDetail(id); // no-op

  const now = new Date();
  const note = input.note?.trim() || undefined;
  // Optimistic concurrency: only apply if the status is still what we read.
  const updated = await LeadModel.findOneAndUpdate(
    { _id: id, status: previous },
    {
      $set: { status: input.status },
      $push: {
        statusHistory: {
          from: previous,
          to: input.status,
          changedBy: actor.name,
          ...(note ? { note } : {}),
          at: now,
        },
      },
    },
    { new: true },
  ).select("_id");
  if (!updated)
    throw AppError.conflict("STATUS_CONFLICT", "Lead status changed concurrently, please reload");

  await LeadActivityModel.create({
    leadId: id,
    action: "status_changed",
    previousStatus: previous,
    newStatus: input.status,
    ...(note ? { note } : {}),
    performedBy: actor.name,
    performedById: actor.id,
  });
  return getLeadDetail(id);
}

export async function addNote(
  id: string,
  input: AddLeadNoteInput,
  actor: Actor,
): Promise<LeadDetailDto> {
  assertId(id);
  const updated = await LeadModel.findByIdAndUpdate(
    id,
    {
      $push: {
        notes: {
          text: input.text,
          isFollowUp: input.isFollowUp,
          authorName: actor.name,
          authorId: actor.id,
        },
      },
    },
    { new: true },
  ).select("_id");
  if (!updated) throw AppError.notFound("Lead not found");
  await LeadActivityModel.create({
    leadId: id,
    action: input.isFollowUp ? "follow_up" : "note_added",
    note: input.text,
    performedBy: actor.name,
    performedById: actor.id,
  });
  return getLeadDetail(id);
}

/**
 * Permanently deletes a lead and its activities, then best-effort removes its Cloudinary assets
 * (failures are logged, never surfaced). Writes a structured audit line WITHOUT personal data.
 */
export async function deleteLead(
  id: string,
  actor: Actor,
  requestId?: string,
): Promise<{ deleted: true }> {
  assertId(id);
  const lead = await LeadModel.findByIdAndDelete(id).select("leadNumber files").lean();
  if (!lead) throw AppError.notFound("Lead not found");
  await LeadActivityModel.deleteMany({ leadId: lead._id }).catch((err: unknown) =>
    logger.error({ err, leadId: id }, "failed to delete lead activities"),
  );
  const files = lead.files ?? [];
  logger.info(
    {
      audit: true,
      action: "lead.delete",
      adminId: actor.id,
      leadId: id,
      leadNumber: lead.leadNumber,
      fileCount: files.length,
      requestId,
    },
    "lead deleted",
  );
  await deleteCloudinaryAssets(files.map((f) => ({ publicId: f.publicId, kind: f.kind })));
  return { deleted: true };
}
