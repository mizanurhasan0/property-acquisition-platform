import crypto from "node:crypto";
import compression from "compression";
import cookieParser from "cookie-parser";
import cors from "cors";
import express, { type Express, type RequestHandler } from "express";
import helmet from "helmet";
import { pinoHttp } from "pino-http";
import { pingDb } from "./config/db";
import { env } from "./config/env";
import { logger } from "./config/logger";
import { errorHandler, notFoundHandler } from "./middleware/error-handler";
import { globalLimiter } from "./middleware/rate-limit";
import { rejectOperatorKeys } from "./middleware/sanitize";
import { analyticsRouter } from "./modules/analytics/analytics.routes";
import { authRouter } from "./modules/auth/auth.routes";
import { contactRouter } from "./modules/contact/contact.routes";
import { leadRouter } from "./modules/leads/lead.routes";
import { uploadRouter } from "./modules/uploads/upload.routes";

const API_VERSION = "1.0.0";
const REQUEST_ID_RE = /^[A-Za-z0-9_\-.]{8,64}$/;

/** Accepts a well-formed upstream x-request-id (proxy/load balancer), otherwise generates one. */
const requestId: RequestHandler = (req, res, next) => {
  const incoming = req.headers["x-request-id"];
  const id =
    typeof incoming === "string" && REQUEST_ID_RE.test(incoming) ? incoming : crypto.randomUUID();
  req.headers["x-request-id"] = id;
  res.setHeader("X-Request-Id", id);
  next();
};

const HEALTH_PATHS = new Set(["/health", "/ready", "/api/v1/health", "/api/v1/ready"]);

const health: RequestHandler = (_req, res) => {
  res.setHeader("Cache-Control", "no-store");
  res.json({ success: true, data: { status: "ok", uptime: Math.round(process.uptime()) } });
};
const ready: RequestHandler = async (_req, res) => {
  res.setHeader("Cache-Control", "no-store");
  const dbUp = await pingDb();
  res.status(dbUp ? 200 : 503).json({
    success: dbUp,
    data: {
      status: dbUp ? "ok" : "degraded",
      db: dbUp ? "up" : "down",
      uptime: Math.round(process.uptime()),
    },
  });
};

export function createApp(): Express {
  const app = express();
  app.disable("x-powered-by");
  app.set("trust proxy", env.TRUST_PROXY);
  app.set("etag", false);

  app.use(requestId);
  app.use(
    pinoHttp({
      logger,
      genReqId: (req) => String(req.headers["x-request-id"]),
      autoLogging: { ignore: (req) => HEALTH_PATHS.has(req.url ?? "") },
      customLogLevel: (_req, res, err) =>
        err || res.statusCode >= 500 ? "error" : res.statusCode >= 400 ? "warn" : "info",
      // Only id, method, path (NO query string: it can carry search terms with personal data) and status are logged.
      serializers: {
        req: (req: { id: string; method: string; url: string }) => ({
          id: req.id,
          method: req.method,
          url: req.url.split("?")[0],
        }),
        res: (res: { statusCode: number }) => ({ statusCode: res.statusCode }),
      },
    }),
  );
  // This is a JSON API: nothing may be framed, scripted or embedded from its responses.
  app.use(
    helmet({
      contentSecurityPolicy: {
        useDefaults: false,
        directives: {
          defaultSrc: ["'none'"],
          baseUri: ["'none'"],
          formAction: ["'none'"],
          frameAncestors: ["'none'"],
        },
      },
      crossOriginResourcePolicy: { policy: "cross-origin" },
      referrerPolicy: { policy: "no-referrer" },
      hsts: env.isProd ? { maxAge: 63_072_000, includeSubDomains: true, preload: false } : false,
    }),
  );
  app.use(compression());
  app.use(
    cors({
      origin(origin, cb) {
        // Non-browser clients (curl, server-to-server, same-origin) send no Origin header.
        if (!origin || env.corsOrigins.includes(origin.replace(/\/$/, ""))) return cb(null, true);
        cb(new Error("CORS_NOT_ALLOWED"));
      },
      credentials: true,
      methods: ["GET", "POST", "PATCH", "DELETE", "OPTIONS"],
      allowedHeaders: ["Content-Type", "Idempotency-Key", "X-CSRF-Token", "X-Request-Id"],
      exposedHeaders: ["Content-Disposition", "X-Request-Id"],
      maxAge: 600,
    }),
  );

  // Liveness / readiness for the platform (cheap, before body parsing and rate limiting).
  app.get("/health", health);
  app.get("/ready", ready);

  app.use(globalLimiter);
  app.use(express.json({ limit: "100kb", strict: true }));
  app.use(cookieParser());
  app.use(rejectOperatorKeys);

  const api = express.Router();
  api.use((_req, res, next) => {
    // Admin data and CSRF tokens must never be cached by browsers or intermediaries.
    res.setHeader("Cache-Control", "no-store");
    next();
  });
  api.get("/", (_req, res) => {
    res.json({
      success: true,
      data: {
        name: "huurbaken-api",
        version: API_VERSION,
        status: "ok",
        docs: "See docs/api-documentation.md",
        health: "/api/v1/health",
        ready: "/api/v1/ready",
      },
    });
  });
  api.get("/health", health);
  api.get("/ready", ready);
  api.use("/auth", authRouter);
  api.use("/leads", leadRouter);
  api.use("/analytics", analyticsRouter);
  api.use("/contact", contactRouter);
  api.use("/uploads", uploadRouter);
  app.use("/api/v1", api);

  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}
