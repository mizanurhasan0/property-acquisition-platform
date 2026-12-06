import type { Request, Response } from "express";
import { ok } from "../../utils/respond";
import * as service from "./analytics.service";
import type { AnalyticsLeadsQuery } from "./analytics.routes";

export async function overview(_req: Request, res: Response): Promise<void> {
  ok(res, await service.overview());
}
export async function leads(req: Request, res: Response): Promise<void> {
  ok(res, await service.leads((req.validatedQuery as AnalyticsLeadsQuery).months));
}
