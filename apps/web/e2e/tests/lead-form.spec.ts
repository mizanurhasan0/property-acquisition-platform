import { test, expect } from "../support/fixtures";
import { LeadFormPage } from "../pages/lead-form-page";
import { makeLead } from "../support/data";

test.describe("property form: happy path", () => {
  test("submits all 8 steps and stores exactly what was entered", async ({ page, api }) => {
    const lead = makeLead({
      type: "multi_family",
      street: "Musterweg",
      houseNumber: "7",
      postalCode: "80331",
      city: `Münchenhausen ${Date.now()}`,
      livingArea: 312.5,
      unitCount: 6,
      constructionYear: 1975,
      condition: "fair",
      description: "Renovated roof in 2019.",
      rented: true,
      tenantCount: 5,
      monthlyRent: 4200.5,
      agreementInformation: "Unlimited leases, notice period 3 months.",
      ownerType: "company",
      contactMethod: "phone",
      message: "Please call after 17:00.",
    });
    const form = new LeadFormPage(page);
    await form.open();
    await expect(form.heading).toHaveText("Om wat voor woning gaat het?");
    await form.fillUntilReview(lead);

    // Review shows the entered data before sending
    const main = page.getByRole("main");
    await expect(main).toContainText(lead.city);
    await expect(main).toContainText(lead.email);
    await expect(main).toContainText(lead.street);

    await form.acceptPrivacy();
    await form.submit.click();

    await expect(
      page.getByRole("heading", { name: "Hartelijk dank voor uw aanvraag" }),
    ).toBeVisible();
    const leadNumber = await form.leadNumber();
    expect(leadNumber).toMatch(/^HB-/);

    // Verify via the admin API that the lead exists with the stored values
    const row = await api.findLead(leadNumber);
    const { lead: stored, activities } = await api.getLead(row._id);
    expect(stored.status).toBe("new");
    expect(stored.property).toMatchObject({
      type: "multi_family",
      livingArea: 312.5,
      unitCount: 6,
      constructionYear: 1975,
      condition: "fair",
      description: "Renovated roof in 2019.",
      address: { street: "Musterweg", houseNumber: "7", postalCode: "80331", city: lead.city },
    });
    expect(stored.rental).toMatchObject({
      isRented: true,
      tenantCount: 5,
      monthlyRent: 4200.5,
      agreementInformation: lead.agreementInformation,
    });
    expect(stored.owner).toMatchObject({
      type: "company",
      firstName: lead.firstName,
      lastName: lead.lastName,
      email: lead.email,
      phone: lead.phone,
      preferredContactMethod: "phone",
    });
    expect(stored.message).toBe("Please call after 17:00.");
    expect(stored.consents).toMatchObject({ privacyAccepted: true, marketingAccepted: false });
    expect(activities.length).toBeGreaterThanOrEqual(1);

    // The draft is gone after a successful submit: a fresh visit starts at step 1 with an empty form
    await page.goto("/nl/verkoop-uw-woning");
    await form.expectStep(1);
    await expect(page.getByRole("radio", { name: /^Appartement/ })).not.toBeChecked();
  });

  test("non-rented property skips the tenant fields", async ({ page, api }) => {
    const lead = makeLead({
      rented: false,
      type: "house",
      ownerType: "representative",
      contactMethod: "either",
    });
    const form = new LeadFormPage(page);
    await form.open();
    await form.chooseType("house");
    await form.clickNext();
    await form.fillLocation(lead);
    await form.clickNext();
    await form.fillDetails(lead);
    await form.clickNext();
    await form.expectStep(4);
    await page.getByRole("radio", { name: "Nee, niet verhuurd" }).check({ force: true });
    await expect(page.getByLabel("Aantal huurders")).toHaveCount(0);
    await page.getByRole("radio", { name: "Ja, verhuurd" }).check({ force: true });
    await expect(page.getByLabel("Aantal huurders")).toBeVisible();
    await page.getByRole("radio", { name: "Nee, niet verhuurd" }).check({ force: true });
    await form.clickNext();
    await form.chooseOwnerType("representative");
    await form.clickNext();
    await form.fillContact(lead);
    await form.clickNext();
    await form.clickNext(); // optional step 7
    await form.expectStep(8);
    await form.acceptPrivacy();
    await page.getByRole("checkbox", { name: /Ik wil af en toe informatie/ }).check();
    await form.submit.click();
    const leadNumber = await form.leadNumber();
    const { lead: stored } = await api.getLead((await api.findLead(leadNumber))._id);
    expect(stored.rental.isRented).toBe(false);
    expect(stored.consents.marketingAccepted).toBe(true);
    expect(stored.owner).toMatchObject({
      type: "representative",
      preferredContactMethod: "either",
    });
  });

  test("draft survives a reload and Back/Previous keep entered data", async ({ page }) => {
    const lead = makeLead({ type: "other" });
    const form = new LeadFormPage(page);
    await form.open();
    await form.chooseType("other");
    await form.clickNext();
    await form.fillLocation(lead);
    await form.clickNext();
    await form.expectStep(3);
    await form.previous.click();
    await form.expectStep(2);
    await expect(page.getByLabel("Plaats")).toHaveValue(lead.city);
    await page.reload();
    await form.expectStep(2);
    await expect(page.getByLabel("Plaats")).toHaveValue(lead.city);
    await expect(page.getByLabel("Straat")).toHaveValue(lead.street);
  });
});

