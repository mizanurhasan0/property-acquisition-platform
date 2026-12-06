# Huurbaken — Launch Summary (সামারি)

_Last verified locally: 2026-12-06. Typecheck ✔, `npm run build` ✔, API tests 54/54 ✔, web tests 14/14 ✔._

## 1. কী কী আছে / What exists

**Public site (nl default + en)** — Terracotta theme (Cormorant Garamond + Jost). Hero = curtain reveal + quick-start card (deep-links to the form), property-type arch panels, scroll-drawn timeline, bento "Why Huurbaken", FAQ accordion, About, How it works, Privacy, Legal notice (demo values, labelled fictional), localized 404/error pages, JSON-LD, OG image, sitemap, robots, hreflang, favicon + apple icon + manifest, outlined SVG logos.
**Property form (8 steps)** — validation, draft restore, deep-link prefill, uploads (optional; need Cloudinary), idempotency key, server-error mapping, retry, double-submit guard, honeypot, success only after backend 200/201.
**Admin** (`/admin`) — dashboard + analytics (real data), leads (search/filter/sort/paginate, CSV export, delete for GDPR), lead detail (status, notes, history, activity, files, print), messages inbox (contact form), settings (change password), 401/idle handling.
**API** — Express/Mongoose, argon2id, HttpOnly cookie + CSRF, rate limits, helmet, structured logs, graceful shutdown, health/ready, email templates (nl/en), Dockerfile, `render.yaml`, indexes script, 48 tests.

## 2. Bugs found & fixed (highlights)

Public: quick-start label showed raw key; timeline dotted line; global heading/focus rules overrode utilities; bento hole/contrast; marquee flicker under reduced motion; hero wrapped 5 lines at 1024; mobile menu switcher stretched; legal TOC missing entry; OG URL; LCP priority.
Form: server field errors now map to fields/steps; 429/500 messages + retry; same idempotency key on retry; upload retry + friendly 503; drag&drop outside zone; stale/corrupt draft; browser back/forward; beforeunload only during uploads; error summary a11y.
Admin: invalid date params crashed; stale debounced URL clobbering; pagination bounds; sticky header; mobile table → cards; double-submit guards; lightbox keyboard; drawer closes on route change.
API: seeding no longer overwrites existing admins; `$`/dotted keys rejected; CSV injection guard; empty-DB analytics (no NaN, zero-filled months).
Lead: removed an unsupported "about 5 minutes" claim from the form copy.

## 3. NOT verified (needs your credentials / a real device)

Cloudinary uploads (only validation + 503 path tested) · Resend email delivery · MongoDB Atlas (URI works, but production boot untested against Atlas) · Docker build · Render/Vercel deploy · prefers-reduced-motion in a browser · Safari/real touch devices · Lighthouse · admin: mobile drawer, print preview, agent role, lightbox with real files.

## 4. You must do (I cannot)

1. **Atlas**: rotate the password that was pasted in chat; use `apps/api/.env.atlas` as reference (gitignored) — the current `apps/api/.env` uses an in-memory DB (`MONGODB_URI=memory`) for local dev.
2. Create the real admin: `SEED_ADMIN_EMAIL=… SEED_ADMIN_PASSWORD=… npm run seed:admin -w @huurbaken/api` (against Atlas). Rotate later with `--reset-password`.
3. Create GitHub repo, push (`git init` has not been run; nothing committed).
4. Deploy: follow `docs/launch-guide.md` (Render API → Vercel web). Set `NEXT_PUBLIC_SITE_URL`.
5. Cloudinary + Resend keys (optional but needed for uploads/emails).
6. **Replace the company details** (legal notice / privacy policy / footer) in ONE place: `apps/web/src/lib/company.ts`. The current values are fictional placeholders.
7. Send HR: live HTTPS link, repo link, logo (`apps/web/public/brand/*`, `apps/web/src/app/icon.svg`), colors/fonts (README "Brand identity").

## 5. Run locally

```bash
npm install && npm run build:shared
npm run dev:sandbox -w @huurbaken/api     # EMPTY in-memory DB + throwaway admin (prints password), API :4010
# or: API on :4000 with SANDBOX_API_PORT=4000
npm run dev:web                             # http://localhost:3000/nl
```

## 6. Design prototypes (reference)

Prototype files were removed from `public/` to avoid shipping them.

## 7. Quality pass (latest)

- Lint (`--max-warnings 0`), Prettier, typecheck, build: green. No source file >250 lines.
- Tests: API 54/54, web 14/14, Playwright e2e 63/63 (`npm run test:e2e`, ~30 s, uses installed Chrome, own sandbox stack).
- Lighthouse (production build, localhost): Performance / Accessibility / Best Practices = 100 on all audited public pages, mobile + desktop; SEO 100 on indexable pages (admin + 404 are noindex by design). Axe: no violations on public pages.
- CSP is **report-only** (`next.config.ts`); switch the header name to `Content-Security-Policy` after checking reports on the live site.
- Decisions: `docs/adr/`. CI: `.github/workflows/ci.yml` (written, not yet run on GitHub).
- Known limits: rate limits/sessions in memory (Redis when scaling), emails not queued, only Chrome tested, Cloudinary/Resend/Atlas unverified live.
