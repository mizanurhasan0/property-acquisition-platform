# 0003. Cookie auth (HttpOnly JWT + sessionVersion + CSRF header) and same-origin proxy for admin

**Status:** Accepted

## Context

Only staff sign in. Tokens in `localStorage` are readable by any XSS; we want sessions that JavaScript cannot read and that the server can end immediately (logout, password change), which plain JWTs cannot do.

## Decision

- Login sets the cookie `hb_session`: an HS256 JWT (`sub`, `sv`) that is `HttpOnly`, `Secure` in production, `SameSite` configurable (default `lax`), TTL 12 h.
- Each admin has a `sessionVersion`. The JWT carries it and every request compares it with the database. Logout and password change increment it, which kills all other sessions of that admin at once.
- Mutating admin requests must send `x-csrf-token` = HMAC(secret, adminId + sessionVersion). The token is returned by login and `GET /auth/me`, kept in `sessionStorage` and dies with the session. `SameSite` alone is not relied on.
- The browser never calls the API cross-origin for admin traffic: Next rewrites `/api/v1/*` to the API, so the cookie is first-party and `SameSite=lax` works without a shared parent domain. Public calls (leads, contact, uploads) go to the API origin directly, without credentials.
- Argon2id for passwords; login and password-change limiters count failures only. The UI signs out after 30 minutes of inactivity.

## Consequences

- (+) No token is reachable from JavaScript; revocation is immediate and per user.
- (+) CSRF defence does not depend on browser SameSite behaviour.
- (-) One extra database read per authenticated request (the `sessionVersion` check).
- (-) Revocation is per admin, not per device: signing out on one device signs out all.
- (-) Admin traffic depends on the rewrite; if the proxy host changes, cookie `Domain`/`SameSite` need review.
- (-) A shared test account cannot be used by parallel e2e tests that log out; the suite uses dedicated admins for those (see 0010).
