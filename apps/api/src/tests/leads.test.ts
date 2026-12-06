import assert from "node:assert/strict";
import { after, before, describe, test } from "node:test";
import {
  Client,
  createLeadVia,
  idemKey,
  leadPayload,
  loggedIn,
  startTestApp,
  type TestContext,
} from "./helpers";

let ctx: TestContext;
let pub: Client;
let admin: Client;
before(async () => {
  ctx = await startTestApp();
  pub = new Client(ctx.base);
  admin = await loggedIn(ctx);
});
after(() => ctx.stop());

describe("POST /leads", () => {
  test("creates a lead and returns only leadNumber + createdAt", async () => {
    const r = await createLeadVia(pub);
    assert.equal(r.status, 201);
    assert.deepEqual(Object.keys(r.body.data).sort(), ["createdAt", "leadNumber"]);
    assert.match(r.body.data.leadNumber, /^HB-\d{4}-\d{6}$/);
  });

  test("idempotency: same key returns the same lead (200), never a duplicate", async () => {
    const key = idemKey();
    const a = await pub.post("/leads", leadPayload(), { headers: { "idempotency-key": key } });
    const b = await pub.post("/leads", leadPayload(), { headers: { "idempotency-key": key } });
    assert.equal(a.status, 201);
    assert.equal(b.status, 200);
    assert.deepEqual(b.body.data, a.body.data);
    assert.equal(await ctx.models.Lead.countDocuments({ leadNumber: a.body.data.leadNumber }), 1);
  });

  test("idempotency: concurrent requests with one key create exactly one lead", async () => {
    const key = idemKey();
    const before = await ctx.models.Lead.countDocuments();
    const rs = await Promise.all(
      Array.from({ length: 6 }, () =>
        pub.post("/leads", leadPayload(), { headers: { "idempotency-key": key } }),
      ),
    );
    assert.equal(rs.filter((r) => r.status === 201).length, 1);
    assert.equal(rs.filter((r) => r.status === 200).length, 5);
    assert.equal(new Set(rs.map((r) => r.body.data.leadNumber)).size, 1);
    assert.equal(await ctx.models.Lead.countDocuments(), before + 1);
  });

  test("requires a valid Idempotency-Key", async () => {
    const none = await pub.post("/leads", leadPayload());
    assert.equal(none.status, 400);
    assert.equal(none.body.error.code, "IDEMPOTENCY_KEY_REQUIRED");
    const bad = await pub.post("/leads", leadPayload(), {
      headers: { "idempotency-key": "short" },
    });
    assert.equal(bad.body.error.code, "IDEMPOTENCY_KEY_INVALID");
  });

  test("validation errors return field -> i18n keys", async () => {
    const r = await createLeadVia(pub, {
      owner: { ...leadPayload().owner, email: "nope" },
      consents: { privacyAccepted: false },
    });
    assert.equal(r.status, 400);
    assert.equal(r.body.error.code, "VALIDATION_ERROR");
    assert.deepEqual(r.body.error.details["owner.email"], ["validation.email"]);
    assert.deepEqual(r.body.error.details["consents.privacyAccepted"], [
      "validation.privacyRequired",
    ]);
  });

  test("empty body and invalid JSON are 400", async () => {
    assert.equal(
      (await pub.post("/leads", {}, { headers: { "idempotency-key": idemKey() } })).status,
      400,
    );
    const r = await pub.request("POST", "/leads", {
      raw: "{oops",
      headers: { "idempotency-key": idemKey() },
    });
    assert.equal(r.status, 400);
    assert.equal(r.body.error.code, "INVALID_JSON");
  });

  test("NoSQL operator keys are rejected", async () => {
    const r = await pub.request("POST", "/auth/login", {
      raw: '{"email":{"$ne":null},"password":{"$ne":null}}',
    });
    assert.equal(r.status, 400);
  });

  test("honeypot: fake 201, nothing stored", async () => {
    const n = await ctx.models.Lead.countDocuments();
    const r = await createLeadVia(pub, { website: "http://spam.example" });
    assert.equal(r.status, 201);
    assert.equal(await ctx.models.Lead.countDocuments(), n);
  });

  test("files must come from our Cloudinary account", async () => {
    const r = await createLeadVia(pub, {
      files: [
        {
          url: "https://evil.example/x.png",
          publicId: "huurbaken/image/x",
          kind: "image",
          originalName: "x.png",
          mimeType: "image/png",
          size: 10,
        },
      ],
    });
    assert.equal(r.status, 400);
    assert.deepEqual(r.body.error.details.files, ["validation.invalidFile"]);
  });
});

