"use client";

import { useEffect, useRef, type ReactNode } from "react";

/**
 * Sticky header shell. The outer element keeps a constant height (no layout shift); the inner bar becomes a
 * compact floating bar after scrolling. The state is toggled through a data attribute without re-rendering.
 */
export function HeaderFrame({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let ticking = false;
    const update = () => {
      el.dataset.scrolled = window.scrollY > 24 ? "true" : "false";
      ticking = false;
    };
    const onScroll = () => {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(update);
      }
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header className="sticky top-0 z-40 h-20 md:h-24">
      <div
        ref={ref}
        data-scrolled="false"
        className="group/bar absolute inset-x-0 top-0 h-20 border-b border-line bg-cream transition-[top,height,margin,border-radius,background-color,box-shadow] duration-500 ease-[var(--ease-out-expo)] md:h-24 data-[scrolled=true]:top-2 data-[scrolled=true]:mx-2 data-[scrolled=true]:h-16 data-[scrolled=true]:rounded-full data-[scrolled=true]:border data-[scrolled=true]:bg-cream/90 data-[scrolled=true]:shadow-[0_10px_30px_-12px_rgba(58,36,24,0.35)] data-[scrolled=true]:backdrop-blur-md md:data-[scrolled=true]:mx-6 md:data-[scrolled=true]:h-[4.25rem]"
      >
        {children}
      </div>
    </header>
  );
}
