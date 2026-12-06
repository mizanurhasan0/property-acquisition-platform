# Huurbaken API (`apps/api`)

Express 4 + TypeScript (strict, CommonJS) + Mongoose 8. Base path: `/api/v1`.
Contracts (DTOs, zod schemas, constants, `API_PATHS`) come from `@huurbaken/shared`.

## Run locally

```bash
npm install
npm run build:shared
cp apps/api/.env.example apps/api/.env      # then edit JWT_SECRET (>= 32 chars), SEED_ADMIN_*

# Fastest: throwaway sandbox (empty in-memory DB + throwaway admin + API in one command), see "Sandbox" below
npm run dev:sandbox -w @huurbaken/api

# Own MongoDB / Atlas -> set MONGODB_URI in .env
npm run dev:memory-db -w @huurbaken/api     # alternative: prints MONGODB_URI=mongodb://127.0.0.1:27099/huurbaken (first run downloads mongod ~80MB)

npm run seed:admin -w @huurbaken/api      # reads SEED_ADMIN_NAME / EMAIL / PASSWORD (min 12 chars)
npm run dev:api                             # tsx watch, http://localhost:4000/api/v1/health

# tests (in-memory MongoDB, never touches a real database)
npm run test -w @huurbaken/api

# production
npm run build -w @huurbaken/api
npm run db:indexes -w @huurbaken/api        # (or: node dist/scripts/sync-indexes.js) create indexes; run on every deploy
npm run start -w @huurbaken/api             # node dist/server.js
```

Scripts: `dev`, `build`, `start`, `typecheck`, `test`, `seed:admin`, `dev:memory-db`, `dev:sandbox`, `db:indexes`.

### Admin account: create and rotate

```bash
# first admin (or any additional admin; password >= 12 chars; never printed)
SEED_ADMIN_NAME="Owner" SEED_ADMIN_EMAIL="owner@company.de" SEED_ADMIN_PASSWORD="<password>" npm run seed:admin -w @huurbaken/api
# production (compiled): ... node dist/scripts/seed-admin.js

# rotate the password of an existing admin (also logs out all of that admin's sessions)
SEED_ADMIN_EMAIL="owner@company.de" SEED_ADMIN_PASSWORD="<new password>" npm run seed:admin -w @huurbaken/api -- --reset-password
```

Re-running without `--reset-password` for an existing e-mail changes nothing (safe in deploy scripts). Admins can also change their own password in the UI via `POST /auth/change-password`. New accounts get role `admin`; pass `-- --role agent` to create an `agent` (cannot delete or export leads). The role is only applied when creating; it is never changed on an existing account.

## Sandbox (for UI development)

```bash
npm run dev:sandbox -w @huurbaken/api
# SANDBOX_DB_PORT=27101 SANDBOX_API_PORT=4011 npm run dev:sandbox -w @huurbaken/api   # a second, independent instance
```

Starts an in-memory MongoDB (`SANDBOX_DB_PORT`, default 27100), seeds a throwaway admin (`sandbox-admin@local.test`, random password printed to stdout) (optionally also a throwaway agent, `SANDBOX_AGENT=1`; password printed too). The database starts EMPTY: leads and messages exist only after you submit the public forms. It then serves the API on `http://localhost:<SANDBOX_API_PORT>/api/v1` (default 4010). CORS allows `SANDBOX_CORS_ORIGINS` (comma list, default `http://localhost:3401,http://localhost:3402,http://localhost:3403,http://localhost:3000`). The environment is pinned before the app loads (random `JWT_SECRET`, Resend/Cloudinary disabled), so nothing from `apps/api/.env` is used and nothing secret touches disk. Data is lost on Ctrl+C. Several instances may run in parallel on different ports.

## Environment variables

The API validates all variables at boot (`src/config/env.ts`) and exits with a list of problems if anything is invalid or unsafe in production.

