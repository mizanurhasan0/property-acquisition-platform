# 0009. No analytics or tracking cookies, therefore no consent banner

**Status:** Accepted

## Context

Visitors submit sensitive information (their property, contact data). A cookie banner is friction, and most analytics add cookies or third-party requests that trigger consent requirements in the EU. The business measures success by leads received, which the database already records.

## Decision

- No analytics, advertising pixels, session replay or third-party scripts for visitors; fonts are self-hosted through `next/font`.
- No cookies for visitors: not even a locale cookie (0005). The in-progress form draft lives in `sessionStorage` of the tab and is cleared after submit.
- The only cookie is the HttpOnly admin session `hb_session`, set at admin login and strictly necessary. Because nothing needs consent, the site shows **no consent banner**, and the privacy policy says so.
- Lead and funnel numbers come from first-party data (leads, statuses, admin analytics), not from browsing behaviour.

## Consequences

- (+) Simple privacy story, faster pages, no banner.
- (-) No traffic, source or conversion-funnel data (visits, form drop-off by step). If marketing needs it, adopt a cookieless, self-hosted analytics tool and review the privacy policy; adding cookies or third-party trackers would require a consent mechanism first.
- (-) The statement in the privacy policy becomes a constraint: any new third-party script needs a legal review before it ships.
