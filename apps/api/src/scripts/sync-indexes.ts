/**
 * Creates/updates all MongoDB indexes declared in the Mongoose schemas (and drops stale ones).
 *   npm run db:indexes -w @huurbaken/api            (dev: tsx)
 *   node dist/scripts/sync-indexes.js               (production, after `npm run build`)
 * Safe to run on every deploy; idempotent.
 */
import mongoose from "mongoose";
import { connectDb, disconnectDb, syncAllIndexes } from "../config/db";
import { env } from "../config/env";
import "../modules/auth/admin.model";
import "../modules/contact/contact-message.model";
import "../modules/leads/counter.model";
import "../modules/leads/lead-activity.model";
import "../modules/leads/lead.model";

async function main(): Promise<void> {
  if (env.MONGODB_URI === "memory")
    throw new Error('db:indexes needs a real MONGODB_URI (not "memory")');
  await connectDb({ verifyIndexes: false });
  const dropped = await syncAllIndexes();
  for (const [model, list] of Object.entries(dropped)) {
    console.log(`${model}: indexes in sync${list.length ? ` (dropped: ${list.join(", ")})` : ""}`);
  }
  await disconnectDb();
}

main().catch(async (err: unknown) => {
  console.error(`db:indexes failed: ${err instanceof Error ? err.message : String(err)}`);
  await mongoose.disconnect().catch(() => undefined);
  process.exit(1);
});
