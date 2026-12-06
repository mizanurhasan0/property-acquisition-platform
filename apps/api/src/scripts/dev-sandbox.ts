/**
 * Throwaway sandbox: in-memory MongoDB (EMPTY, only a throwaway admin) + API, all in one command.
 *   Everything you see is created through the real forms / API.
 *   npm run dev:sandbox -w @huurbaken/api
 *
 * Env (all optional):
 *   SANDBOX_DB_PORT        27100
 *   SANDBOX_API_PORT       4010
 *   SANDBOX_CORS_ORIGINS   http://localhost:3401,http://localhost:3402,http://localhost:3403,http://localhost:3000
 *   SANDBOX_LOG_LEVEL      warn
 *   SANDBOX_AGENT=1        also create a throwaway agent-role user (agent-sandbox@local.test)
 *   SANDBOX_ADMIN_EMAIL    admin e-mail (default sandbox-admin@local.test)
 *   SANDBOX_ADMIN_PASSWORD admin password (default: random per run; needed by automated tests, min 12 chars)
 *   SANDBOX_EXTRA_ADMINS   comma-separated e-mails of additional admins that share the admin password (e2e isolation)
 *
 * Safety: the process environment is fixed BEFORE any app module loads, so nothing from apps/api/.env
 * (e.g. a real MONGODB_URI, Cloudinary or Resend keys) can leak in. .env.atlas is never read.
 * Secrets (JWT secret, admin password) are random per run, held in memory only and never written to disk.
 * Several instances can run side by side as long as their ports differ.
 */
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";

const dbPort = Number(process.env.SANDBOX_DB_PORT ?? 27100);
const apiPort = Number(process.env.SANDBOX_API_PORT ?? 4010);
const corsOrigins =
  process.env.SANDBOX_CORS_ORIGINS?.trim() ||
  "http://localhost:3401,http://localhost:3402,http://localhost:3403,http://localhost:3000";
const ADMIN_EMAIL =
  process.env.SANDBOX_ADMIN_EMAIL?.trim().toLowerCase() || "sandbox-admin@local.test";
const EXTRA_ADMINS = (process.env.SANDBOX_EXTRA_ADMINS ?? "")
  .split(",")
  .map((e) => e.trim().toLowerCase())
  .filter(Boolean);
const AGENT_EMAIL = "agent-sandbox@local.test";

if (process.env.NODE_ENV === "production")
  throw new Error("dev:sandbox must never run with NODE_ENV=production");
if (!Number.isInteger(dbPort) || !Number.isInteger(apiPort))
  throw new Error("SANDBOX_DB_PORT / SANDBOX_API_PORT must be integers");

// Opt-in: SANDBOX_CLOUDINARY=1 keeps the Cloudinary keys from apps/api/.env so uploads can be tried locally.
const keepCloudinary: Record<string, string> = {};
if (process.env.SANDBOX_CLOUDINARY === "1") {
  try {
    const envFile = path.resolve(__dirname, "../../.env");
    for (const line of fs.readFileSync(envFile, "utf8").split("\n")) {
      const m = /^(CLOUDINARY_(?:CLOUD_NAME|API_KEY|API_SECRET))=(.*)$/.exec(line.trim());
      if (m?.[2]) keepCloudinary[m[1]!] = m[2];
    }
  } catch {
    /* no .env file */
  }
}

// Pin the environment. dotenv never overrides variables that are already set, so these win over apps/api/.env.
Object.assign(process.env, {
  NODE_ENV: "development",
  PORT: String(apiPort),
  MONGODB_URI: `mongodb://127.0.0.1:${dbPort}/huurbaken`,
  JWT_SECRET: crypto.randomBytes(48).toString("hex"),
  CORS_ORIGINS: corsOrigins,
  COOKIE_SAMESITE: "lax",
  COOKIE_DOMAIN: "",
  LOG_LEVEL: process.env.SANDBOX_LOG_LEVEL ?? "warn",
  WEB_BASE_URL: corsOrigins.split(",")[0]!.trim(),
  // Never talk to real third-party services from the sandbox.
  RESEND_API_KEY: "",
  ADMIN_NOTIFY_EMAIL: "",
  CLOUDINARY_CLOUD_NAME: "",
  CLOUDINARY_API_KEY: "",
  CLOUDINARY_API_SECRET: "",
  SEED_ADMIN_EMAIL: "",
  SEED_ADMIN_PASSWORD: "",
  ...keepCloudinary,
});

