import { useTranslations } from "next-intl";
import { Logo } from "@/components/brand/Logo";
import { buttonVariants } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
import { Container } from "./container";
import { LanguageSwitcher } from "./language-switcher";
import { NAV_ITEMS } from "./nav-items";

export function Footer() {
  const t = useTranslations("common");
  const year = new Date().getFullYear();
  const linkClass =
    "text-[0.95rem] text-cream/85 underline-offset-4 transition-colors hover:text-white hover:underline";
  const headingClass = "text-sm font-medium tracking-wide text-brand-soft";
  return (
    <footer data-dark className="relative overflow-hidden bg-ink-deep text-cream">
      <Container className="grid gap-14 pb-14 pt-20 md:grid-cols-12 md:pb-16 md:pt-24">
        <div className="md:col-span-5">
          <Link href="/" aria-label={t("a11y.logoHome")} className="inline-block rounded-sm">
            <Logo variant="light" decorative className="h-10" />
          </Link>
          <p className="mt-7 max-w-sm leading-relaxed text-cream/80">{t("footer.about")}</p>
          <Link
            href="/sell-property"
            className={cn(buttonVariants({ variant: "light", size: "md" }), "mt-8")}
          >
            {t("cta.discuss")}
          </Link>
        </div>
        <nav aria-label={t("nav.footer")} className="md:col-span-3 md:col-start-7">
          <h2 className={cn(headingClass, "font-sans")}>{t("footer.explore")}</h2>
          <ul className="mt-5 space-y-3.5">
            <li>
              <Link href="/" className={linkClass}>
                {t("nav.home")}
              </Link>
            </li>
            {NAV_ITEMS.map(({ href, key }) => (
              <li key={href}>
                <Link href={href} className={linkClass}>
                  {t(`nav.${key}`)}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <nav aria-label={t("nav.legal")} className="md:col-span-3">
          <h2 className={cn(headingClass, "font-sans")}>{t("footer.legalTitle")}</h2>
          <ul className="mt-5 space-y-3.5">
            <li>
              <Link href="/privacy-policy" className={linkClass}>
                {t("footer.privacy")}
              </Link>
            </li>
            <li>
              <Link href="/legal-notice" className={linkClass}>
                {t("footer.legal")}
              </Link>
            </li>
          </ul>
        </nav>
      </Container>
      <div className="border-t border-cream/15">
        <Container className="flex flex-col gap-5 py-7 text-sm text-cream/75 md:flex-row md:items-center md:justify-between">
          <p>{t("footer.rights", { year })}</p>
          <p className="md:max-w-md md:text-center">{t("footer.note")}</p>
          <LanguageSwitcher tone="dark" />
        </Container>
      </div>
    </footer>
  );
}
