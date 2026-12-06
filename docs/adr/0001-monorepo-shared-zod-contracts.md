# 0001. Monorepo with shared Zod contracts

**Status:** Accepted

## Context

The product is a form-driven lead pipeline: a public web form, an API that stores leads, and an admin UI that reads them. The same rules (field limits, postal-code format, enums such as lead status) must hold in the browser, on the server and in the admin. Duplicated rules drift apart; the visible symptom is a form that accepts input the API rejects.

## Decision

One npm-workspaces repository: `apps/web`, `apps/api`, `packages/shared`. `packages/shared` holds Zod schemas, DTO types, constants (statuses, property types, route tables, header names) and the API path table. Schemas return i18n **keys** (`validation.postalCode`) instead of prose, so the API stays language-neutral and the web app translates.

The web form validates each step with the step schemas; the API validates the merged `createLeadSchema`; the admin client reuses the same list-query schema.

## Consequences

- (+) One source of truth; a changed rule fails typecheck in every consumer.
- (+) Server-side error details map straight onto form fields because both sides share field paths.
- (-) `packages/shared` must be built before the apps typecheck (`npm run build:shared`); every script that needs it has to remember that.
- (-) Zod runs in the browser bundle (a few KB), accepted for the validation parity.
- (-) Tight coupling: a breaking contract change is a coordinated deploy of web and API. There is a single team, so we accept it.
