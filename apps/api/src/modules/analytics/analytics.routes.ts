import { Router } from "express";
import { z } from "zod";
import { asyncHandler } from "../../middleware/async-handler";
import { requireAdmin } from "../../middleware/auth";
import { validate } from "../../middleware/validate";
import * as c from "./analytics.controller";

/** `months`: length of the zero-filled monthly series (1-24, default 12). */
const analyticsLeadsQuerySchema = z.object({
  months: z.coerce.number().int().min(1).max(24).default(12),
});
export type AnalyticsLeadsQuery = z.infer<typeof analyticsLeadsQuerySchema>;

export const analyticsRouter = Router();
analyticsRouter.use(requireAdmin);
analyticsRouter.get("/overview", asyncHandler(c.overview));
analyticsRouter.get("/leads", validate(analyticsLeadsQuerySchema, "query"), asyncHandler(c.leads));
