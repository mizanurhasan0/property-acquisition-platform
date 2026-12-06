"use client";

import type { Ref } from "react";
import { AlertTriangle } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import type { SubmitErrorKind } from "./use-lead-form";

/** Submit failure notice; network / server / rate-limit failures offer a retry. */
export function SubmitErrorBanner({
  ref,
  error,
  submitting,
  onRetry,
}: {
  ref: Ref<HTMLDivElement>;
  error: SubmitErrorKind;
  submitting: boolean;
  onRetry: () => void;
}) {
  const t = useTranslations("form");
  const retryable = error === "network" || error === "server" || error === "rateLimit";
  return (
    <div
      ref={ref}
      role="alert"
      className="mt-8 flex gap-3 rounded-2xl border border-danger/40 bg-danger/5 p-4"
    >
      <AlertTriangle aria-hidden className="mt-0.5 h-5 w-5 shrink-0 text-danger" />
      <div className="text-sm">
        <p className="font-medium text-danger">{t("submit.errorTitle")}</p>
        <p className="mt-1 leading-relaxed text-ink">{t(`submit.${error}`)}</p>
        {retryable && (
          <Button
            type="button"
            variant="secondary"
            size="sm"
            className="mt-3"
            disabled={submitting}
            onClick={onRetry}
          >
            {t("submit.retry")}
          </Button>
        )}
      </div>
    </div>
  );
}
