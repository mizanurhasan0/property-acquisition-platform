# 0005. next-intl localized pathnames with canonical English folders

**Status:** Accepted

## Context

The audience is Dutch-speaking owners of German property, with an English version. Dutch URLs (`/nl/hoe-het-werkt`) help trust and search; English URLs (`/en/how-it-works`) are expected for English. Folder names in the App Router cannot be translated per locale.

## Decision

- Locale prefix always present (`/nl`, `/en`); `nl` is the default and `/` redirects to it.
- App Router folders use the English names as canonical route keys. next-intl `pathnames` maps each key to its Dutch and English URL. The mapping table (`PUBLIC_ROUTES`) lives in `packages/shared` so the web app, sitemap and tests share it.
- The language switcher navigates to the _same canonical route_ in the other locale, so `/nl/hoe-het-werkt` becomes `/en/how-it-works`, not the home page.
- No locale cookie: the site sets no cookies for visitors (see 0009). The URL is the only source of truth.
- Admin is English-only, outside the locale tree, and excluded from the middleware matcher.

## Consequences

- (+) Clean, shareable, indexable URLs per language, with hreflang-style alternates.
- (+) Adding a page means adding one folder and one row in the table; the type system flags missing locales.
- (-) Developers must remember that the folder name is not the Dutch URL; the shared table is the reference.
- (-) Without a cookie there is no "remember my language" across visits; first-time routing is by URL only.
