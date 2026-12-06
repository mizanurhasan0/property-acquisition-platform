import type { Metadata } from "next";
import { getPathname } from "@/i18n/navigation";
import { routing, type AppLocale, type AppPathname } from "@/i18n/routing";

const SITE_NAME = "Huurbaken";

export const siteUrl = (): string =>
  (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/$/, "");

/** Absolute URL of a localized route (route = canonical pathname key, e.g. '/how-it-works'). */
export function absoluteUrl(locale: AppLocale, route: AppPathname): string {
  const p = getPathname({ locale, href: route });
  return `${siteUrl()}${p === "/" ? "" : p}`;
}

function alternatesFor(locale: AppLocale, route: AppPathname) {
  const languages: Record<string, string> = {};
  for (const l of routing.locales) languages[l] = absoluteUrl(l, route);
  languages["x-default"] = absoluteUrl(routing.defaultLocale, route);
  return { canonical: absoluteUrl(locale, route), languages };
}

interface BuildMetadataInput {
  locale: AppLocale;
  /** Canonical pathname key, e.g. '/', '/about', '/sell-property'. */
  route: AppPathname;
  title: string;
  description: string;
  noIndex?: boolean;
}

/** Locale-aware metadata: title, description, openGraph, canonical, hreflang alternates. */
export function buildMetadata({
  locale,
  route,
  title,
  description,
  noIndex,
}: BuildMetadataInput): Metadata {
  const alternates = alternatesFor(locale, route);
  const isHome = route === "/";
  return {
    metadataBase: new URL(siteUrl()),
    title: isHome ? { absolute: title } : title,
    description,
    alternates,
    robots: noIndex ? { index: false, follow: false } : undefined,
    openGraph: {
      type: "website",
      siteName: SITE_NAME,
      title,
      description,
      url: alternates.canonical,
      locale: locale === "nl" ? "nl_NL" : "en_GB",
      alternateLocale: locale === "nl" ? ["en_GB"] : ["nl_NL"],
    },
    twitter: { card: "summary_large_image", title, description },
  };
}

/** Serialises JSON-LD safely for inline <script> use (escapes `<` so content cannot close the tag). */
export const jsonLdString = (data: unknown): string =>
  JSON.stringify(data).replace(/</g, "\\u003c");
