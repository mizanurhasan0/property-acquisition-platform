import type { Metadata, Viewport } from "next";
import { Cormorant_Garamond, Jost } from "next/font/google";
import { notFound } from "next/navigation";
import { hasLocale, NextIntlClientProvider } from "next-intl";
import { getMessages, getTranslations, setRequestLocale } from "next-intl/server";
import type { ReactNode } from "react";
import "../../globals.css";
import { Footer } from "@/components/site/footer";
import { Header } from "@/components/site/header";
import { RevealObserver } from "@/components/site/reveal-observer";
import { routing, type AppLocale } from "@/i18n/routing";
import { jsonLdString, siteUrl } from "@/lib/seo";

const cormorant = Cormorant_Garamond({
  subsets: ["latin"],
  // Only weight 500 is used (headings, .font-heading, marquee). Dropping 400 saves two preloaded font files.
  weight: ["500"],
  style: ["normal", "italic"],
  variable: "--font-cormorant",
  display: "swap",
});
const jost = Jost({ subsets: ["latin"], variable: "--font-jost", display: "swap" });

/** Namespaces only used by server components of this site; not shipped to the browser. */
const SERVER_ONLY_NAMESPACES = ["home", "about", "howItWorks", "legal", "metadata"];

/**
 * Runs synchronously right after the body markup, before first paint: reveals `[data-reveal]` blocks that are
 * already inside the viewport so above-the-fold copy is painted immediately (no fade, no wait for hydration).
 * Everything below the fold is still revealed by RevealObserver while scrolling.
 */
const REVEAL_NOW =
  "(function(){var h=window.innerHeight*0.94;document.querySelectorAll('[data-reveal]').forEach(function(e){var r=e.getBoundingClientRect();if(r.top<h&&r.bottom>0)e.classList.add('in')})})()";

/** Marks the document as script-enabled before first paint so reveal animations can start hidden. */
const JS_FLAG = "document.documentElement.classList.add('js')";

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export const viewport: Viewport = { themeColor: "#f7ece0", width: "device-width", initialScale: 1 };

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) return {};
  const t = await getTranslations({ locale, namespace: "metadata" });
  return {
    metadataBase: new URL(siteUrl()),
    title: { default: t("home.title"), template: `%s | ${t("siteName")}` },
    description: t("home.description"),
    applicationName: t("siteName"),
  };
}

export default async function LocaleLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  const all = (await getMessages()) as Record<string, unknown>;
  const clientMessages = Object.fromEntries(
    Object.entries(all).filter(([ns]) => !SERVER_ONLY_NAMESPACES.includes(ns)),
  );
  const t = await getTranslations({ locale, namespace: "metadata" });
  const base = siteUrl();
  const jsonLd = [
    {
      "@context": "https://schema.org",
      "@type": "Organization",
      "@id": `${base}/#organization`,
      name: t("siteName"),
      url: `${base}/${locale as AppLocale}`,
      logo: `${base}/brand/logo-mark-512.png`,
      description: t("home.description"),
    },
    {
      "@context": "https://schema.org",
      "@type": "WebSite",
      "@id": `${base}/#website`,
      name: t("siteName"),
      url: `${base}/${locale as AppLocale}`,
      inLanguage: locale,
      publisher: { "@id": `${base}/#organization` },
    },
  ];

  return (
    <html
      lang={locale}
      className={`${cormorant.variable} ${jost.variable}`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: JS_FLAG }} />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: jsonLdString(jsonLd) }}
        />
      </head>
      <body className="flex min-h-screen flex-col">
        <NextIntlClientProvider locale={locale} messages={clientMessages}>
          <SkipLink />
          <Header />
          <main id="main" tabIndex={-1} className="flex-1 focus:outline-none">
            {children}
          </main>
          <Footer />
          <RevealObserver />
          <script dangerouslySetInnerHTML={{ __html: REVEAL_NOW }} />
        </NextIntlClientProvider>
      </body>
    </html>
  );
}

async function SkipLink() {
  const t = await getTranslations("common.a11y");
  return (
    <a
      href="#main"
      className="sr-only z-[60] rounded-full bg-ink px-5 py-3 text-sm font-medium text-cream focus:not-sr-only focus:fixed focus:left-4 focus:top-4"
    >
      {t("skipToContent")}
    </a>
  );
}