describe("admin leads", () => {
  test("authz: no cookie -> 401 on every admin route", async () => {
    for (const [m, p] of [
      ["GET", "/leads"],
      ["GET", "/leads/export"],
      ["GET", "/leads/507f1f77bcf86cd799439011"],
      ["PATCH", "/leads/507f1f77bcf86cd799439011/status"],
      ["POST", "/leads/507f1f77bcf86cd799439011/notes"],
      ["DELETE", "/leads/507f1f77bcf86cd799439011"],
      ["GET", "/analytics/overview"],
      ["GET", "/analytics/leads"],
      ["GET", "/contact"],
      ["GET", "/contact/unread-count"],
      ["PATCH", "/contact/507f1f77bcf86cd799439011/status"],
      ["POST", "/auth/change-password"],
      ["GET", "/auth/me"],
    ] as const) {
      const r = await pub.request(m, p, m === "GET" ? {} : { json: {} });
      assert.equal(r.status, 401, `${m} ${p}`);
      assert.equal(r.body.error.code, "UNAUTHORIZED");
    }
  });

  test("CSRF: mutations without / with a wrong token are 403", async () => {
    const created = await createLeadVia(pub);
    const list = await admin.get("/leads?limit=1");
    const id = list.body.data[0]._id;
    assert.ok(created.status === 201 && id);
    for (const token of [undefined, "bad-token"]) {
      const s = await admin.patch(
        `/leads/${id}/status`,
        { status: "contacted" },
        token ? { csrf: token } : {},
      );
      assert.equal(s.status, 403);
      assert.equal(s.body.error.code, "CSRF_INVALID");
      assert.equal(
        (await admin.post(`/leads/${id}/notes`, { text: "x" }, token ? { csrf: token } : {}))
          .status,
        403,
      );
      assert.equal((await admin.del(`/leads/${id}`, token ? { csrf: token } : {})).status, 403);
    }
    assert.ok(await ctx.models.Lead.exists({ _id: id }), "lead still exists");
  });

  test("list + detail + filters + pagination meta", async () => {
    await createLeadVia(pub, {
      property: {
        ...leadPayload().property,
        address: {
          street: "Alexanderplatz",
          houseNumber: "2",
          postalCode: "10178",
          city: "Hamburg",
        },
      },
    });
    const all = await admin.get("/leads?limit=2&page=1");
    assert.equal(all.status, 200);
    assert.equal(all.body.meta.limit, 2);
    assert.ok(all.body.meta.total >= 3);
    const hh = await admin.get("/leads?city=hamburg");
    assert.equal(hh.body.data.length, 1);
    const detail = await admin.get(`/leads/${hh.body.data[0]._id}`);
    assert.equal(detail.status, 200);
    assert.equal(detail.body.data.lead.owner.email, "erika@example.com");
    assert.equal(detail.body.data.lead.idempotencyKey, undefined);
    assert.equal((await admin.get("/leads?limit=1000")).status, 400);
    assert.equal((await admin.get("/leads/not-an-id")).status, 404);
  });

  test("status change writes history + activity; same status is a no-op", async () => {
    const id = (await admin.get("/leads?limit=1&sortDir=desc")).body.data[0]._id;
    const r = await admin.patch(
      `/leads/${id}/status`,
      { status: "under_review", note: "First call" },
      { csrf: true },
    );
    assert.equal(r.status, 200);
    assert.equal(r.body.data.lead.status, "under_review");
    const h = r.body.data.lead.statusHistory;
    assert.equal(h[h.length - 1].to, "under_review");
    assert.equal(h[h.length - 1].note, "First call");
    assert.equal(r.body.data.activities[0].action, "status_changed");
    const again = await admin.patch(
      `/leads/${id}/status`,
      { status: "under_review" },
      { csrf: true },
    );
    assert.equal(again.status, 200);
    assert.equal(again.body.data.lead.statusHistory.length, h.length);
    assert.equal(
      (await admin.patch(`/leads/${id}/status`, { status: "bogus" }, { csrf: true })).status,
      400,
    );
  });

  test("notes + follow-up activity", async () => {
    const id = (await admin.get("/leads?limit=1")).body.data[0]._id;
    const n1 = await admin.post(`/leads/${id}/notes`, { text: "Called owner" }, { csrf: true });
    assert.equal(n1.status, 201);
    const n2 = await admin.post(
      `/leads/${id}/notes`,
      { text: "Call back Monday", isFollowUp: true },
      { csrf: true },
    );
    assert.equal(n2.body.data.lead.notes.length, 2);
    assert.equal(n2.body.data.activities[0].action, "follow_up");
    assert.equal(n1.body.data.activities[0].action, "note_added");
    assert.equal(
      (await admin.post(`/leads/${id}/notes`, { text: "   " }, { csrf: true })).status,
      400,
    );
  });

  test("DELETE /leads/:id: admin deletes lead + activities; agent is forbidden; 404 afterwards", async () => {
    const created = await createLeadVia(pub);
    const id = (await admin.get(`/leads?search=${created.body.data.leadNumber}`)).body.data[0]._id;
    await admin.post(`/leads/${id}/notes`, { text: "to be removed" }, { csrf: true });
    assert.ok((await ctx.models.Activity.countDocuments({ leadId: id })) >= 2);

    const agent = await loggedIn(ctx, "agent@test.local", "agent");
    const denied = await agent.del(`/leads/${id}`, { csrf: true });
    assert.equal(denied.status, 403);
    assert.equal(denied.body.error.code, "INSUFFICIENT_ROLE");
    assert.ok(await ctx.models.Lead.exists({ _id: id }));
    // agents can still use the non-destructive routes
    assert.equal((await agent.get("/leads?limit=1")).status, 200);

    const del = await admin.del(`/leads/${id}`, { csrf: true });
    assert.equal(del.status, 200);
    assert.deepEqual(del.body.data, { deleted: true });
    assert.equal(await ctx.models.Lead.exists({ _id: id }), null);
    assert.equal(await ctx.models.Activity.countDocuments({ leadId: id }), 0);
    assert.equal((await admin.del(`/leads/${id}`, { csrf: true })).status, 404);
  });
});

