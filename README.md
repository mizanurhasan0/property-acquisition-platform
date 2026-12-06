# Huurbaken — Property Acquisition Platform

Lead-generation platform for a (fictional) German residential property acquisition company. Not a marketplace: owners submit property details, the acquisition team reviews them in an admin dashboard.

**Live demo:** https://huurbaken-inky.vercel.app · **Admin:** https://huurbaken-inky.vercel.app/admin/login (the login page shows a demo account with a one-click "Auto login" button).

## About the project

Huurbaken buys rented residential property in Germany directly from owners. Visitors fill in a short multi-step form (property type, address, rental situation, contact details); each submission becomes a lead. The acquisition team signs in to the admin dashboard to review leads, change their status, add notes, read contact messages, export data and see analytics. The public site is bilingual (Dutch default, English) and built for speed and accessibility (Lighthouse 100 on public pages, measured locally).

## Screenshots

| Home | Sell your property (form) |
| --- | --- |
| ![Home](docs/screenshots/home.png) | ![Sell form](docs/screenshots/sell-property-form.png) |

| How it works | Admin login |
| --- | --- |
| ![How it works](docs/screenshots/how-it-works.png) | ![Admin login](docs/screenshots/admin-login.png) |

| Admin dashboard | Admin leads |
| --- | --- |
| ![Dashboard](docs/screenshots/admin-dashboard.png) | ![Leads](docs/screenshots/admin-leads.png) |

| Part                      | Path              | Stack                                                                                                    |
| ------------------------- | ----------------- | -------------------------------------------------------------------------------------------------------- |
| Web (public site + admin) | `apps/web`        | Next.js App Router, TypeScript, Tailwind v4, next-intl (nl default, en), React Hook Form + Zod, Recharts |
| API                       | `apps/api`        | Express, TypeScript, Mongoose, Zod, Argon2id, Cloudinary, Resend                                         |
| Shared contracts          | `packages/shared` | Zod schemas, DTO types, constants, localized routes                                                      |
| Docs                      | `docs/`           | architecture, API, design system, [ADRs](docs/adr/README.md)                                             |

## Local development

```bash
npm install
npm run build:shared
cp apps/api/.env.example apps/api/.env      # set MONGODB_URI (or MONGODB_URI=memory for a throwaway DB), JWT_SECRET (>=32 chars)
cp apps/web/.env.example apps/web/.env.local
# create an admin (credentials come from env, never hardcoded)
SEED_ADMIN_EMAIL=you@example.com SEED_ADMIN_PASSWORD='a-long-password' npm run seed:admin
npm run dev:api    # http://localhost:4000/api/v1/health
npm run dev:web    # http://localhost:3000  → /nl, /en, /admin
```

Without a local MongoDB use `npm run dev:sandbox -w @huurbaken/api` (empty in-memory DB + a throwaway admin; create all data through the real forms). See `docs/launch-summary.md` and `docs/launch-guide.md`.

Checks: `npm run typecheck`, `npm run lint` (ESLint, zero warnings expected), `npm run format:check` (Prettier; `npm run format` fixes), `npm run build`, `npm run test:e2e`.

### End-to-end tests (Playwright)

`npm run test:e2e` starts its **own** throwaway stack (in-memory MongoDB + API on port 4020, production build of the web app on port 3420 in `apps/web/.next-e2e`), runs the suite in headless Chrome and tears everything down. No `.env` files, Atlas or third-party keys are used; the admin password is generated per run. It needs Google Chrome installed; otherwise run `npx playwright install chromium` once and set `E2E_CHANNEL=chromium`. Tests live in `apps/web/e2e/`; `npm run test:e2e:report -w @huurbaken/web` opens the HTML report, and failed tests keep traces in `apps/web/test-results/`. For fast iteration against servers you started yourself see `apps/web/playwright.config.ts` (`E2E_REUSE=1`). Rationale: [ADR 0010](docs/adr/0010-sandbox-stack-and-test-strategy.md).

## Environment variables

See `apps/api/.env.example` and `apps/web/.env.example`. Uploads need `CLOUDINARY_*`; emails need `RESEND_API_KEY`, `EMAIL_FROM`, `ADMIN_NOTIFY_EMAIL`. When unset, uploads return 503 and emails are skipped with a log line — leads are still saved.

## Deployment

1. **MongoDB Atlas**: create a cluster + DB user, allow the API host's IPs, copy the URI.
2. **API (Render/Railway)**: root `apps/api` with the monorepo installed; build `npm install && npm run build:shared && npm run build -w @huurbaken/api`, start `node apps/api/dist/server.js`. Set `NODE_ENV=production`, `MONGODB_URI`, `JWT_SECRET`, `CORS_ORIGINS=https://<web-domain>`, Cloudinary and email vars, `WEB_BASE_URL`. Run `seed:admin` once.
3. **Web (Vercel)**: project root `apps/web` (include files outside root enabled), set `NEXT_PUBLIC_API_URL=https://<api>/api/v1`, `API_INTERNAL_URL=https://<api>`, `NEXT_PUBLIC_SITE_URL=https://<web-domain>`. Admin API calls are proxied same-origin via a Next rewrite so the session cookie is first-party.

Status of external integrations (Atlas, Cloudinary, Resend, Vercel, Render) is documented honestly in `docs/architecture.md`: they are implemented but need your credentials to be verified live.

## Legal pages

Imprint/privacy pages are templates; company details are marked "to be completed by the operator".

## Brand identity

![Huurbaken logo](apps/web/public/brand/logo-dark.svg)

- **Logo files (SVG):** `apps/web/public/brand/logo-dark.svg` (for light backgrounds), `logo-light.svg` (for dark backgrounds), `logo-mark.svg` (symbol only). PNG marks: `logo-mark-512.png`, `icon-192.png`, `icon-512.png`.
- **Favicon:** `apps/web/src/app/icon.svg` (plus `apple-icon.png`, served automatically by Next.js).
- **Color codes (Terracotta theme):**

| Role              | Name         | Hex       |
| ----------------- | ------------ | --------- |
| Brand / primary   | Terracotta   | `#B8512F` |
| Brand hover       | Deep Clay    | `#9D4125` |
| Brand soft tint   | Soft Peach   | `#F3D5B8` |
| Background        | Cream        | `#F7ECE0` |
| Surface           | Sand         | `#EFDCC6` |
| Text / dark       | Ink          | `#3A2418` |
| Dark surface      | Ink Deep     | `#2A1A11` |
| Muted text        | Muted Clay   | `#85634F` |
| Borders           | Line         | `#E4CDB8` |

- **Fonts:** Cormorant Garamond (headings, weight 500) and Jost (body and UI), both loaded through `next/font`.
- Details: `docs/design-system.md`.
