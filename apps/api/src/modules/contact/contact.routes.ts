import { Router } from "express";
import { listContactQuerySchema, updateContactStatusSchema } from "@huurbaken/shared";
import { asyncHandler } from "../../middleware/async-handler";
import { requireAdmin } from "../../middleware/auth";
import { contactLimiter } from "../../middleware/rate-limit";
import { validate } from "../../middleware/validate";
import * as c from "./contact.controller";

export const contactRouter = Router();
contactRouter.post("/", contactLimiter, asyncHandler(c.create));
contactRouter.get(
  "/",
  requireAdmin,
  validate(listContactQuerySchema, "query"),
  asyncHandler(c.list),
);
// Static route before "/:id".
contactRouter.get("/unread-count", requireAdmin, asyncHandler(c.unreadCount));
contactRouter.get("/:id", requireAdmin, asyncHandler(c.detail));
contactRouter.patch(
  "/:id/status",
  requireAdmin,
  validate(updateContactStatusSchema),
  asyncHandler(c.updateStatus),
);
