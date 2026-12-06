import mongoose from "mongoose";
import { env } from "./env";
import { logger } from "./logger";

let memoryServer: { stop: () => Promise<unknown> } | undefined;

async function resolveUri(): Promise<string> {
  if (env.MONGODB_URI !== "memory") return env.MONGODB_URI;
  if (env.isProd) throw new Error("MONGODB_URI=memory is not allowed in production");
  // Dev-only convenience; mongodb-memory-server is a devDependency (loaded lazily).
  const { MongoMemoryServer } = await import("mongodb-memory-server");
  const server = await MongoMemoryServer.create({ instance: { dbName: "huurbaken" } });
  memoryServer = server;
  logger.warn("Using in-memory MongoDB (dev only, data is lost on exit)");
  return server.getUri("huurbaken");
}

/** Unique indexes the application relies on for correctness (not just speed). */
const CRITICAL_INDEXES: { collection: string; key: string }[] = [
  { collection: "leads", key: "leadNumber_1" },
  { collection: "leads", key: "idempotencyKey_1" },
  { collection: "admins", key: "email_1" },
];

async function verifyCriticalIndexes(): Promise<void> {
  const db = mongoose.connection.db;
  if (!db) return;
  for (const { collection, key } of CRITICAL_INDEXES) {
    const exists = await db
      .collection(collection)
      .indexExists(key)
      .catch(() => false);
    if (!exists) {
      logger.error(
        { collection, index: key },
        "critical index missing - run `npm run db:indexes -w @huurbaken/api` (duplicates are not prevented until it exists)",
      );
    }
  }
}

export async function connectDb(opts: { verifyIndexes?: boolean } = {}): Promise<void> {
  mongoose.set("strictQuery", true);
  mongoose.set("sanitizeFilter", true);
  // Production: never build indexes implicitly on boot (can lock/slow a live cluster). `npm run db:indexes` does it explicitly.
  mongoose.set("autoIndex", env.autoIndex);
  const uri = await resolveUri();
  await mongoose.connect(uri, {
    serverSelectionTimeoutMS: 10_000,
    maxPoolSize: 20,
    autoIndex: env.autoIndex,
  });
  logger.info({ autoIndex: env.autoIndex }, "MongoDB connected");
  if (env.autoIndex) {
    await Promise.all(Object.values(mongoose.models).map((m) => m.init()));
  } else if (opts.verifyIndexes !== false) {
    await verifyCriticalIndexes();
  }
}

/** Creates missing indexes and drops ones no longer declared in the schemas. Used by `npm run db:indexes`. */
export async function syncAllIndexes(): Promise<Record<string, string[]>> {
  const result: Record<string, string[]> = {};
  for (const m of Object.values(mongoose.models)) {
    await m.createCollection().catch(() => undefined);
    result[m.modelName] = await m.syncIndexes();
  }
  return result;
}

export async function pingDb(): Promise<boolean> {
  if (mongoose.connection.readyState !== 1 || !mongoose.connection.db) return false;
  try {
    await mongoose.connection.db.admin().ping();
    return true;
  } catch {
    return false;
  }
}

export async function disconnectDb(): Promise<void> {
  await mongoose.disconnect();
  if (memoryServer) await memoryServer.stop();
}
