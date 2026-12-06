"use client";

import type { Ref } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";

/** Confirmation shown after a message was sent; the heading takes focus. */
export function ContactSuccess({
  headingRef,
  onAnother,
}: {
  headingRef: Ref<HTMLHeadingElement>;
  onAnother: () => void;
}) {
  const t = useTranslations("contact");
  return (
    <div
      role="status"
      className="animate-fade-up rounded-3xl border border-line bg-white/60 p-7 sm:p-9"
    >
      <span className="hb-success-ring flex h-16 w-16 items-center justify-center rounded-full bg-brand-soft">
        <svg
          aria-hidden
          viewBox="0 0 24 24"
          className="h-8 w-8 text-brand"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path className="hb-success-check" d="M5 12.5l4.5 4.5L19 7.5" />
        </svg>
      </span>
      <h2
        ref={headingRef}
        tabIndex={-1}
        className="mt-6 font-heading text-[2.2rem] leading-tight text-ink outline-none"
      >
        {t("status.successTitle")}
      </h2>
      <p className="mt-3 max-w-md leading-relaxed text-muted">{t("status.successText")}</p>
      <Button type="button" variant="secondary" className="mt-8" onClick={onAnother}>
        {t("status.another")}
      </Button>
    </div>
  );
}
