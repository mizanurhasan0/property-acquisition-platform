"use client";

import { ShieldCheck } from "lucide-react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { CheckboxField } from "./fields";
import type { LeadFormValues } from "./form-values";
import { ReviewSummary } from "./review-summary";
import type { useUploads } from "./use-uploads";

/** Last step: summary of everything entered, what happens next, and the consent checkboxes. */
export function ReviewStep({
  values,
  uploads,
  privacyError,
  onEdit,
}: {
  values: LeadFormValues;
  uploads: ReturnType<typeof useUploads>;
  privacyError?: string;
  onEdit: (step: number) => void;
}) {
  const t = useTranslations("form");
  const doneCount = (kind: "image" | "document") =>
    uploads.items.filter((i) => i.kind === kind && i.status === "done").length;
  return (
    <>
      <ReviewSummary
        values={values}
        imageCount={doneCount("image")}
        documentCount={doneCount("document")}
        onEdit={onEdit}
      />
      <div className="rounded-2xl bg-sand/60 p-5 sm:p-6">
        <h3 className="flex items-center gap-2 font-heading text-[1.35rem] leading-none text-ink">
          <ShieldCheck aria-hidden className="h-5 w-5 text-brand" />
          {t("review.nextTitle")}
        </h3>
        <ul className="mt-3 space-y-1.5 text-[15px] leading-relaxed text-muted">
          {(["one", "two", "three"] as const).map((k) => (
            <li key={k} className="flex gap-2.5">
              <span aria-hidden className="mt-2.5 h-1 w-1 shrink-0 rounded-full bg-brand" />
              {t(`review.next.${k}`)}
            </li>
          ))}
        </ul>
      </div>
      <div className="space-y-4">
        <CheckboxField name="privacyAccepted" id="f-privacyAccepted" error={privacyError}>
          {t.rich("review.privacyLabel", {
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
        </CheckboxField>
        <CheckboxField name="marketingAccepted" id="f-marketingAccepted">
          {t("review.marketingLabel")}
        </CheckboxField>
      </div>
    </>
  );
}
