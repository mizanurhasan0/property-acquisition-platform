import { ArrowRight } from "lucide-react";
import Image from "next/image";
import { getTranslations } from "next-intl/server";
import { Container } from "@/components/site/container";
import { Marquee } from "@/components/site/marquee";
import { QuickStart, type QuickStartLabels } from "@/components/site/quick-start";
import { buttonVariants } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";

const BENEFITS = ["contact", "clarity", "guidance", "process"] as const;

/** Hero: curtain-revealed arch image, masked headline, quick-start card. */
export async function HeroSection() {
  const t = await getTranslations("home");
  const c = await getTranslations("common");
  const heroLines = t.raw("hero.lines") as string[];
  const qs = (k: string) => t(`quickStart.${k}`);
  const quickStart: QuickStartLabels = {
    progress: t.raw("quickStart.progress") as string,
    typeQuestion: qs("typeQuestion"),
    types: {
      apartment: qs("types.apartment"),
      house: qs("types.house"),
      multi_family: qs("types.multi_family"),
      other: qs("types.other"),
    },
    postalQuestion: qs("postalQuestion"),
    postalLabel: qs("postalLabel"),
    postalPlaceholder: qs("postalPlaceholder"),
    postalError: qs("postalError"),
    next: qs("next"),
    back: qs("back"),
    doneTitle: qs("doneTitle"),
    doneText: qs("doneText"),
    summaryType: qs("summaryType"),
    summaryPostal: qs("summaryPostal"),
    cta: qs("cta"),
    note: qs("note"),
  };

  return (
    <section className="relative overflow-hidden">
      <Container className="grid gap-12 pb-16 pt-6 md:pt-10 lg:grid-cols-12 lg:items-center lg:gap-6 lg:pb-24 lg:pt-8">
        <div className="lg:col-span-6">
          <h1 className="text-balance text-[3.1rem] leading-[0.98] sm:text-7xl lg:text-[4.2rem] xl:text-[5.25rem] min-[1400px]:text-[6rem]">
            {heroLines.map((line, i) => (
              <span key={line} className="mask">
                <span
                  style={{ "--d": `${0.1 + i * 0.14}s` } as React.CSSProperties}
                  className={i === heroLines.length - 1 ? "italic text-brand" : undefined}
                >
                  {line}
                </span>{" "}
              </span>
            ))}
          </h1>
          <p
            className="hero-fade mt-8 max-w-lg text-lg leading-relaxed text-muted md:text-xl"
            style={{ "--d": ".55s" } as React.CSSProperties}
          >
            {t("hero.text")}
          </p>
          <div
            className="hero-fade mt-9 flex flex-wrap items-center gap-x-7 gap-y-4"
            style={{ "--d": ".7s" } as React.CSSProperties}
          >
            <Link href="/sell-property" className={cn(buttonVariants({ size: "lg" }))}>
              {c("cta.discuss")}
            </Link>
            <Link
              href="/how-it-works"
              className="group inline-flex items-center gap-2 font-medium underline decoration-brand decoration-2 underline-offset-8 transition-colors hover:text-brand-dark"
            >
              {c("cta.howItWorks")}
              <ArrowRight
                className="h-4 w-4 transition-transform group-hover:translate-x-1"
                aria-hidden="true"
              />
            </Link>
          </div>
        </div>

        <div className="relative flex flex-col-reverse gap-6 lg:col-span-6 lg:block lg:min-h-[42rem]">
          <div className="hero-curtain relative aspect-[5/4] w-full overflow-hidden rounded-t-[999px] sm:aspect-[16/10] lg:absolute lg:right-0 lg:top-0 lg:aspect-auto lg:h-[40rem] lg:w-[80%]">
            <Image
              src="/images/facade-milan.jpg"
              alt={t("hero.imageAlt")}
              fill
              priority
              fetchPriority="high"

              sizes="(min-width: 1024px) 40vw, 100vw"
              className="object-cover"
              style={{ objectPosition: "50% 100%" }}
            />
          </div>
          <div
            className="hero-fade relative z-10 lg:absolute lg:-bottom-2 lg:left-0 lg:w-[22.5rem] xl:w-[26.5rem]"
            style={{ "--d": ".9s" } as React.CSSProperties}
          >
            <QuickStart labels={quickStart} />
          </div>
        </div>
      </Container>
      <Marquee
        label={t("marquee.label")}
        items={BENEFITS.map((k) => t(`benefits.items.${k}.title`))}
      />
    </section>
  );
}
