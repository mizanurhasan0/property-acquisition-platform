import type { RequestHandler } from "express";
import type { ZodTypeAny } from "zod";
import { AppError } from "../utils/app-error";
import { zodDetails } from "./error-handler";

type Source = "body" | "query";

/** Validates req[source] with zod. Body is replaced by parsed output; query goes to req.validatedQuery. */
export const validate =
  (schema: ZodTypeAny, source: Source = "body"): RequestHandler =>
  (req, _res, next) => {
    const result = schema.safeParse(source === "body" ? (req.body ?? {}) : req.query);
    if (!result.success) {
      return next(
        AppError.badRequest("VALIDATION_ERROR", "Validation failed", zodDetails(result.error)),
      );
    }
    if (source === "body") req.body = result.data;
    else req.validatedQuery = result.data;
    next();
  };
