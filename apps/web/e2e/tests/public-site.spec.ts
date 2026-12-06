import { test, expect } from "../support/fixtures";
import { LeadFormPage } from "../pages/lead-form-page";

test.describe("public site: i18n and navigation", () => {
  test("nl home renders the key sections", async ({ page }) => {
    await page.goto("/nl");
    await expect(page.locator("html")).toHaveAttribute("lang", "nl");
    await expect(page).toHaveTitle(/Huurbaken/);
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Uw verhuurde woning");
    for (const name of [
      "Welke woningen wij overwegen",
      "Waarom Huurbaken",
      "Veelgestelde vragen",
    ]) {
      await expect(page.getByRole("heading", { name })).toBeVisible();
    }
    await expect(
      page.getByRole("banner").getByRole("navigation", { name: "Hoofdnavigatie" }),
    ).toBeVisible();
    await expect(page.getByRole("contentinfo")).toBeVisible();
    // Hero quick start is present and interactive
    await expect(page.getByRole("heading", { name: "Wat voor woning heeft u?" })).toBeVisible();
  });

  test("en home renders the key sections", async ({ page }) => {
    await page.goto("/en");
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(
      page.getByRole("banner").getByRole("navigation", { name: "Main navigation" }),
    ).toBeVisible();
    await expect(
      page.getByRole("heading", { name: "What kind of property do you have?" }),
    ).toBeVisible();
    await expect(page.getByRole("contentinfo")).toBeVisible();
  });

  test("language switch keeps the equivalent page (nl <-> en)", async ({ page }) => {
    await page.goto("/nl/hoe-het-werkt");
    const header = page.getByRole("banner");
    await header.getByRole("button", { name: "Wijzig taal naar English" }).click();
    await expect(page).toHaveURL(/\/en\/how-it-works$/);
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    await header.getByRole("button", { name: "Change language to Nederlands" }).click();
    await expect(page).toHaveURL(/\/nl\/hoe-het-werkt$/);
    await expect(page.locator("html")).toHaveAttribute("lang", "nl");
  });

  test("language switch works on every localized pathname", async ({ page }) => {
    const pairs: [string, string][] = [
      ["/nl/over-ons", "/en/about"],
      ["/nl/verkoop-uw-woning", "/en/sell-property"],
      ["/nl/privacy", "/en/privacy-policy"],
      ["/nl/juridische-informatie", "/en/legal-notice"],
    ];
    for (const [nl, en] of pairs) {
      await page.goto(nl);
      await page
        .getByRole("banner")
        .getByRole("button", { name: "Wijzig taal naar English" })
        .click();
      await expect(page).toHaveURL(new RegExp(`${en}$`));
    }
  });

  test("unknown locale-prefixed page shows the localized 404", async ({ page }) => {
    const res = await page.goto("/nl/bestaat-niet");
    expect(res?.status()).toBe(404);
    const main = page.getByRole("main");
    await expect(main.getByRole("link", { name: "Naar de homepage" })).toBeVisible();
    await expect(main.getByRole("link", { name: "Neem contact op" })).toBeVisible();
    await main.getByRole("link", { name: "Naar de homepage" }).click();
    await expect(page).toHaveURL(/\/nl$/);
  });

  test("root redirects to the default locale", async ({ page }) => {
    await page.goto("/");
    await expect(page).toHaveURL(/\/nl$/);
  });
});

test.describe("hero quick start", () => {
  test("type + postcode deep-link the form at step 2 with the type prefilled", async ({ page }) => {
    await page.goto("/nl");
    await page.getByRole("link", { name: "Woonhuis", exact: true }).click();
    await expect(
      page.getByRole("heading", { name: "In welke postcode ligt de woning?" }),
    ).toBeVisible();
    // invalid postcode is rejected inline
    await page.getByLabel("Duitse postcode (5 cijfers)").fill("12");
    await page.getByRole("button", { name: "Volgende" }).click();
    await expect(
      page.getByRole("alert").filter({ hasText: "Voer een geldige postcode in van 5 cijfers." }),
    ).toBeVisible();
    await page.getByLabel("Duitse postcode (5 cijfers)").fill("80331");
    await page.getByRole("button", { name: "Volgende" }).click();
    await expect(page.getByRole("heading", { name: "Bijna klaar" })).toBeVisible();
    await page.getByRole("link", { name: "Naar het formulier" }).click();

    await expect(page).toHaveURL(/\/nl\/verkoop-uw-woning/);
    const form = new LeadFormPage(page);
    await form.expectStep(2); // type chosen, so step 1 is skipped
    await expect(page.getByLabel("Postcode")).toHaveValue("80331");
    // going back shows the prefilled type
    await form.previous.click();
    await form.expectStep(1);
    await expect(page.getByRole("radio", { name: /^Woonhuis/ })).toBeChecked();
  });

  test("plain deep link with an unknown type is ignored", async ({ page }) => {
    const form = new LeadFormPage(page);
    await page.goto("/nl/verkoop-uw-woning?type=castle&postalCode=abc");
    await form.expectStep(1);
  });
});