test.describe("property form: validation", () => {
  test("each step blocks progress until valid", async ({ page }) => {
    const form = new LeadFormPage(page);
    await form.open();

    // Step 1: nothing chosen
    await form.clickNext();
    await form.expectStep(1);
    await expect(
      page.getByRole("alert").filter({ hasText: "Dit veld is verplicht." }).first(),
    ).toBeVisible();

    await form.chooseType("apartment");
    await form.settle();
    await form.clickNext();

    // Step 2: empty required fields, then invalid postal code
    await form.expectStep(2);
    await form.clickNext();
    await form.expectStep(2);
    await expect(page.getByText("Dit veld is verplicht.").first()).toBeVisible();
    await form.fillLocation({
      street: "Teststraße",
      houseNumber: "1",
      postalCode: "1234",
      city: "Berlin",
    });
    await page.keyboard.press("Tab");
    await expect(page.locator("#hb-summary-title ~ ul li")).toHaveCount(1); // only the postal code is left
    await form.clickNext();
    await form.expectStep(2);
    await expect(page.getByText("Voer een geldige postcode in (5 cijfers).").first()).toBeVisible();
    await page.getByLabel("Postcode").fill("10115");
    await form.settle();
    await form.clickNext();
    await form.expectStep(3);

    // Step 3: construction year out of range
    await form.fillDetails({
      livingArea: 70,
      unitCount: 1,
      constructionYear: 1400,
      condition: "good",
      description: undefined,
    });
    await form.clickNext();
    await form.expectStep(3);
    await expect(
      page.getByText("Voer een bouwjaar in tussen 1500 en het huidige jaar.").first(),
    ).toBeVisible();
    await page.getByLabel("Bouwjaar").fill(String(new Date().getFullYear() + 1));
    await form.clickNext();
    await form.expectStep(3);
    await expect(
      page.getByText("Voer een bouwjaar in tussen 1500 en het huidige jaar.").first(),
    ).toBeVisible();
    await page.getByLabel("Bouwjaar").fill("1990");
    await form.settle();
    await form.clickNext();
    await form.expectStep(4);

    // Step 4: rented requires tenants + rent
    await form.clickNext();
    await form.expectStep(4);
    await page.getByRole("radio", { name: "Ja, verhuurd" }).check({ force: true });
    await form.clickNext();
    await form.expectStep(4);
    await expect(page.getByText("Dit veld is verplicht.").first()).toBeVisible();
    await page.getByRole("radio", { name: "Nee, niet verhuurd" }).check({ force: true });
    await form.clickNext();
    await form.expectStep(5);

    // Step 5: owner type required
    await form.clickNext();
    await form.expectStep(5);
    await form.chooseOwnerType("individual");
    await form.settle();
    await form.clickNext();

    // Step 6: invalid e-mail / phone
    await form.expectStep(6);
    await form.fillContact({
      firstName: "A",
      lastName: "B",
      email: "not-an-email",
      phone: "abc",
      contactMethod: "email",
    });
    await form.clickNext();
    await form.expectStep(6);
    await expect(page.getByText("Voer een geldig e-mailadres in.").first()).toBeVisible();
    await expect(page.getByText("Voer een geldig telefoonnummer in.").first()).toBeVisible();
    await page.getByLabel("E-mailadres").fill("ok@example.test");
    await page.getByLabel("Telefoonnummer").fill("+49 30 1234567");
    await form.settle();
    await form.clickNext();
    await form.expectStep(7);
    await form.clickNext();

    // Review: privacy consent is required
    await form.expectStep(8);
    await form.submit.click();
    await form.expectStep(8);
    await expect(
      page.getByText("U dient het privacybeleid te accepteren om door te gaan.").first(),
    ).toBeVisible();
    await expect(page.getByTestId("lead-number")).toHaveCount(0);
  });

  test('after fixing the errors one click on "Volgende" is enough (no layout jump swallowing the click)', async ({
    page,
  }) => {
    const lead = makeLead();
    const form = new LeadFormPage(page);
    await form.open("/nl/verkoop-uw-woning?type=house");
    await form.clickNext(); // everything empty: error summary appears
    await expect(page.locator("#hb-summary-title")).toBeVisible();
    await form.fillLocation(lead);
    await form.clickNext();
    await form.expectStep(3);
  });

  test("server-side validation errors are mapped back to the right step and field", async ({
    page,
  }) => {
    const lead = makeLead();
    const form = new LeadFormPage(page);
    await page.route("**/api/v1/leads", async (route) => {
      if (route.request().method() !== "POST") return route.continue();
      const body = route.request().postDataJSON();
      body.property.address.postalCode = "ABCDE"; // tampered after client validation
      return route.continue({ postData: JSON.stringify(body) });
    });
    await form.open();
    await form.fillUntilReview(lead);
    await form.acceptPrivacy();
    await form.submit.click();

    // jumps back to the location step and marks the postal code
    await form.expectStep(2);
    await expect(page.getByLabel("Postcode")).toHaveAttribute("aria-invalid", "true");
    await expect(
      page
        .getByRole("alert")
        .filter({ hasText: "Voer een geldige postcode in (5 cijfers)." })
        .first(),
    ).toBeVisible();
    await expect(page.getByTestId("lead-number")).toHaveCount(0);

    // editing the field clears the server error, and the corrected form can go through (tamper removed)
    await page.unroute("**/api/v1/leads");
    await page.getByLabel("Postcode").fill("10117");
    await expect(page.getByLabel("Postcode")).not.toHaveAttribute("aria-invalid", "true");
  });

  test("a server outage keeps the data and offers a safe retry with the same idempotency key", async ({
    page,
    api,
  }) => {
    const lead = makeLead();
    const form = new LeadFormPage(page);
    const keys: string[] = [];
    let failNext = true;
    await page.route("**/api/v1/leads", async (route) => {
      if (route.request().method() !== "POST") return route.continue();
      keys.push(route.request().headers()["idempotency-key"] ?? "");
      if (failNext) {
        failNext = false;
        return route.fulfill({
          status: 503,
          contentType: "application/json",
          body: JSON.stringify({ success: false, error: { code: "UNAVAILABLE", message: "down" } }),
        });
      }
      return route.continue();
    });
    await form.open();
    await form.fillUntilReview(lead);
    await form.acceptPrivacy();
    await form.submit.click();
    await expect(page.getByText("Uw aanvraag is nog niet verzonden")).toBeVisible();
    await page.getByRole("button", { name: "Opnieuw proberen" }).click();
    const leadNumber = await form.leadNumber();
    expect(keys).toHaveLength(2);
    expect(keys[0]).toBeTruthy();
    expect(keys[1]).toBe(keys[0]);
    const { items } = await api.listLeads({ search: lead.email });
    expect(items.filter((l) => l.leadNumber === leadNumber)).toHaveLength(1);
  });
});

