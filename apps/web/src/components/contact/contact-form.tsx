"use client";

import { useWatch } from "react-hook-form";
import { AlertTriangle, Loader2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input, Textarea } from "@/components/ui/input";
import { Link } from "@/i18n/navigation";
import { useTranslateError } from "@/components/property-form/use-field-error";
import { cn } from "@/lib/utils";
import "@/components/property-form/property-form.css";
import { ContactSuccess } from "./contact-success";
import { MESSAGE_MAX, useContactForm, type Values } from "./use-contact-form";

export function ContactForm() {
  const t = useTranslations("contact");
  const translate = useTranslateError();
  const { form, state, error, onSubmit, successRef, sendAnother } = useContactForm();
  const {
    register,
    control,
    formState: { errors },
  } = form;
  const err = (k: keyof Values) =>
    translate((errors[k] as { message?: string } | undefined)?.message);
  const used = (useWatch({ control, name: "message" }) ?? "").length;
  const near = used >= MESSAGE_MAX * 0.9;

  if (state === "success")
    return <ContactSuccess headingRef={successRef} onAnother={sendAnother} />;

  const field = (k: keyof Values) => ({
    "aria-invalid": !!errors[k],
    "aria-describedby": errors[k] ? `c-${k}-error` : undefined,
    "aria-required": true,
  });

  return (
    <form
      method="post"
      noValidate
      onSubmit={onSubmit}
      aria-busy={state === "sending"}
      className="space-y-5 rounded-3xl border border-line bg-white/60 p-5 sm:p-8"
    >
      <div
        aria-hidden="true"
        className="absolute -left-[9999px] top-auto h-px w-px overflow-hidden"
      >
        <label>
          Website
          <input type="text" tabIndex={-1} autoComplete="off" {...register("website")} />
        </label>
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <Field id="c-name" label={t("form.name")} error={err("name")}>
          <Input
            id="c-name"
            autoComplete="name"
            autoCapitalize="words"
            enterKeyHint="next"
            maxLength={120}
            {...register("name")}
            {...field("name")}
          />
        </Field>
        <Field id="c-email" label={t("form.email")} error={err("email")}>
          <Input
            id="c-email"
            type="email"
            inputMode="email"
            autoComplete="email"
            autoCapitalize="none"
            spellCheck={false}
            enterKeyHint="next"
            maxLength={254}
            {...register("email")}
            {...field("email")}
          />
        </Field>
      </div>
      <Field id="c-subject" label={t("form.subject")} error={err("subject")}>
        <Input
          id="c-subject"
          maxLength={160}
          autoComplete="off"
          enterKeyHint="next"
          {...register("subject")}
          {...field("subject")}
        />
      </Field>
      <Field
        id="c-message"
        label={t("form.message")}
        hint={t("form.messageHint")}
        error={err("message")}
      >
        <div className="relative">
          <Textarea
            id="c-message"
            rows={7}
            maxLength={MESSAGE_MAX}
            className="pb-8"
            {...register("message")}
            {...field("message")}
            aria-describedby={errors.message ? "c-message-error" : "c-message-hint"}
          />
          <span
            aria-hidden
            className={cn(
              "pointer-events-none absolute bottom-2.5 right-4 text-xs tabular-nums",
              near ? "font-medium text-danger" : "text-muted",
            )}
          >
            {used} / {MESSAGE_MAX}
          </span>
        </div>
      </Field>

      <div>
        <label className="flex cursor-pointer items-start gap-3.5 rounded-xl p-1 -m-1">
          <input
            id="c-privacyAccepted"
            type="checkbox"
            {...register("privacyAccepted")}
            {...field("privacyAccepted")}
            className="mt-0.5 h-5 w-5 shrink-0 cursor-pointer rounded-md accent-brand aria-[invalid=true]:outline-2 aria-[invalid=true]:outline-danger"
          />
          <span className="text-[15px] leading-relaxed text-ink">
            {t.rich("form.privacyLabel", {
              link: (chunks) => (
                <Link
                  href="/privacy-policy"
                  target="_blank"
                  rel="noopener"
                  className="font-medium text-brand underline underline-offset-4 hover:text-brand-dark"
                >
                  {chunks}
                </Link>
              ),
            })}
          </span>
        </label>
        {errors.privacyAccepted && (
          <p
            id="c-privacyAccepted-error"
            role="alert"
            className="mt-2 pl-[2.125rem] text-[13px] font-medium text-danger"
          >
            {err("privacyAccepted")}
          </p>
        )}
      </div>

      {error && (
        <div
          role="alert"
          className="flex gap-3 rounded-2xl border border-danger/40 bg-danger/5 p-4 text-sm"
        >
          <AlertTriangle aria-hidden className="mt-0.5 h-5 w-5 shrink-0 text-danger" />
          <div>
            <p className="font-medium text-danger">{t("status.errorTitle")}</p>
            <p className="mt-1 leading-relaxed text-ink">{t(`status.${error}`)}</p>
          </div>
        </div>
      )}

      <Button type="submit" size="lg" className="w-full sm:w-auto" disabled={state === "sending"}>
        {state === "sending" && <Loader2 aria-hidden className="h-4 w-4 animate-spin" />}
        {state === "sending" ? t("form.submitting") : t("form.submit")}
      </Button>
    </form>
  );
}
