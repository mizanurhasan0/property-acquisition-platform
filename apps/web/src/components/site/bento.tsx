import Image from "next/image";
import { cn } from "@/lib/utils";
import { Reveal } from "./reveal";

interface Tile {
  title: string;
  text: string;
}

export interface BentoProps {
  tiles: [Tile, Tile, Tile, Tile, Tile];
  /** Text running around the rotating badge. */
  badge: string;
  image: string;
}

/** "Why Huurbaken" bento grid: unequal tiles, hover lift, rotating circular text badge (CSS only). */
export function Bento({ tiles, badge, image }: BentoProps) {
  const [a, b, c, d, e] = tiles;
  const base = "bento-tile relative isolate overflow-hidden rounded-[1.5rem] p-6 md:p-7";
  return (
    <div className="grid grid-flow-dense gap-3.5 sm:grid-cols-2 lg:auto-rows-[11rem] lg:grid-cols-4">
      <Reveal
        className={cn(base, "min-h-[20rem] text-white sm:col-span-2 sm:row-span-2 lg:min-h-0")}
      >
        <Image
          src={image}
          alt=""
          fill
          sizes="(min-width: 1024px) 50vw, 100vw"
          className="-z-10 object-cover"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 -z-10 bg-gradient-to-t from-ink-deep/95 via-ink-deep/60 via-45% to-ink-deep/0"
        />
        <div className="absolute inset-x-6 bottom-6 md:inset-x-7 md:bottom-7">
          <h3 className="text-4xl text-white md:text-[2.6rem]">{a.title}</h3>
          <p className="mt-3 max-w-sm leading-relaxed text-white">{a.text}</p>
        </div>
      </Reveal>
      <Reveal
        delay={80}
        className={cn(base, "bg-brand text-white hover:bg-brand-dark sm:col-span-2")}
      >
        <h3 className="text-3xl text-white">{b.title}</h3>
        <p className="mt-2 max-w-sm leading-relaxed text-white">{b.text}</p>
      </Reveal>
      <Reveal
        delay={160}
        className={cn(base, "bg-ink text-cream hover:bg-[#4d3022] lg:row-span-2")}
      >
        <h3 className="text-3xl text-cream">{c.title}</h3>
        <p className="mt-2 leading-relaxed text-cream/85">{c.text}</p>
      </Reveal>
      <Reveal delay={120} className={cn(base, "bg-sand hover:bg-brand-soft lg:row-span-2")}>
        <h3 className="text-3xl">{d.title}</h3>
        <p className="mt-2 leading-relaxed text-ink/80">{d.text}</p>
        <svg
          aria-hidden="true"
          focusable="false"
          viewBox="0 0 100 100"
          className="spin pointer-events-none absolute bottom-5 right-5 h-28 w-28 text-brand-dark"
        >
          <defs>
            <path id="bento-circle" d="M50 50m-38 0a38 38 0 1 1 76 0a38 38 0 1 1-76 0" />
          </defs>
          <text
            fill="currentColor"
            fontSize="10.5"
            letterSpacing=".5"
            style={{ fontFamily: "var(--font-jost), sans-serif" }}
          >
            <textPath href="#bento-circle" textLength="234" lengthAdjust="spacing">
              {badge}
            </textPath>
          </text>
        </svg>
      </Reveal>
      <Reveal delay={200} className={cn(base, "bg-sand hover:bg-brand-soft sm:col-span-2")}>
        <h3 className="text-3xl">{e.title}</h3>
        <p className="mt-2 leading-relaxed text-ink/80">{e.text}</p>
      </Reveal>
    </div>
  );
}
