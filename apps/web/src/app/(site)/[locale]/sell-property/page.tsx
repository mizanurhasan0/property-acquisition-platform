import type { Metadata } from "next";
import { Suspense } from "react";
import { Check } from "lucide-react";
import { notFound } from "next/navigation";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { FormSkeleton } from "@/components/property-form/form-skeleton";
import { PropertyForm } from "@/components/property-form/property-form";
import { Container } from "@/components/site/container";
import { PageHeader } from "@/components/site/page-header";
import { routing, type AppLocale } from "@/i18n/routing";
import { buildMetadata } from "@/lib/seo";

type Params = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) return {};
  const t = await getTranslations({ locale, namespace: "form.meta" });
  return buildMetadata({
    locale: locale as AppLocale,
    route: "/sell-property",
    title: t("title"),
    description: t("description"),
  });
}

export default async function SellPropertyPage({ params }: Params) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  const t = await getTranslations("form.intro");
  const tf = await getTranslations("form");

  return (
    <>
      <PageHeader eyebrow={t("eyebrow")} title={t("title")} intro={t("lead")}>
        <ul className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-ink">
          {(["free", "time", "personal"] as const).map((k) => (
            <li key={k} className="flex items-center gap-2">
              <span
                aria-hidden
                className="flex h-5 w-5 items-center justify-center rounded-full bg-brand-soft text-brand"
              >
                <Check className="h-3 w-3" strokeWidth={3} />
              </span>
              {t(`points.${k}`)}
            </li>
          ))}
        </ul>
      </PageHeader>
      <Container className="py-10 md:py-16">
        <div className="mx-auto max-w-3xl md:rounded-[2rem] md:border md:border-line md:bg-white/50 md:p-10">
          {/* useSearchParams (deep-link prefill) needs a Suspense boundary; the skeleton doubles as the loading state. */}
          <Suspense fallback={<FormSkeleton label={tf("loading")} />}>
            <PropertyForm />
          </Suspense>
        </div>
      </Container>
    </>
  );
}
