import assert from "node:assert/strict";
import { test } from "node:test";
import { buildLeadPayload, parseLeadPayload, toSubmitPayload } from "./build-lead-payload";
import { DEFAULT_VALUES, parseNumberInput, type LeadFormValues } from "./form-values";

const valid: LeadFormValues = {
  ...DEFAULT_VALUES,
  type: "apartment",
  street: " Musterstrasse ",
  houseNumber: "12a",
  postalCode: "10115",
  city: "Berlin",
  livingArea: "85,5",
  unitCount: "1",
  constructionYear: "1998",
  condition: "good",
  isRented: "yes",
  tenantCount: "2",
  monthlyRent: "1.250,50",
  agreementInformation: "Unbefristet",
  ownerType: "individual",
  firstName: "Anna",
  lastName: "Muster",
  email: "Anna@Example.com",
  phone: "+49 30 1234567",
  preferredContactMethod: "email",
  privacyAccepted: true,
};

test("parseNumberInput handles locale formats", () => {
  assert.equal(parseNumberInput("85,5"), 85.5);
  assert.equal(parseNumberInput("1.250,50"), 1250.5);
  assert.equal(parseNumberInput("1.250"), 1250);
  assert.equal(parseNumberInput(""), undefined);
  assert.ok(Number.isNaN(parseNumberInput("abc")));
});

test("buildLeadPayload nests address/owner and parses with createLeadSchema", () => {
  const r = parseLeadPayload(valid, "nl");
  assert.ok(r.success);
  if (!r.success) return;
  assert.equal(r.data.property.address.street, "Musterstrasse");
  assert.equal(r.data.property.livingArea, 85.5);
  assert.equal(r.data.rental.monthlyRent, 1250.5);
  assert.equal(r.data.owner.type, "individual");
  assert.equal(r.data.owner.email, "anna@example.com");
  assert.equal(r.data.locale, "nl");
});

test("not rented drops tenant fields", () => {
  const p = buildLeadPayload({ ...valid, isRented: "no" }, "en");
  assert.deepEqual(p.rental, { isRented: false });
  assert.ok(parseLeadPayload({ ...valid, isRented: "no" }, "en").success);
});

test("privacy required, honeypot rejected", () => {
  assert.equal(parseLeadPayload({ ...valid, privacyAccepted: false }, "nl").success, false);
  assert.equal(parseLeadPayload({ ...valid, website: "http://spam" }, "nl").success, false);
});

test("toSubmitPayload passes a filled honeypot through to the API (which fakes success)", () => {
  const ok = toSubmitPayload(valid, "nl");
  assert.ok(ok.success);
  if (ok.success) assert.ok(!ok.data.website);
  const bot = toSubmitPayload({ ...valid, website: "spam" }, "nl");
  assert.ok(bot.success);
  if (bot.success) assert.equal(bot.data.website, "spam");
  assert.equal(
    toSubmitPayload({ ...valid, privacyAccepted: false, website: "spam" }, "nl").success,
    false,
  );
});
