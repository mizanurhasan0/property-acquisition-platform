# Huurbaken design system (Terracotta theme)

Warm, editorial and architectural: cream paper, ink-brown type, one terracotta accent, arch motifs (door, panels, outlines), hairlines instead of boxes, restrained motion. Tokens live in `apps/web/src/app/globals.css` (Tailwind v4 `@theme`).

## Colour

| Token                  | Hex                   | Use                                                                                |
| ---------------------- | --------------------- | ---------------------------------------------------------------------------------- |
| `cream`                | `#f7ece0`             | Page background                                                                    |
| `sand`                 | `#efdcc6`             | Soft section bands, tiles                                                          |
| `ink` / `ink-deep`     | `#3a2418` / `#2a1a11` | Text, dark bands (ink), footer (ink-deep)                                          |
| `brand` / `brand-dark` | `#b8512f` / `#9d4125` | Primary buttons, accent, CTA band. Use `brand-dark` for small accent text on cream |
| `brand-soft`           | `#f3d5b8`             | Tints, hover, text accents on dark                                                 |
| `muted`                | `#85634f`             | Secondary text on cream (4.6:1). On sand use `text-ink/80`                         |
| `line`                 | `#e4cdb8`             | Hairlines                                                                          |
| `danger` / `success`   | `#a33a2c` / `#4d6b4a` | Validation / positive icons                                                        |

Legacy aliases (`forest`, `ivory`, `offwhite`, `charcoal`, `muted-700`, `sand-700`) still resolve to theme colours but must not be used in new code. White text on `brand` is 4.9:1; do not use lighter tints for small text on brand.

## Typography

- Headings: Cormorant Garamond 500 (`font-heading`, `--font-cormorant`); italic is used for one accent word (hero "gekocht.", marquee). Body: Jost (`--font-jost`). Both via `next/font` with `display: swap`.
- `h1-h3` default to the serif at `line-height: 1.05` (declared in `@layer base`, so utilities override them).
- Scale: hero `3.1rem` to `6rem`; section titles `text-4xl` to `md:text-6xl`; item titles `text-3xl`; body `text-base`/`text-lg`.

## Layout

- Container `max-w-[1320px]`, `px-6 md:px-10` (`components/site/Container`). Section rhythm `py-24 md:py-32`; 12-column grid, asymmetric 5/7 splits, sticky headings (`lg:sticky lg:top-32`) next to long content.
- Bands alternate cream, sand, ink and brand. Dark surfaces carry `data-dark` so focus rings switch to `brand-soft`.

## Components (all in `components/site`)

- **Header** (`header.tsx`, `header-frame.tsx`, `nav-links.tsx`, `mobile-menu.tsx`, `language-switcher.tsx`): sticky; keeps a constant 5/6rem slot and morphs into a floating pill on scroll (no layout shift). Mobile menu is a Radix dialog (focus trap, Esc, focus return).
- **Footer**: ink-deep, all pages, legal links, locale switcher, no contact details.
- **Hero** (home): masked line-by-line headline, curtain-revealed arch image, `QuickStart` card, `Marquee` of the four values.
- **QuickStart** (`quick-start.tsx`, client): type chips, postcode (`^\d{5}$`), confirmation. Nothing is submitted; it deep-links to `/sell-property?type=<apartment|house|multi_family|other>&postalCode=<5 digits>`. Chips are real links, so without JS they open the form with `?type=`.
- **PropertyPanels**: arch panels, CSS-only flex expansion on hover/focus (desktop with hover); stacked cards on touch/mobile. Each links to `/sell-property?type=`.
- **ScrollTimeline** (client): SVG line draws with scroll, steps light up. Static on `<768px`, with reduced motion and without JS.
- **FaqAccordion** (client): buttons with `aria-expanded`/`aria-controls`, grid-rows transition; all answers visible without JS.
- **Bento**: five tiles, hover lift, rotating circular text badge.
- **PageHeader**, **CtaBand**, **LegalDocument** (+ `DemoBanner`), **Reveal** (scroll reveal wrapper).
- Buttons: `components/ui/button.tsx` (`primary` terracotta pill, `secondary` outline, `light` cream on dark).

## Motion rules

- Reveal: `[data-reveal]` is only hidden when `<html class="js">` (set by an inline script before paint); `RevealObserver` adds `.in` through one IntersectionObserver and rescans on route change. Opacity/transform only, so no layout shift.
- Everything is disabled under `prefers-reduced-motion` (global rule in `globals.css`, plus explicit static fallbacks for marquee, timeline, reveal, spin).
- Animations never hide content from crawlers: text is in the HTML and CSS animations end visible.

## Logo

A roofline over an arched doorway (the property) crowned by a small terracotta beacon with two rays ("baken"). Wordmark "Huurbaken" in Cormorant Garamond Medium.

- Component: `components/brand/Logo.tsx`: the wordmark is an outlined path (no font dependency). `variant="dark"` for light backgrounds, `variant="light"` for dark; `mark` = symbol only.
- Static files: `public/brand/logo-dark.svg`, `logo-light.svg`, `logo-mark.svg` (text converted to outlines), `icon-192.png`, `icon-512.png`, `logo-mark-512.png`; `src/app/icon.svg`, `favicon.ico`, `apple-icon.png`, `manifest.ts`; social preview `src/app/(site)/[locale]/opengraph-image.tsx` (1200x630, per locale).
- Clear space: half the mark height. Minimum size: mark 20px, full logo 120px wide.

## SEO

Per-page metadata and hreflang via `lib/seo.ts` (`buildMetadata`), sitemap/robots, JSON-LD (Organization + WebSite in the layout, FAQPage on the home page), localized 404 (`[locale]/not-found.tsx` + `[...rest]` catch-all) and error page, skip link, `lang` on `<html>`. The site sets no cookies for visitors (`localeCookie: false`), so there is no cookie banner; the privacy policy states this.

## Image credits

All photographs are from Pexels and used under the Pexels licence (free to use, no attribution required; credited here as good practice). Files in `apps/web/public/images/`, resized by the Pexels CDN to at most 2000px wide.

| File               | Title on Pexels                                      | Photographer  | Source                                                                                      |
| ------------------ | ---------------------------------------------------- | ------------- | ------------------------------------------------------------------------------------------- |
| `hero.jpg`         | Facade of Residential Building                       | Pixabay       | https://www.pexels.com/photo/facade-of-residential-building-258184/                         |
| `facade-milan.jpg` | Facade of an Old Apartment Building                  | Image Hunter  | https://www.pexels.com/photo/facade-of-an-old-apartment-building-21792127/                  |
| `facade-porto.jpg` | Low Angle Shot of Apartment Buildings with Balconies | Ulkar Batista | https://www.pexels.com/photo/low-angle-shot-of-apartment-buildings-with-balconies-22696433/ |
| `facade-red.jpg`   | Urban Apartment Building Facade with Balconies       | Henry Acevedo | https://www.pexels.com/photo/urban-apartment-building-facade-with-balconies-32326246/       |

Photographs are decorative; the hero carries a descriptive alt text and the supporting images use empty alt text.
