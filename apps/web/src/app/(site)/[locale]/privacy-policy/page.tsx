import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { LegalDocument, type LegalSection } from "@/components/site/legal-document";
import { PageHeader } from "@/components/site/page-header";
import { routing, type AppLocale } from "@/i18n/routing";
import { COMPANY, companyAddress, legalUpdatedLabel } from "@/lib/company";
import { buildMetadata } from "@/lib/seo";

type Params = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) return {};
  const t = await getTranslations({ locale, namespace: "metadata.privacy" });
  return buildMetadata({
    locale: locale as AppLocale,
    route: "/privacy-policy",
    title: t("title"),
    description: t("description"),
  });
}

const KEYS = [
  "controller",
  "data",
  "purposes",
  "processors",
  "transfers",
  "retention",
  "rights",
  "security",
  "cookies",
  "changes",
] as const;

export default async function PrivacyPage({ params }: Params) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  const t = await getTranslations("legal");
  const entity = COMPANY.fictional ? `${COMPANY.name} (${t("fictionalSuffix")})` : COMPANY.name;
  const fill = (text: string) =>
    text
      .replaceAll("{entity}", entity)
      .replaceAll("{address}", companyAddress)
      .replaceAll("{email}", COMPANY.email);
  const sections: LegalSection[] = KEYS.map((k) => ({
    id: k,
    title: t(`privacy.sections.${k}.title`),
    body: (t.raw(`privacy.sections.${k}.body`) as string[]).map(fill),
  }));
  return (
    <>
      <PageHeader title={t("privacy.title")} intro={t("privacy.intro")} />
      <LegalDocument
        banner={
          COMPANY.fictional
            ? { title: t("demoBanner.title"), text: t("demoBanner.text") }
            : undefined
        }
        updated={t("updated", { date: legalUpdatedLabel(locale) })}
        toc={t("toc")}
        sections={sections}
      />
    </>
  );
}
