import assert from "node:assert/strict";
import { after, before, describe, test } from "node:test";
import { LEAD_SOURCES, LEAD_STATUSES, PROPERTY_TYPES } from "@huurbaken/shared";
import { lastMonths } from "../modules/analytics/analytics.service";
import { Client, createLeadVia, loggedIn, startTestApp, type TestContext } from "./helpers";

let ctx: TestContext;
let admin: Client;
let pub: Client;
before(async () => {
  ctx = await startTestApp();
  admin = await loggedIn(ctx);
  pub = new Client(ctx.base);
});
after(() => ctx.stop());

/** Month key `offset` months ago in the analytics time zone (Europe/Berlin). */
const monthKey = (offset: number): string => lastMonths(offset + 1)[0]!;

describe("analytics on an EMPTY database", () => {
  test("overview: all zeros, conversionRate 0 (no NaN)", async () => {
    const r = await admin.get("/analytics/overview");
    assert.equal(r.status, 200);
    assert.deepEqual(r.body.data, {
      totalLeads: 0,
      newLeads: 0,
      underReview: 0,
      qualified: 0,
      converted: 0,
      conversionRate: 0,
    });
  });

  test("leads: 12 zero-filled months, zero-filled enums, empty city list", async () => {
    const r = await admin.get("/analytics/leads");
    assert.equal(r.status, 200);
    const d = r.body.data;
    assert.equal(d.totalLeads, 0);
    assert.equal(d.conversionRate, 0);
    assert.equal(d.monthly.length, 12);
    assert.ok(
      d.monthly.every(
        (m: { month: string; count: number }) => /^\d{4}-\d{2}$/.test(m.month) && m.count === 0,
      ),
    );
    assert.equal(d.monthly[11].month, monthKey(0));
    assert.equal(d.monthly[0].month, monthKey(11));
    assert.deepEqual(
      d.byStatus.map((b: any) => b.key),
      [...LEAD_STATUSES],
    );
    assert.deepEqual(
      d.byPropertyType.map((b: any) => b.key),
      [...PROPERTY_TYPES],
    );
    assert.deepEqual(
      d.bySource.map((b: any) => b.key),
      [...LEAD_SOURCES],
    );
    for (const k of ["byStatus", "byPropertyType", "bySource"])
      assert.ok(d[k].every((b: any) => b.count === 0));
    assert.deepEqual(d.byCity, []);
  });

  test("months param: default 12, 1..24 accepted, others rejected", async () => {
    assert.equal((await admin.get("/analytics/leads?months=1")).body.data.monthly.length, 1);
    assert.equal((await admin.get("/analytics/leads?months=24")).body.data.monthly.length, 24);
    const six = (await admin.get("/analytics/leads?months=6")).body.data.monthly;
    assert.equal(six.length, 6);
    assert.equal(six[0].month, monthKey(5));
    for (const bad of ["0", "25", "abc", "1.5", "-3"])
      assert.equal((await admin.get(`/analytics/leads?months=${bad}`)).status, 400, bad);
  });
});

describe("analytics with data", () => {
  test("counts, buckets, conversion rate and month placement", async () => {
    for (let i = 0; i < 3; i++) await createLeadVia(pub);
    await createLeadVia(pub, {
      property: {
        ...(await import("./helpers")).leadPayload().property,
        type: "house",
        address: { street: "S", houseNumber: "1", postalCode: "20095", city: "Hamburg" },
      },
    });
    const leads = await ctx.models.Lead.find().sort({ _id: 1 });
    await ctx.models.Lead.updateOne({ _id: leads[0]!._id }, { status: "converted" });
    // push one lead 3 months into the past, one 30 months (outside every window)
    const past = new Date(Date.UTC(new Date().getUTCFullYear(), new Date().getUTCMonth() - 3, 15));
    await ctx.models.Lead.collection.updateOne(
      { _id: leads[1]!._id },
      { $set: { createdAt: past } },
    );
    await ctx.models.Lead.collection.updateOne(
      { _id: leads[2]!._id },
      { $set: { createdAt: new Date(Date.UTC(2020, 0, 1)) } },
    );

    const o = (await admin.get("/analytics/overview")).body.data;
    assert.equal(o.totalLeads, 4);
    assert.equal(o.converted, 1);
    assert.equal(o.newLeads, 3);
    assert.equal(o.conversionRate, 25);

    const d = (await admin.get("/analytics/leads")).body.data;
    assert.equal(d.totalLeads, 4);
    assert.equal(d.conversionRate, 25);
    const m = Object.fromEntries(d.monthly.map((x: any) => [x.month, x.count]));
    assert.equal(m[monthKey(0)], 2);
    assert.equal(m[monthKey(3)], 1);
    assert.equal(
      d.monthly.reduce((n: number, x: any) => n + x.count, 0),
      3,
      "the 2020 lead is outside the 12-month window",
    );
    assert.equal(d.byStatus.find((b: any) => b.key === "converted").count, 1);
    assert.equal(d.byPropertyType.find((b: any) => b.key === "house").count, 1);
    assert.deepEqual(d.byCity[0], { key: "Berlin", count: 3 });
    assert.equal(d.bySource.find((b: any) => b.key === "website").count, 4);
    const wide = (await admin.get("/analytics/leads?months=24")).body.data;
    assert.equal(wide.monthly.length, 24);
  });

  test("month buckets follow Europe/Berlin, not UTC", async () => {
    await ctx.models.Lead.deleteMany({});
    await createLeadVia(pub);
    const lead = await ctx.models.Lead.findOne();
    // 23:59 UTC on the last day of the month 4 months ago is already the 1st of the NEXT month in Berlin (UTC+1/+2).
    const now = new Date();
    const lastInstantUtc = new Date(
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 3, 1) - 60_000,
    );
    await ctx.models.Lead.collection.updateOne(
      { _id: lead!._id },
      { $set: { createdAt: lastInstantUtc } },
    );
    const d = (await admin.get("/analytics/leads")).body.data;
    const m = Object.fromEntries(d.monthly.map((x: any) => [x.month, x.count]));
    assert.equal(
      d.monthly.reduce((n: number, x: any) => n + x.count, 0),
      1,
    );
    assert.equal(m[monthKey(3)], 1, "counted in the Berlin month, not the UTC month");
  });
});
