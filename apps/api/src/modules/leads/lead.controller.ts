import type { Request, Response } from "express";
import type {
  AddLeadNoteInput,
  CreateLeadInput,
  ListLeadsQuery,
  UpdateLeadStatusInput,
} from "@huurbaken/shared";
import { IDEMPOTENCY_HEADER, createLeadSchema } from "@huurbaken/shared";
import { logger } from "../../config/logger";
import { AppError } from "../../utils/app-error";
import { created, ok } from "../../utils/respond";
import { streamLeadsCsv } from "./lead-export";
import { createLead } from "./lead-intake.service";
import * as service from "./lead.service";

const KEY_RE = /^[A-Za-z0-9_\-:.]{16,128}$/;

export async function create(req: Request, res: Response): Promise<void> {
  const key = req.header(IDEMPOTENCY_HEADER);
  if (!key)
    throw AppError.badRequest("IDEMPOTENCY_KEY_REQUIRED", "Idempotency-Key header is required");
  if (!KEY_RE.test(key))
    throw AppError.badRequest(
      "IDEMPOTENCY_KEY_INVALID",
      "Idempotency-Key must be 16-128 chars (uuid recommended)",
    );

  // Honeypot (checked before schema validation so bots get no validation feedback): pretend success, store nothing.
  const honeypot = (req.body as { website?: unknown } | undefined)?.website;
  if (typeof honeypot === "string" && honeypot.length > 0) {
    logger.warn({ ip: req.ip }, "honeypot triggered on POST /leads");
    created(res, {
      leadNumber: `HB-${new Date().getUTCFullYear()}-${String(Math.floor(Math.random() * 1e6)).padStart(6, "0")}`,
      createdAt: new Date().toISOString(),
    });
    return;
  }

  // Validation runs here (not in route middleware) so the honeypot check can come first.
  const parsed = createLeadSchema.safeParse(req.body ?? {});
  if (!parsed.success) throw parsed.error;

  const { result, replay } = await createLead(parsed.data as CreateLeadInput, key);
  if (replay) ok(res, result);
  else created(res, result);
}

export async function list(req: Request, res: Response): Promise<void> {
  const { items, meta } = await service.listLeads(req.validatedQuery as ListLeadsQuery);
  ok(res, items, meta);
}

export async function detail(req: Request, res: Response): Promise<void> {
  ok(res, await service.getLeadDetail(String(req.params.id)));
}

export async function updateStatus(req: Request, res: Response): Promise<void> {
  const a = req.admin!;
  ok(
    res,
    await service.updateStatus(String(req.params.id), req.body as UpdateLeadStatusInput, {
      id: a.id,
      name: a.name,
    }),
  );
}

export async function addNote(req: Request, res: Response): Promise<void> {
  const a = req.admin!;
  created(
    res,
    await service.addNote(String(req.params.id), req.body as AddLeadNoteInput, {
      id: a.id,
      name: a.name,
    }),
  );
}

export async function exportCsv(req: Request, res: Response): Promise<void> {
  const rows = await streamLeadsCsv(req.validatedQuery as ListLeadsQuery, res);
  logger.info(
    { audit: true, action: "lead.export", adminId: req.admin!.id, rows, requestId: req.id },
    "lead export",
  );
}

export async function remove(req: Request, res: Response): Promise<void> {
  const a = req.admin!;
  ok(
    res,
    await service.deleteLead(String(req.params.id), { id: a.id, name: a.name }, String(req.id)),
  );
}
