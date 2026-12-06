# 0006. Terracotta design system and motion / reduced-motion policy

**Status:** Accepted

## Context

The brand is warm and architectural: a human acquisition team, not a portal. The UI must stay calm and legible for a mostly older, non-technical audience on phones. Animation can help orientation but also hurts accessibility and performance.

## Decision

- **Tokens, not one-off values.** Colours, radii and fonts are Tailwind v4 `@theme` tokens in `globals.css` (cream, sand, ink, one terracotta `brand`, `muted`, `line`; display serif for headings, a sans for text). Components use tokens only. Details in [`../design-system.md`](../design-system.md).
- **Restrained motion.** Short reveals, a step transition in the property form, a scroll-drawn timeline, a count-up in the admin KPIs. Motion never carries information that is not also in text.
- **Reduced motion is a first-class state.** `prefers-reduced-motion: reduce` disables transitions and animations globally; the timeline, marquee and reveals have explicit static fallbacks. Content is also fully visible without JavaScript.
- **Contrast is checked, not assumed.** Muted text on sand needs the darker `muted-700`; automated axe checks run in the e2e suite (0010).

## Consequences

- (+) Consistent look from a small token set; a rebrand is a token change.
- (+) The reduced-motion state is the stable, deterministic rendering, which also makes accessibility tests reliable.
- (-) Scroll-spy dimming of not-yet-reached timeline steps (35 % opacity at desktop widths) is below AA contrast until reached; accepted as a deliberate effect, reduced-motion users see it fully lit. Revisit if it draws complaints.
- (-) Hand-tuned tokens mean no off-the-shelf component library; primitives are maintained in `components/ui`.
