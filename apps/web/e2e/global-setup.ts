import fs from "node:fs";
import path from "node:path";
import { Api } from "./support/api";
import { AUTH_FILE } from "./support/env";

/** Runs after both servers are up: signs the main admin in via the API once and stores the cookie for admin specs. */
export default async function globalSetup(): Promise<() => void> {
  const api = await Api.create();
  try {
    const { storageState } = await api.login();
    fs.mkdirSync(path.dirname(AUTH_FILE), { recursive: true });
    fs.writeFileSync(AUTH_FILE, JSON.stringify(storageState), { mode: 0o600 });
  } finally {
    await api.dispose();
  }
  // Teardown: the session file is only meant for this run.
  return () => fs.rmSync(AUTH_FILE, { force: true });
}
