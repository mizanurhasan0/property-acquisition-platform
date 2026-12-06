import { Check, X } from "lucide-react";
import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Container } from "@/components/site/container";
import { CtaBand } from "@/components/site/cta-band";
import { PageHeader } from "@/components/site/page-header";
import { Reveal } from "@/components/site/reveal";
import { routing, type AppLocale } from "@/i18n/routing";
import { buildMetadata } from "@/lib/seo";

type Params = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) return {};
  const t = await getTranslations({ locale, namespace: "metadata.about" });
  return buildMetadata({
    locale: locale as AppLocale,
    route: "/about",
    title: t("title"),
    description: t("description"),
  });
}

const PRINCIPLES = [
  "direct",
  "transparent",
  "personal",
  "careful",
  "respectful",
  "noPressure",
] as const;

export default async function AboutPage({ params }: Params) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  const t = await getTranslations("about");
  const doItems = t.raw("scope.do.items") as string[];
  const dontItems = t.raw("scope.dont.items") as string[];

  return (
    <>
      <PageHeader title={t("header.title")} intro={t("header.intro")} />

      <section className="py-24 md:py-32">
        <Container className="grid items-center gap-14 lg:grid-cols-12 lg:gap-20">
          <Reveal className="lg:col-span-6">
            <h2 className="text-balance text-4xl leading-[1.05] md:text-6xl">
              {t("approach.title")}
            </h2>
            <p className="mt-8 max-w-xl text-xl leading-relaxed">{t("approach.p1")}</p>
            <p className="mt-5 max-w-xl text-lg leading-relaxed text-muted">{t("approach.p2")}</p>
          </Reveal>
          <Reveal
            delay={120}
            className="relative mx-auto aspect-[4/5] w-full max-w-md overflow-hidden rounded-t-[999px] lg:col-span-5 lg:col-start-8 lg:mx-0 lg:max-w-none"
          >
            <Image
              src="/images/facade-red.jpg"
              alt=""
              fill
              priority
              sizes="(min-width: 1024px) 36vw, 90vw"
              className="object-cover object-[50%_35%]"
            />
          </Reveal>
        </Container>
      </section>

      <section data-dark className="bg-ink text-cream">
        <Container className="py-24 md:py-32">
          <h2 className="max-w-2xl text-balance text-4xl leading-[1.05] text-cream md:text-6xl">
            {t("principles.title")}
          </h2>
          <div className="mt-16 grid border-t border-cream/20 md:grid-cols-2 lg:grid-cols-3">
            {PRINCIPLES.map((k, i) => (
              <Reveal
                key={k}
                delay={(i % 3) * 90}
                className="border-b border-cream/20 py-9 md:pr-10"
              >
                <span className="font-heading text-xl italic text-brand-soft" aria-hidden="true">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <h3 className="mt-2 text-3xl text-cream">{t(`principles.items.${k}.title`)}</h3>
                <p className="mt-3 leading-relaxed text-cream/85">
                  {t(`principles.items.${k}.text`)}
                </p>
              </Reveal>
            ))}
          </div>
        </Container>
      </section>

      <section className="py-24 md:py-32">
        <Container>
          <h2 className="text-balance text-4xl leading-[1.05] md:text-6xl">{t("scope.title")}</h2>
          <div className="mt-14 grid gap-12 md:grid-cols-2 md:gap-20">
            {(
              [
                ["do", doItems, Check],
                ["dont", dontItems, X],
              ] as const
            ).map(([key, items, Icon]) => (
              <Reveal key={key}>
                <h3 className="border-b border-ink pb-4 text-3xl">{t(`scope.${key}.title`)}</h3>
                <ul className="divide-y divide-line">
                  {items.map((item) => (
                    <li key={item} className="flex gap-4 py-5 leading-relaxed">
                      <Icon
                        className={
                          key === "do"
                            ? "mt-1 h-5 w-5 shrink-0 text-success"
                            : "mt-1 h-5 w-5 shrink-0 text-brand-dark"
                        }
                        aria-hidden="true"
                      />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </Reveal>
            ))}
          </div>
          <p className="mt-12 max-w-2xl text-sm leading-relaxed text-muted">{t("scope.note")}</p>
        </Container>
      </section>

      <CtaBand title={t("cta.title")} text={t("cta.text")} button={t("cta.button")} />
    </>
  );
}
