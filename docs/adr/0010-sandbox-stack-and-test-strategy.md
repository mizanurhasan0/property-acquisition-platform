# 0010. Sandbox dev stack and test strategy

**Status:** Accepted

## Context

Reviewers and developers must be able to run the product without MongoDB, Cloudinary or Resend accounts, and tests must never touch real data or services (an Atlas URI exists in a local env file). End-to-end tests need a real backend because the interesting bugs sit between form, API and admin.

## Decision

- **Sandbox** (`npm run dev:sandbox -w @huurbaken/api`): an in-memory MongoDB (`mongodb-memory-server`) plus the real API in one process, empty database, one throwaway admin. The environment is pinned before any app module loads, so values from `.env` (a real database, Cloudinary, Resend) can never leak in. Ports, admin e-mail/password and extra admins are configurable (`SANDBOX_*`); the password is random per run unless given.
- **Test pyramid.**
  1. API tests (`apps/api`, `node:test` + in-memory MongoDB) for routes, auth, limits and uploads.
  2. Unit tests for pure web logic (payload mapping, deep links, drafts, server-error mapping).
  3. **Playwright e2e** (`apps/web/e2e`, Chrome): starts its own sandbox API (port 4020, DB 27120) and a production build of the web app (port 3420, `.next-e2e`), so a developer's dev servers are never touched and `NEXT_PUBLIC_*` values are baked as in production. The admin password is generated per run; rate limits are off; the demo-login variables are blanked.
- E2E tests are independent: each creates its own uniquely named data (through the API where the UI is not under test) and asserts through the admin API. Scenarios that end sessions (logout, password change) use dedicated admins. No fixed sleeps; auto-waiting assertions and polling only. axe runs on key pages and fails on serious/critical violations.
- CI runs typecheck, lint, unit/API tests and the e2e job; a failing e2e run uploads the HTML report and traces.

## Consequences

- (+) One command reproduces everything on a clean machine; no secrets are needed or stored.
- (+) The suite exercises the real proxy, cookies, CSRF and CORS wiring.
- (-) Slower than unit tests (a production build plus about a minute of tests); acceptable for a pre-merge job.
- (-) The sandbox cannot cover Cloudinary, Resend, Atlas or production TLS/cookie behaviour; those remain manual smoke checks after deploy.
- (-) A single browser (Chrome) is tested; Firefox and WebKit are not.
