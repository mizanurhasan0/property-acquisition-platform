"use client";

import type { ComponentType, ReactNode } from "react";
import { Check } from "lucide-react";
import { cn } from "@/lib/utils";
import type { StringFieldName } from "./form-values";
import { useFormField } from "./use-form-field";

export interface ChoiceOption {
  value: string;
  label: string;
  description?: string;
  icon?: ComponentType<{ className?: string; "aria-hidden"?: boolean; strokeWidth?: number }>;
}

type ChoiceVariant = "arch" | "card" | "pill";

/**
 * Radio group rendered as selectable cards. Real radio inputs in a fieldset/legend: keyboard (arrow keys)
 * and screen-reader friendly. `arch` = tall arch-topped property cards, `card` = icon rows, `pill` = short chips.
 */
export function ChoiceCards({
  name,
  legend,
  options,
  variant = "card",
  hint,
  srLegend = false,
}: {
  name: StringFieldName;
  legend: string;
  options: ChoiceOption[];
  variant?: ChoiceVariant;
  hint?: ReactNode;
  srLegend?: boolean;
}) {
  const { register, error } = useFormField(name);
  const errorId = `f-${name}-error`;
  const grid = variant === "pill" ? "flex flex-wrap gap-2.5" : "grid grid-cols-2 gap-3 sm:gap-4";
  return (
    <fieldset
      id={`f-${name}`}
      data-field={name}
      className="min-w-0"
      aria-describedby={error ? errorId : undefined}
    >
      <legend className={cn("mb-3 text-sm font-medium text-ink", srLegend && "sr-only")}>
        {legend}
      </legend>
      {hint}
      <div className={grid}>
        {options.map((o) => {
          const Icon = o.icon;
          return (
            <label
              key={o.value}
              className={cn(
                "group relative block cursor-pointer",
                variant === "card" && o.description === undefined && "col-span-2 sm:col-span-1",
              )}
            >
              <input
                type="radio"
                value={o.value}
                {...register(name)}
                data-invalid={!!error}
                className="peer sr-only"
              />
              {variant === "pill" ? (
                <span className="inline-flex min-h-11 items-center gap-2 rounded-full border border-line bg-white px-5 text-[15px] font-medium text-ink transition-[background-color,border-color,color,transform] duration-200 group-hover:border-brand/60 peer-checked:scale-[1.04] peer-checked:border-brand peer-checked:bg-brand peer-checked:text-white peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-brand peer-data-[invalid=true]:border-danger motion-reduce:transition-none motion-reduce:peer-checked:scale-100">
                  <Check aria-hidden className="hidden h-4 w-4 group-has-[:checked]:block" />
                  {o.label}
                </span>
              ) : variant === "arch" ? (
                <span className="flex h-full flex-col items-center rounded-2xl border border-line bg-white/80 px-3 pb-5 pt-5 text-center transition-[border-color,background-color,box-shadow,transform] duration-200 group-hover:border-brand/50 group-hover:shadow-sm peer-checked:scale-[1.02] peer-checked:border-brand peer-checked:bg-brand-soft/40 peer-checked:shadow-[0_0_0_1px_var(--color-brand)] peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-brand peer-data-[invalid=true]:border-danger motion-reduce:transition-none motion-reduce:peer-checked:scale-100 [&_.hb-arch]:transition-colors peer-checked:[&_.hb-arch]:bg-brand peer-checked:[&_.hb-arch]:text-white">
                  <span className="hb-arch flex h-24 w-20 items-end justify-center rounded-t-full rounded-b-xl bg-brand-soft pb-4 text-brand sm:h-28 sm:w-24">
                    {Icon && (
                      <Icon aria-hidden strokeWidth={1.5} className="h-8 w-8 sm:h-9 sm:w-9" />
                    )}
                  </span>
                  <span className="mt-4 block font-heading text-[1.35rem] font-semibold leading-tight">
                    {o.label}
                  </span>
                  {o.description && (
                    <span className="mt-1.5 block text-[13px] leading-snug text-muted">
                      {o.description}
                    </span>
                  )}
                </span>
              ) : (
                <span className="flex h-full items-start gap-3.5 rounded-2xl border border-line bg-white/80 p-4 transition-[border-color,background-color,box-shadow,transform] duration-200 group-hover:border-brand/50 peer-checked:scale-[1.015] peer-checked:border-brand peer-checked:bg-brand-soft/40 peer-checked:shadow-[0_0_0_1px_var(--color-brand)] peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-brand peer-data-[invalid=true]:border-danger motion-reduce:transition-none motion-reduce:peer-checked:scale-100 [&_.hb-ico]:transition-colors peer-checked:[&_.hb-ico]:bg-brand peer-checked:[&_.hb-ico]:text-white">
                  {Icon && (
                    <span className="hb-ico flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand-soft text-brand">
                      <Icon aria-hidden strokeWidth={1.5} className="h-5 w-5" />
                    </span>
                  )}
                  <span className="block min-w-0">
                    <span className="block text-[15px] font-medium leading-snug text-ink">
                      {o.label}
                    </span>
                    {o.description && (
                      <span className="mt-0.5 block text-[13px] leading-snug text-muted">
                        {o.description}
                      </span>
                    )}
                  </span>
                </span>
              )}
              {variant !== "pill" && (
                <span
                  aria-hidden
                  className="pointer-events-none absolute right-3 top-3 hidden h-6 w-6 items-center justify-center rounded-full bg-brand text-white peer-checked:flex peer-checked:animate-[hb-pop_0.35s_ease-out]"
                >
                  <Check className="h-3.5 w-3.5" strokeWidth={3} />
                </span>
              )}
            </label>
          );
        })}
      </div>
      {error && (
        <p id={errorId} role="alert" className="mt-2.5 text-[13px] font-medium text-danger">
          {error}
        </p>
      )}
    </fieldset>
  );
}
