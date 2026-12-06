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
  const t = await getTranslations({ locale, namespace: "metadata.legal" });
  return buildMetadata({
    locale: locale as AppLocale,
    route: "/legal-notice",
    title: t("title"),
    description: t("description"),
  });
}

const FIELDS = [
  "entity",
  "address",
  "representative",
  "register",
  "vat",
  "email",
  "phone",
  "responsible",
] as const;
const KEYS = ["liability", "links", "copyright", "dispute"] as const;

export default async function LegalNoticePage({ params }: Params) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  const t = await getTranslations("legal");
  const sections: LegalSection[] = KEYS.map((k) => ({
    id: k,
    title: t(`legalNotice.sections.${k}.title`),
    body: t.raw(`legalNotice.sections.${k}.body`) as string[],
  }));
  const values: Record<(typeof FIELDS)[number], string> = {
    entity: COMPANY.fictional ? `${COMPANY.name} (${t("fictionalSuffix")})` : COMPANY.name,
    address: companyAddress,
    representative: COMPANY.representative,
    register: COMPANY.register,
    vat: COMPANY.vat,
    email: COMPANY.email,
    phone: COMPANY.phone,
    responsible: `${COMPANY.representative}, ${companyAddress}`,
  };
  return (
    <>
      <PageHeader title={t("legalNotice.title")} intro={t("legalNotice.intro")} />
      <LegalDocument
        banner={
          COMPANY.fictional
            ? { title: t("demoBanner.title"), text: t("demoBanner.text") }
            : undefined
        }
        updated={t("updated", { date: legalUpdatedLabel(locale) })}
        toc={t("toc")}
        sections={sections}
        leadSection={{ id: "provider", title: t("legalNotice.providerTitle") }}
      >
        <section aria-labelledby="sec-provider" className="mt-12 border-t border-line pt-10">
          <h2 id="sec-provider" className="text-3xl md:text-4xl">
            {t("legalNotice.providerTitle")}
          </h2>
          <dl className="mt-6 divide-y divide-line border-y border-line">
            {FIELDS.map((f) => (
              <div key={f} className="grid gap-1 py-4 sm:grid-cols-[16rem_1fr] sm:gap-6">
                <dt className="text-sm font-medium text-muted">{t(`legalNotice.fields.${f}`)}</dt>
                <dd>{values[f]}</dd>
              </div>
            ))}
          </dl>
        </section>
      </LegalDocument>
    </>
  );
}
