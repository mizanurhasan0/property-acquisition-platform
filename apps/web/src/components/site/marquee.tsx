/** Slow marquee of short value words. Duplicate list is hidden from assistive tech; static with reduced motion. */
export function Marquee({ items, label }: { items: string[]; label: string }) {
  const row = (hidden: boolean) => (
    <ul
      aria-hidden={hidden || undefined}
      className={hidden ? "marquee-dup flex shrink-0 items-center" : "flex shrink-0 items-center"}
    >
      {items.map((text) => (
        <li
          key={text}
          className="flex items-center whitespace-nowrap font-heading text-[1.65rem] italic md:text-3xl"
        >
          <span className="px-8 md:px-12">{text}</span>
          <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-brand" />
        </li>
      ))}
    </ul>
  );
  return (
    <div
      data-dark
      role="region"
      aria-label={label}
      className="marquee overflow-hidden border-y border-line bg-ink py-4 text-cream md:py-5"
    >
      <div className="marquee-track">
        {row(false)}
        {row(true)}
        {row(true)}
        {row(true)}
      </div>
    </div>
  );
}