| Var                                                                                   | Required       | Default                            | Notes                                                                                                           |
| ------------------------------------------------------------------------------------- | -------------- | ---------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| `NODE_ENV`                                                                            | prod: yes      | development                        | `production` enables Secure cookies, HSTS, autoIndex off and the guards below                                   |
| `PORT`                                                                                | no             | 4000                               |                                                                                                                 |
| `MONGODB_URI`                                                                         | yes            | -                                  | Atlas `mongodb+srv://...`; `memory` = in-memory DB (non-production only)                                        |
| `MONGO_AUTO_INDEX`                                                                    | no             | true (dev/test), **false (prod)**  | in prod run `npm run db:indexes` on deploy; at boot the API logs an error if a critical unique index is missing |
| `CORS_ORIGINS`                                                                        | yes in prod    | http://localhost:3000              | comma-separated bare origins, credentials enabled. **Production: https only, no localhost, no wildcard**        |
| `JWT_SECRET`                                                                          | yes            | -                                  | >= 32 chars, also keys the CSRF HMAC. **Production: placeholder / low-entropy values rejected**                 |
| `COOKIE_DOMAIN`                                                                       | no             | -                                  |                                                                                                                 |
| `COOKIE_SAMESITE`                                                                     | no             | lax                                | `lax` / `strict` / `none` (`none` forces `Secure`; production always `Secure`)                                  |
| `SESSION_TTL_HOURS`                                                                   | no             | 12                                 |                                                                                                                 |
| `TRUST_PROXY`                                                                         | no             | 1                                  | proxy hops (Render = 1); affects client IP for rate limiting                                                    |
| `RATE_LIMIT_ENABLED`                                                                  | no             | true                               | `false` is rejected in production (tests only)                                                                  |
| `SHUTDOWN_TIMEOUT_MS`                                                                 | no             | 10000                              | hard exit if connections do not drain after SIGTERM/SIGINT                                                      |
| `LOG_LEVEL`                                                                           | no             | info                               | pino level                                                                                                      |
| `CLOUDINARY_CLOUD_NAME` / `_API_KEY` / `_API_SECRET`                                  | for uploads    | -                                  | all three needed, else `POST /uploads` -> 503 `UPLOADS_NOT_CONFIGURED`                                          |
| `RESEND_API_KEY`                                                                      | no             | -                                  | missing -> emails skipped and logged                                                                            |
| `EMAIL_FROM`                                                                          | no             | `Huurbaken <no-reply@example.com>` | must be a verified Resend sender                                                                                |
| `ADMIN_NOTIFY_EMAIL`                                                                  | no             | -                                  | recipient of new-lead / contact notifications                                                                   |
| `WEB_BASE_URL`                                                                        | no             | http://localhost:3000              | admin deep link in emails. Production: https                                                                    |
| `SEED_ADMIN_NAME` / `_EMAIL` / `_PASSWORD`                                            | for seed:admin | -                                  | never hardcoded                                                                                                 |
| `SANDBOX_DB_PORT` / `SANDBOX_API_PORT` / `SANDBOX_CORS_ORIGINS` / `SANDBOX_LOG_LEVEL` | no             | 27100 / 4010 / see Sandbox / warn  | only for `dev:sandbox`                                                                                          |

**Production checklist** (Render): `NODE_ENV=production`, `MONGODB_URI`, `JWT_SECRET` (`openssl rand -hex 48`), `CORS_ORIGINS=https://<web origin>`, `WEB_BASE_URL=https://<web origin>`, `COOKIE_SAMESITE=none` (web and API on different registrable domains; `lax` if they share one), `TRUST_PROXY=1`, Cloudinary x3, `RESEND_API_KEY`, `EMAIL_FROM`, `ADMIN_NOTIFY_EMAIL`. `render.yaml` at the repo root lists all keys (secrets `sync: false`).

## Conventions

