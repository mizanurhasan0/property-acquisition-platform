/**
 * Vercel serverless entry: wraps the same Express app used by `npm start`.
 * The MongoDB connection is opened once per warm instance and reused.
 */
import type { IncomingMessage, ServerResponse } from "node:http";
import type { Express } from "express";
import { createApp } from "../src/app";
import { connectDb } from "../src/config/db";

let app: Express | undefined;
let ready: Promise<void> | undefined;

export default async function handler(req: IncomingMessage, res: ServerResponse): Promise<void> {
  try {
    ready ??= connectDb().catch((err: unknown) => {
      ready = undefined; // retry on the next request instead of caching the failure
      throw err;
    });
    await ready;
    app ??= createApp();
    app(req, res);
  } catch {
    res.statusCode = 503;
    res.setHeader("content-type", "application/json");
    res.end(
      JSON.stringify({ error: { code: "SERVICE_UNAVAILABLE", message: "Database unavailable" } }),
    );
  }
}
