import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { CtaBand } from "@/components/site/cta-band";
import { FaqSection } from "@/components/site/home/faq-section";
import { HeroSection } from "@/components/site/home/hero-section";
import { PropertyTypesSection } from "@/components/site/home/property-types-section";
import { StepsSection } from "@/components/site/home/steps-section";
import { TrustSection } from "@/components/site/home/trust-section";
import { WhySection } from "@/components/site/home/why-section";
import { routing, type AppLocale } from "@/i18n/routing";
import { buildMetadata } from "@/lib/seo";

type Params = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) return {};
  const t = await getTranslations({ locale, namespace: "metadata.home" });
  return buildMetadata({
    locale: locale as AppLocale,
    route: "/",
    title: t("title"),
    description: t("description"),
  });
}

export default async function HomePage({ params }: Params) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  const t = await getTranslations("home");

  return (
    <>
      <HeroSection />
      <TrustSection />
      <PropertyTypesSection />
      <StepsSection />
      <WhySection />
      <FaqSection locale={locale} />
      <CtaBand
        title={t("closing.title")}
        text={t("closing.text")}
        button={t("closing.button")}
        secondary={{ label: t("closing.secondary"), href: "/contact" }}
      />
    </>
  );
}
