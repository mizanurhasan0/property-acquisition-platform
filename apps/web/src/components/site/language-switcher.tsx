"use client";

import { useParams } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { useTransition } from "react";
import { usePathname, useRouter } from "@/i18n/navigation";
import { routing, type AppLocale } from "@/i18n/routing";
import { cn } from "@/lib/utils";

interface LanguageSwitcherProps {
  className?: string;
  /** "dark" renders cream text for use on dark backgrounds. */
  tone?: "light" | "dark";
}

/** Switches locale while staying on the equivalent page (same canonical route and params). */
export function LanguageSwitcher({ className, tone = "light" }: LanguageSwitcherProps) {
  const t = useTranslations("common.language");
  const locale = useLocale() as AppLocale;
  const router = useRouter();
  const pathname = usePathname();
  const params = useParams();
  const [pending, startTransition] = useTransition();

  const switchTo = (next: AppLocale) => {
    if (next === locale) return;
    const rest = Object.fromEntries(Object.entries(params).filter(([key]) => key !== "locale"));
    startTransition(() => {
      // Dynamic params (if any) are forwarded; static routes have none.
      router.replace({ pathname, params: rest } as Parameters<typeof router.replace>[0], {
        locale: next,
      });
    });
  };

  const dark = tone === "dark";
  return (
    <div
      role="group"
      aria-label={t("label")}
      className={cn(
        "inline-flex items-center rounded-full border p-0.5 text-xs",
        dark ? "border-cream/25" : "border-line",
        className,
      )}
    >
      {routing.locales.map((l) => {
        const active = l === locale;
        return (
          <button
            key={l}
            type="button"
            lang={l}
            aria-pressed={active}
            // The visible text is the code ("NL"); WCAG 2.5.3 wants it inside the accessible name as a separate word.
            aria-label={
              active
                ? `${t(l)} ${l.toUpperCase()}`
                : t("switchTo", { language: `${t(l)} ${l.toUpperCase()}` })
            }
            disabled={pending}
            onClick={() => switchTo(l)}
            className={cn(
              "rounded-full px-3 py-1.5 font-medium uppercase tracking-[0.14em] transition-colors",
              active
                ? dark
                  ? "bg-cream text-ink"
                  : "bg-ink text-cream"
                : dark
                  ? "text-cream/80 hover:text-cream"
                  : "text-muted hover:text-ink",
            )}
          >
            {l}
          </button>
        );
      })}
    </div>
  );
}
