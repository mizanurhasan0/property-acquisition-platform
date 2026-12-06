import assert from "node:assert/strict";
import { test } from "node:test";
import { mapServerErrors, serverPathToField, stepOfField } from "./server-errors";

test("API paths map to flat form fields", () => {
  assert.equal(serverPathToField("property.address.postalCode"), "postalCode");
  assert.equal(serverPathToField("property.livingArea"), "livingArea");
  assert.equal(serverPathToField("property.type"), "type");
  assert.equal(serverPathToField("owner.type"), "ownerType");
  assert.equal(serverPathToField("owner.email"), "email");
  assert.equal(serverPathToField("rental.monthlyRent"), "monthlyRent");
  assert.equal(serverPathToField("consents.privacyAccepted"), "privacyAccepted");
  assert.equal(serverPathToField("files"), "files");
  assert.equal(serverPathToField("files.0.url"), "files");
  assert.equal(serverPathToField("locale"), null);
  assert.equal(serverPathToField("property.address.nope"), null);
});

test("errors are ordered by step and the earliest step is reported", () => {
  const r = mapServerErrors({
    "owner.email": ["validation.email"],
    "property.address.city": ["validation.required"],
    locale: ["validation.invalid"],
  });
  assert.deepEqual(
    r.fields.map((f) => f.field),
    ["city", "email"],
  );
  assert.equal(r.firstStep, stepOfField("city"));
  assert.equal(r.firstStep, 2);
  assert.equal(r.hasUnmapped, true);
  assert.deepEqual(mapServerErrors(undefined), { fields: [], firstStep: null, hasUnmapped: false });
});
