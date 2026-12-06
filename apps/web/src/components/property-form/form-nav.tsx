"use client";

import { ArrowLeft, ArrowRight, Loader2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";

/** Sticky bottom bar: Previous on the left, Next / Submit on the right. */
export function FormNav({
  step,
  isReview,
  submitting,
  uploadsPending,
  editingFromReview,
  onPrev,
}: {
  step: number;
  isReview: boolean;
  submitting: boolean;
  uploadsPending: boolean;
  editingFromReview: boolean;
  onPrev: () => void;
}) {
  const t = useTranslations("form");
  return (
    <div className="sticky bottom-3 z-30 mt-8 flex items-center gap-3 rounded-3xl border border-line bg-cream/95 p-2.5 pb-[max(0.625rem,env(safe-area-inset-bottom))] shadow-lg shadow-ink/10 backdrop-blur md:static md:mt-10 md:rounded-none md:border-0 md:border-t md:bg-transparent md:p-0 md:pt-6 md:shadow-none md:backdrop-blur-none">
      {step > 1 ? (
        <Button
          type="button"
          variant="ghost"
          size="lg"
          onClick={onPrev}
          disabled={submitting}
          className="px-4 md:px-6"
        >
          <ArrowLeft aria-hidden className="h-4 w-4" />
          {t("nav.previous")}
        </Button>
      ) : null}

      <div className="ml-auto min-w-0 flex-1 md:flex-none">
        {isReview ? (
          <Button
            type="submit"
            size="lg"
            className="w-full px-4 md:w-auto md:px-8"
            disabled={submitting || uploadsPending}
            aria-disabled={submitting || uploadsPending}
          >
            {submitting && <Loader2 aria-hidden className="h-4 w-4 animate-spin" />}
            {submitting ? t("nav.submitting") : t("nav.submit")}
          </Button>
        ) : (
          <Button type="submit" size="lg" className="w-full px-4 md:w-auto md:px-8">
            {editingFromReview ? t("nav.backToReview") : t("nav.next")}
            <ArrowRight aria-hidden className="h-4 w-4" />
          </Button>
        )}
      </div>
    </div>
  );
}
