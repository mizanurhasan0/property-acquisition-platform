import rateLimit, { type Options } from "express-rate-limit";
import type { ApiErrorBody } from "@huurbaken/shared";
import { env } from "../config/env";

/**
 * NOTE (scaling): counters live in process memory. That is correct for a single API instance (the
 * Render starter setup). With several instances/replicas each keeps its own counter, so the effective
 * limit is N x the configured one. Move to a shared store (e.g. rate-limit-redis) before scaling out.
 */
const make = (opts: Partial<Options>) =>
  rateLimit({
    standardHeaders: "draft-7",
    legacyHeaders: false,
    skip: () => !env.RATE_LIMIT_ENABLED,
    handler: (_req, res) => {
      const b: ApiErrorBody = {
        success: false,
        error: { code: "RATE_LIMITED", message: "Too many requests, please try again later" },
      };
      res.status(429).json(b);
    },
    ...opts,
  });

const MIN = 60 * 1000;

/** Strict: failed logins only count (successful ones are skipped). */
export const loginLimiter = make({ windowMs: 15 * MIN, limit: 10, skipSuccessfulRequests: true });
/** Password changes: failures (wrong current password) are what we want to throttle. */
export const changePasswordLimiter = make({
  windowMs: 15 * MIN,
  limit: 5,
  skipSuccessfulRequests: true,
});
export const leadCreateLimiter = make({ windowMs: 15 * MIN, limit: 20 });
export const contactLimiter = make({ windowMs: 15 * MIN, limit: 10 });
export const uploadLimiter = make({ windowMs: 15 * MIN, limit: 60 });
/** CSV export is heavy: a handful per minute is plenty. */
export const exportLimiter = make({ windowMs: MIN, limit: 10 });
/** Generic safety net for everything else. */
export const globalLimiter = make({ windowMs: MIN, limit: 300 });
