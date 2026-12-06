import { ArrowRight } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { Container } from "@/components/site/container";
import { ScrollTimeline } from "@/components/site/scroll-timeline";
import { Link } from "@/i18n/navigation";

const STEPS = ["share", "review", "contact", "explore"] as const;

/** How it works: scroll-drawn timeline. */
export async function StepsSection() {
  const t = await getTranslations("home");
  const hs = await getTranslations("howItWorks");
  return (
    <section className="py-24 md:py-32" aria-labelledby="steps-title">
      <Container className="grid items-start gap-14 lg:grid-cols-12">
        <div className="lg:sticky lg:top-32 lg:col-span-5 lg:self-start">
          <h2 id="steps-title" className="text-balance text-4xl leading-[1.05] md:text-6xl">
            {t("steps.title")}
          </h2>
          <p className="mt-7 max-w-md text-lg leading-relaxed text-muted">{t("steps.intro")}</p>
          <Link
            href="/how-it-works"
            className="group mt-8 inline-flex items-center gap-2 font-medium underline decoration-brand decoration-2 underline-offset-8 transition-colors hover:text-brand-dark"
          >
            {t("steps.link")}
            <ArrowRight
              className="h-4 w-4 transition-transform group-hover:translate-x-1"
              aria-hidden="true"
            />
          </Link>
        </div>
        <div className="lg:col-span-6 lg:col-start-7">
          <ScrollTimeline
            items={STEPS.map((k, i) => ({
              id: k,
              title: t(`steps.items.${k}.title`),
              text: t(`steps.items.${k}.text`),
              stepLabel: hs("stepLabel", { number: i + 1 }),
            }))}
          />
        </div>
      </Container>
    </section>
  );
}
