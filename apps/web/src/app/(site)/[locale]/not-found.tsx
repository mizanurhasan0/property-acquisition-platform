import { getTranslations } from "next-intl/server";
import { Container } from "@/components/site/container";
import { buttonVariants } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";

export default async function LocaleNotFound() {
  const t = await getTranslations("common.errors.notFound");
  return (
    <section className="relative overflow-hidden">
      <svg
        aria-hidden="true"
        focusable="false"
        viewBox="0 0 320 420"
        className="pointer-events-none absolute -right-10 bottom-0 h-[32rem] w-auto text-brand/20 md:right-24"
      >
        <g fill="none" stroke="currentColor" strokeWidth="1.5">
          <path d="M10 420V160a150 150 0 0 1 300 0v260" />
          <path d="M50 420V170a110 110 0 0 1 220 0v250" />
          <path d="M90 420V180a70 70 0 0 1 140 0v240" />
        </g>
      </svg>
      <Container className="relative py-24 md:py-36">
        <p
          className="font-heading text-[7rem] italic leading-none text-brand md:text-[11rem]"
          aria-hidden="true"
        >
          {t("code")}
        </p>
        <h1 className="mt-4 max-w-2xl text-balance text-4xl md:text-6xl">{t("title")}</h1>
        <p className="mt-6 max-w-lg text-lg leading-relaxed text-muted">{t("text")}</p>
        <div className="mt-10 flex flex-wrap gap-4">
          <Link href="/" className={cn(buttonVariants({ size: "lg" }))}>
            {t("home")}
          </Link>
          <Link
            href="/contact"
            className={cn(buttonVariants({ variant: "secondary", size: "lg" }))}
          >
            {t("contact")}
          </Link>
        </div>
      </Container>
    </section>
  );
}
