"use client";

import { forwardRef } from "react";
import { AlertTriangle } from "lucide-react";
import { useTranslations } from "next-intl";
import type { LeadFormValues } from "./form-values";

export interface SummaryItem {
  field: keyof LeadFormValues;
  label: string;
  message: string;
}

/** Moves keyboard focus to the control behind an error (radio group, upload area or plain input). */
function focusField(name: string) {
  const el = document.getElementById(`f-${name}`);
  if (!el) return;
  const target = el.matches("fieldset, #f-files")
    ? (el.querySelector<HTMLElement>("input:not([disabled]), button:not([disabled])") ?? el)
    : el;
  target.focus({ preventScroll: true });
  target.scrollIntoView({ block: "center" });
}

/** Error summary at the top of a step: role=alert, each entry links to its field. */
export const ErrorSummary = forwardRef<HTMLDivElement, { items: SummaryItem[] }>(
  function ErrorSummary({ items }, ref) {
    const t = useTranslations("form.summary");
    return (
      <div
        ref={ref}
        tabIndex={-1}
        role="alert"
        aria-labelledby="hb-summary-title"
        className="mb-7 rounded-2xl border border-danger/40 bg-danger/5 p-4 outline-none focus-visible:outline-2 focus-visible:outline-danger/50 sm:p-5"
      >
        <p id="hb-summary-title" className="flex items-center gap-2 font-medium text-danger">
          <AlertTriangle aria-hidden className="h-5 w-5 shrink-0" />
          {t("title", { count: items.length })}
        </p>
        <ul className="mt-2.5 space-y-1.5 pl-7 text-sm">
          {items.map((it) => (
            <li key={it.field} className="list-disc marker:text-danger">
              <a
                href={`#f-${it.field}`}
                onClick={(e) => {
                  e.preventDefault();
                  focusField(it.field);
                }}
                className="text-ink underline underline-offset-4 hover:text-brand"
              >
                <span className="font-medium">{it.label}</span>: {it.message}
              </a>
            </li>
          ))}
        </ul>
      </div>
    );
  },
);
