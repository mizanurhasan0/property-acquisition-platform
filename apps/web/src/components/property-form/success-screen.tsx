"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Copy } from "lucide-react";
import { useTranslations } from "next-intl";
import { buttonVariants } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";

const STEPS = ["review", "contact", "decision"] as const;

export function SuccessScreen({ leadNumber }: { leadNumber: string }) {
  const t = useTranslations("form.success");
  const ref = useRef<HTMLHeadingElement>(null);
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    ref.current?.focus({ preventScroll: true });
    ref.current?.scrollIntoView({ block: "center" });
  }, []);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(leadNumber);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      /* clipboard unavailable: the number is selectable text */
    }
  };
  return (
    <div className="animate-fade-up" role="status">
      <span className="hb-success-ring flex h-20 w-20 items-center justify-center rounded-full bg-brand-soft">
        <svg
          aria-hidden
          viewBox="0 0 24 24"
          className="h-10 w-10 text-brand"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path className="hb-success-check" d="M5 12.5l4.5 4.5L19 7.5" />
        </svg>
      </span>
      <p className="mt-6 text-sm font-medium text-brand-dark">{t("eyebrow")}</p>
      <h2
        ref={ref}
        tabIndex={-1}
        className="mt-2 font-heading text-[2.4rem] leading-[1.05] text-ink outline-none sm:text-[3rem]"
      >
        {t("title")}
      </h2>
      <p className="mt-4 max-w-xl text-base leading-relaxed text-muted">{t("lead")}</p>

      <div className="mt-8 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-line bg-white/80 p-5 sm:p-6">
        <div>
          <p className="text-xs text-muted">{t("reference")}</p>
          <p
            data-testid="lead-number"
            className="mt-1 select-all font-heading text-[2rem] tracking-wide text-ink"
          >
            {leadNumber}
          </p>
        </div>
        <button
          type="button"
          onClick={() => void copy()}
          className="inline-flex h-11 items-center gap-2 rounded-full border border-line px-5 text-sm font-medium text-ink hover:border-brand hover:text-brand"
        >
          {copied ? (
            <Check aria-hidden className="h-4 w-4" />
          ) : (
            <Copy aria-hidden className="h-4 w-4" />
          )}
          {copied ? t("copied") : t("copy")}
        </button>
      </div>

      <h3 className="mt-12 font-heading text-[1.75rem] text-ink">{t("nextTitle")}</h3>
      <ol className="mt-5 space-y-5">
        {STEPS.map((k, i) => (
          <li key={k} className="flex gap-4">
            <span
              aria-hidden
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand text-sm font-medium text-white"
            >
              {i + 1}
            </span>
            <div>
              <p className="font-medium text-ink">{t(`steps.${k}.title`)}</p>
              <p className="mt-1 text-[15px] leading-relaxed text-muted">{t(`steps.${k}.text`)}</p>
            </div>
          </li>
        ))}
      </ol>

      <Link href="/" className={`${buttonVariants({ variant: "primary", size: "lg" })} mt-12`}>
        {t("home")}
      </Link>
    </div>
  );
}
