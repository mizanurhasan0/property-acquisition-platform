import crypto from "node:crypto";

/**
 * Ports and credentials of the dedicated e2e stack. Everything is derived from env so the config, the global
 * setup and the workers agree. The admin password is generated once per run (never stored in the repo):
 * the first module that loads (playwright.config.ts, in the runner process) creates it and workers inherit it.
 */
export const API_PORT = Number(process.env.E2E_API_PORT ?? 4020);
export const DB_PORT = Number(process.env.E2E_DB_PORT ?? 27120);
export const WEB_PORT = Number(process.env.E2E_WEB_PORT ?? 3420);

export const WEB_URL = `http://localhost:${WEB_PORT}`;
export const API_ORIGIN = `http://localhost:${API_PORT}`;
export const API_URL = `${API_ORIGIN}/api/v1`;

process.env.E2E_ADMIN_PASSWORD ??= crypto.randomBytes(18).toString("base64url");

export const ADMIN_EMAIL = "e2e-admin@local.test";
/** Extra admins (same password) so that tests which end sessions (logout, password change) never affect others. */
export const LOGOUT_ADMIN_EMAIL = "e2e-logout@local.test";
export const PASSWORD_ADMIN_EMAIL = "e2e-password@local.test";
export const LOGIN_ADMIN_EMAIL = "e2e-login@local.test";
export const ADMIN_PASSWORD = process.env.E2E_ADMIN_PASSWORD;

export const AUTH_FILE = "e2e/.auth/admin.json";
