"use client";

import { useTranslations } from "next-intl";
import { Link, usePathname } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
import { NAV_ITEMS } from "./nav-items";

/** Desktop primary navigation with the current page marked. */
export function NavLinks() {
  const t = useTranslations("common");
  const pathname = usePathname();
  return (
    <nav aria-label={t("nav.primary")} className="hidden lg:block">
      <ul className="flex items-center gap-9">
        {NAV_ITEMS.filter((i) => i.href !== "/sell-property").map(({ href, key }) => {
          const current = pathname === href;
          return (
            <li key={href}>
              <Link
                href={href}
                aria-current={current ? "page" : undefined}
                className={cn(
                  "relative py-1 text-[0.95rem] font-medium text-ink transition-colors hover:text-brand-dark",
                  "after:absolute after:inset-x-0 after:-bottom-0.5 after:h-px after:origin-left after:bg-brand after:transition-transform after:duration-300",
                  current
                    ? "after:scale-x-100"
                    : "after:scale-x-0 hover:after:scale-x-100 focus-visible:after:scale-x-100",
                )}
              >
                {t(`nav.${key}`)}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
