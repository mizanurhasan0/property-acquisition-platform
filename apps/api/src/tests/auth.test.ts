import assert from "node:assert/strict";
import { after, before, describe, test } from "node:test";
import {
  ADMIN_PASSWORD,
  Client,
  createAdmin,
  loggedIn,
  startTestApp,
  type TestContext,
} from "./helpers";

let ctx: TestContext;
before(async () => {
  ctx = await startTestApp();
  await createAdmin(ctx);
});
after(() => ctx.stop());

describe("auth", () => {
  test("login sets an HttpOnly cookie and returns admin + csrfToken (no password data)", async () => {
    const c = new Client(ctx.base);
    const r = await c.post("/auth/login", { email: "ADMIN@test.local", password: ADMIN_PASSWORD });
    assert.equal(r.status, 200);
    assert.equal(r.body.data.admin.email, "admin@test.local");
    assert.match(r.body.data.csrfToken, /^[0-9a-f]{64}$/);
    assert.equal(JSON.stringify(r.body).includes("passwordHash"), false);
    const cookie = r.headers.getSetCookie().find((x) => x.startsWith("hb_session="))!;
    assert.match(cookie, /HttpOnly/i);
    assert.match(cookie, /SameSite=Lax/i);
    assert.equal(r.headers.get("cache-control"), "no-store");
  });

  test("wrong password / unknown email give the same generic 401", async () => {
    const c = new Client(ctx.base);
    const a = await c.post("/auth/login", {
      email: "admin@test.local",
      password: "wrong-password-xx",
    });
    const b = await c.post("/auth/login", {
      email: "nobody@test.local",
      password: "wrong-password-xx",
    });
    assert.equal(a.status, 401);
    assert.deepEqual(a.body, b.body);
    assert.equal(a.body.error.code, "INVALID_CREDENTIALS");
    assert.equal((await c.post("/auth/login", { email: "x" })).status, 400);
  });

  test("inactive admins cannot log in", async () => {
    await createAdmin(ctx, "off@test.local");
    await ctx.models.Admin.updateOne({ email: "off@test.local" }, { isActive: false });
    assert.equal((await new Client(ctx.base).login("off@test.local", ADMIN_PASSWORD)).status, 401);
  });

  test("me returns the session; logout needs CSRF, kills the session", async () => {
    const c = await loggedIn(ctx);
    const me = await c.get("/auth/me");
    assert.equal(me.status, 200);
    assert.equal(me.body.data.csrfToken, c.csrf);
    const old = c.cookie;
    assert.equal((await c.post("/auth/logout")).status, 403); // no CSRF header
    assert.equal((await c.post("/auth/logout", {}, { csrf: true })).status, 200);
    assert.equal(c.cookie, "", "cookie cleared");
    const replay = new Client(ctx.base);
    replay.cookie = old;
    assert.equal((await replay.get("/auth/me")).status, 401, "old cookie is dead server-side");
    // logout without any session is harmless
    assert.equal((await new Client(ctx.base).post("/auth/logout")).status, 200);
  });

  test("tampered / foreign JWTs are rejected", async () => {
    const c = new Client(ctx.base);
    c.cookie = "hb_session=eyJhbGciOiJub25lIn0.eyJzdWIiOiIxIn0.";
    assert.equal((await c.get("/auth/me")).status, 401);
    c.cookie = "hb_session=garbage";
    assert.equal((await c.get("/auth/me")).status, 401);
  });

  test("change-password: validation, wrong current, old sessions die, current session survives", async () => {
    await createAdmin(ctx, "rot@test.local");
    const a = new Client(ctx.base); // "other device"
    const b = new Client(ctx.base); // device performing the change
    await a.login("rot@test.local", ADMIN_PASSWORD);
    await b.login("rot@test.local", ADMIN_PASSWORD);

    assert.equal(
      (
        await b.post("/auth/change-password", {
          currentPassword: ADMIN_PASSWORD,
          newPassword: "new-password-123",
        })
      ).status,
      403,
      "CSRF required",
    );
    const short = await b.post(
      "/auth/change-password",
      { currentPassword: ADMIN_PASSWORD, newPassword: "short" },
      { csrf: true },
    );
    assert.equal(short.status, 400);
    assert.deepEqual(short.body.error.details.newPassword, ["validation.passwordTooShort"]);
    const wrong = await b.post(
      "/auth/change-password",
      { currentPassword: "not-the-password", newPassword: "new-password-123" },
      { csrf: true },
    );
    assert.equal(wrong.status, 400);
    assert.equal(wrong.body.error.code, "INVALID_CREDENTIALS");
    const same = await b.post(
      "/auth/change-password",
      { currentPassword: ADMIN_PASSWORD, newPassword: ADMIN_PASSWORD + "" },
      { csrf: true },
    );
    assert.equal(same.status, 400);
    assert.equal((await a.get("/auth/me")).status, 200, "failed attempts do not disturb sessions");

    const ok = await b.post(
      "/auth/change-password",
      { currentPassword: ADMIN_PASSWORD, newPassword: "brand-new-password-9" },
      { csrf: true },
    );
    assert.equal(ok.status, 200);
    assert.equal(ok.body.data.changed, true);
    assert.ok(
      ok.headers.getSetCookie().some((x) => x.startsWith("hb_session=")),
      "fresh cookie issued",
    );
    b.csrf = ok.body.data.csrfToken;

    assert.equal((await a.get("/auth/me")).status, 401, "other session invalidated");
    assert.equal((await b.get("/auth/me")).status, 200, "current session continues");
    assert.equal((await b.post("/auth/logout", {}, { csrf: true })).status, 200);
    assert.equal(
      (await new Client(ctx.base).login("rot@test.local", ADMIN_PASSWORD)).status,
      401,
      "old password dead",
    );
    assert.equal(
      (await new Client(ctx.base).login("rot@test.local", "brand-new-password-9")).status,
      200,
    );
    const stored = await ctx.models.Admin.findOne({ email: "rot@test.local" }).select(
      "+passwordHash",
    );
    assert.match(stored!.passwordHash, /^\$argon2id\$/);
  });
});

