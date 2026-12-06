"use client";

import { useEffect, useRef } from "react";

export interface TimelineItem {
  id: string;
  title: string;
  text: string;
  /** Short "your part" note (how-it-works page). */
  note?: string;
  stepLabel: string;
}

/**
 * Vertical timeline whose SVG line draws while scrolling and whose steps light up when reached.
 * Visual state is applied imperatively (CSS variable + data attributes) so scrolling never re-renders React.
 * Static (everything visible) on narrow screens and with prefers-reduced-motion; also fully visible without JS.
 */
export function ScrollTimeline({ items }: { items: TimelineItem[] }) {
  const rootRef = useRef<HTMLOListElement>(null);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const wide = window.matchMedia("(min-width: 768px)");
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
    const els = Array.from(root.querySelectorAll<HTMLElement>("[data-step]"));
    let frame = 0;

    const apply = () => {
      frame = 0;
      if (!wide.matches || calm.matches) return;
      const rect = root.getBoundingClientRect();
      const lineY = window.innerHeight * 0.7 - rect.top;
      const p = Math.min(1, Math.max(0, lineY / rect.height));
      root.style.setProperty("--p", p.toFixed(4));
      els.forEach((el) => {
        const dotY = el.offsetTop + 22;
        el.dataset.on = lineY >= dotY ? "true" : "false";
      });
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(apply);
    };

    apply();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    wide.addEventListener("change", schedule);
    calm.addEventListener("change", schedule);
    return () => {
      if (frame) cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      wide.removeEventListener("change", schedule);
      calm.removeEventListener("change", schedule);
    };
  }, []);

  return (
    <ol ref={rootRef} className="tl">
      <svg
        className="tl-svg"
        viewBox="0 0 32 100"
        preserveAspectRatio="none"
        aria-hidden="true"
        focusable="false"
      >
        <path d="M16 0V100" stroke="var(--color-line)" strokeWidth="2" fill="none" />
        <path
          className="tl-line"
          d="M16 0V100"
          stroke="var(--color-brand)"
          strokeWidth="2"
          fill="none"
          pathLength={1}
        />
      </svg>
      {items.map((item, i) => (
        <li
          key={item.id}
          data-step=""
          data-on="false"
          className="tl-item relative pb-14 last:pb-0 md:pb-20"
        >
          <span className="tl-dot" aria-hidden="true" />
          <span
            className="tl-num font-heading text-6xl leading-none text-brand md:text-7xl"
            aria-hidden="true"
          >
            {String(i + 1).padStart(2, "0")}
          </span>
          <span className="sr-only">{item.stepLabel}</span>
          <h3 className="tl-title mt-3 text-3xl md:text-[2rem]">{item.title}</h3>
          <p className="tl-text mt-3 max-w-md leading-relaxed text-muted">{item.text}</p>
          {item.note ? (
            <p className="mt-5 max-w-md border-l-2 border-brand/40 pl-4 text-sm leading-relaxed">
              {item.note}
            </p>
          ) : null}
        </li>
      ))}
    </ol>
  );
}
