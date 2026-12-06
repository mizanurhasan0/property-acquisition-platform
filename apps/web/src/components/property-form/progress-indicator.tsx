"use client";

import { Check } from "lucide-react";
import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";
import { STEP_KEYS } from "./form-values";

export function ProgressIndicator({ step, total }: { step: number; total: number }) {
  const t = useTranslations("form");
  const label = t("progress.stepOf", { current: step, total });
  return (
    <nav aria-label={t("progress.label")} className="mb-8 md:mb-10">
      <div className="mb-3 flex items-baseline justify-between gap-4">
        <p className="text-sm font-medium text-brand-dark">{label}</p>
        <p className="text-sm text-muted">{t(`steps.${STEP_KEYS[step - 1]}.short`)}</p>
      </div>
      <div
        role="progressbar"
        aria-label={t("progress.label")}
        aria-valuemin={1}
        aria-valuemax={total}
        aria-valuenow={step}
        aria-valuetext={label}
        className="h-2 w-full overflow-hidden rounded-full bg-sand"
      >
        <div
          className="h-full rounded-full bg-brand transition-[width] duration-500 ease-out motion-reduce:transition-none"
          style={{ width: `${(step / total) * 100}%` }}
        />
      </div>
      <ol className="mt-4 hidden justify-between md:flex" aria-label={t("progress.stepsLabel")}>
        {STEP_KEYS.map((key, i) => {
          const n = i + 1;
          const done = n < step;
          const current = n === step;
          return (
            <li
              key={key}
              aria-current={current ? "step" : undefined}
              className={cn(
                "flex items-center gap-2 text-xs transition-colors",
                current ? "font-semibold text-ink" : done ? "text-brand-dark" : "text-muted",
              )}
            >
              <span
                aria-hidden
                className={cn(
                  "flex h-6 w-6 items-center justify-center rounded-full border text-[11px] transition-colors",
                  current
                    ? "border-brand bg-brand text-white"
                    : done
                      ? "border-brand bg-brand-soft text-brand"
                      : "border-line bg-white/60",
                )}
              >
                {done ? <Check className="h-3 w-3" strokeWidth={3} /> : n}
              </span>
              <span>{t(`steps.${key}.short`)}</span>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
