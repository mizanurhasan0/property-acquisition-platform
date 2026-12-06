import type { Request, RequestHandler } from "express";
import mongoose from "mongoose";
import { CSRF_HEADER, SESSION_COOKIE, type AdminRole } from "@huurbaken/shared";
import { AdminModel } from "../modules/auth/admin.model";
import { csrfTokenFor, safeEqual, verifySession } from "../modules/auth/tokens";
import { AppError } from "../utils/app-error";

const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);

/** Resolves the session cookie to an active admin with a matching sessionVersion, or null. */
export async function resolveSession(req: Request): Promise<NonNullable<Request["admin"]> | null> {
  const token = (req.cookies as Record<string, string> | undefined)?.[SESSION_COOKIE];
  if (!token) return null;
  const claims = verifySession(token);
  if (!claims || !mongoose.isValidObjectId(claims.sub)) return null;
  const admin = await AdminModel.findById(claims.sub).lean();
  if (!admin || !admin.isActive || admin.sessionVersion !== claims.sv) return null;
  return {
    id: String(admin._id),
    name: admin.name,
    email: admin.email,
    role: admin.role,
    sessionVersion: admin.sessionVersion,
  };
}

export function checkCsrf(req: Request): void {
  if (!req.admin) throw AppError.unauthorized();
  const sent = req.header(CSRF_HEADER);
  const expected = csrfTokenFor(req.admin.id, req.admin.sessionVersion);
  if (!sent || !safeEqual(sent, expected))
    throw AppError.forbidden("CSRF_INVALID", "Missing or invalid CSRF token");
}

/** Requires a valid admin session; enforces the CSRF header on every non-GET request. */
export const requireAdmin: RequestHandler = (req, _res, next) => {
  resolveSession(req)
    .then((admin) => {
      if (!admin) throw AppError.unauthorized();
      req.admin = admin;
      if (!SAFE_METHODS.has(req.method)) checkCsrf(req);
      next();
    })
    .catch(next);
};

/** Role guard; use after requireAdmin. */
export const requireRole =
  (...roles: AdminRole[]): RequestHandler =>
  (req, _res, next) => {
    if (!req.admin) return next(AppError.unauthorized());
    if (!roles.includes(req.admin.role))
      return next(AppError.forbidden("INSUFFICIENT_ROLE", "Insufficient permissions"));
    next();
  };
