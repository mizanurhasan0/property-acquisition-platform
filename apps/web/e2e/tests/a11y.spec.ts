import AxeBuilder from "@axe-core/playwright";
import type { Page } from "@playwright/test";
import { test, expect, AUTH_FILE } from "../support/fixtures";
import { LeadFormPage } from "../pages/lead-form-page";

/** Fails on serious/critical WCAG 2.x A/AA violations; lower impacts are attached to the report as annotations. */
async function expectNoSeriousViolations(page: Page, context: string): Promise<void> {
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze();
  const blocking = results.violations.filter(
    (v) => v.impact === "serious" || v.impact === "critical",
  );
  const minor = results.violations.filter((v) => !blocking.includes(v));
  for (const v of minor)
    test.info().annotations.push({
      type: "a11y-minor",
      description: `${context}: ${v.id} (${v.impact}) ${v.nodes.length} node(s)`,
    });
  const summary = blocking
    .map(
      (v) =>
        `${v.id} [${v.impact}] ${v.help}\n   ${v.nodes
          .map((n) => n.target.join(" "))
          .slice(0, 5)
          .join("\n   ")}`,
    )
    .join("\n");
  expect(blocking.length, `${context}: serious/critical accessibility violations\n${summary}`).toBe(
    0,
  );
}

// Reveal/scroll animations fade content in (and dim not-yet-reached timeline steps), which axe would measure
// mid-transition. The site's reduced-motion mode renders the settled, fully visible state, so scan that.
test.use({ reducedMotion: "reduce" });

test.describe("accessibility smoke (axe)", () => {
  test("nl home", async ({ page }) => {
    await page.goto("/nl");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expectNoSeriousViolations(page, "nl home");
  });

  test("en home", async ({ page }) => {
    await page.goto("/en");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expectNoSeriousViolations(page, "en home");
  });

  test("property form step 1, with an error shown, and review step", async ({ page }) => {
    const form = new LeadFormPage(page);
    await form.open();
    await expectNoSeriousViolations(page, "form step 1");
    await form.clickNext();
    await expect(page.locator("#hb-summary-title")).toBeVisible();
    await expectNoSeriousViolations(page, "form step 1 with errors");
  });

  test("contact page", async ({ page }) => {
    await page.goto("/nl/contact");
    await expect(page.getByRole("button", { name: "Bericht verzenden" })).toBeVisible();
    await page.getByRole("button", { name: "Bericht verzenden" }).click();
    await expect(page.getByText("Dit veld is verplicht.").first()).toBeVisible();
    await expectNoSeriousViolations(page, "contact with errors");
  });

  test("admin login", async ({ page }) => {
    await page.goto("/admin/login");
    await expect(page.getByRole("button", { name: "Sign in" })).toBeVisible();
    await expectNoSeriousViolations(page, "admin login");
  });

  test.describe("admin (signed in)", () => {
    test.use({ storageState: AUTH_FILE, locale: "en-GB" });
    for (const [name, path, ready] of [
      ["dashboard", "/admin", "Latest leads"],
      ["leads", "/admin/leads", "Leads"],
      ["messages", "/admin/messages", "Messages"],
      ["settings", "/admin/settings", "Change password"],
    ] as const) {
      test(`admin ${name}`, async ({ page }) => {
        await page.goto(path);
        await expect(page.getByRole("heading", { name: ready }).first()).toBeVisible();
        await expect(page.locator('[role="status"][aria-label^="Loading"]')).toHaveCount(0);
        await expectNoSeriousViolations(page, `admin ${name}`);
      });
    }
  });
});
