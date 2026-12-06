import type { Request, Response } from "express";
import type { ChangePasswordInput } from "@huurbaken/shared";
import { SESSION_COOKIE } from "@huurbaken/shared";
import { env } from "../../config/env";
import { checkCsrf, resolveSession } from "../../middleware/auth";
import { logger } from "../../config/logger";
import { ok } from "../../utils/respond";
import * as service from "./auth.service";
import { sessionCookieOptions } from "./tokens";

export async function login(req: Request, res: Response): Promise<void> {
  const { email, password } = req.body as { email: string; password: string };
  const { session, token } = await service.login(email, password);
  res.cookie(SESSION_COOKIE, token, {
    ...sessionCookieOptions(),
    maxAge: Math.round(env.SESSION_TTL_HOURS * 3600 * 1000),
  });
  res.setHeader("Cache-Control", "no-store");
  ok(res, session);
}

export async function me(req: Request, res: Response): Promise<void> {
  res.setHeader("Cache-Control", "no-store");
  ok(res, await service.getSession(req.admin!.id));
}

/** Lenient: with no/stale session just clears the cookie; with a valid session CSRF is enforced. */
export async function logout(req: Request, res: Response): Promise<void> {
  const admin = await resolveSession(req);
  if (admin) {
    req.admin = admin;
    checkCsrf(req);
    await service.invalidateSessions(admin.id);
  }
  res.clearCookie(SESSION_COOKIE, sessionCookieOptions());
  ok(res, { loggedOut: true });
}

export async function changePassword(req: Request, res: Response): Promise<void> {
  const { currentPassword, newPassword } = req.body as ChangePasswordInput;
  const { token, csrfToken } = await service.changePassword(
    req.admin!.id,
    currentPassword,
    newPassword,
  );
  logger.info(
    { audit: true, action: "auth.change_password", adminId: req.admin!.id, requestId: req.id },
    "admin password changed",
  );
  res.cookie(SESSION_COOKIE, token, {
    ...sessionCookieOptions(),
    maxAge: Math.round(env.SESSION_TTL_HOURS * 3600 * 1000),
  });
  res.setHeader("Cache-Control", "no-store");
  ok(res, { changed: true, csrfToken });
}
