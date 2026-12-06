import path from "node:path";
import dotenv from "dotenv";
import { z } from "zod";

dotenv.config({ path: path.resolve(__dirname, "../../.env"), quiet: true });
dotenv.config({ quiet: true });

/** Treat empty strings (e.g. `KEY=`) as undefined. */
const empty = (v: unknown): unknown => (typeof v === "string" && v.trim() === "" ? undefined : v);
const optStr = z.preprocess(empty, z.string().optional());
const bool = (def: boolean) =>
  z.preprocess(
    (v) => (typeof v === "string" ? ["true", "1", "yes"].includes(v.trim().toLowerCase()) : v),
    z.boolean().default(def),
  );
const boolOpt = z.preprocess(
  (v) =>
    typeof v === "string" && v.trim() !== ""
      ? ["true", "1", "yes"].includes(v.trim().toLowerCase())
      : undefined,
  z.boolean().optional(),
);

const schema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().int().min(1).max(65535).default(4000),
  LOG_LEVEL: z.enum(["fatal", "error", "warn", "info", "debug", "trace", "silent"]).default("info"),
  /** mongodb(+srv)://… or the literal "memory" (dev only: spins up mongodb-memory-server). */
  MONGODB_URI: z.string().min(1, "MONGODB_URI is required"),
  /** Mongoose autoIndex. Default: on in development/test, OFF in production (run `npm run db:indexes` on deploy). */
  MONGO_AUTO_INDEX: boolOpt,
  CORS_ORIGINS: z.string().default("http://localhost:3000"),
  JWT_SECRET: z.string().min(32, "JWT_SECRET must be at least 32 characters"),
  COOKIE_DOMAIN: optStr,
  COOKIE_SAMESITE: z.enum(["lax", "strict", "none"]).default("lax"),
  SESSION_TTL_HOURS: z.coerce
    .number()
    .positive()
    .max(24 * 30)
    .default(12),
  /** Number of reverse-proxy hops to trust (Render = 1). */
  TRUST_PROXY: z.coerce.number().int().min(0).max(10).default(1),
  /** Rate limiting can only be disabled outside production (automated tests). */
  RATE_LIMIT_ENABLED: bool(true),
  SHUTDOWN_TIMEOUT_MS: z.coerce.number().int().min(1000).max(60_000).default(10_000),
  CLOUDINARY_CLOUD_NAME: optStr,
  CLOUDINARY_API_KEY: optStr,
  CLOUDINARY_API_SECRET: optStr,
  RESEND_API_KEY: optStr,
  EMAIL_FROM: z.string().default("Huurbaken <no-reply@example.com>"),
  ADMIN_NOTIFY_EMAIL: optStr,
  WEB_BASE_URL: z.string().url().default("http://localhost:3000"),
  SEED_ADMIN_NAME: optStr,
  SEED_ADMIN_EMAIL: optStr,
  SEED_ADMIN_PASSWORD: optStr,
});

export class ConfigError extends Error {
  constructor(public readonly problems: string[]) {
    super(`Invalid configuration:\n${problems.map((p) => ` - ${p}`).join("\n")}`);
    this.name = "ConfigError";
  }
}

const originList = (s: string): string[] =>
  s
    .split(",")
    .map((x) => x.trim().replace(/\/$/, ""))
    .filter(Boolean);

/** Pure + testable: validates a raw environment and applies the production guards. Throws ConfigError. */
export function parseEnv(source: NodeJS.ProcessEnv) {
  const parsed = schema.safeParse(source);
  if (!parsed.success)
    throw new ConfigError(parsed.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`));
  const raw = parsed.data;
  const corsOrigins = originList(raw.CORS_ORIGINS);
  const isProd = raw.NODE_ENV === "production";

  const problems: string[] = [];
  if (!corsOrigins.length) problems.push("CORS_ORIGINS must contain at least one origin");
  for (const o of corsOrigins) {
    try {
      const u = new URL(o);
      if (o === "*" || (u.pathname !== "/" && u.pathname !== ""))
        problems.push(`CORS_ORIGINS entry "${o}" must be a bare origin (scheme://host[:port])`);
    } catch {
      problems.push(`CORS_ORIGINS entry "${o}" is not a valid origin`);
    }
  }
  if (isProd) {
    if (/^change-me/i.test(raw.JWT_SECRET) || new Set(raw.JWT_SECRET).size < 10)
      problems.push(
        "JWT_SECRET is a placeholder or has too little entropy (use `openssl rand -hex 48`)",
      );
    if (!/^mongodb(\+srv)?:\/\//.test(raw.MONGODB_URI))
      problems.push(
        'MONGODB_URI must be a mongodb:// or mongodb+srv:// URI in production (not "memory")',
      );
    for (const o of corsOrigins) {
      if (!o.startsWith("https://"))
        problems.push(`CORS_ORIGINS entry "${o}" must use https in production`);
      if (/^https:\/\/(localhost|127\.0\.0\.1|\[::1\])(:|$)/.test(o))
        problems.push(`CORS_ORIGINS entry "${o}" points at localhost`);
    }
    if (!raw.WEB_BASE_URL.startsWith("https://"))
      problems.push("WEB_BASE_URL must use https in production");
    if (!raw.RATE_LIMIT_ENABLED)
      problems.push("RATE_LIMIT_ENABLED=false is not allowed in production");
  }
  if (problems.length) throw new ConfigError(problems);

  /** SameSite=None requires Secure; production always sets Secure. */
  const cookieSecure = isProd || raw.COOKIE_SAMESITE === "none";
  return {
    ...raw,
    isProd,
    isTest: raw.NODE_ENV === "test",
    corsOrigins,
    cookieSecure,
    autoIndex: raw.MONGO_AUTO_INDEX ?? !isProd,
    cloudinaryConfigured: Boolean(
      raw.CLOUDINARY_CLOUD_NAME && raw.CLOUDINARY_API_KEY && raw.CLOUDINARY_API_SECRET,
    ),
  };
}

function load(): ReturnType<typeof parseEnv> {
  try {
    return parseEnv(process.env);
  } catch (err) {
    console.error(err instanceof ConfigError ? err.message : err);
    process.exit(1);
  }
}

export const env = load();
