import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Container } from "@/components/site/container";
import { CtaBand } from "@/components/site/cta-band";
import { PageHeader } from "@/components/site/page-header";
import { Reveal } from "@/components/site/reveal";
import { ScrollTimeline } from "@/components/site/scroll-timeline";
import { routing, type AppLocale } from "@/i18n/routing";
import { buildMetadata } from "@/lib/seo";

type Params = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) return {};
  const t = await getTranslations({ locale, namespace: "metadata.howItWorks" });
  return buildMetadata({
    locale: locale as AppLocale,
    route: "/how-it-works",
    title: t("title"),
    description: t("description"),
  });
}

const STEPS = ["share", "review", "contact", "explore"] as const;
const NOTES = ["binding", "tenancy", "notary", "nopromises"] as const;

export default async function HowItWorksPage({ params }: Params) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  const t = await getTranslations("howItWorks");

  return (
    <>
      <PageHeader title={t("header.title")} intro={t("header.intro")} />

      <section className="py-24 md:py-32" aria-labelledby="timeline-title">
        <Container className="grid items-start gap-14 lg:grid-cols-12">
          <div className="lg:sticky lg:top-32 lg:col-span-4 lg:self-start">
            <h2 id="timeline-title" className="text-balance text-4xl leading-[1.05] md:text-6xl">
              {t("timeline.title")}
            </h2>
            <p className="mt-7 max-w-sm text-lg leading-relaxed text-muted">
              {t("timeline.intro")}
            </p>
          </div>
          <div className="lg:col-span-7 lg:col-start-6">
            <ScrollTimeline
              items={STEPS.map((k, i) => ({
                id: k,
                title: t(`steps.${k}.title`),
                text: t(`steps.${k}.text`),
                note: t(`steps.${k}.you`),
                stepLabel: t("stepLabel", { number: i + 1 }),
              }))}
            />
          </div>
        </Container>
      </section>

      <section className="bg-sand py-24 md:py-32">
        <Container className="grid gap-12 lg:grid-cols-12">
          <Reveal className="lg:col-span-4">
            <h2 className="text-balance text-4xl leading-[1.05] md:text-6xl">
              {t("expect.title")}
            </h2>
          </Reveal>
          <div className="lg:col-span-7 lg:col-start-6">
            <dl className="border-t border-ink/20">
              {NOTES.map((k, i) => (
                <Reveal key={k} delay={i * 80} className="border-b border-ink/20 py-8">
                  <dt className="font-heading text-3xl">{t(`expect.items.${k}.title`)}</dt>
                  <dd className="mt-3 max-w-xl leading-relaxed text-ink/80">
                    {t(`expect.items.${k}.text`)}
                  </dd>
                </Reveal>
              ))}
            </dl>
            <p className="mt-6 text-sm text-ink/80">{t("expect.disclaimer")}</p>
          </div>
        </Container>
      </section>

      <CtaBand title={t("cta.title")} text={t("cta.text")} button={t("cta.button")} />
    </>
  );
}
