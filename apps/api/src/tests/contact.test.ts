import assert from "node:assert/strict";
import { after, before, describe, test } from "node:test";
import { Client, loggedIn, startTestApp, type TestContext } from "./helpers";

let ctx: TestContext;
let pub: Client;
let admin: Client;
before(async () => {
  ctx = await startTestApp();
  pub = new Client(ctx.base);
  admin = await loggedIn(ctx);
});
after(() => ctx.stop());

const msg = (over: Record<string, unknown> = {}) => ({
  name: "Jan",
  email: "jan@example.com",
  subject: "Vraag",
  message: "Hallo wereld",
  privacyAccepted: true,
  ...over,
});

describe("contact", () => {
  test("public create: 201, validation 400, honeypot fakes success", async () => {
    const r = await pub.post("/contact", msg());
    assert.equal(r.status, 201);
    assert.deepEqual(r.body.data, { received: true });
    const bad = await pub.post("/contact", msg({ email: "x", message: "" }));
    assert.equal(bad.status, 400);
    assert.deepEqual(bad.body.error.details.email, ["validation.email"]);
    const n = await ctx.models.Contact.countDocuments();
    assert.equal((await pub.post("/contact", msg({ website: "spam" }))).status, 201);
    assert.equal(await ctx.models.Contact.countDocuments(), n);
  });

  test("admin list: newest first, paginated, status filter, unread count", async () => {
    for (let i = 0; i < 4; i++) await pub.post("/contact", msg({ subject: `Subject ${i}` }));
    const r = await admin.get("/contact?limit=2&page=1");
    assert.equal(r.status, 200);
    assert.equal(r.body.data.length, 2);
    assert.equal(r.body.data[0].subject, "Subject 3");
    assert.deepEqual(Object.keys(r.body.data[0]).sort(), [
      "_id",
      "createdAt",
      "email",
      "message",
      "name",
      "status",
      "subject",
    ]);
    assert.deepEqual(r.body.meta, { page: 1, limit: 2, total: 5, totalPages: 3 });
    assert.equal((await admin.get("/contact/unread-count")).body.data.count, 5);
    assert.equal((await admin.get("/contact?limit=101")).status, 400);
    assert.equal((await admin.get("/contact?status=bogus")).status, 400);
  });

  test("PATCH status: needs CSRF, validates, updates list + unread count", async () => {
    const id = (await admin.get("/contact?limit=1")).body.data[0]._id;
    assert.equal((await admin.patch(`/contact/${id}/status`, { status: "read" })).status, 403);
    assert.equal(
      (await admin.patch(`/contact/${id}/status`, { status: "weird" }, { csrf: true })).status,
      400,
    );
    const r = await admin.patch(`/contact/${id}/status`, { status: "read" }, { csrf: true });
    assert.equal(r.status, 200);
    assert.equal(r.body.data.status, "read");
    assert.equal((await admin.get("/contact/unread-count")).body.data.count, 4);
    assert.equal((await admin.get("/contact?status=read")).body.data.length, 1);
    assert.equal((await admin.get(`/contact/${id}`)).body.data._id, id);
    assert.equal(
      (
        await admin.patch(
          "/contact/507f1f77bcf86cd799439011/status",
          { status: "read" },
          { csrf: true },
        )
      ).status,
      404,
    );
    assert.equal(
      (await admin.patch("/contact/not-an-id/status", { status: "read" }, { csrf: true })).status,
      404,
    );
  });

  test("public cannot read the inbox", async () => {
    assert.equal((await pub.get("/contact")).status, 401);
  });

  test("length limits report validation.tooLong; email is stored lowercase and trimmed", async () => {
    const long = await pub.post(
      "/contact",
      msg({ name: "n".repeat(121), subject: "s".repeat(161) }),
    );
    assert.equal(long.status, 400);
    assert.deepEqual(long.body.error.details.name, ["validation.tooLong"]);
    assert.deepEqual(long.body.error.details.subject, ["validation.tooLong"]);
    const ok = await pub.post("/contact", msg({ email: " Jan@Example.COM ", name: "  Zoë  " }));
    assert.equal(ok.status, 201);
    const doc = await ctx.models.Contact.findOne({ name: "Zoë" }).lean();
    assert.equal(doc?.email, "jan@example.com");
  });
});