- Success: `{ "success": true, "data": ..., "meta"?: PaginationMeta }`.
- Error: `{ "success": false, "error": { "code", "message", "details"? } }`. `details` maps field path -> array of i18n keys, e.g. `{"owner.email": ["validation.email"]}`. Zod default messages are normalised to `validation.required` / `validation.invalid`.
- Auth: HttpOnly cookie `hb_session` (JWT HS256 with admin id + `sessionVersion`; `Secure` in production; SameSite from env). Every cookie-authenticated non-GET request needs header `x-csrf-token` (value from login / `GET /auth/me`; HMAC-SHA256 of `adminId:sessionVersion` keyed by `JWT_SECRET`; constant-time compare). Logout bumps `sessionVersion`, so old cookies and CSRF tokens die immediately.
- Common error codes: `VALIDATION_ERROR` 400, `IDEMPOTENCY_KEY_REQUIRED|INVALID` 400, `INVALID_JSON` 400, `UNAUTHORIZED` 401, `INVALID_CREDENTIALS` 401, `CSRF_INVALID` 403, `INSUFFICIENT_ROLE` 403, `CORS_NOT_ALLOWED` 403, `NOT_FOUND` 404, `STATUS_CONFLICT` 409, `SESSION_CHANGED` 409, `FILE_TOO_LARGE`/`PAYLOAD_TOO_LARGE` 413, `RATE_LIMITED` 429, `UPLOADS_NOT_CONFIGURED` 503, `UPLOAD_FAILED` 502, `INTERNAL_ERROR` 500.
- Rate limits (per IP, in-memory): login 10 failed / 15 min; change-password 5 failed / 15 min; `POST /leads` 20 / 15 min; `POST /contact` 10 / 15 min; `POST /uploads` 60 / 15 min; CSV export 10 / min; everything 300 / min. JSON body limit 100 kB. **Multi-instance note:** counters live in process memory, so N replicas allow N x the limit; use a shared store (e.g. Redis) before scaling out.
- Every response carries `X-Request-Id` (an incoming well-formed `X-Request-Id` is reused). All `/api/v1` responses are `Cache-Control: no-store`. Request bodies/queries containing `$`-prefixed or dotted keys are rejected with 400.

## Endpoints