test.describe("property form: duplicate submission", () => {
  test("double-clicking submit creates exactly one lead", async ({ page, api }) => {
    const lead = makeLead();
    const form = new LeadFormPage(page);
    let posts = 0;
    await page.route("**/api/v1/leads", async (route) => {
      if (route.request().method() === "POST") {
        posts += 1;
        // keep the request in flight long enough for the second click to land while submitting
        await new Promise((r) => setTimeout(r, 600));
      }
      return route.continue();
    });
    await form.open();
    await form.fillUntilReview(lead);
    await form.acceptPrivacy();
    await form.submit.dblclick();
    const leadNumber = await form.leadNumber();
    expect(posts).toBe(1);
    const { items } = await api.listLeads({ search: lead.email });
    expect(items).toHaveLength(1);
    expect(items[0]!.leadNumber).toBe(leadNumber);
  });

  test("re-posting the same idempotency key returns the same lead", async ({ api }) => {
    const lead = makeLead();
    const key = crypto.randomUUID();
    const { toApiPayload } = await import("../support/data");
    const post = () =>
      api.ctx.post(`${process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4020/api/v1"}/leads`, {
        data: toApiPayload(lead),
        headers: { "Idempotency-Key": key },
      });
    const a = await post();
    const b = await post();
    expect(a.status()).toBe(201);
    expect([200, 201]).toContain(b.status());
    expect((await b.json()).data.leadNumber).toBe((await a.json()).data.leadNumber);
    const { items } = await api.listLeads({ search: lead.email });
    expect(items).toHaveLength(1);
  });
});
