import { getTranslations } from "next-intl/server";
import { Bento } from "@/components/site/bento";
import { Container } from "@/components/site/container";
import { Reveal } from "@/components/site/reveal";

/** Why Huurbaken: bento grid. */
export async function WhySection() {
  const t = await getTranslations("home");
  return (
    <section
      className="border-t border-line pb-24 pt-24 md:pb-32 md:pt-32"
      aria-labelledby="why-title"
    >
      <Container>
        <Reveal className="mb-12 max-w-2xl md:mb-16">
          <h2 id="why-title" className="text-balance text-4xl leading-[1.05] md:text-6xl">
            {t("why.title")}
          </h2>
          <p className="mt-6 text-lg leading-relaxed text-muted">{t("why.intro")}</p>
        </Reveal>
        <Bento
          image="/images/hero.jpg"
          badge={t("why.badge")}
          tiles={[
            { title: t("benefits.items.contact.title"), text: t("benefits.items.contact.text") },
            { title: t("benefits.items.clarity.title"), text: t("benefits.items.clarity.text") },
            {
              title: t("benefits.items.guidance.title"),
              text: t("benefits.items.guidance.text"),
            },
            { title: t("benefits.items.process.title"), text: t("benefits.items.process.text") },
            { title: t("why.items.professional.title"), text: t("why.items.professional.text") },
          ]}
        />
      </Container>
    </section>
  );
}
