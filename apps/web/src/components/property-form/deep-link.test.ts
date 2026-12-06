import assert from "node:assert/strict";
import { test } from "node:test";
import { deepLinkStartStep, hasDeepLink, parseDeepLink } from "./deep-link";

test("valid type and postal code are read", () => {
  assert.deepEqual(parseDeepLink("?type=house&postalCode=10115"), {
    type: "house",
    postalCode: "10115",
  });
  assert.deepEqual(parseDeepLink(new URLSearchParams({ type: "multi_family" })), {
    type: "multi_family",
  });
  assert.deepEqual(parseDeepLink("type=APARTMENT"), { type: "apartment" });
});

test("invalid values are ignored", () => {
  assert.deepEqual(parseDeepLink("?type=castle&postalCode=1011"), {});
  assert.deepEqual(parseDeepLink("?postalCode=1011A"), {});
  assert.deepEqual(parseDeepLink("?postalCode=101155"), {});
  assert.deepEqual(parseDeepLink("?postalCode=%3Cscript%3E"), {});
  assert.deepEqual(parseDeepLink(""), {});
  assert.deepEqual(parseDeepLink(null), {});
});

test("a valid type starts at step 2; postal code alone does not skip step 1", () => {
  assert.equal(deepLinkStartStep(parseDeepLink("?type=other&postalCode=10115")), 2);
  assert.equal(deepLinkStartStep(parseDeepLink("?postalCode=10115")), 1);
  assert.equal(deepLinkStartStep(parseDeepLink("?type=nope")), 1);
  assert.equal(hasDeepLink(parseDeepLink("?postalCode=10115")), true);
  assert.equal(hasDeepLink(parseDeepLink("?x=1")), false);
});
