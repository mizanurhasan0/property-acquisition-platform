"use client";

import { Briefcase, Lock, User, UserCheck, Users } from "lucide-react";
import { CONTACT_METHODS, OWNER_TYPES } from "@huurbaken/shared";
import { useTranslations } from "next-intl";
import { ChoiceCards } from "./choice-cards";
import { TextField } from "./fields";

const OWNER_ICONS = {
  individual: User,
  multiple_owners: Users,
  company: Briefcase,
  representative: UserCheck,
} as const;

export function StepOwnership() {
  const t = useTranslations("form");
  return (
    <ChoiceCards
      name="ownerType"
      variant="card"
      srLegend
      legend={t("fields.ownerType")}
      options={OWNER_TYPES.map((v) => ({
        value: v,
        label: t(`options.ownerType.${v}.label`),
        description: t(`options.ownerType.${v}.description`),
        icon: OWNER_ICONS[v],
      }))}
    />
  );
}

export function StepContact() {
  const t = useTranslations("form");
  return (
    <>
      <div className="grid gap-5 sm:grid-cols-2">
        <TextField
          name="firstName"
          label={t("fields.firstName")}
          autoComplete="given-name"
          autoCapitalize="words"
          maxLength={80}
          enterKeyHint="next"
        />
        <TextField
          name="lastName"
          label={t("fields.lastName")}
          autoComplete="family-name"
          autoCapitalize="words"
          maxLength={80}
          enterKeyHint="next"
        />
      </div>
      <TextField
        name="email"
        label={t("fields.email")}
        type="email"
        inputMode="email"
        autoComplete="email"
        autoCapitalize="none"
        spellCheck={false}
        maxLength={254}
        enterKeyHint="next"
      />
      <TextField
        name="phone"
        label={t("fields.phone")}
        hint={t("fields.phoneHint")}
        type="tel"
        inputMode="tel"
        autoComplete="tel"
        maxLength={25}
        enterKeyHint="next"
      />
      <ChoiceCards
        name="preferredContactMethod"
        variant="pill"
        legend={t("fields.preferredContactMethod")}
        options={CONTACT_METHODS.map((v) => ({ value: v, label: t(`options.contactMethod.${v}`) }))}
      />
      <p className="flex items-start gap-3 rounded-2xl bg-sand/60 p-4 text-[13px] leading-relaxed text-muted">
        <Lock aria-hidden className="mt-0.5 h-4 w-4 shrink-0 text-brand" />
        {t("steps.contact.privacyNote")}
      </p>
    </>
  );
}
