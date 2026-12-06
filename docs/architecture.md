# Huurbaken — Architecture & Contracts

Monorepo (npm workspaces): `apps/api` (Express+Mongoose), `apps/web` (Next.js App Router), `packages/shared` (types, zod schemas, constants — build with `npm run build:shared`; import as `@huurbaken/shared`).

## API conventions (prefix `/api/v1`)

- Success: `{ success: true, data, meta? }` (meta = PaginationMeta for lists). Error: `{ success:false, error:{ code, message, details? } }` (`details` = field → array of i18n keys, e.g. `validation.email`).
- Zod schemas in shared are the single source of validation; messages are i18n KEYS translated by the web app.
- Auth: admin logs in with `POST /auth/login` → sets HttpOnly cookie `hb_session` (JWT, SameSite per env, Secure in prod) and returns `{ admin, csrfToken }`. All admin mutations (POST/PATCH/DELETE with cookie) require header `x-csrf-token` = csrfToken (also returned by `GET /auth/me`). Logout invalidates session server-side (sessionVersion / token revocation).
- `POST /leads` requires header `Idempotency-Key` (uuid). Same key → same stored lead returned (HTTP 200), never a duplicate. Returns only `{ leadNumber, createdAt }` — no private data. Lead numbers look like `HB-2026-000123`.
- `POST /uploads` is public, multipart field `file` + field `kind` (`image|document`), validates ext, mime, size and magic bytes, stores in Cloudinary, returns `UploadedFileInput`-shaped JSON `{url, publicId, kind, originalName, mimeType, size}`. Rate limited.
- Admin endpoints: leads list/detail/status/notes, analytics, auth/me. Public: POST leads, contact, uploads, auth/login.
- Web admin calls go through a same-origin Next rewrite `/api/v1/* → API_INTERNAL_URL` so cookies are first-party. Public calls go straight to `NEXT_PUBLIC_API_URL`.

## Web conventions

- Tailwind v4 tokens in `src/app/globals.css` (`bg-cream`, `bg-sand`, `text-ink`, `bg-brand`, `border-line`, `text-muted`, `font-heading` (Terracotta theme; see design-system.md)).
- UI primitives: `src/components/ui/{button,input,field}.tsx`.
- Large features are folders of focused modules (`components/admin/{lead-detail,leads-view,messages-view,settings-view,charts}/`, `components/property-form/`): pure logic lives in `use-*.ts` hooks / `*.ts` helpers, markup in small components, none over ~250 lines.
- API client: `src/lib/api/client.ts` (`apiRequest`, `ApiError`, `ADMIN_API_BASE`, `setCsrfToken`).
- Public site routes live in `src/app/(site)/[locale]/…` with canonical (English) folder names; next-intl `pathnames` map them to Dutch URLs (see `PUBLIC_ROUTES` in shared). Admin lives in `src/app/(admin)/admin/…`, English only, not localized, its own root layout.
- Admin API calls: `src/lib/api/admin/` (`core`, `auth`, `leads`, `contact`, `analytics`, re-exported from `index.ts`).
- Translations: `src/messages/{nl,en}/<namespace>.json`, merged by `src/i18n/request.ts` into one message object keyed by file name.
