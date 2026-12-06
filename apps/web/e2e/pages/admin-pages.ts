import { expect, type Locator, type Page } from "@playwright/test";

export class AdminLoginPage {
  readonly email: Locator;
  readonly password: Locator;
  readonly submit: Locator;
  readonly error: Locator;

  constructor(readonly page: Page) {
    this.email = page.getByLabel("Email");
    this.password = page.getByLabel("Password");
    this.submit = page.getByRole("button", { name: "Sign in" });
    this.error = page.locator('p[role="alert"]');
  }

  async open(): Promise<void> {
    await this.page.goto("/admin/login");
    await expect(this.submit).toBeVisible();
  }

  async signIn(email: string, password: string): Promise<void> {
    await this.email.fill(email);
    await this.password.fill(password);
    await this.submit.click();
  }
}

export class AdminShellPage {
  readonly signOut: Locator;
  readonly mainNav: Locator;

  constructor(readonly page: Page) {
    this.signOut = page.getByRole("button", { name: "Sign out", exact: true });
    this.mainNav = page.getByRole("navigation", { name: "Main" });
  }

  async expectSignedIn(): Promise<void> {
    await expect(this.page).toHaveURL(/\/admin(\/)?$/);
    await expect(this.signOut).toBeVisible();
  }

  /** Value of a dashboard KPI card (dt label -> sibling dd). */
  kpi(label: string): Locator {
    return this.page
      .getByRole("term")
      .filter({ hasText: new RegExp(`^${label}$`) })
      .locator("xpath=following-sibling::dd[1]");
  }
}
