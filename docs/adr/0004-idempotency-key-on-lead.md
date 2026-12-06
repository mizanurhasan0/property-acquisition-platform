# 0004. Idempotency key stored on the lead

**Status:** Accepted

## Context

Submitting a lead is the one action that matters. Phones go through tunnels, users double-click, and the client retries after a timeout. A duplicate lead means two sales calls to one owner; a lost submission means a lost deal.

## Decision

`POST /leads` requires an `Idempotency-Key` header (UUID). The key is stored on the lead document (`idempotencyKey`, unique sparse index, hidden from queries by default). A repeated key returns the originally stored lead instead of creating another one; a race between two concurrent inserts is resolved by the unique index (the loser reads the winner). The web form generates the key per payload: the same data reuses the key (safe retry), edited data gets a new one, and the key is dropped after success. A synchronous in-flight guard additionally ignores double submits in the UI.

## Consequences

- (+) Retrying after a network error or 5xx can never create a duplicate; verified by e2e tests (double-click, 503-then-retry).
- (+) No separate idempotency collection, TTL job or cache to operate.
- (-) The key lives as long as the lead; there is no expiry, which is intended here.
- (-) The same key with a different body returns the first lead rather than an error; acceptable because keys are generated, not user-chosen.
- (-) Applies only to lead creation; other endpoints are naturally idempotent (PATCH status) or low stakes (contact message).
