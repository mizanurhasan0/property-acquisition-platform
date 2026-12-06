# Architecture Decision Records

Short records of the decisions that shape Huurbaken: what we faced, what we chose, and what it costs us. They are honest about trade-offs and known limitations. A record is never rewritten when the decision changes; it is superseded by a new one.

Format: **Status**, **Context**, **Decision**, **Consequences** (good and bad).

| #                                                               | Decision                                                                                  | Status                         |
| --------------------------------------------------------------- | ----------------------------------------------------------------------------------------- | ------------------------------ |
| [0001](0001-monorepo-shared-zod-contracts.md)                   | Monorepo with shared Zod contracts                                                        | Accepted                       |
| [0002](0002-separate-express-api.md)                            | Separate Express API instead of Next route handlers                                       | Accepted                       |
| [0003](0003-cookie-auth-csrf-and-proxy.md)                      | Cookie auth (HttpOnly JWT + sessionVersion + CSRF header) and same-origin proxy for admin | Accepted                       |
| [0004](0004-idempotency-key-on-lead.md)                         | Idempotency key stored on the lead                                                        | Accepted                       |
| [0005](0005-localized-pathnames.md)                             | next-intl localized pathnames with canonical English folders                              | Accepted                       |
| [0006](0006-terracotta-design-system-and-motion.md)             | Terracotta design system and motion / reduced-motion policy                               | Accepted                       |
| [0007](0007-uploads-cloudinary-magic-bytes.md)                  | Uploads via Cloudinary with magic-byte validation, optional for submission                | Accepted                       |
| [0008](0008-in-memory-rate-limits-and-fire-and-forget-email.md) | In-memory rate limits and fire-and-forget email (known limitations)                       | Accepted, revisit when scaling |
| [0009](0009-no-tracking-no-consent-banner.md)                   | No analytics or tracking cookies, therefore no consent banner                             | Accepted                       |
| [0010](0010-sandbox-stack-and-test-strategy.md)                 | Sandbox dev stack and test strategy                                                       | Accepted                       |

Adding one: copy the newest file, take the next number, add a row above.
