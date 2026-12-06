import { trusted, type FilterQuery } from "mongoose";
import type { ListLeadsQuery } from "@huurbaken/shared";
import { escapeRegex } from "../../utils/regex";
import type { LeadAttrs } from "./lead.model";

const SORT_FIELD: Record<ListLeadsQuery["sortBy"], string> = {
  createdAt: "createdAt",
  leadNumber: "leadNumber",
  status: "status",
  city: "property.address.city",
};

/** Shared by the list and the CSV export so both always apply identical filters. */
export function buildLeadFilter(q: ListLeadsQuery): FilterQuery<LeadAttrs> {
  const filter: FilterQuery<LeadAttrs> = {};
  if (q.status) filter.status = q.status;
  if (q.propertyType) filter["property.type"] = q.propertyType;
  if (q.city) filter["property.address.city"] = new RegExp(`^${escapeRegex(q.city)}$`, "i");
  if (q.from || q.to) {
    const range: { $gte?: Date; $lte?: Date } = {};
    if (q.from) range.$gte = q.from;
    if (q.to) {
      // A date-only "to" (midnight UTC) means "through the end of that day".
      const isDateOnly = q.to.getTime() % 86_400_000 === 0;
      range.$lte = isDateOnly ? new Date(q.to.getTime() + 86_400_000 - 1) : q.to;
    }
    filter.createdAt = trusted(range) as never; // server-built operators only; values are zod-parsed Dates
  }
  if (q.search) {
    const tokens = q.search.split(/\s+/).filter(Boolean).slice(0, 5);
    filter.$and = tokens.map((t) => {
      const rx = new RegExp(escapeRegex(t), "i");
      return {
        $or: [
          { leadNumber: rx },
          { "owner.email": rx },
          { "owner.firstName": rx },
          { "owner.lastName": rx },
        ],
      };
    });
  }
  return filter;
}

export const leadSort = (q: ListLeadsQuery): Record<string, 1 | -1> => {
  const dir = q.sortDir === "asc" ? 1 : -1;
  return { [SORT_FIELD[q.sortBy]]: dir, _id: dir };
};
