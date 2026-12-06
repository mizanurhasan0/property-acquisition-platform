import type { Request, Response } from "express";
import { created } from "../../utils/respond";
import * as service from "./upload.service";

export async function upload(req: Request, res: Response): Promise<void> {
  const kind = (req.body as { kind?: unknown } | undefined)?.kind;
  created(res, await service.storeUpload(kind, req.file));
}
