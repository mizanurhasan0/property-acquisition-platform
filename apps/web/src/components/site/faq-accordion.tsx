"use client";

import { Plus } from "lucide-react";
import { useId, useState } from "react";

export interface FaqItem {
  id: string;
  question: string;
  answer: string;
}

/**
 * FAQ accordion: semantic buttons with aria-expanded/aria-controls and a smooth grid-rows transition.
 * Without JavaScript every answer stays visible (the collapsed state is only applied under `.js`).
 */
export function FaqAccordion({ items }: { items: FaqItem[] }) {
  const [open, setOpen] = useState<string | null>(items[0]?.id ?? null);
  const uid = useId();
  return (
    <div className="border-t border-line">
      {items.map((item) => {
        const isOpen = open === item.id;
        const btnId = `${uid}-${item.id}-btn`;
        const panelId = `${uid}-${item.id}-panel`;
        return (
          <div key={item.id} data-open={isOpen} className="faq-item border-b border-line">
            <h3 className="text-[1.6rem] leading-snug md:text-3xl">
              <button
                id={btnId}
                type="button"
                aria-expanded={isOpen}
                aria-controls={panelId}
                onClick={() => setOpen(isOpen ? null : item.id)}
                className="flex w-full items-center justify-between gap-6 py-6 text-left transition-colors hover:text-brand-dark md:py-7"
              >
                <span className="font-heading">{item.question}</span>
                <Plus aria-hidden="true" className="faq-plus h-6 w-6 shrink-0 text-brand" />
              </button>
            </h3>
            <div id={panelId} role="region" aria-labelledby={btnId} className="faq-panel">
              <div>
                <p className="max-w-2xl pb-7 pr-10 leading-relaxed text-muted">{item.answer}</p>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
