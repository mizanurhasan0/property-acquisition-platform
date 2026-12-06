import type { ReactNode } from "react";
import { Container } from "./container";

export interface LegalSection {
  id: string;
  title: string;
  body: string[];
}

/** Demo notice shown on legal pages: the company and all its details are fictional. */
function DemoBanner({ title, text }: { title: string; text: string }) {
  return (
    <aside
      role="note"
      className="rounded-2xl border border-brand/40 bg-brand-soft/50 px-6 py-5 text-[0.95rem] leading-relaxed"
    >
      <p className="font-heading text-2xl">{title}</p>
      <p className="mt-1">{text}</p>
    </aside>
  );
}

/** Legal page body: demo banner, sticky table of contents on large screens, hairline-separated sections. */
export function LegalDocument({
  banner,
  updated,
  toc,
  sections,
  leadSection,
  children,
}: {
  /** Omit once the company details are real (see src/lib/company.ts). */
  banner?: { title: string; text: string };
  updated: string;
  toc: string;
  sections: LegalSection[];
  /** Extra section rendered via `children` that should still appear in the table of contents. */
  leadSection?: { id: string; title: string };
  children?: ReactNode;
}) {
  return (
    <Container className="py-16 md:py-24">
      <div className="grid gap-12 lg:grid-cols-12">
        <nav aria-label={toc} className="hidden lg:col-span-3 lg:block">
          <div className="sticky top-32">
            <p className="text-sm font-medium tracking-wide text-brand-dark">{toc}</p>
            <ul className="mt-4 space-y-2.5 border-l border-line pl-4 text-sm">
              {[...(leadSection ? [leadSection] : []), ...sections].map((s) => (
                <li key={s.id}>
                  <a href={`#sec-${s.id}`} className="text-muted transition-colors hover:text-ink">
                    {s.title}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </nav>
        <div className="lg:col-span-8 lg:col-start-5">
          {banner && <DemoBanner {...banner} />}
          <p className="mt-5 text-sm text-muted">{updated}</p>
          {children}
          {sections.map((s) => (
            <section
              key={s.id}
              aria-labelledby={`sec-${s.id}`}
              className="mt-12 border-t border-line pt-10"
            >
              <h2 id={`sec-${s.id}`} className="text-3xl md:text-4xl">
                {s.title}
              </h2>
              {s.body.map((p, i) => (
                <p key={i} className="mt-4 max-w-2xl leading-relaxed">
                  {p}
                </p>
              ))}
            </section>
          ))}
        </div>
      </div>
    </Container>
  );
}
