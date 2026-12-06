import { getTranslations } from "next-intl/server";
import { Container } from "@/components/site/container";
import { PropertyPanels, type PanelItem } from "@/components/site/property-panels";
import { Reveal } from "@/components/site/reveal";

export async function PropertyTypesSection() {
  const t = await getTranslations("home");
  const panels: PanelItem[] = [
    {
      type: "apartment",
      title: t("types.items.apartments.title"),
      text: t("types.items.apartments.text"),
      image: "/images/facade-milan.jpg",
      position: "50% 72%",
    },
    {
      type: "house",
      title: t("types.items.houses.title"),
      text: t("types.items.houses.text"),
      image: "/images/facade-porto.jpg",
      position: "40% 40%",
    },
    {
      type: "multi_family",
      title: t("types.items.buildings.title"),
      text: t("types.items.buildings.text"),
      image: "/images/facade-red.jpg",
      position: "50% 45%",
    },
    {
      type: "other",
      title: t("types.items.other.title"),
      text: t("types.items.other.text"),
      image: "/images/hero.jpg",
      position: "62% 50%",
    },
  ];

  return (
    <section className="bg-sand py-24 md:py-32" aria-labelledby="types-title">
      <Container>
        <Reveal className="grid gap-6 lg:grid-cols-12 lg:items-end">
          <h2
            id="types-title"
            className="text-balance text-4xl leading-[1.05] md:text-6xl lg:col-span-6"
          >
            {t("types.title")}
          </h2>
          <p className="max-w-md text-lg leading-relaxed text-ink/80 lg:col-span-4 lg:col-start-9">
            {t("types.intro")}
          </p>
        </Reveal>
        <Reveal className="mt-12 md:mt-16">
          <PropertyPanels items={panels} />
        </Reveal>
        <p className="mt-8 text-sm text-ink/80">{t("types.hint")}</p>
      </Container>
    </section>
  );
}
