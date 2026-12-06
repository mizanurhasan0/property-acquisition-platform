import { getTranslations } from "next-intl/server";
import { Container } from "@/components/site/container";
import { Reveal } from "@/components/site/reveal";

const TRUST = ["direct", "transparent", "personal"] as const;

export async function TrustSection() {
  const t = await getTranslations("home");
  return (
    <section className="py-24 md:py-32">
      <Container className="grid gap-14 lg:grid-cols-12">
        <Reveal className="lg:col-span-5">
          <h2 className="text-balance text-4xl leading-[1.05] md:text-6xl">{t("trust.title")}</h2>
          <p className="mt-7 max-w-md text-lg leading-relaxed text-muted">{t("trust.intro")}</p>
        </Reveal>
        <dl className="border-t border-line lg:col-span-6 lg:col-start-7">
          {TRUST.map((k, i) => (
            <Reveal
              key={k}
              delay={i * 90}
              className="grid gap-2 border-b border-line py-8 sm:grid-cols-[12rem_1fr] sm:gap-8"
            >
              <dt className="font-heading text-3xl">{t(`trust.items.${k}.title`)}</dt>
              <dd className="leading-relaxed text-muted">{t(`trust.items.${k}.text`)}</dd>
            </Reveal>
          ))}
        </dl>
      </Container>
    </section>
  );
}
