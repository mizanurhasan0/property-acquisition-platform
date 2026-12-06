import type {
  AddLeadNoteInput,
  LeadDetailDto,
  LeadListItemDto,
  UpdateLeadStatusInput,
} from "@huurbaken/shared";
import { API_PATHS, listLeadsQuerySchema } from "@huurbaken/shared";
import { admin, adminList, rawAdmin, type Query } from "./core";

export const LEAD_FILTER_KEYS = ["search", "status", "propertyType", "city", "from", "to"] as const;
const DAY = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Turns the leads page URL state into API query params. Invalid values are dropped (never thrown on).
 * Day filters are interpreted in the admin's local time zone: from = 00:00:00.000, to = 23:59:59.999.
 */
export function leadsQueryFromParams(
  sp: URLSearchParams,
  opts: { paged?: boolean } = { paged: true },
): Query {
  const base: Record<string, string> = {};
  for (const k of [
    "page",
    "limit",
    "search",
    "status",
    "propertyType",
    "city",
    "sortBy",
    "sortDir",
  ]) {
    const v = sp.get(k);
    if (v) base[k] = v;
  }
  const r = listLeadsQuerySchema.safeParse(base);
  const p = r.success ? r.data : listLeadsQuerySchema.parse({});
  const q: Query = {
    sortBy: p.sortBy,
    sortDir: p.sortDir,
    search: p.search,
    status: p.status,
    propertyType: p.propertyType,
    city: p.city,
  };
  if (opts.paged !== false) {
    q.page = p.page;
    q.limit = p.limit;
  }
  const from = sp.get("from");
  const to = sp.get("to");
  if (from && DAY.test(from)) {
    const d = new Date(`${from}T00:00:00`);
    if (!Number.isNaN(d.getTime())) q.from = d.toISOString();
  }
  if (to && DAY.test(to)) {
    const d = new Date(`${to}T23:59:59.999`);
    if (!Number.isNaN(d.getTime())) q.to = d.toISOString();
  }
  return q;
}

export const listLeads = (query: Query, signal?: AbortSignal) =>
  adminList<LeadListItemDto>(API_PATHS.leads, query, signal);

export async function getLead(id: string, signal?: AbortSignal): Promise<LeadDetailDto> {
  const { data } = await admin<LeadDetailDto>(API_PATHS.lead(id), { signal });
  return data;
}

export async function updateLeadStatus(id: string, input: UpdateLeadStatusInput): Promise<void> {
  await admin<unknown>(API_PATHS.leadStatus(id), { method: "PATCH", body: input });
}

export async function addLeadNote(id: string, input: AddLeadNoteInput): Promise<void> {
  await admin<unknown>(API_PATHS.leadNotes(id), { method: "POST", body: input });
}

/** GDPR erasure: permanently deletes a lead (admin role only). Tolerates 200 with or without a JSON body. */
export async function deleteLead(id: string): Promise<void> {
  await rawAdmin(API_PATHS.lead(id), { method: "DELETE" });
}

/** Downloads the CSV for the given filters (no paging params). */
export async function exportLeadsCsv(
  query: Query,
  signal?: AbortSignal,
): Promise<{ blob: Blob; filename: string }> {
  const res = await rawAdmin(API_PATHS.leadsExport, { query, signal });
  const blob = await res.blob();
  const cd = res.headers.get("content-disposition") ?? "";
  const m = /filename\*?=(?:UTF-8'')?"?([^";]+)"?/i.exec(cd);
  const stamp = new Date().toISOString().slice(0, 10);
  return { blob, filename: m ? decodeURIComponent(m[1]) : `huurbaken-leads-${stamp}.csv` };
}
