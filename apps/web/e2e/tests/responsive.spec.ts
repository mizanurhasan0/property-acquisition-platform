import type { Page } from "@playwright/test";
import { test, expect, AUTH_FILE } from "../support/fixtures";
import { LeadFormPage } from "../pages/lead-form-page";
import { makeLead, uid } from "../support/data";

test.use({ viewport: { width: 375, height: 812 } });

/**
 * No horizontal scrolling: the document may never be wider than the viewport. Polled (auto-retrying) because
 * step transitions and chart animations briefly translate content past the edge while they run.
 */
async function expectNoHorizontalOverflow(page: Page): Promise<void> {
  await expect
    .poll(() => page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth), {
      message: "document is wider than the 375px viewport (horizontal scrolling)",
    })
    .toBeLessThanOrEqual(0);
}

test.describe("375px: public site", () => {
  for (const path of [
    "/nl",
    "/en",
    "/nl/hoe-het-werkt",
    "/nl/over-ons",
    "/nl/contact",
    "/nl/privacy",
  ]) {
    test(`no horizontal overflow on ${path}`, async ({ page }) => {
      await page.goto(path);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      await expectNoHorizontalOverflow(page);
    });
  }

  test("property form fits on every step, also with long values", async ({ page }) => {
    const long = "Averyveryveryveryverylongstreetnamewithoutanyspaces";
    const lead = makeLead({
      street: long,
      city: `Langenfeldhausenbergerstadt ${uid()}`,
      description: long.repeat(3),
      message: long.repeat(3),
      ownerType: "multiple_owners",
    });
    const form = new LeadFormPage(page);
    await form.open();
    await expectNoHorizontalOverflow(page);
    await form.chooseType(lead.type);
    await form.clickNext();
    await form.fillLocation(lead);
    await expectNoHorizontalOverflow(page);
    await form.clickNext();
    await form.fillDetails(lead);
    await expectNoHorizontalOverflow(page);
    await form.clickNext();
    await form.fillRental({
      rented: true,
      tenantCount: 3,
      monthlyRent: 1234.5,
      agreementInformation: long.repeat(3),
    });
    await expectNoHorizontalOverflow(page);
    await form.clickNext();
    await form.chooseOwnerType(lead.ownerType);
    await expectNoHorizontalOverflow(page);
    await form.clickNext();
    await form.fillContact({
      ...lead,
      email: `a-very-long-address-for-wrapping.${uid()}@example-domain-with-long-name.test`,
    });
    await expectNoHorizontalOverflow(page);
    await form.clickNext();
    await form.expectStep(7);
    await page.getByLabel("Uw bericht").fill(lead.message!);
    await expectNoHorizontalOverflow(page);
    await form.clickNext();
    await form.expectStep(8);
    await expectNoHorizontalOverflow(page);
  });

  test("mobile menu opens and closes", async ({ page }) => {
    await page.goto("/nl");
    await page.getByRole("button", { name: "Menu openen" }).click();
    const menu = page.getByRole("dialog");
    await expect(menu).toBeVisible();
    await expect(menu.getByRole("link", { name: "Hoe het werkt" })).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(menu).toBeHidden();
    await page.getByRole("button", { name: "Menu openen" }).click();
    await menu.getByRole("link", { name: "Hoe het werkt" }).click();
    await expect(page).toHaveURL(/\/nl\/hoe-het-werkt$/);
    await expect(page.getByRole("dialog")).toBeHidden();
  });
});

test.describe("375px: admin", () => {
  test.use({ storageState: AUTH_FILE, locale: "en-GB" });

  test("leads list uses cards without horizontal overflow, even with long values", async ({
    page,
    api,
  }) => {
    const id = uid();
    const ref = await api.createLead(
      makeLead({
        city: `Langenfeldhausenbergerstadt ${id}`,
        email: `a-very-long-email-address-to-stress-the-mobile-card.${id}@example-domain.test`,
        lastName: "Schwarzenegger-Müller-Lüdenscheidt",
      }),
    );
    await page.goto(`/admin/leads?search=${ref}`);
    await expect(
      page.getByRole("list", { name: "Leads" }).getByRole("link", { name: new RegExp(ref) }),
    ).toBeVisible();
    await expectNoHorizontalOverflow(page);
  });

  for (const path of ["/admin", "/admin/messages", "/admin/analytics", "/admin/settings"]) {
    test(`no horizontal overflow on ${path}`, async ({ page }) => {
      await page.goto(path);
      await expect(page.getByRole("main")).toBeVisible();
      await expect(page.locator('[role="status"][aria-label^="Loading"]')).toHaveCount(0); // skeletons gone
      await expectNoHorizontalOverflow(page);
    });
  }

  test("lead detail fits", async ({ page, api }) => {
    const ref = await api.createLead(
      makeLead({
        description: "Wordwithoutspaces".repeat(12),
        message: "Wordwithoutspaces".repeat(12),
      }),
    );
    const { _id } = await api.findLead(ref);
    await page.goto(`/admin/leads/${_id}`);
    await expect(page.getByRole("heading", { name: ref })).toBeVisible();
    await expectNoHorizontalOverflow(page);
  });

  test("navigation drawer opens, navigates and closes", async ({ page }) => {
    await page.goto("/admin");
    const open = page.getByRole("button", { name: "Open navigation" });
    await expect(page.getByRole("navigation", { name: "Main" })).toBeHidden(); // desktop sidebar is hidden
    await open.click();
    const drawer = page.getByRole("dialog", { name: "Navigation" });
    await expect(drawer).toBeVisible();
    await drawer.getByRole("button", { name: "Close navigation" }).click();
    await expect(drawer).toBeHidden();
    await expect(open).toBeFocused(); // focus returns to the trigger

    await open.click();
    await page.keyboard.press("Escape");
    await expect(drawer).toBeHidden();

    await open.click();
    await drawer.getByRole("link", { name: "Leads" }).click();
    await expect(page).toHaveURL(/\/admin\/leads/);
    await expect(drawer).toBeHidden();
  });
});