| Method | Path                              | Auth                  | Description                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| ------ | --------------------------------- | --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| GET    | `/api/v1/`                        | public                | API info `{name, version, status, ...}`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| GET    | `/health` (also `/api/v1/health`) | public                | liveness, always 200 while the process runs (no DB access)                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| GET    | `/ready` (also `/api/v1/ready`)   | public                | readiness: pings MongoDB; `{status, db, uptime}`, 503 if DB down                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| POST   | `/leads`                          | public                | Create lead (needs `Idempotency-Key`); 201 `{leadNumber, createdAt}`; replay of same key -> 200 same body                                                                                                                                                                                                                                                                                                                                                                                                                             |
| GET    | `/leads`                          | admin                 | Paginated list -> `LeadListItemDto[]` + `meta`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| GET    | `/leads/export`                   | role admin            | CSV download, see below                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| GET    | `/leads/:id`                      | admin                 | `LeadDetailDto { lead, activities }` (activities newest first)                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| PATCH  | `/leads/:id/status`               | admin + CSRF          | Body `updateLeadStatusSchema`; returns updated `LeadDetailDto`. Same status = no-op 200                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| POST   | `/leads/:id/notes`                | admin + CSRF          | Body `addLeadNoteSchema`; 201 updated `LeadDetailDto`; activity `follow_up` if `isFollowUp` else `note_added`                                                                                                                                                                                                                                                                                                                                                                                                                         |
| DELETE | `/leads/:id`                      | **role admin** + CSRF | Permanently deletes the lead and its activities; best-effort Cloudinary asset deletion; `{deleted:true}`; 403 `INSUFFICIENT_ROLE` for agents                                                                                                                                                                                                                                                                                                                                                                                          |
| GET    | `/analytics/overview`             | admin                 | `AnalyticsOverviewDto`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| GET    | `/analytics/leads`                | admin                 | `AnalyticsLeadsDto` (optional `?months=1..24`, default 12; `monthly` = last N UTC months incl. the current one, oldest first, zero-filled, `YYYY-MM`; byStatus/byPropertyType/bySource zero-filled; byCity top 10)                                                                                                                                                                                                                                                                                                                    |
| POST   | `/auth/login`                     | public                | `{admin, csrfToken}` + sets cookie                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| POST   | `/auth/logout`                    | cookie                | Invalidates session, clears cookie. Needs CSRF header if the session is valid; with no/stale session it just clears the cookie                                                                                                                                                                                                                                                                                                                                                                                                        |
| GET    | `/auth/me`                        | admin                 | `{admin, csrfToken}`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| POST   | `/auth/change-password`           | admin + CSRF          | Body `changePasswordSchema` (`currentPassword`, `newPassword` >= 12). 200 `{changed:true, csrfToken}` + fresh `hb_session` cookie. **Replace the stored csrfToken with the returned one.** All other sessions are invalidated. 400 `INVALID_CREDENTIALS` (details `currentPassword: ["validation.passwordIncorrect"]`) for a wrong current password (400, not 401, so it is not mistaken for an expired session); 400 `VALIDATION_ERROR` with `newPassword: ["validation.passwordSame"]` if unchanged; limited to 5 failures / 15 min |
| POST   | `/contact`                        | public                | `contactMessageSchema`; 201 `{received:true}`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| GET    | `/contact`                        | admin                 | `?page&limit(<=100)&status` (new, read, answered); `ContactMessageDto[]` newest first + `meta`                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| GET    | `/contact/unread-count`           | admin                 | `{count}` = messages with status `new`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| GET    | `/contact/:id`                    | admin                 | one `ContactMessageDto`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| PATCH  | `/contact/:id/status`             | admin + CSRF          | `{status}` (new, read or answered) -> updated `ContactMessageDto`                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| POST   | `/uploads`                        | public                | multipart `file` + `kind=image                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        | document`; 201 `UploadedFileInput` |

### GET /leads query

`page`, `limit` (<=100), `search` (case-insensitive, regex-escaped; each whitespace token must match leadNumber / owner email / first / last name), `status`, `propertyType`, `city` (case-insensitive exact), `from`, `to` (date or ISO datetime; a date-only `to` includes that whole UTC day), `sortBy` (`createdAt|leadNumber|status|city`), `sortDir`.

### GET /leads/export

Same query/filters/sorting as `GET /leads` (`page`/`limit` are ignored), capped at 10 000 rows. Response: `text/csv; charset=utf-8` with UTF-8 BOM, CRLF line endings, `Content-Disposition: attachment; filename="huurbaken-leads-YYYY-MM-DD.csv"` (header exposed to CORS). Columns: `reference, createdAt, status, property type, street, house no, postal code, city, living area, units, construction year, condition, rented, tenants, monthly rent, owner type, name, email, phone, preferred contact`. Cells are RFC 4180 escaped; text cells starting with `=`, `+`, `-`, `@` (or tab/CR) get a leading `'` (CSV-injection guard; plain `+49 ...` phone numbers are exempt). `status`, `property type`, `owner type`, `condition`, `preferred contact` are the raw API codes; `rented` is `yes`/`no`. Each export writes an audit log line (admin id, row count). Rate limited (10/min).

### Examples

