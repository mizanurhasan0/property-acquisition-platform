import { useTranslations } from "next-intl";
import { Logo } from "@/components/brand/Logo";
import { buttonVariants } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
import { Container } from "./container";
import { HeaderFrame } from "./header-frame";
import { LanguageSwitcher } from "./language-switcher";
import { MobileMenu } from "./mobile-menu";
import { NavLinks } from "./nav-links";

export function Header() {
  const t = useTranslations("common");
  return (
    <HeaderFrame>
      <Container className="flex h-full items-center justify-between gap-6 group-data-[scrolled=true]/bar:px-6 md:group-data-[scrolled=true]/bar:px-8">
        <Link href="/" aria-label={t("a11y.logoHome")} className="rounded-sm">
          <Logo decorative className="h-8 md:h-9" />
        </Link>
        <NavLinks />
        <div className="flex items-center gap-4">
          <LanguageSwitcher className="hidden lg:inline-flex" />
          <Link
            href="/sell-property"
            className={cn(buttonVariants({ size: "md" }), "hidden lg:inline-flex")}
          >
            {t("cta.discuss")}
          </Link>
          <MobileMenu />
        </div>
      </Container>
    </HeaderFrame>
  );
}
