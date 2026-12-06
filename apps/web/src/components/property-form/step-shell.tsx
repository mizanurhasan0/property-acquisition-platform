"use client";

import { useEffect, useRef, type ReactNode } from "react";
import type { StepDirection } from "./use-lead-form";

/** Wraps one step: heading receives focus on step change (screen-reader + keyboard orientation). */
export function StepShell({
  id,
  title,
  description,
  children,
  focusOnMount,
  direction,
  summary,
}: {
  id: string;
  title: string;
  description?: string;
  children: ReactNode;
  focusOnMount: boolean;
  direction: StepDirection;
  summary?: ReactNode;
}) {
  const ref = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (focusOnMount) ref.current?.focus({ preventScroll: true });
  }, [focusOnMount]);
  return (
    <section aria-labelledby={`${id}-title`} data-dir={direction} className="hb-step">
      <header className="mb-7 md:mb-9">
        <h2
          id={`${id}-title`}
          ref={ref}
          tabIndex={-1}
          className="font-heading text-[2rem] leading-[1.1] text-ink outline-none sm:text-[2.4rem]"
        >
          {title}
        </h2>
        {description && (
          <p className="mt-3 max-w-xl text-[15px] leading-relaxed text-muted sm:text-base">
            {description}
          </p>
        )}
      </header>
      {summary}
      <div className="space-y-6">{children}</div>
    </section>
  );
}
