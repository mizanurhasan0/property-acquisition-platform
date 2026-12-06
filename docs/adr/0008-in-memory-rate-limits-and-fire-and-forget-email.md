# 0008. In-memory rate limits and fire-and-forget email

**Status:** Accepted, with known limitations (revisit when scaling)

## Context

Public endpoints need abuse protection and every lead should trigger a confirmation and an internal notification. The first deployment is a single small API instance; adding Redis or a queue now would add infrastructure with no present benefit.

## Decision

- **Rate limits** use `express-rate-limit` with its default in-process store: login (10 failed attempts / 15 min), password change, lead creation (20 / 15 min), contact (10 / 15 min), uploads, CSV export, plus a global limit. `trust proxy` is set to the number of proxy hops so the client IP is the real one. Limits can be turned off with `RATE_LIMIT_ENABLED=false` outside production only (tests); the config refuses it in production.
- **Email** (Resend) is sent after the lead is stored and **never blocks or fails the request**. Each send retries with back-off (0.5 s, 2 s); failures are logged with `emailFailure: true` and counted, recipients are not logged. Without an API key the send is skipped and logged.

## Consequences

- (+) No extra moving parts; lead capture does not depend on the email provider being up.
- (-) **Rate limits are per process.** With N replicas the effective limit is N times higher, and a restart resets counters. Before scaling out, move to a shared store (for example `rate-limit-redis`).
- (-) **Email can be lost.** A crash during the retry window, or a provider outage longer than the retries, drops the email; the lead remains in the database and the admin UI, and the failure is only in the logs. When this matters, introduce an outbox or queue with persistent retry (leads gain a `notifiedAt` state).
- (-) Delivery metrics are in-memory counters, not durable.
