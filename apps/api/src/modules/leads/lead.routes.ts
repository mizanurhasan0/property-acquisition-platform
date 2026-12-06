import { Router } from "express";
import { addLeadNoteSchema, listLeadsQuerySchema, updateLeadStatusSchema } from "@huurbaken/shared";
import { asyncHandler } from "../../middleware/async-handler";
import { requireAdmin, requireRole } from "../../middleware/auth";
import { exportLimiter, leadCreateLimiter } from "../../middleware/rate-limit";
import { validate } from "../../middleware/validate";
import * as c from "./lead.controller";

export const leadRouter = Router();
leadRouter.post("/", leadCreateLimiter, asyncHandler(c.create));
leadRouter.get("/", requireAdmin, validate(listLeadsQuerySchema, "query"), asyncHandler(c.list));
// Static route BEFORE '/:id'.
leadRouter.get(
  "/export",
  exportLimiter,
  requireAdmin,
  requireRole("admin"),
  validate(listLeadsQuerySchema, "query"),
  asyncHandler(c.exportCsv),
);
leadRouter.get("/:id", requireAdmin, asyncHandler(c.detail));
leadRouter.patch(
  "/:id/status",
  requireAdmin,
  validate(updateLeadStatusSchema),
  asyncHandler(c.updateStatus),
);
leadRouter.post("/:id/notes", requireAdmin, validate(addLeadNoteSchema), asyncHandler(c.addNote));
leadRouter.delete("/:id", requireAdmin, requireRole("admin"), asyncHandler(c.remove));
