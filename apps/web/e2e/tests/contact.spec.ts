import { test, expect, AUTH_FILE } from "../support/fixtures";
import { uid } from "../support/data";

test.describe("contact form", () => {
  test("validation: required fields, e-mail, short message, privacy", async ({ page }) => {
    await page.goto("/nl/contact");
    const send = page.getByRole("button", { name: "Bericht verzenden" });
    await expect(send).toBeVisible();
    await send.click();
    await expect(page.getByText("Dit veld is verplicht.").first()).toBeVisible();
    await expect(
      page.getByText("U dient het privacybeleid te accepteren om door te gaan."),
    ).toBeVisible();

    await page.getByLabel("Naam").fill("Test Persoon");
    await page.getByLabel("E-mailadres").fill("geen-email");
    await page.getByLabel("Onderwerp").fill("Vraag");
    await page.getByLabel("Bericht", { exact: true }).fill("kort");
    await send.click();
    await expect(page.getByText("Voer een geldig e-mailadres in.")).toBeVisible();
    await expect(
      page.getByText("Uw bericht is te kort. Voeg wat meer toelichting toe."),
    ).toBeVisible();
    await expect(page.getByText("Bericht ontvangen")).toHaveCount(0);
  });

  test("success: message reaches the admin inbox and raises the unread badge", async ({
    page,
    browser,
    api,
  }) => {
    const id = uid();
    const subject = `E2E vraag ${id}`;
    const body = `Dit is een geautomatiseerd testbericht met referentie ${id}.`;

    await page.goto("/nl/contact");
    await page.getByLabel("Naam").fill(`Tester ${id}`);
    await page.getByLabel("E-mailadres").fill(`contact.${id}@example.test`);
    await page.getByLabel("Onderwerp").fill(subject);
    await page.getByLabel("Bericht", { exact: true }).fill(body);
    await page.getByRole("checkbox", { name: /privacyverklaring/ }).check();
    await page.getByRole("button", { name: "Bericht verzenden" }).click();
    await expect(page.getByRole("heading", { name: "Bedankt voor uw bericht" })).toBeVisible();
    // the form is gone, "send another" resets it
    await page.getByRole("button", { name: "Nog een bericht sturen" }).click();
    await expect(page.getByLabel("Onderwerp")).toHaveValue("");

    // stored via API
    const { items } = await api.listContact();
    const stored = items.find((m) => m.subject === subject);
    expect(stored, "message stored").toBeTruthy();
    expect(stored!.status).toBe("new");
    expect(stored!.message).toBe(body);

    // visible in the admin inbox, with the sidebar unread badge matching the API count
    const ctx = await browser.newContext({ storageState: AUTH_FILE, locale: "en-GB" });
    const admin = await ctx.newPage();
    try {
      await admin.goto("/admin/messages");
      const row = admin.getByRole("button", { name: new RegExp(subject) });
      await expect(row).toBeVisible();
      await expect(row).toContainText(`contact.${id}@example.test`);
      await expect(async () => {
        const unread = (await api.listContact({ status: "new", limit: 1 })).total;
        expect(unread).toBeGreaterThanOrEqual(1);
        const badge = admin
          .getByRole("navigation", { name: "Main" })
          .getByRole("link", { name: /^Messages/ });
        await expect(badge).toContainText(`${unread > 99 ? "99+" : unread} unread`);
      }).toPass();

      // opening the message marks it as read (drawer then offers "Mark unread")
      await row.click();
      await expect(admin.getByRole("button", { name: "Mark unread" })).toBeVisible();
      await expect(async () => {
        const fresh = (await api.listContact()).items.find((m) => m.subject === subject);
        expect(fresh!.status).toBe("read");
      }).toPass();
    } finally {
      await ctx.close();
    }
  });

  test("honeypot submissions are accepted silently but never stored", async ({ page, api }) => {
    const id = uid();
    await page.route("**/api/v1/contact", async (route) => {
      const body = route.request().postDataJSON();
      body.website = "http://spam.example";
      await route.continue({ postData: JSON.stringify(body) });
    });
    await page.goto("/nl/contact");
    await page.getByLabel("Naam").fill(`Bot ${id}`);
    await page.getByLabel("E-mailadres").fill(`bot.${id}@example.test`);
    await page.getByLabel("Onderwerp").fill(`Spam ${id}`);
    await page.getByLabel("Bericht", { exact: true }).fill("Buy cheap things at my site right now");
    await page.getByRole("checkbox", { name: /privacyverklaring/ }).check();
    await page.getByRole("button", { name: "Bericht verzenden" }).click();
    await expect(page.getByRole("heading", { name: "Bedankt voor uw bericht" })).toBeVisible();
    const { items } = await api.listContact();
    expect(items.filter((m) => m.subject.includes(id))).toHaveLength(0);
  });
});
