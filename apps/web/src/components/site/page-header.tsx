import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { Container } from "./container";

export interface PageHeaderProps {
  title: string;
  intro?: ReactNode;
  /** Optional small label rendered above the title (e.g. a section name). */
  eyebrow?: string;
  className?: string;
  children?: ReactNode;
}

/** Heading block for inner pages: serif title, optional intro, arch outline motif, hairline below. */
export function PageHeader({ title, intro, eyebrow, className, children }: PageHeaderProps) {
  return (
    <div className={cn("relative overflow-hidden border-b border-line bg-cream", className)}>
      <svg
        aria-hidden="true"
        focusable="false"
        viewBox="0 0 320 420"
        className="pointer-events-none absolute -right-16 top-6 hidden h-[26rem] w-auto text-brand/25 md:block lg:right-10"
      >
        <g fill="none" stroke="currentColor" strokeWidth="1.5">
          <path d="M10 420V160a150 150 0 0 1 300 0v260" />
          <path d="M50 420V170a110 110 0 0 1 220 0v250" />
          <path d="M90 420V180a70 70 0 0 1 140 0v240" />
        </g>
      </svg>
      <Container className="relative py-16 md:py-24">
        <div className="max-w-3xl">
          {eyebrow ? (
            <p className="mb-5 text-sm font-medium tracking-wide text-brand-dark">{eyebrow}</p>
          ) : null}
          <h1 className="animate-fade-up text-balance text-[2.75rem] leading-[1.02] md:text-7xl">
            {title}
          </h1>
          {intro ? (
            <p className="animate-fade-up mt-7 max-w-2xl text-lg leading-relaxed text-muted [animation-delay:120ms]">
              {intro}
            </p>
          ) : null}
          {children ? <div className="mt-8">{children}</div> : null}
        </div>
      </Container>
    </div>
  );
}
