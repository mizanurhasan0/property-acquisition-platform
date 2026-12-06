import type { RequestHandler } from "express";
import { AppError } from "../utils/app-error";

const MAX_DEPTH = 12;

/** True if any object key (recursively) starts with "$" or contains "." (NoSQL operator / path injection). */
export function hasUnsafeKeys(value: unknown, depth = 0): boolean {
  if (depth > MAX_DEPTH) return true;
  if (Array.isArray(value)) return value.some((v) => hasUnsafeKeys(v, depth + 1));
  if (value && typeof value === "object") {
    for (const [k, v] of Object.entries(value)) {
      if (k.startsWith("$") || k.includes(".")) return true;
      if (hasUnsafeKeys(v, depth + 1)) return true;
    }
  }
  return false;
}

/**
 * Defence in depth next to zod + mongoose `sanitizeFilter`: rejects request bodies/queries that carry
 * Mongo operators ($ne, $gt, …) or dotted paths before they reach any handler.
 */
export const rejectOperatorKeys: RequestHandler = (req, _res, next) => {
  if (hasUnsafeKeys(req.body) || hasUnsafeKeys(req.query)) {
    return next(
      AppError.badRequest("VALIDATION_ERROR", "Validation failed", {
        _root: ["validation.invalid"],
      }),
    );
  }
  next();
};
