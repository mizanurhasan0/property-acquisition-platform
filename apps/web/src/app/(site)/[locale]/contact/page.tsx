import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { ArrowRight } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { ContactForm } from "@/components/contact/contact-form";
import { Container } from "@/components/site/container";
import { PageHeader } from "@/components/site/page-header";
import { Link } from "@/i18n/navigation";
import { routing, type AppLocale } from "@/i18n/routing";
import { buildMetadata } from "@/lib/seo";

type Params = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) return {};
  const t = await getTranslations({ locale, namespace: "contact.meta" });
  return buildMetadata({
    locale: locale as AppLocale,
    route: "/contact",
    title: t("title"),
    description: t("description"),
  });
}

export default async function ContactPage({ params }: Params) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  const t = await getTranslations("contact");

  return (
    <>
      <PageHeader eyebrow={t("intro.eyebrow")} title={t("intro.title")} intro={t("intro.lead")} />
      <Container className="grid gap-10 py-10 md:py-16 lg:grid-cols-12 lg:gap-16">
        <div className="lg:col-span-7">
          <ContactForm />
        </div>
        <aside className="space-y-5 lg:col-span-5">
          <div className="relative overflow-hidden rounded-3xl bg-brand-soft/70 p-6 sm:p-8">
            <svg
              aria-hidden="true"
              focusable="false"
              viewBox="0 0 120 150"
              className="pointer-events-none absolute -right-6 -top-4 h-40 w-auto text-brand/20"
            >
              <g fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M8 150V60a52 52 0 0 1 104 0v90" />
                <path d="M30 150V64a30 30 0 0 1 60 0v86" />
              </g>
            </svg>
            <h2 className="relative font-heading text-[1.75rem] leading-tight text-ink">
              {t("aside.fastTitle")}
            </h2>
            <p className="relative mt-3 leading-relaxed text-ink/80">{t("aside.fastText")}</p>
            <Link
              href="/sell-property"
              className={`${buttonVariants({ variant: "primary", size: "md" })} relative mt-6`}
            >
              {t("aside.fastLink")}
              <ArrowRight aria-hidden className="h-4 w-4" />
            </Link>
          </div>
          <div className="rounded-3xl border border-line bg-white/60 p-6 sm:p-8">
            <h2 className="font-heading text-[1.5rem] leading-tight text-ink">
              {t("aside.detailsTitle")}
            </h2>
            <p className="mt-3 text-[15px] leading-relaxed text-muted">{t("aside.detailsText")}</p>
          </div>
        </aside>
      </Container>
    </>
  );
}
