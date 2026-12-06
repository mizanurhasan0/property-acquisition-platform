"use client";
// Deep import: the package barrel pulls zod (validation) into every page that renders the quick-start card.
import { PROPERTY_TYPES, type PropertyType } from "@huurbaken/shared/dist/constants";

import { ArrowLeft, ArrowRight } from "lucide-react";
import { useEffect, useId, useRef, useState, type FormEvent, type MouseEvent } from "react";
import { buttonVariants } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";

export type QuickStartType = PropertyType;
const TYPES: readonly QuickStartType[] = PROPERTY_TYPES;

export interface QuickStartLabels {
  /** Contains {current} and {total}. */
  progress: string;
  typeQuestion: string;
  types: Record<QuickStartType, string>;
  postalQuestion: string;
  postalLabel: string;
  postalPlaceholder: string;
  postalError: string;
  next: string;
  back: string;
  doneTitle: string;
  doneText: string;
  summaryType: string;
  summaryPostal: string;
  cta: string;
  note: string;
}

const POSTAL_RE = /^\d{5}$/;
const TOTAL = 3;

/**
 * Hero mini form. Three small steps (property type, postcode, confirmation) that only deep-link to the real
 * form via /sell-property?type=…&postalCode=…. Nothing is submitted or stored. Without JavaScript the type
 * chips are plain links to the form (progressive enhancement).
 */
export function QuickStart({ labels }: { labels: QuickStartLabels }) {
  const [step, setStep] = useState(0);
  const [type, setType] = useState<QuickStartType | null>(null);
  const [postal, setPostal] = useState("");
  const [error, setError] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const mounted = useRef(false);
  const uid = useId();
  const errorId = `${uid}-err`;

  useEffect(() => {
    if (!mounted.current) {
      mounted.current = true;
      return;
    }
    if (step === 1) inputRef.current?.focus();
    else headingRef.current?.focus();
  }, [step]);

  const choose = (e: MouseEvent<HTMLAnchorElement>, value: QuickStartType) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    setType(value);
    setStep(1);
  };

  const submitPostal = (e: FormEvent) => {
    e.preventDefault();
    if (!POSTAL_RE.test(postal)) {
      setError(true);
      inputRef.current?.focus();
      return;
    }
    setError(false);
    setStep(2);
  };

  const progress = labels.progress
    .replace("{current}", String(step + 1))
    .replace("{total}", String(TOTAL));

  return (
    <div className="relative rounded-[1.75rem] border border-line bg-white p-6 shadow-[0_24px_60px_-24px_rgba(58,36,24,0.35)] sm:p-8">
      <div className="mb-6 flex items-center gap-4">
        <div className="h-1 flex-1 rounded-full bg-line" role="presentation">
          <div
            className="h-full rounded-full bg-brand transition-[width] duration-700 ease-[var(--ease-out-expo)]"
            style={{ width: `${((step + 1) / TOTAL) * 100}%` }}
          />
        </div>
        <p className="text-xs font-medium tabular-nums text-muted" aria-live="polite">
          {progress}
        </p>
      </div>

      <div className="min-h-[15.5rem]">
        {step === 0 && (
          <div key="s0" className="qs-step">
            <h2
              ref={headingRef}
              tabIndex={-1}
              className="text-[1.75rem] leading-tight focus:outline-none sm:text-3xl"
            >
              {labels.typeQuestion}
            </h2>
            <ul className="mt-6 grid grid-cols-2 gap-2.5">
              {TYPES.map((t) => (
                <li key={t}>
                  <Link
                    href={{ pathname: "/sell-property", query: { type: t } }}
                    onClick={(e) => choose(e, t)}
                    aria-current={type === t ? "true" : undefined}
                    className={cn(
                      "flex min-h-12 items-center justify-center rounded-full border px-4 py-3 text-center text-[0.95rem] transition-all duration-300",
                      type === t
                        ? "border-brand bg-brand text-white"
                        : "border-line bg-cream hover:border-brand hover:bg-brand-soft/60",
                    )}
                  >
                    {labels.types[t]}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        )}

        {step === 1 && (
          <form key="s1" onSubmit={submitPostal} noValidate className="qs-step">
            <h2
              ref={headingRef}
              tabIndex={-1}
              className="text-[1.75rem] leading-tight focus:outline-none sm:text-3xl"
            >
              {labels.postalQuestion}
            </h2>
            <label htmlFor={`${uid}-pc`} className="mt-6 block text-sm font-medium">
              {labels.postalLabel}
            </label>
            <input
              ref={inputRef}
              id={`${uid}-pc`}
              name="postalCode"
              inputMode="numeric"
              autoComplete="postal-code"
              maxLength={5}
              placeholder={labels.postalPlaceholder}
              value={postal}
              onChange={(e) => {
                setPostal(e.target.value.replace(/\D/g, "").slice(0, 5));
                if (error) setError(false);
              }}
              aria-invalid={error || undefined}
              aria-describedby={error ? errorId : undefined}
              className={cn(
                "mt-2 h-13 w-full rounded-2xl border bg-cream px-4 text-lg tracking-widest outline-none transition-colors placeholder:tracking-normal placeholder:text-muted/70 focus:border-brand focus:ring-2 focus:ring-brand/30",
                error ? "border-danger" : "border-line",
              )}
            />
            <p
              id={errorId}
              role="alert"
              className={cn("mt-2 text-sm text-danger", !error && "sr-only")}
            >
              {error ? labels.postalError : ""}
            </p>
            <div className="mt-5 flex items-center gap-3">
              <button
                type="button"
                onClick={() => setStep(0)}
                className={cn(buttonVariants({ variant: "ghost", size: "md" }), "px-4")}
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                {labels.back}
              </button>
              <button type="submit" className={cn(buttonVariants({ size: "md" }), "flex-1")}>
                {labels.next}
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </form>
        )}

        {step === 2 && type && (
          <div key="s2" className="qs-step">
            <div
              className="qs-check-bg grid h-14 w-14 place-items-center rounded-full bg-brand"
              aria-hidden="true"
            >
              <svg
                width="26"
                height="26"
                viewBox="0 0 24 24"
                fill="none"
                stroke="#fff"
                strokeWidth="3"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path className="qs-check" d="M5 12l5 5 9-10" pathLength="30" />
              </svg>
            </div>
            <h2
              ref={headingRef}
              tabIndex={-1}
              className="mt-4 text-[1.75rem] leading-tight focus:outline-none sm:text-3xl"
            >
              {labels.doneTitle}
            </h2>
            <p className="mt-2 text-[0.95rem] leading-relaxed text-muted">{labels.doneText}</p>
            <dl className="mt-4 grid grid-cols-2 gap-x-4 border-y border-line py-3 text-sm">
              <dt className="text-muted">{labels.summaryType}</dt>
              <dt className="text-muted">{labels.summaryPostal}</dt>
              <dd className="font-medium">{labels.types[type]}</dd>
              <dd className="font-medium tabular-nums">{postal}</dd>
            </dl>
            <div className="mt-5 flex items-center gap-3">
              <button
                type="button"
                onClick={() => setStep(1)}
                className={cn(buttonVariants({ variant: "ghost", size: "md" }), "px-4")}
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                {labels.back}
              </button>
              <Link
                href={{ pathname: "/sell-property", query: { type, postalCode: postal } }}
                className={cn(buttonVariants({ size: "md" }), "flex-1")}
              >
                {labels.cta}
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </div>
        )}
      </div>
      <p className="mt-5 text-xs leading-relaxed text-muted">{labels.note}</p>
    </div>
  );
}
