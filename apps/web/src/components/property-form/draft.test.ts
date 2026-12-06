import assert from "node:assert/strict";
import { test } from "node:test";
import { clampStepToValid, fingerprint, sanitizeDraft } from "./draft";
import { DEFAULT_VALUES, type LeadFormValues } from "./form-values";

test("garbage drafts are rejected without throwing", () => {
  for (const raw of [
    null,
    undefined,
    42,
    "x",
    [],
    {},
    { values: null },
    { values: [] },
    { values: { nope: 1 } },
    { step: 3, values: { street: 5 } },
  ]) {
    assert.equal(sanitizeDraft(raw), null);
  }
});

test("unknown keys, wrong types and bad enums are dropped; consents/files never restored", () => {
  const d = sanitizeDraft({
    step: 99,
    values: {
      street: "Weg",
      type: "castle",
      condition: "good",
      city: 12,
      privacyAccepted: "true",
      files: "x",
      evil: "y",
      isRented: "yes",
    },
  });
  assert.ok(d);
  assert.equal(d.step, 8);
  assert.deepEqual(d.values, { street: "Weg", condition: "good", isRented: "yes" });
  assert.equal(sanitizeDraft({ step: -4, values: { street: "a" } })?.step, 1);
  assert.equal(sanitizeDraft({ step: "x", values: { street: "a" } })?.step, 1);
});

test("restored step is clamped to the first incomplete step", () => {
  const base: LeadFormValues = { ...DEFAULT_VALUES, type: "house" };
  assert.equal(clampStepToValid(base, 5), 2);
  assert.equal(clampStepToValid(DEFAULT_VALUES, 3), 1);
  assert.equal(clampStepToValid(base, 2), 2);
});

test("fingerprint is stable for equal payloads and differs on change", () => {
  assert.equal(fingerprint({ a: 1, b: "x" }), fingerprint({ a: 1, b: "x" }));
  assert.notEqual(fingerprint({ a: 1 }), fingerprint({ a: 2 }));
});
