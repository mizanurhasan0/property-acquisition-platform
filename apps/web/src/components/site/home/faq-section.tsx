import { getTranslations } from "next-intl/server";
import { Container } from "@/components/site/container";
import { FaqAccordion } from "@/components/site/faq-accordion";
import { jsonLdString } from "@/lib/seo";

const FAQ = ["rented", "tenants", "process", "binding", "after"] as const;

/** FAQ accordion plus its schema.org FAQPage JSON-LD. */
export async function FaqSection({ locale }: { locale: string }) {
  const t = await getTranslations("home");
  const faqItems = FAQ.map((k) => ({
    id: k,
    question: t(`faq.items.${k}.q`),
    answer: t(`faq.items.${k}.a`),
  }));
  const faqLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    inLanguage: locale,
    mainEntity: faqItems.map((i) => ({
      "@type": "Question",
      name: i.question,
      acceptedAnswer: { "@type": "Answer", text: i.answer },
    })),
  };

  return (
    <section className="border-t border-line py-24 md:py-32" aria-labelledby="faq-title">
      <Container className="grid items-start gap-12 lg:grid-cols-12">
        <div className="lg:sticky lg:top-32 lg:col-span-4 lg:self-start">
          <h2 id="faq-title" className="text-balance text-4xl leading-[1.05] md:text-6xl">
            {t("faq.title")}
          </h2>
          <p className="mt-6 max-w-xs text-sm leading-relaxed text-muted">{t("faq.disclaimer")}</p>
        </div>
        <div className="lg:col-span-7 lg:col-start-6">
          <FaqAccordion items={faqItems} />
        </div>
      </Container>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLdString(faqLd) }}
      />
    </section>
  );
}
