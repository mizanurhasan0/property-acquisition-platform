import { defineRouting } from "next-intl/routing";
// Deep imports on purpose: the package barrel also re-exports the zod schemas, which would land in every page bundle.
import { DEFAULT_LOCALE, LOCALES } from "@huurbaken/shared/dist/constants";
import { PUBLIC_ROUTES } from "@huurbaken/shared/dist/routes";

/** Canonical keys are the English paths (= folder names under app/(site)/[locale]). */
export const routing = defineRouting({
  locales: [...LOCALES],
  defaultLocale: DEFAULT_LOCALE,
  localePrefix: "always",
  // No locale cookie: the site sets no cookies for visitors (see privacy policy).
  localeCookie: false,
  pathnames: {
    "/": "/",
    "/about": { nl: PUBLIC_ROUTES.about.nl, en: PUBLIC_ROUTES.about.en },
    "/how-it-works": { nl: PUBLIC_ROUTES.howItWorks.nl, en: PUBLIC_ROUTES.howItWorks.en },
    "/sell-property": { nl: PUBLIC_ROUTES.sellProperty.nl, en: PUBLIC_ROUTES.sellProperty.en },
    "/contact": { nl: PUBLIC_ROUTES.contact.nl, en: PUBLIC_ROUTES.contact.en },
    "/privacy-policy": { nl: PUBLIC_ROUTES.privacy.nl, en: PUBLIC_ROUTES.privacy.en },
    "/legal-notice": { nl: PUBLIC_ROUTES.legal.nl, en: PUBLIC_ROUTES.legal.en },
  },
});

export type AppLocale = (typeof routing.locales)[number];
export type AppPathname = keyof typeof routing.pathnames;
