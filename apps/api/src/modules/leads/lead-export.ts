import type { Response } from "express";
import type { ListLeadsQuery } from "@huurbaken/shared";
import { logger } from "../../config/logger";
import { LeadModel } from "./lead.model";
import { buildLeadFilter, leadSort } from "./lead-query";

const EXPORT_ROW_CAP = 10_000;

const EXPORT_COLUMNS = [
  "reference",
  "createdAt",
  "status",
  "property type",
  "street",
  "house no",
  "postal code",
  "city",
  "living area",
  "units",
  "construction year",
  "condition",
  "rented",
  "tenants",
  "monthly rent",
  "owner type",
  "name",
  "email",
  "phone",
  "preferred contact",
] as const;

/** Cells that spreadsheets would interpret as formulas (OWASP "CSV injection"). */
const FORMULA_START = /^[\s]*[=+\-@\t\r]/;
/** Plain international phone numbers: digits and separators only, so they cannot form a formula. */
const PLAIN_PHONE = /^\+[\d\s().\-/]+$/;

/** Escapes one CSV cell (RFC 4180) and neutralises formula injection by prefixing a single quote. */
export function csvCell(value: unknown, opts: { phone?: boolean } = {}): string {
  if (value === null || value === undefined) return "";
  let s: string;
  if (typeof value === "number") s = Number.isFinite(value) ? String(value) : "";
  else if (typeof value === "boolean") s = value ? "yes" : "no";
  else if (value instanceof Date) s = value.toISOString();
  else {
    s = String(value);
    if (FORMULA_START.test(s) && !(opts.phone && PLAIN_PHONE.test(s))) s = `'${s}`;
  }
  return /[",\r\n]/.test(s) || /^\s|\s$/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function leadToCsvRow(l: any): string {
  const p = l.property ?? {};
  const a = p.address ?? {};
  const r = l.rental ?? {};
  const o = l.owner ?? {};
  return [
    csvCell(l.leadNumber),
    csvCell(l.createdAt),
    csvCell(l.status),
    csvCell(p.type),
    csvCell(a.street),
    csvCell(a.houseNumber),
    csvCell(a.postalCode),
    csvCell(a.city),
    csvCell(p.livingArea),
    csvCell(p.unitCount),
    csvCell(p.constructionYear),
    csvCell(p.condition),
    csvCell(r.isRented),
    csvCell(r.tenantCount),
    csvCell(r.monthlyRent),
    csvCell(o.type),
    csvCell(`${o.firstName ?? ""} ${o.lastName ?? ""}`.trim()),
    csvCell(o.email),
    csvCell(o.phone, { phone: true }),
    csvCell(o.preferredContactMethod),
  ].join(",");
}

const exportFilename = (now = new Date()): string =>
  `huurbaken-leads-${now.toISOString().slice(0, 10)}.csv`;

/** Streams the filtered leads (max EXPORT_ROW_CAP) as UTF-8 CSV with BOM. */
export async function streamLeadsCsv(q: ListLeadsQuery, res: Response): Promise<number> {
  res.status(200);
  res.setHeader("Content-Type", "text/csv; charset=utf-8");
  res.setHeader("Content-Disposition", `attachment; filename="${exportFilename()}"`);
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.write(`﻿${EXPORT_COLUMNS.join(",")}\r\n`);

  let rows = 0;
  const cursor = LeadModel.find(buildLeadFilter(q))
    .sort(leadSort(q))
    .limit(EXPORT_ROW_CAP)
    .select("leadNumber status createdAt property rental owner")
    .lean()
    .cursor();
  try {
    for await (const lead of cursor) {
      rows++;
      if (!res.write(`${leadToCsvRow(lead)}\r\n`))
        await new Promise<void>((resolve) => res.once("drain", resolve));
    }
  } catch (err) {
    // Headers are already sent: all we can do is log and terminate the stream.
    logger.error({ err, rows }, "lead export failed mid-stream");
    res.destroy(err instanceof Error ? err : undefined);
    return rows;
  }
  res.end();
  return rows;
}
