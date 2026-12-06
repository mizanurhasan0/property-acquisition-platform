# Launch guide (step by step)

Order matters: **Atlas → API (Render) → Web (Vercel) → admin → smoke test.**

## 1. MongoDB Atlas

1. Database Access: user with readWrite on `huurbaken`. Rotate any password that was shared in chat. URL-encode special characters (`@` → `%40`).
2. Network Access: allow `0.0.0.0/0` (Render free instances have no fixed IP) or Render's outbound IPs.
3. URI: `mongodb+srv://<user>:<pass>@<cluster>/huurbaken?retryWrites=true&w=majority`

## 2. API on Render (Blueprint: `render.yaml`)

Create a Web Service from the repo (or "New → Blueprint"). Required env vars:
`NODE_ENV=production`, `MONGODB_URI`, `JWT_SECRET` (`openssl rand -hex 32`), `CORS_ORIGINS=https://<your-web-domain>`, `COOKIE_SAMESITE=lax`, `WEB_BASE_URL=https://<your-web-domain>`, `TRUST_PROXY=1`.
Optional but recommended: `CLOUDINARY_CLOUD_NAME/API_KEY/API_SECRET` (uploads), `RESEND_API_KEY`, `EMAIL_FROM` (verified domain), `ADMIN_NOTIFY_EMAIL` (emails).
Then run once (Render shell): `SEED_ADMIN_EMAIL=… SEED_ADMIN_PASSWORD=… npm run seed:admin -w @huurbaken/api`.
Check `https://<api>/api/v1/health`.

## 3. Web on Vercel

Import the repo, **Root Directory = `apps/web`** (enable "Include source files outside of the Root Directory"). Env vars:
`NEXT_PUBLIC_API_URL=https://<api>/api/v1`, `API_INTERNAL_URL=https://<api>`, `NEXT_PUBLIC_SITE_URL=https://<web-domain>`.

## 4. Smoke test (live)

`/nl`, `/en`, language switch, submit a test lead end to end, see it in `/admin`, change status, check email (if configured), `/sitemap.xml`, `/robots.txt`.

## 5. Before sharing the link

Change the Atlas password if it was exposed, confirm `https` everywhere and cookies `Secure`.
