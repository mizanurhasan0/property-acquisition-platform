import type { Server } from "node:http";
import { createApp } from "./app";
import { connectDb, disconnectDb } from "./config/db";
import { env } from "./config/env";
import { logger } from "./config/logger";

let server: Server | undefined;
let closing = false;

function shutdown(signal: string, exitCode = 0): void {
  if (closing) return;
  closing = true;
  logger.info({ signal }, "shutting down");
  // Hard stop if connections refuse to drain.
  setTimeout(() => {
    logger.error("forced exit after shutdown timeout");
    process.exit(1);
  }, env.SHUTDOWN_TIMEOUT_MS).unref();

  const closeDb = (): void => {
    disconnectDb()
      .catch((err: unknown) => logger.error({ err }, "error while closing MongoDB"))
      .finally(() => process.exit(exitCode));
  };
  if (!server) return closeDb();
  server.close(closeDb);
  server.closeIdleConnections?.();
}

async function main(): Promise<void> {
  await connectDb();
  const app = createApp();
  server = app.listen(env.PORT, () => {
    logger.info(
      {
        port: env.PORT,
        env: env.NODE_ENV,
        uploads: env.cloudinaryConfigured,
        email: Boolean(env.RESEND_API_KEY),
      },
      "API listening",
    );
    if (env.isProd) {
      if (!env.RESEND_API_KEY) logger.warn("RESEND_API_KEY not set: e-mails are skipped");
      if (!env.ADMIN_NOTIFY_EMAIL)
        logger.warn("ADMIN_NOTIFY_EMAIL not set: no new-lead notifications");
      if (!env.cloudinaryConfigured)
        logger.warn("Cloudinary not configured: POST /uploads returns 503");
    }
  });
  // Stay above the proxy keep-alive (Render/most LBs use <= 60 s) to avoid sporadic 502s; bound slow clients.
  server.keepAliveTimeout = 65_000;
  server.headersTimeout = 66_000;
  server.requestTimeout = 60_000;

  process.on("SIGTERM", () => shutdown("SIGTERM"));
  process.on("SIGINT", () => shutdown("SIGINT"));
}

process.on("unhandledRejection", (reason) => logger.error({ err: reason }, "unhandledRejection"));
process.on("uncaughtException", (err) => {
  logger.fatal({ err }, "uncaughtException");
  shutdown("uncaughtException", 1);
});
main().catch((err) => {
  logger.fatal({ err }, "failed to start");
  process.exit(1);
});
