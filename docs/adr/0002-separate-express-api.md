# 0002. Separate Express API instead of Next route handlers

**Status:** Accepted

## Context

Next.js could host the API as route handlers and talk to MongoDB directly, giving one deployable. The system has rate limiting, multipart uploads, CSV export, email side effects and an admin session model, and the public site is mostly static.

## Decision

A standalone Express + Mongoose service (`apps/api`) with its own configuration validation (`config/env.ts`, fail-fast, stricter in production), logging (pino), security headers (helmet) and graceful shutdown. The web app is a pure client of the HTTP API. Deploy targets differ: the web app on a Next-friendly host, the API as a long-running Node process next to MongoDB.

## Consequences

- (+) Static, CDN-cacheable public pages with no database dependency; an API outage never breaks page rendering, only submissions.
- (+) The API can be load-tested, rate-limited and scaled independently, and reused by a future mobile client or integrations.
- (+) Long-running concerns (email retries, uploads, CSV streaming) are not bound to serverless limits.
- (-) Two deployables, two environments, CORS for public calls and a rewrite proxy for admin calls (see 0003).
- (-) Contracts must be kept in sync by hand, which is what 0001 is for.