describe("platform endpoints", () => {
  test("info, health, ready, 404 JSON, request id, security headers", async () => {
    const c = new Client(ctx.base);
    const info = await c.get("/");
    assert.equal(info.status, 200);
    assert.equal(info.body.data.name, "huurbaken-api");
    assert.equal((await c.get("/health")).status, 200);
    const ready = await c.get("/ready");
    assert.equal(ready.body.data.db, "up");
    const nf = await c.get("/nope");
    assert.equal(nf.status, 404);
    assert.equal(nf.body.error.code, "NOT_FOUND");
    assert.ok(nf.headers.get("x-request-id"));
    assert.match(nf.headers.get("content-security-policy") ?? "", /default-src 'none'/);
    assert.equal(nf.headers.get("x-powered-by"), null);
    assert.equal(nf.headers.get("x-content-type-options"), "nosniff");
    const echoed = await c.get("/", { headers: { "x-request-id": "my-request-id-12345" } });
    assert.equal(echoed.headers.get("x-request-id"), "my-request-id-12345");
    const evil = await c.get("/", { headers: { "x-request-id": "bad id\twith spaces" } });
    assert.notEqual(evil.headers.get("x-request-id"), "bad id\twith spaces");
  });

  test("CORS: allowed origin gets credentials, others are rejected", async () => {
    const ok = await fetch(`${ctx.base}/health`, { headers: { origin: "http://localhost:3000" } });
    assert.equal(ok.headers.get("access-control-allow-origin"), "http://localhost:3000");
    assert.equal(ok.headers.get("access-control-allow-credentials"), "true");
    const bad = await fetch(`${ctx.base}/health`, { headers: { origin: "https://evil.example" } });
    assert.equal(bad.status, 403);
  });
});
