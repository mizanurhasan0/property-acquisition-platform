import { buttonVariants } from "@/components/ui/button";
import { Link, type AppHref } from "@/i18n/navigation-types";
import { cn } from "@/lib/utils";
import { Container } from "./container";
import { Reveal } from "./reveal";

interface CtaBandProps {
  title: string;
  text: string;
  button: string;
  href?: AppHref;
  secondary?: { label: string; href: AppHref };
}

/** Closing call-to-action band (terracotta, with an arch outline motif). */
export function CtaBand({ title, text, button, href = "/sell-property", secondary }: CtaBandProps) {
  return (
    <section data-dark className="relative overflow-hidden bg-brand text-white">
      <svg
        aria-hidden="true"
        focusable="false"
        viewBox="0 0 320 420"
        className="pointer-events-none absolute -bottom-10 right-0 hidden h-[28rem] w-auto text-white/20 md:block lg:right-16"
      >
        <g fill="none" stroke="currentColor" strokeWidth="1.5">
          <path d="M10 420V160a150 150 0 0 1 300 0v260" />
          <path d="M50 420V170a110 110 0 0 1 220 0v250" />
          <path d="M90 420V180a70 70 0 0 1 140 0v240" />
        </g>
      </svg>
      <Container className="relative grid gap-10 py-20 md:grid-cols-12 md:py-28">
        <Reveal className="md:col-span-7">
          <h2 className="text-balance text-4xl leading-[1.05] text-white md:text-6xl">{title}</h2>
          <p className="mt-6 max-w-xl text-lg leading-relaxed text-white">{text}</p>
        </Reveal>
        <Reveal
          delay={150}
          className="flex flex-col items-start gap-5 md:col-span-4 md:col-start-9 md:justify-end"
        >
          <Link href={href} className={cn(buttonVariants({ variant: "light", size: "lg" }))}>
            {button}
          </Link>
          {secondary ? (
            <Link
              href={secondary.href}
              className="text-sm text-white underline underline-offset-4 hover:text-brand-soft"
            >
              {secondary.label}
            </Link>
          ) : null}
        </Reveal>
      </Container>
    </section>
  );
}
