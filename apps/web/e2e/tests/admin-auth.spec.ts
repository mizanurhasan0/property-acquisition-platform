import { test, expect } from "../support/fixtures";
import { AdminLoginPage, AdminShellPage } from "../pages/admin-pages";
import { restoreAdminPassword } from "../support/api";
import {
  ADMIN_PASSWORD,
  LOGIN_ADMIN_EMAIL,
  LOGOUT_ADMIN_EMAIL,
  PASSWORD_ADMIN_EMAIL,
} from "../support/env";

test.describe("admin authentication", () => {
  for (const path of [
    "/admin",
    "/admin/leads",
    "/admin/messages",
    "/admin/analytics",
    "/admin/settings",
    "/admin/leads/000000000000000000000000",
  ]) {
    test(`unauthenticated ${path} redirects to the login page`, async ({ page }) => {
      await page.goto(path);
      await expect(page).toHaveURL(/\/admin\/login/);
      await expect(page.getByRole("button", { name: "Sign in" })).toBeVisible();
    });
  }

  test("login form validates input and rejects a wrong password", async ({ page }) => {
    const login = new AdminLoginPage(page);
    await login.open();
    await login.submit.click();
    await expect(page.getByText("This field is required.").first()).toBeVisible();

    await login.email.fill("not-an-email");
    await login.password.fill("x");
    await login.submit.click();
    await expect(page.getByText("Enter a valid email address.")).toBeVisible();

    await login.signIn(LOGIN_ADMIN_EMAIL, "definitely-the-wrong-password");
    await expect(login.error).toHaveText("The email or password is incorrect.");
    await expect(page).toHaveURL(/\/admin\/login/);
    // the same message for an unknown account (no user enumeration)
    await login.signIn("nobody@example.test", "definitely-the-wrong-password");
    await expect(login.error).toHaveText("The email or password is incorrect.");
  });

  test("successful login opens the dashboard and survives a reload", async ({ page }) => {
    const login = new AdminLoginPage(page);
    const shell = new AdminShellPage(page);
    await login.open();
    await login.signIn(LOGIN_ADMIN_EMAIL, ADMIN_PASSWORD);
    await shell.expectSignedIn();
    await expect(page.getByRole("heading", { name: /dashboard/i }).first()).toBeVisible();
    await page.reload();
    await shell.expectSignedIn();
    // an already signed-in admin is sent away from the login page
    await page.goto("/admin/login");
    await expect(page).toHaveURL(/\/admin(\/)?$/);
  });

  test("logout ends the session; protected routes redirect again; back button does not reopen it", async ({
    page,
  }) => {
    const login = new AdminLoginPage(page);
    const shell = new AdminShellPage(page);
    await login.open();
    await login.signIn(LOGOUT_ADMIN_EMAIL, ADMIN_PASSWORD);
    await shell.expectSignedIn();
    await shell.signOut.click();
    await expect(page).toHaveURL(/\/admin\/login/);
    await page.goto("/admin/leads");
    await expect(page).toHaveURL(/\/admin\/login/);
    await page.goBack();
    await page.goto("/admin/settings");
    await expect(page).toHaveURL(/\/admin\/login/);
  });

  test("the demo-login box is not rendered when no demo credentials are configured", async ({
    page,
  }) => {
    await page.goto("/admin/login");
    await expect(page.getByRole("button", { name: "Sign in" })).toBeVisible();
    await expect(page.getByText("Demo access")).toHaveCount(0);
    await expect(page.getByRole("button", { name: /demo admin/i })).toHaveCount(0);
  });
});

test.describe("admin change password", () => {
  const NEW_PASSWORD = `${ADMIN_PASSWORD}-changed-1`;

  test.beforeEach(async () => {
    await restoreAdminPassword(PASSWORD_ADMIN_EMAIL, NEW_PASSWORD);
  });
  test.afterEach(async () => {
    await restoreAdminPassword(PASSWORD_ADMIN_EMAIL, NEW_PASSWORD);
  });

  test("validates, rejects a wrong current password, then changes it and the new one works at next sign-in", async ({
    page,
  }) => {
    const login = new AdminLoginPage(page);
    const shell = new AdminShellPage(page);
    await login.open();
    await login.signIn(PASSWORD_ADMIN_EMAIL, ADMIN_PASSWORD);
    await shell.expectSignedIn();
    await page.goto("/admin/settings");
    const current = page.getByLabel("Current password", { exact: true });
    const next = page.getByLabel("New password", { exact: true });
    const repeat = page.getByLabel("Repeat new password", { exact: true });
    const submit = page.getByRole("button", { name: "Change password" });

    // client-side rules
    await current.fill(ADMIN_PASSWORD);
    await next.fill("short");
    await repeat.fill("short");
    await submit.click();
    await expect(page.getByText("Use at least 12 characters.", { exact: true })).toBeVisible();
    await next.fill(NEW_PASSWORD);
    await repeat.fill(`${NEW_PASSWORD}-different`);
    await submit.click();
    await expect(page.getByText("The passwords do not match.")).toBeVisible();
    await repeat.fill(ADMIN_PASSWORD);
    await next.fill(ADMIN_PASSWORD);
    await submit.click();
    await expect(
      page.getByText("The new password must differ from the current one."),
    ).toBeVisible();

    // wrong current password is a server-side rejection that keeps the session
    await current.fill("wrong-current-password");
    await next.fill(NEW_PASSWORD);
    await repeat.fill(NEW_PASSWORD);
    await submit.click();
    await expect(page.getByText("The current password is incorrect.")).toBeVisible();
    await expect(page).toHaveURL(/\/admin\/settings/);

    // success
    await current.fill(ADMIN_PASSWORD);
    await submit.click();
    await expect(
      page.getByText("Password changed. Use the new password the next time you sign in."),
    ).toBeVisible();
    await expect(page).toHaveURL(/\/admin\/settings/);

    // old password no longer works, the new one does
    await shell.signOut.click();
    await expect(page).toHaveURL(/\/admin\/login/);
    await login.signIn(PASSWORD_ADMIN_EMAIL, ADMIN_PASSWORD);
    await expect(login.error).toHaveText("The email or password is incorrect.");
    await login.signIn(PASSWORD_ADMIN_EMAIL, NEW_PASSWORD);
    await shell.expectSignedIn();
  });
});
