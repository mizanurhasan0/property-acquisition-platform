import type { Request, Response } from "express";
import {
  contactMessageSchema,
  type ContactMessageStatus,
  type ListContactQuery,
} from "@huurbaken/shared";
import { logger } from "../../config/logger";
import { created, ok } from "../../utils/respond";
import * as service from "./contact.service";

export async function create(req: Request, res: Response): Promise<void> {
  const honeypot = (req.body as { website?: unknown } | undefined)?.website;
  if (typeof honeypot === "string" && honeypot.length > 0) {
    logger.warn({ ip: req.ip }, "honeypot triggered on POST /contact");
    created(res, { received: true });
    return;
  }
  const parsed = contactMessageSchema.safeParse(req.body ?? {});
  if (!parsed.success) throw parsed.error;
  await service.createContactMessage(parsed.data);
  created(res, { received: true });
}

export async function list(req: Request, res: Response): Promise<void> {
  const { items, meta } = await service.listContactMessages(req.validatedQuery as ListContactQuery);
  ok(res, items, meta);
}

export async function unreadCount(_req: Request, res: Response): Promise<void> {
  ok(res, { count: await service.unreadCount() });
}

export async function detail(req: Request, res: Response): Promise<void> {
  ok(res, await service.getContactMessage(String(req.params.id)));
}

export async function updateStatus(req: Request, res: Response): Promise<void> {
  ok(
    res,
    await service.updateContactStatus(
      String(req.params.id),
      (req.body as { status: ContactMessageStatus }).status,
    ),
  );
}
