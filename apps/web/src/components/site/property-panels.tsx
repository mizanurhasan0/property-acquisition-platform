import { ArrowUpRight } from "lucide-react";
import type { PropertyType } from "@huurbaken/shared";
import Image from "next/image";
import { Link } from "@/i18n/navigation";

export interface PanelItem {
  type: PropertyType;
  title: string;
  text: string;
  image: string;
  /** CSS object-position for the photo. */
  position?: string;
}

/**
 * Property type panels. Large screens with a pointer: arch-topped panels that expand on hover/focus (pure CSS).
 * Touch and small screens: stacked tappable cards. Each panel deep-links to the form with ?type=.
 */
export function PropertyPanels({ items }: { items: PanelItem[] }) {
  return (
    <ul className="panels">
      {items.map((item, i) => (
        <li key={item.type} className="contents">
          <Link
            href={{ pathname: "/sell-property", query: { type: item.type } }}
            className="panel group"
          >
            <Image
              src={item.image}
              alt=""
              fill
              sizes="(min-width: 1320px) 520px, (min-width: 1024px) 40vw, 100vw"

              loading={i === 0 ? "eager" : "lazy"}
              className="object-cover transition-transform duration-[1400ms] ease-[var(--ease-out-expo)] group-hover:scale-105"
              style={{ objectPosition: item.position ?? "50% 50%" }}
            />
            <span className="panel-body">
              <span className="flex items-end justify-between gap-3">
                <span className="font-heading text-[1.9rem] leading-none text-white lg:text-[2.1rem]">
                  {item.title}
                </span>
                <ArrowUpRight className="panel-arrow mb-1 h-6 w-6 shrink-0" aria-hidden="true" />
              </span>
              <span className="panel-desc block">{item.text}</span>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
