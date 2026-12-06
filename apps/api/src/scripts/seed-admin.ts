/**
 * Creates the first admin, or rotates the password of an existing one.
 *
 *   SEED_ADMIN_NAME=... SEED_ADMIN_EMAIL=... SEED_ADMIN_PASSWORD=... npm run seed:admin -w @huurbaken/api [-- --role agent]
 *   SEED_ADMIN_EMAIL=... SEED_ADMIN_PASSWORD=<new> npm run seed:admin -w @huurbaken/api -- --reset-password
 *
 * - New email            -> admin is created (NAME, EMAIL, PASSWORD required, password >= 12 chars).
 * - Existing email       -> NOTHING changes unless --reset-password is passed (safe to re-run on every deploy).
 * - --role agent|admin  -> role for a NEW admin (default admin); agents cannot delete or export leads.
 * - --reset-password     -> stores a new argon2id hash from SEED_ADMIN_PASSWORD and bumps sessionVersion,
 *                           which logs out every existing session of that admin.
 * The password is read from the environment only and is never printed or logged.
 * Production: `node dist/scripts/seed-admin.js [--reset-password]`.
 */
import mongoose from "mongoose";
import { connectDb, disconnectDb } from "../config/db";
import { ADMIN_ROLES, type AdminRole } from "@huurbaken/shared";
import { env } from "../config/env";
import { AdminModel } from "../modules/auth/admin.model";
import { hashPassword } from "../modules/auth/password";

async function main(): Promise<void> {
  const { SEED_ADMIN_NAME: name, SEED_ADMIN_EMAIL: rawEmail, SEED_ADMIN_PASSWORD: password } = env;
  const reset = process.argv.includes("--reset-password");
  const roleIdx = process.argv.indexOf("--role");
  const roleArg = roleIdx >= 0 ? process.argv[roleIdx + 1] : "admin";
  if (!roleArg || !(ADMIN_ROLES as readonly string[]).includes(roleArg))
    throw new Error(`--role must be one of: ${ADMIN_ROLES.join(", ")}`);
  const role = roleArg as AdminRole;
  if (!rawEmail) throw new Error("SEED_ADMIN_EMAIL must be set in the environment");
  if (env.MONGODB_URI === "memory")
    throw new Error('Seeding needs a persistent MONGODB_URI (not "memory")');
  const email = rawEmail.trim().toLowerCase();

  await connectDb();
  const existing = await AdminModel.findOne({ email }).select("_id");

  if (existing && !reset) {
    console.log(
      `Admin ${email} already exists - nothing changed. Use --reset-password (with SEED_ADMIN_PASSWORD) to rotate the password.`,
    );
  } else {
    if (!password) throw new Error("SEED_ADMIN_PASSWORD must be set in the environment");
    if (password.length < 12) throw new Error("SEED_ADMIN_PASSWORD must be at least 12 characters");
    const passwordHash = await hashPassword(password);
    if (existing) {
      await AdminModel.updateOne(
        { _id: existing._id },
        { $set: { passwordHash, isActive: true }, $inc: { sessionVersion: 1 } }, // old sessions die immediately
      );

      console.log(`Password reset for ${email}; all existing sessions were invalidated`);
    } else {
      if (!name) throw new Error("SEED_ADMIN_NAME must be set when creating a new admin");
      await AdminModel.create({ name, email, passwordHash, role, isActive: true });

      console.log(`Created ${role} ${email}`);
    }
  }
  await disconnectDb();
}

main().catch(async (err: unknown) => {
  console.error(`seed:admin failed: ${err instanceof Error ? err.message : String(err)}`);
  await mongoose.disconnect().catch(() => undefined);
  process.exit(1);
});
