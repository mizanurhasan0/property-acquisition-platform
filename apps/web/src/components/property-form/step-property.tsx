"use client";

import { Building, Building2, Home, Landmark } from "lucide-react";
import { PROPERTY_CONDITIONS, PROPERTY_TYPES } from "@huurbaken/shared";
import { useTranslations } from "next-intl";
import { ChoiceCards } from "./choice-cards";
import { SelectField, TextAreaField, TextField } from "./fields";

const PROPERTY_ICONS = {
  apartment: Building2,
  house: Home,
  multi_family: Building,
  other: Landmark,
} as const;

export function StepPropertyType() {
  const t = useTranslations("form");
  return (
    <ChoiceCards
      name="type"
      variant="arch"
      srLegend
      legend={t("steps.type.title")}
      options={PROPERTY_TYPES.map((v) => ({
        value: v,
        label: t(`options.propertyType.${v}.label`),
        description: t(`options.propertyType.${v}.description`),
        icon: PROPERTY_ICONS[v],
      }))}
    />
  );
}

export function StepLocation() {
  const t = useTranslations("form");
  return (
    <>
      <div className="grid gap-5 sm:grid-cols-[1fr_9rem]">
        <TextField
          name="street"
          label={t("fields.street")}
          autoComplete="off"
          maxLength={120}
          enterKeyHint="next"
        />
        <TextField
          name="houseNumber"
          label={t("fields.houseNumber")}
          autoComplete="off"
          maxLength={20}
          enterKeyHint="next"
          autoCapitalize="none"
        />
      </div>
      <div className="grid gap-5 sm:grid-cols-[9rem_1fr]">
        <TextField
          name="postalCode"
          label={t("fields.postalCode")}
          hint={t("fields.postalCodeHint")}
          inputMode="numeric"
          maxLength={5}
          autoComplete="off"
          enterKeyHint="next"
        />
        <TextField
          name="city"
          label={t("fields.city")}
          autoComplete="off"
          maxLength={100}
          enterKeyHint="next"
        />
      </div>
    </>
  );
}

export function StepDetails() {
  const t = useTranslations("form");
  return (
    <>
      <div className="grid gap-5 sm:grid-cols-2">
        <TextField
          name="livingArea"
          label={t("fields.livingArea")}
          hint={t("fields.livingAreaHint")}
          inputMode="decimal"
          suffix="m²"
          autoComplete="off"
          enterKeyHint="next"
        />
        <TextField
          name="unitCount"
          label={t("fields.unitCount")}
          hint={t("fields.unitCountHint")}
          inputMode="numeric"
          autoComplete="off"
          enterKeyHint="next"
        />
      </div>
      <div className="grid gap-5 sm:grid-cols-2">
        <TextField
          name="constructionYear"
          label={t("fields.constructionYear")}
          inputMode="numeric"
          maxLength={4}
          autoComplete="off"
          enterKeyHint="next"
        />
        <SelectField
          name="condition"
          label={t("fields.condition")}
          placeholder={t("fields.conditionPlaceholder")}
          options={PROPERTY_CONDITIONS.map((v) => ({
            value: v,
            label: t(`options.condition.${v}`),
          }))}
        />
      </div>
      <TextAreaField
        name="description"
        label={t("fields.description")}
        hint={t("fields.descriptionHint")}
        maxLength={2000}
      />
    </>
  );
}
