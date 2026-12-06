import { Router } from "express";
import { changePasswordSchema, loginSchema } from "@huurbaken/shared";
import { asyncHandler } from "../../middleware/async-handler";
import { requireAdmin } from "../../middleware/auth";
import { changePasswordLimiter, loginLimiter } from "../../middleware/rate-limit";
import { validate } from "../../middleware/validate";
import * as controller from "./auth.controller";

export const authRouter = Router();
authRouter.post("/login", loginLimiter, validate(loginSchema), asyncHandler(controller.login));
authRouter.post("/logout", asyncHandler(controller.logout));
authRouter.get("/me", requireAdmin, asyncHandler(controller.me));
authRouter.post(
  "/change-password",
  changePasswordLimiter,
  requireAdmin,
  validate(changePasswordSchema),
  asyncHandler(controller.changePassword),
);