```bash
B=http://localhost:4000/api/v1

# create lead (key must be 16-128 chars; uuid recommended)
curl -i -X POST $B/leads -H 'content-type: application/json' \
  -H "Idempotency-Key: $(uuidgen)" -d '{
  "property":{"type":"apartment","address":{"street":"Teststraße","houseNumber":"1","postalCode":"10115","city":"Berlin"},
              "livingArea":80,"unitCount":1,"constructionYear":1990,"condition":"good"},
  "rental":{"isRented":false},
  "owner":{"type":"individual","firstName":"Erika","lastName":"Muster","email":"erika@example.com","phone":"+49 30 123456","preferredContactMethod":"email"},
  "consents":{"privacyAccepted":true},"locale":"nl"}'
# 201 {"success":true,"data":{"leadNumber":"HB-2026-000041","createdAt":"2026-12-06T13:39:04.851Z"}}

# validation error
# 400 {"success":false,"error":{"code":"VALIDATION_ERROR","message":"Validation failed","details":{"owner.email":["validation.email"]}}}

# admin login (cookie jar) + CSRF token
curl -c jar.txt -X POST $B/auth/login -H 'content-type: application/json' -d '{"email":"admin@example.com","password":"..."}'
CSRF=$(curl -s -b jar.txt $B/auth/me | python3 -c "import sys,json;print(json.load(sys.stdin)['data']['csrfToken'])")

curl -b jar.txt "$B/leads?status=new&city=berlin&search=erika&page=1&limit=20&sortBy=createdAt&sortDir=desc"
curl -b jar.txt $B/leads/<id>
curl -b jar.txt -X PATCH $B/leads/<id>/status -H 'content-type: application/json' -H "x-csrf-token: $CSRF" \
  -d '{"status":"under_review","note":"First call done"}'
curl -b jar.txt -X POST $B/leads/<id>/notes -H 'content-type: application/json' -H "x-csrf-token: $CSRF" \
  -d '{"text":"Call back Monday","isFollowUp":true}'
curl -b jar.txt $B/analytics/overview     # {"totalLeads":42,"newLeads":5,"underReview":13,"qualified":5,"converted":8,"conversionRate":19}
curl -b jar.txt $B/analytics/leads
curl -b jar.txt "$B/leads/export?status=new" -o leads.csv
curl -b jar.txt "$B/analytics/leads?months=6"
curl -b jar.txt "$B/contact?status=new&limit=20"; curl -b jar.txt $B/contact/unread-count
curl -b jar.txt -X PATCH $B/contact/<id>/status -H 'content-type: application/json' -H "x-csrf-token: $CSRF" -d '{"status":"answered"}'
curl -b jar.txt -X POST $B/auth/change-password -H 'content-type: application/json' -H "x-csrf-token: $CSRF" \
  -d '{"currentPassword":"...","newPassword":"at-least-12-characters"}'   # -> {"changed":true,"csrfToken":"<use this from now on>"}
curl -b jar.txt -X DELETE $B/leads/<id> -H "x-csrf-token: $CSRF"          # admin role only -> {"deleted":true}
curl -b jar.txt -X POST $B/auth/logout -H "x-csrf-token: $CSRF"

# upload
curl -F kind=image -F "file=@photo.jpg;type=image/jpeg" $B/uploads
# 201 {"success":true,"data":{"url":"https://res.cloudinary.com/...","publicId":"huurbaken/image/...","kind":"image","originalName":"photo.jpg","mimeType":"image/jpeg","size":12345}}
# 503 UPLOADS_NOT_CONFIGURED when Cloudinary env vars are missing
```

## Behaviour notes

