"use client";

import * as Dialog from "@radix-ui/react-dialog";
import { Menu, X } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { Logo } from "@/components/brand/Logo";
import { Link, usePathname } from "@/i18n/navigation";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { LanguageSwitcher } from "./language-switcher";
import { NAV_ITEMS } from "./nav-items";

/** Mobile navigation: Radix Dialog supplies focus trap, Escape to close and aria semantics. */
export function MobileMenu() {
  const t = useTranslations("common");
  const [open, setOpen] = useState(false);
  const pathname = usePathname();

  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Trigger
        className="inline-flex h-11 w-11 items-center justify-center rounded-full text-ink transition-colors hover:bg-sand lg:hidden"
        aria-label={t("a11y.openMenu")}
      >
        <Menu className="h-6 w-6" aria-hidden="true" />
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-ink-deep/50 lg:hidden" />
        <Dialog.Content
          aria-describedby={undefined}
          className="fixed inset-y-0 right-0 z-50 flex w-full max-w-sm flex-col bg-cream px-6 py-5 lg:hidden"
        >
          <Dialog.Title className="sr-only">{t("a11y.mobileMenu")}</Dialog.Title>
          <div className="flex items-center justify-between">
            <Logo decorative className="h-8" />
            <Dialog.Close
              className="inline-flex h-11 w-11 items-center justify-center rounded-full text-ink transition-colors hover:bg-sand"
              aria-label={t("a11y.closeMenu")}
            >
              <X className="h-6 w-6" aria-hidden="true" />
            </Dialog.Close>
          </div>
          <nav aria-label={t("nav.primary")} className="mt-10 flex-1 overflow-y-auto">
            <ul className="divide-y divide-line border-y border-line">
              {NAV_ITEMS.map(({ href, key }) => (
                <li key={href}>
                  <Link
                    href={href}
                    onClick={() => setOpen(false)}
                    className={cn(
                      "block py-4 font-heading text-3xl text-ink",
                      pathname === href && "text-brand",
                    )}
                    aria-current={pathname === href ? "page" : undefined}
                  >
                    {t(`nav.${key}`)}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
          <div className="mt-8 flex flex-col gap-6">
            <Link
              href="/sell-property"
              onClick={() => setOpen(false)}
              className={cn(buttonVariants({ size: "lg" }), "w-full")}
            >
              {t("cta.discuss")}
            </Link>
            <LanguageSwitcher className="self-start" />
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
