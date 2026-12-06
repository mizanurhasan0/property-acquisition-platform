"use client";

import type { ReactNode } from "react";
import { useTranslations } from "next-intl";
import { useFormContext } from "react-hook-form";
import { Field } from "@/components/ui/field";
import { Input, Select, Textarea } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import type { LeadFormValues, StringFieldName } from "./form-values";
import { useFormField } from "./use-form-field";

const describedBy = (id: string, error?: string, hint?: string) =>
  error ? `${id}-error` : hint ? `${id}-hint` : undefined;

interface BaseProps {
  name: StringFieldName;
  label: string;
  hint?: string;
  required?: boolean;
  className?: string;
}

type InputAttrs = Pick<
  React.InputHTMLAttributes<HTMLInputElement>,
  | "type"
  | "inputMode"
  | "autoComplete"
  | "maxLength"
  | "placeholder"
  | "enterKeyHint"
  | "autoCapitalize"
  | "spellCheck"
>;

export function TextField({
  name,
  label,
  hint,
  required = true,
  className,
  suffix,
  ...input
}: BaseProps & { suffix?: string } & InputAttrs) {
  const t = useTranslations("form.fields");
  const { register, error, id } = useFormField(name);
  return (
    <Field
      id={id}
      label={label}
      error={error}
      hint={hint}
      optionalLabel={required ? undefined : t("optional")}
      className={className}
    >
      <div className="relative">
        <Input
          id={id}
          {...register(name)}
          {...input}
          aria-invalid={!!error}
          aria-describedby={describedBy(id, error, hint)}
          aria-required={required}
          className={suffix ? "pr-14" : undefined}
        />
        {suffix && (
          <span
            aria-hidden
            className="pointer-events-none absolute inset-y-0 right-4 flex items-center text-sm text-muted"
          >
            {suffix}
          </span>
        )}
      </div>
    </Field>
  );
}

/** Textarea with a live character counter (the limit mirrors the shared schema). */
export function TextAreaField({
  name,
  label,
  hint,
  required = false,
  className,
  rows = 5,
  maxLength,
}: BaseProps & { rows?: number; maxLength: number }) {
  const t = useTranslations("form.fields");
  const { register, watch, error, id } = useFormField(name);
  const used = (watch(name) ?? "").length;
  const near = used >= maxLength * 0.9;
  return (
    <Field
      id={id}
      label={label}
      error={error}
      hint={hint}
      optionalLabel={required ? undefined : t("optional")}
      className={className}
    >
      <div className="relative">
        <Textarea
          id={id}
          rows={rows}
          maxLength={maxLength}
          {...register(name)}
          aria-invalid={!!error}
          aria-describedby={describedBy(id, error, hint)}
          className="pb-8"
        />
        <span
          aria-hidden
          className={cn(
            "pointer-events-none absolute bottom-2.5 right-4 text-xs tabular-nums",
            near ? "font-medium text-danger" : "text-muted",
          )}
        >
          {used} / {maxLength}
        </span>
        <span className="sr-only" aria-live="polite">
          {near ? t("charsLeft", { count: maxLength - used }) : ""}
        </span>
      </div>
    </Field>
  );
}

export function SelectField({
  name,
  label,
  hint,
  required = true,
  className,
  placeholder,
  options,
}: BaseProps & { placeholder: string; options: { value: string; label: string }[] }) {
  const t = useTranslations("form.fields");
  const { register, error, id } = useFormField(name);
  return (
    <Field
      id={id}
      label={label}
      error={error}
      hint={hint}
      optionalLabel={required ? undefined : t("optional")}
      className={className}
    >
      <Select
        id={id}
        {...register(name)}
        aria-invalid={!!error}
        aria-describedby={describedBy(id, error, hint)}
        aria-required={required}
      >
        <option value="">{placeholder}</option>
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </Select>
    </Field>
  );
}

export function CheckboxField({
  name,
  children,
  error,
  id,
}: {
  name: "privacyAccepted" | "marketingAccepted";
  children: ReactNode;
  error?: string;
  id: string;
}) {
  const { register } = useFormContext<LeadFormValues>();
  return (
    <div>
      <label className="flex cursor-pointer items-start gap-3.5 rounded-xl p-1 -m-1">
        <input
          id={id}
          type="checkbox"
          {...register(name)}
          aria-invalid={!!error}
          aria-describedby={error ? `${id}-error` : undefined}
          className="mt-0.5 h-5 w-5 shrink-0 cursor-pointer rounded-md border border-line accent-brand aria-[invalid=true]:outline-2 aria-[invalid=true]:outline-danger"
        />
        <span className="text-[15px] leading-relaxed text-ink">{children}</span>
      </label>
      {error && (
        <p
          id={`${id}-error`}
          role="alert"
          className="mt-2 pl-[2.125rem] text-[13px] font-medium text-danger"
        >
          {error}
        </p>
      )}
    </div>
  );
}