describe("GET /leads/export (CSV)", () => {
  test("BOM, headers, escaping, formula-injection guard, filters", async () => {
    const evil = await createLeadVia(pub, {
      property: {
        ...leadPayload().property,
        address: {
          street: '=HYPERLINK("http://evil","x")',
          houseNumber: "+1",
          postalCode: "10115",
          city: "Exportstadt",
        },
      },
      owner: {
        ...leadPayload().owner,
        firstName: "@SUM(A1)",
        lastName: 'Comma, "Quote"',
        email: "csv@example.com",
        phone: "+49 30 123456",
      },
    });
    assert.equal(evil.status, 201);
    const r = await admin.get("/leads/export?city=exportstadt");
    assert.equal(r.status, 200);
    assert.match(r.headers.get("content-type") ?? "", /^text\/csv; charset=utf-8/);
    assert.match(
      r.headers.get("content-disposition") ?? "",
      /^attachment; filename="huurbaken-leads-\d{4}-\d{2}-\d{2}\.csv"$/,
    );
    assert.deepEqual([...r.bytes.subarray(0, 3)], [0xef, 0xbb, 0xbf], "UTF-8 BOM");
    assert.ok(
      r.text
        .replace(/^\uFEFF/, "")
        .startsWith(
          "reference,createdAt,status,property type,street,house no,postal code,city,living area,units,construction year,condition,rented,tenants,monthly rent,owner type,name,email,phone,preferred contact\r\n",
        ),
    );
    const lines = r.text.trim().split("\r\n");
    assert.equal(lines.length, 2);
    assert.ok(lines[1]!.includes(`"'=HYPERLINK(""http://evil"",""x"")"`), lines[1]);
    assert.ok(lines[1]!.includes(`'+1`));
    assert.ok(lines[1]!.includes(`"'@SUM(A1) Comma, ""Quote"""`), lines[1]);
    assert.ok(lines[1]!.includes(",+49 30 123456,"), "plain phone number stays readable");
    assert.ok(lines[1]!.includes(",no,,,"), "rented=no, empty tenants/rent");
  });

  test("requires admin, is declared before /:id, validates query", async () => {
    assert.equal((await pub.get("/leads/export")).status, 401);
    assert.equal((await admin.get("/leads/export?status=bogus")).status, 400);
    const all = await admin.get("/leads/export");
    assert.equal(all.text.trim().split("\r\n").length - 1, await ctx.models.Lead.countDocuments());
  });

  test("agents may not export (403 INSUFFICIENT_ROLE)", async () => {
    const agent = await loggedIn(ctx, "agent@test.local", "agent");
    const r = await agent.get("/leads/export");
    assert.equal(r.status, 403);
    assert.equal(r.body.error.code, "INSUFFICIENT_ROLE");
  });
});

describe("POST /leads field-level validation (regressions)", () => {
  const post = (mutate: (p: any) => void) => {
    const p = leadPayload() as any;
    mutate(p);
    return pub.post("/leads", p, { headers: { "idempotency-key": idemKey() } });
  };

  test("rented property needs a rent greater than zero", async () => {
    const r = await post((p) => {
      p.rental = { isRented: true, tenantCount: 1, monthlyRent: 0 };
    });
    assert.equal(r.status, 400);
    assert.deepEqual(r.body.error.details["rental.monthlyRent"], ["validation.positive"]);
  });

  test("over-long email reports validation.tooLong", async () => {
    const r = await post((p) => {
      p.owner.email = `${"a".repeat(250)}@x.de`;
    });
    assert.equal(r.status, 400);
    assert.deepEqual(r.body.error.details["owner.email"], ["validation.tooLong"]);
  });

  test("not-rented lead stores no tenant/rent values and trims + lowercases owner fields", async () => {
    const r = await post((p) => {
      p.rental = { isRented: false, tenantCount: 3, monthlyRent: 900 };
      p.owner.email = "  Jorg.A@Example.COM ";
      p.owner.firstName = "  Jörg ";
    });
    assert.equal(r.status, 201);
    const doc: any = await ctx.models.Lead.findOne({ leadNumber: r.body.data.leadNumber }).lean();
    assert.equal(doc.rental.tenantCount, undefined);
    assert.equal(doc.rental.monthlyRent, undefined);
    assert.equal(doc.owner.email, "jorg.a@example.com");
    assert.equal(doc.owner.firstName, "Jörg");
  });
});
