"use client";

import { useTranslations } from "next-intl";
import { useFormContext } from "react-hook-form";
import { ChoiceCards } from "./choice-cards";
import { TextAreaField, TextField } from "./fields";
import type { LeadFormValues } from "./form-values";

export function StepRental() {
  const t = useTranslations("form");
  const { watch } = useFormContext<LeadFormValues>();
  const rented = watch("isRented") === "yes";
  return (
    <>
      <ChoiceCards
        name="isRented"
        variant="pill"
        legend={t("fields.isRented")}
        options={[
          { value: "yes", label: t("fields.yes") },
          { value: "no", label: t("fields.no") },
        ]}
      />
      {rented && (
        <div className="space-y-5 rounded-2xl bg-sand/60 p-4 sm:p-6">
          <div className="grid gap-5 sm:grid-cols-2">
            <TextField
              name="tenantCount"
              label={t("fields.tenantCount")}
              inputMode="numeric"
              autoComplete="off"
              enterKeyHint="next"
            />
            <TextField
              name="monthlyRent"
              label={t("fields.monthlyRent")}
              hint={t("fields.monthlyRentHint")}
              inputMode="decimal"
              suffix="EUR"
              autoComplete="off"
              enterKeyHint="next"
            />
          </div>
          <TextAreaField
            name="agreementInformation"
            label={t("fields.agreementInformation")}
            hint={t("fields.agreementHint")}
            maxLength={2000}
          />
        </div>
      )}
    </>
  );
}
