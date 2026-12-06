import pino from "pino";
import { env } from "./env";

/** Paths whose values must never reach the logs (credentials and personal data). */
const REDACT_PATHS = [
  "req.headers.cookie",
  "req.headers.authorization",
  'req.headers["x-csrf-token"]',
  'res.headers["set-cookie"]',
  "password",
  "currentPassword",
  "newPassword",
  "passwordHash",
  "email",
  "phone",
  "owner",
  "body",
  "*.password",
  "*.currentPassword",
  "*.newPassword",
  "*.passwordHash",
  "*.email",
  "*.phone",
  "*.owner",
  "*.body",
  "err.config",
];

export const logger = pino({
  level: env.isTest ? "silent" : env.LOG_LEVEL,
  redact: { paths: REDACT_PATHS, censor: "[redacted]" },
  base: { service: "huurbaken-api" },
});
