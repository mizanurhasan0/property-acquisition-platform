import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { Client, startTestApp, type TestContext } from "./helpers";

let ctx: TestContext;
before(async () => {
  ctx = await startTestApp({ RATE_LIMIT_ENABLED: "true" });
});
after(() => ctx.stop());

test("failed logins are rate limited (429 RATE_LIMITED) after 10 attempts", async () => {
  const c = new Client(ctx.base);
  let last = 0;
  for (let i = 0; i < 12; i++)
    last = (await c.post("/auth/login", { email: "a@b.co", password: "wrong-wrong-wrong" })).status;
  assert.equal(last, 429);
  const r = await c.post("/auth/login", { email: "a@b.co", password: "wrong-wrong-wrong" });
  assert.equal(r.body.error.code, "RATE_LIMITED");
});
