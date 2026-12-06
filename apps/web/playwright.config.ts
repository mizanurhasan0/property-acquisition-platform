import { defineConfig, devices } from "@playwright/test";
import {
  ADMIN_EMAIL,
  ADMIN_PASSWORD,
  API_PORT,
  API_URL,
  DB_PORT,
  LOGIN_ADMIN_EMAIL,
  LOGOUT_ADMIN_EMAIL,
  PASSWORD_ADMIN_EMAIL,
  WEB_PORT,
  WEB_URL,
} from "./e2e/support/env";

const CI = !!process.env.CI;
/** `E2E_REUSE=1` keeps already running servers (fast local iteration; needs the same E2E_ADMIN_PASSWORD the API was started with). */
const REUSE = !CI && process.env.E2E_REUSE === "1";
/** `E2E_CHANNEL=chromium` uses Playwright's bundled browser (CI installs it); default is the machine's Google Chrome. */
const channel =
  process.env.E2E_CHANNEL === "chromium" ? undefined : (process.env.E2E_CHANNEL ?? "chrome");

export default defineConfig({
  testDir: "./e2e/tests",
  outputDir: "./test-results",
  globalSetup: "./e2e/global-setup.ts",
  fullyParallel: true,
  forbidOnly: CI,
  retries: CI ? 2 : 1,
  workers: CI ? 2 : 3,
  timeout: 45_000,
  expect: { timeout: 10_000 },
  reporter: [["list"], ["html", { open: "never" }]],
  use: {
    baseURL: WEB_URL,
    locale: "nl-NL",
    timezoneId: "Europe/Berlin",
    trace: "on-first-retry",
    screenshot: "only-on-failure",
    video: "off",
    actionTimeout: 10_000,
    navigationTimeout: 20_000,
  },
  projects: [{ name: "chrome", use: { ...devices["Desktop Chrome"], channel } }],
  webServer: [
    {
      // In-memory MongoDB (empty) + API. Rate limits off (allowed outside production only).
      command: "npm run dev:sandbox -w @huurbaken/api",
      cwd: "../..",
      url: `${API_URL}/health`,
      timeout: 120_000,
      reuseExistingServer: REUSE,
      stdout: "ignore",
      stderr: "pipe",
      env: {
        SANDBOX_API_PORT: String(API_PORT),
        SANDBOX_DB_PORT: String(DB_PORT),
        SANDBOX_CORS_ORIGINS: WEB_URL,
        SANDBOX_ADMIN_EMAIL: ADMIN_EMAIL,
        SANDBOX_ADMIN_PASSWORD: ADMIN_PASSWORD,
        SANDBOX_EXTRA_ADMINS: [LOGOUT_ADMIN_EMAIL, PASSWORD_ADMIN_EMAIL, LOGIN_ADMIN_EMAIL].join(
          ",",
        ),
        RATE_LIMIT_ENABLED: "false",
      },
    },
    {
      // Production build in its own dist dir (does not touch .next). NEXT_PUBLIC_* values are baked in at build time;
      // the demo-login variables are blanked so a developer's .env.local cannot leak into the suite.
      command: `npx next build && npx next start -p ${WEB_PORT}`,
      url: `${WEB_URL}/nl`,
      timeout: 360_000,
      reuseExistingServer: REUSE,
      stdout: "ignore",
      stderr: "pipe",
      env: {
        NEXT_DIST_DIR: ".next-e2e",
        NEXT_PUBLIC_API_URL: API_URL,
        NEXT_PUBLIC_SITE_URL: WEB_URL,
        API_INTERNAL_URL: `http://localhost:${API_PORT}`,
        NEXT_PUBLIC_DEMO_ADMIN_EMAIL: "",
        NEXT_PUBLIC_DEMO_ADMIN_PASSWORD: "",
        NEXT_TELEMETRY_DISABLED: "1",
      },
    },
  ],
});
