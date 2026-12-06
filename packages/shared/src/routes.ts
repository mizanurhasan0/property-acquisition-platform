import type { Locale } from "./constants";

/** Localized public pathnames. Keys are canonical route ids. */
export const PUBLIC_ROUTES = {
  home: { nl: "/", en: "/" },
  about: { nl: "/over-ons", en: "/about" },
  howItWorks: { nl: "/hoe-het-werkt", en: "/how-it-works" },
  sellProperty: { nl: "/verkoop-uw-woning", en: "/sell-property" },
  contact: { nl: "/contact", en: "/contact" },
  privacy: { nl: "/privacy", en: "/privacy-policy" },
  legal: { nl: "/juridische-informatie", en: "/legal-notice" },
} as const satisfies Record<string, Record<Locale, string>>;

export type RouteId = keyof typeof PUBLIC_ROUTES;

export const localizedPath = (route: RouteId, locale: Locale): string => {
  const p = PUBLIC_ROUTES[route][locale];
  return p === "/" ? `/${locale}` : `/${locale}${p}`;
};
