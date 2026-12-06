import type { ErrorRequestHandler, RequestHandler } from "express";
import mongoose from "mongoose";
import multer from "multer";
import { ZodError } from "zod";
import type { ApiErrorBody } from "@huurbaken/shared";
import { logger } from "../config/logger";
import { AppError } from "../utils/app-error";

export function zodDetails(err: ZodError): Record<string, string[]> {
  const details: Record<string, string[]> = {};
  for (const issue of err.issues) {
    const key = issue.path.length ? issue.path.join(".") : "_root";
    const list = (details[key] ??= []);
    // Shared schemas use i18n keys; zod's built-in English defaults are normalised to keys too.
    const msg = issue.message.startsWith("validation.")
      ? issue.message
      : issue.code === "invalid_type" && issue.received === "undefined"
        ? "validation.required"
        : "validation.invalid";
    if (!list.includes(msg)) list.push(msg);
  }
  return details;
}

const body = (code: string, message: string, details?: Record<string, string[]>): ApiErrorBody => ({
  success: false,
  error: { code, message, ...(details ? { details } : {}) },
});

export const notFoundHandler: RequestHandler = (req, res) => {
  res.status(404).json(body("NOT_FOUND", `Route ${req.method} ${req.path} not found`));
};

// eslint-disable-next-line @typescript-eslint/no-unused-vars
export const errorHandler: ErrorRequestHandler = (err: unknown, req, res, _next) => {
  if (res.headersSent) return;

  if (err instanceof AppError) {
    if (err.status >= 500) req.log?.error({ err }, err.message);
    res.status(err.status).json(body(err.code, err.message, err.details));
    return;
  }
  if (err instanceof ZodError) {
    res.status(400).json(body("VALIDATION_ERROR", "Validation failed", zodDetails(err)));
    return;
  }
  if (err instanceof multer.MulterError) {
    if (err.code === "LIMIT_FILE_SIZE") {
      res.status(413).json(
        body("FILE_TOO_LARGE", "File exceeds the maximum size", {
          file: ["validation.fileTooLarge"],
        }),
      );
      return;
    }
    res
      .status(400)
      .json(body("UPLOAD_ERROR", "Invalid upload request", { file: ["validation.invalidFile"] }));
    return;
  }
  const e = err as {
    type?: string;
    status?: number;
    statusCode?: number;
    message?: string;
    code?: number;
  };
  if (e?.type === "entity.parse.failed") {
    res.status(400).json(body("INVALID_JSON", "Request body is not valid JSON"));
    return;
  }
  if (e?.type === "entity.too.large") {
    res.status(413).json(body("PAYLOAD_TOO_LARGE", "Request body too large"));
    return;
  }
  if (err instanceof mongoose.Error.CastError) {
    res.status(400).json(body("BAD_REQUEST", "Invalid identifier or value"));
    return;
  }
  if (e?.message === "CORS_NOT_ALLOWED") {
    res.status(403).json(body("CORS_NOT_ALLOWED", "Origin not allowed"));
    return;
  }
  logger.error({ err, url: req.originalUrl, method: req.method }, "Unhandled error");
  res.status(500).json(body("INTERNAL_ERROR", "Something went wrong"));
};
