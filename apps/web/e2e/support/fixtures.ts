import { test as base, expect } from "@playwright/test";
import { Api } from "./api";
import { AUTH_FILE } from "./env";

export { expect, AUTH_FILE };

/** `api`: one shared, lazily authenticated main-admin client per worker. */
export const test = base.extend<object, { api: Api }>({
  api: [
    async ({}, use) => {
      const api = await Api.create();
      await use(api);
      await api.dispose();
    },
    { scope: "worker" },
  ],
});
