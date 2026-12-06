import type { MetadataRoute } from "next";
import { routing, type AppPathname } from "@/i18n/routing";
import { absoluteUrl } from "@/lib/seo";

const ROUTES: AppPathname[] = [
  "/",
  "/about",
  "/how-it-works",
  "/sell-property",
  "/contact",
  "/privacy-policy",
  "/legal-notice",
];

export default function sitemap(): MetadataRoute.Sitemap {
  const lastModified = new Date();
  return ROUTES.flatMap((route) =>
    routing.locales.map((locale) => ({
      url: absoluteUrl(locale, route),
      lastModified,
      changeFrequency: route === "/" ? ("weekly" as const) : ("monthly" as const),
      priority: route === "/" ? 1 : route === "/sell-property" ? 0.9 : 0.6,
      alternates: {
        languages: Object.fromEntries(routing.locales.map((l) => [l, absoluteUrl(l, route)])),
      },
    })),
  );
}
