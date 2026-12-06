"use client";

import { useEffect, useMemo, useRef } from "react";
import { useSearchParams } from "next/navigation";
import { FormProvider } from "react-hook-form";
import { useLocale, useTranslations } from "next-intl";
import type { Locale } from "@huurbaken/shared";
import { parseDeepLink } from "./deep-link";
import { ErrorSummary, type SummaryItem } from "./error-summary";
import { FormNav } from "./form-nav";
import { FormSkeleton } from "./form-skeleton";
import { STEP_FIELDS, STEP_KEYS, type LeadFormValues } from "./form-values";
import { ProgressIndicator } from "./progress-indicator";
import { ReviewStep } from "./review-step";
import { StepAdditional } from "./step-additional";
import { StepContact, StepOwnership } from "./step-owner";
import { StepDetails, StepLocation, StepPropertyType } from "./step-property";
import { StepRental } from "./step-rental";
import { StepShell } from "./step-shell";
import { SubmitErrorBanner } from "./submit-error-banner";
import { SuccessScreen } from "./success-screen";
import { useFormScroll } from "./use-form-scroll";
import { useTranslateError } from "./use-field-error";
import { useLeadForm } from "./use-lead-form";
import "./property-form.css";

export function PropertyForm() {
  const t = useTranslations("form");
  const translate = useTranslateError();
  const locale = useLocale() as Locale;
  const searchParams = useSearchParams();
  const deepLink = useMemo(() => parseDeepLink(searchParams), [searchParams]);
  const lf = useLeadForm(locale, deepLink);
  const { form, step, totalSteps, status, serverError, uploads } = lf;
  const submitting = status === "submitting";
  const wrapRef = useRef<HTMLDivElement>(null);
  const summaryRef = useRef<HTMLDivElement>(null);
  const bannerRef = useRef<HTMLDivElement>(null);

  const navigated = useFormScroll({
    wrapRef,
    bannerRef,
    step,
    ready: lf.ready,
    deepLinked: lf.deepLinked,
    serverError,
  });

  // Error summary takes focus when a step is submitted with errors.
  const errors = form.formState.errors;
  const items: SummaryItem[] = (() => {
    const out: SummaryItem[] = [];
    for (const f of STEP_FIELDS[step] ?? []) {
      const err = errors[f as keyof LeadFormValues] as { message?: string } | undefined;
      if (!err) continue;
      out.push({
        field: f,
        label: t(`fields.${f}` as never),
        message: translate(err.message) ?? t("errors.generic"),
      });
    }
    return out;
  })();
  const showSummary = lf.summaryOn && items.length > 0;
  useEffect(() => {
    if (!lf.summaryRequest || !showSummary) return;
    const id = requestAnimationFrame(() => {
      summaryRef.current?.focus({ preventScroll: true });
      summaryRef.current?.scrollIntoView({ block: "center" });
    });
    return () => cancelAnimationFrame(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only react to explicit focus requests
  }, [lf.summaryRequest]);

  if (status === "success" && lf.result) {
    return (
      <div ref={wrapRef} className="scroll-mt-24">
        <SuccessScreen leadNumber={lf.result.leadNumber} />
      </div>
    );
  }
  if (!lf.ready) return <FormSkeleton label={t("loading")} />;

  const stepKey = STEP_KEYS[step - 1];
  const isReview = step === totalSteps;
  const privacyError = translate(
    (errors.privacyAccepted as { message?: string } | undefined)?.message,
  );

  const renderStep = () => {
    switch (step) {
      case 1:
        return <StepPropertyType />;
      case 2:
        return <StepLocation />;
      case 3:
        return <StepDetails />;
      case 4:
        return <StepRental />;
      case 5:
        return <StepOwnership />;
      case 6:
        return <StepContact />;
      case 7:
        return <StepAdditional uploads={uploads} notice={lf.uploadNotice} />;
      default:
        return (
          <ReviewStep
            values={form.getValues()}
            uploads={uploads}
            privacyError={privacyError}
            onEdit={(n) => lf.goTo(n, true)}
          />
        );
    }
  };

  return (
    <div ref={wrapRef} className="scroll-mt-24">
      <ProgressIndicator step={step} total={totalSteps} />
      <FormProvider {...form}>
        <form
          noValidate
          aria-busy={submitting}
          onSubmit={(e) => {
            e.preventDefault();
            if (submitting) return;
            if (isReview) void lf.submit();
            else void lf.goNext();
          }}
        >
          {/* Honeypot: invisible to people, tempting to bots. */}
          <div
            aria-hidden="true"
            className="absolute -left-[9999px] top-auto h-px w-px overflow-hidden"
          >
            <label>
              Website
              <input type="text" tabIndex={-1} autoComplete="off" {...form.register("website")} />
            </label>
          </div>

          <StepShell
            key={step}
            id={`step-${stepKey}`}
            title={t(`steps.${stepKey}.title`)}
            description={t(`steps.${stepKey}.description`)}
            focusOnMount={navigated}
            direction={lf.direction}
            summary={showSummary ? <ErrorSummary ref={summaryRef} items={items} /> : undefined}
          >
            {renderStep()}
          </StepShell>

          {serverError && (
            <SubmitErrorBanner
              ref={bannerRef}
              error={serverError}
              submitting={submitting}
              onRetry={() => void lf.submit()}
            />
          )}

          {isReview && uploads.pending && (
            <p role="alert" className="mt-6 text-sm font-medium text-danger">
              {t("nav.uploadsPending")}
            </p>
          )}

          <FormNav
            step={step}
            isReview={isReview}
            submitting={submitting}
            uploadsPending={uploads.pending}
            editingFromReview={lf.editingFromReview}
            onPrev={lf.goPrev}
          />
        </form>
      </FormProvider>
    </div>
  );
}