- **Lead numbers**: `HB-<year>-<6-digit seq>` from an atomic per-year counter (`counters` collection, `lead-<year>`). Gaps are possible (e.g. a rejected duplicate race consumes a number).
- **Idempotency**: unique sparse index on `leads.idempotencyKey` (never returned). Concurrent same-key requests: one 201, the rest 200 with the same body.
- **Honeypot** `website` (leads + contact): if non-empty, the API answers with a fake 201 and stores nothing.
- **Uploaded files in leads**: `files[]` URLs must be `https://res.cloudinary.com/<CLOUDINARY_CLOUD_NAME>/...` with `publicId` starting `huurbaken/`, otherwise 400 `files: ["validation.invalidFile"]` (blocks arbitrary URLs in the admin UI).
- **Uploads**: memory storage, 10 MB, ext + declared mime + magic bytes (JPEG/PNG/WEBP/PDF) must agree; Cloudinary folder `huurbaken/<kind>`, `resource_type` `image` for images and `raw` for documents. Validation runs before the configuration check, so bad files get 400 even when unconfigured.
- **Emails**: Resend, 2 retries (0.5 s, 2 s), never thrown to requests, sent after the DB write. Admin mail: reference, property type, city, owner name, link `WEB_BASE_URL/admin/leads/<id>` (no phone, files, documents). Owner mail in lead `locale` (nl/en), reference number only, no promises.
- Mongoose `sanitizeFilter` is on; all filter input is zod-validated and search is regex-escaped.
- **Security headers**: helmet with an API-only CSP (`default-src 'none'; frame-ancestors 'none'`), `Referrer-Policy: no-referrer`, HSTS in production, `X-Powered-By` removed, gzip/br compression.
- **CSRF audit**: every cookie-authenticated non-GET route goes through `requireAdmin`, which enforces `x-csrf-token` (HMAC bound to admin id + sessionVersion, `timingSafeEqual`). Public POSTs (`/leads`, `/contact`, `/uploads`, `/auth/login`) carry no cookie authority. `/auth/logout` verifies CSRF whenever a valid session exists. Role `admin` is additionally required for `DELETE /leads/:id` and `GET /leads/export`. JWTs are HS256 pinned (`alg: none` rejected), issuer checked, and die when `sessionVersion` changes (logout, password change/reset).
- **Logging**: pino JSON, one line per request (id, method, path **without query string**, status, ms). Cookies, authorization, CSRF header, passwords and e-mail/phone/owner/body fields are redacted. Audit lines (`audit:true`: `lead.delete`, `lead.export`, `auth.change_password`) contain admin id and lead number only, never personal data. Health/ready probes are not logged.
- **Process**: SIGTERM/SIGINT stop accepting connections, drain, close Mongoose, exit 0 (hard exit after `SHUTDOWN_TIMEOUT_MS`). `unhandledRejection` is logged; `uncaughtException` triggers a graceful shutdown with exit 1. Keep-alive 65 s, request timeout 60 s.
- **Indexes**: `autoIndex` is off in production. `npm run db:indexes` (`node dist/scripts/sync-indexes.js`) creates declared indexes and drops stale ones; idempotent. Idempotency keys live on the lead (`leads.idempotencyKey`, unique sparse) and are kept for the lifetime of the lead, so there is no separate TTL collection to clean.
- **Uploads**: besides ext/mime/magic-byte checks the filename is sanitised (basename, control chars stripped), Cloudinary assets get `unique_filename`, folder `huurbaken/<kind>` and tags `huurbaken`, `public-upload`. Files uploaded but never attached to a lead are orphans: periodically delete `public-upload` assets older than 7 days that no lead references (Cloudinary Admin API / console). Deleting a lead removes its assets best-effort (failures are logged as `failed to delete Cloudinary asset`).
- **Emails** (Resend, 2 retries with 0.5 s / 2 s backoff +-20 % jitter): owner mail in the lead's locale (nl/en), admin mail in English; HTML (lang attribute, semantic headings, high contrast, no images) plus a plain-text alternative; owner mail contains the first name and reference only, admin mail reference, type, city, owner name and an admin link. Delivery failures never reach the request; they are logged at `error` with `emailFailure:true` and counted in-process (`emailStats`), recipients are never logged. Without a persistent outbox, a failed mail is not re-sent automatically: alert on `emailFailure` log lines and re-send manually from the admin UI data.
- **Docker**: `apps/api/Dockerfile` (multi-stage, non-root `node` user, HEALTHCHECK on `/health`). Build context is the repo root: `docker build -f apps/api/Dockerfile -t huurbaken-api .`. Root `.dockerignore` keeps `.env*` and build output out of the image. `render.yaml` (repo root) defines both services; the API runs `sync-indexes` as pre-deploy command.
