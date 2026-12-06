"use client";

import type { ReactNode } from "react";
import { Pencil } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { parseNumberInput, STEP_KEYS, type LeadFormValues } from "./form-values";

function Section({
  title,
  step,
  onEdit,
  children,
}: {
  title: string;
  step: number;
  onEdit: (step: number) => void;
  children: ReactNode;
}) {
  const t = useTranslations("form");
  return (
    <section className="rounded-2xl border border-line bg-white/70 p-4 sm:p-6">
      <div className="mb-3 flex items-center justify-between gap-4">
        <h3 className="font-heading text-[1.35rem] leading-none text-ink">{title}</h3>
        <button
          type="button"
          onClick={() => onEdit(step)}
          aria-label={t("review.editSection", { section: t(`steps.${STEP_KEYS[step - 1]}.short`) })}
          className="inline-flex h-11 shrink-0 items-center gap-1.5 rounded-full px-4 text-sm font-medium text-brand hover:bg-brand-soft/60"
        >
          <Pencil aria-hidden className="h-3.5 w-3.5" />
          {t("review.edit")}
        </button>
      </div>
      <dl className="grid gap-x-8 gap-y-3 sm:grid-cols-2">{children}</dl>
    </section>
  );
}

function Row({ label, value, wide }: { label: string; value: ReactNode; wide?: boolean }) {
  return (
    <div className={wide ? "min-w-0 sm:col-span-2" : "min-w-0"}>
      <dt className="text-xs text-muted">{label}</dt>
      <dd className="mt-0.5 whitespace-pre-line break-words text-[15px] text-ink">{value}</dd>
    </div>
  );
}

export function ReviewSummary({
  values,
  imageCount,
  documentCount,
  onEdit,
}: {
  values: LeadFormValues;
  imageCount: number;
  documentCount: number;
  onEdit: (step: number) => void;
}) {
  const t = useTranslations("form");
  const locale = useLocale();
  const nf = new Intl.NumberFormat(locale, { maximumFractionDigits: 2 });
  const money = new Intl.NumberFormat(locale, { style: "currency", currency: "EUR" });
  const none = t("review.notProvided");
  const or = (v: string) => (v?.trim() ? v : none);
  const num = (s: string, fmt: (n: number) => string) => {
    const n = parseNumberInput(s);
    return n === undefined || Number.isNaN(n) ? none : fmt(n);
  };
  const rented = values.isRented === "yes";

  return (
    <div className="space-y-4">
      <Section title={t("review.sections.property")} step={1} onEdit={onEdit}>
        <Row
          label={t("steps.type.short")}
          value={values.type ? t(`options.propertyType.${values.type}.label`) : none}
        />
      </Section>
      <Section title={t("review.sections.location")} step={2} onEdit={onEdit}>
        <Row
          label={`${t("fields.street")} / ${t("fields.houseNumber")}`}
          value={`${values.street} ${values.houseNumber}`.trim() || none}
        />
        <Row
          label={`${t("fields.postalCode")} / ${t("fields.city")}`}
          value={`${values.postalCode} ${values.city}`.trim() || none}
        />
      </Section>
      <Section title={t("review.sections.details")} step={3} onEdit={onEdit}>
        <Row
          label={t("fields.livingArea")}
          value={num(values.livingArea, (n) => `${nf.format(n)} m²`)}
        />
        <Row label={t("fields.unitCount")} value={num(values.unitCount, (n) => nf.format(n))} />
        <Row
          label={t("fields.constructionYear")}
          value={num(values.constructionYear, (n) => String(n))}
        />
        <Row
          label={t("fields.condition")}
          value={values.condition ? t(`options.condition.${values.condition}`) : none}
        />
        <Row label={t("fields.description")} value={or(values.description)} wide />
      </Section>
      <Section title={t("review.sections.rental")} step={4} onEdit={onEdit}>
        <Row
          label={t("fields.isRented")}
          value={values.isRented ? t(rented ? "review.yes" : "review.no") : none}
          wide
        />
        {rented && (
          <>
            <Row
              label={t("review.labels.tenantCount")}
              value={num(values.tenantCount, (n) => nf.format(n))}
            />
            <Row
              label={t("review.labels.monthlyRent")}
              value={num(values.monthlyRent, (n) => money.format(n))}
            />
            <Row
              label={t("fields.agreementInformation")}
              value={or(values.agreementInformation)}
              wide
            />
          </>
        )}
      </Section>
      <Section title={t("review.sections.ownership")} step={5} onEdit={onEdit}>
        <Row
          label={t("fields.ownerType")}
          value={values.ownerType ? t(`options.ownerType.${values.ownerType}.label`) : none}
        />
      </Section>
      <Section title={t("review.sections.contact")} step={6} onEdit={onEdit}>
        <Row
          label={`${t("fields.firstName")} / ${t("fields.lastName")}`}
          value={`${values.firstName} ${values.lastName}`.trim() || none}
        />
        <Row label={t("fields.email")} value={or(values.email)} />
        <Row label={t("fields.phone")} value={or(values.phone)} />
        <Row
          label={t("fields.preferredContactMethod")}
          value={
            values.preferredContactMethod
              ? t(`options.contactMethod.${values.preferredContactMethod}`)
              : none
          }
        />
      </Section>
      <Section title={t("review.sections.additional")} step={7} onEdit={onEdit}>
        <Row label={t("fields.message")} value={or(values.message)} wide />
        <Row
          label={t("review.labels.files")}
          value={t("review.filesCount", { images: imageCount, documents: documentCount })}
          wide
        />
      </Section>
    </div>
  );
}