function readDemoCredentials(): { email: string; password: string } | null {
  let email = process.env.NEXT_PUBLIC_DEMO_ADMIN_EMAIL;
  let password = process.env.NEXT_PUBLIC_DEMO_ADMIN_PASSWORD;
  if (!email || !password) {
    try {
      const file = path.resolve(__dirname, "../../../web/.env.local");
      for (const line of fs.readFileSync(file, "utf8").split("\n")) {
        const m = /^(NEXT_PUBLIC_DEMO_ADMIN_(EMAIL|PASSWORD))=(.*)$/.exec(line.trim());
        if (m?.[3]) {
          if (m[2] === "EMAIL") email = email || m[3];
          else password = password || m[3];
        }
      }
    } catch {
      /* no web env file */
    }
  }
  return email && password ? { email, password } : null;
}

async function main(): Promise<void> {
  const { MongoMemoryServer } = await import("mongodb-memory-server");
  const mongod = await MongoMemoryServer.create({
    instance: { port: dbPort, ip: "127.0.0.1", dbName: "huurbaken" },
  });

  const [{ connectDb, disconnectDb }, { createApp }, { AdminModel }, { hashPassword }] =
    await Promise.all([
      import("../config/db"),
      import("../app"),
      import("../modules/auth/admin.model"),
      import("../modules/auth/password"),
    ]);

  await connectDb();
  const password =
    process.env.SANDBOX_ADMIN_PASSWORD || crypto.randomBytes(15).toString("base64url"); // 20 chars
  const passwordHash = await hashPassword(password);
  await AdminModel.create({
    name: "Sandbox Admin",
    email: ADMIN_EMAIL,
    passwordHash,
    role: "admin",
  });
  for (const email of EXTRA_ADMINS) {
    await AdminModel.create({
      name: `Sandbox ${email.split("@")[0]}`,
      email,
      passwordHash,
      role: "admin",
    });
  }

  let agentPassword = "";
  if (process.env.SANDBOX_AGENT === "1") {
    agentPassword = crypto.randomBytes(15).toString("base64url");
    await AdminModel.create({
      name: "Sandbox Agent",
      email: AGENT_EMAIL,
      passwordHash: await hashPassword(agentPassword),
      role: "agent",
    });
  }

  // Optional demo-login admin: same values the web login box shows (NEXT_PUBLIC_DEMO_ADMIN_*), taken from env or apps/web/.env.local.
  const demo = readDemoCredentials();
  if (demo) {
    await AdminModel.create({
      name: "Demo Admin",
      email: demo.email.toLowerCase(),
      passwordHash: await hashPassword(demo.password),
      role: "admin",
    });
  }

  const server = createApp().listen(apiPort, "127.0.0.1");
  await new Promise<void>((resolve, reject) => {
    server.once("listening", resolve);
    server.once("error", reject);
  });

  console.log("");
  console.log("================ Huurbaken SANDBOX (throwaway, in-memory) ================");
  console.log(`API:            http://localhost:${apiPort}/api/v1`);
  console.log(`MongoDB:        mongodb://127.0.0.1:${dbPort}/huurbaken (in memory)`);
  console.log(`CORS origins:   ${corsOrigins}`);
  console.log(`Admin email:    ${ADMIN_EMAIL}`);
  console.log(
    `Admin password: ${process.env.SANDBOX_ADMIN_PASSWORD ? "(from SANDBOX_ADMIN_PASSWORD)" : password}`,
  );
  if (EXTRA_ADMINS.length)
    console.log(`Extra admins:   ${EXTRA_ADMINS.join(", ")} (same password)`);
  if (agentPassword) console.log(`Agent login:    ${AGENT_EMAIL} / ${agentPassword}`);
  if (demo) console.log(`Demo login:     ${demo.email} (matches the box on /admin/login)`);
  console.log(
    "Database:       empty (only the admin above). Create leads/messages through the public forms.",
  );
  console.log("Emails and uploads are disabled. All data is lost when this process exits.");
  console.log("===========================================================================");
  console.log("");

  let closing = false;
  const shutdown = (): void => {
    if (closing) return;
    closing = true;
    server.close(() => {
      void disconnectDb()
        .then(() => mongod.stop())
        .finally(() => process.exit(0));
    });
    server.closeAllConnections?.();
    setTimeout(() => process.exit(0), 5000).unref();
  };
  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);
}

main().catch((err: unknown) => {
  console.error(`dev:sandbox failed: ${err instanceof Error ? err.message : String(err)}`);
  process.exit(1);
});
