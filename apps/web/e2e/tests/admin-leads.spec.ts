import { test, expect, AUTH_FILE } from "../support/fixtures";
import { AdminShellPage } from "../pages/admin-pages";
import { makeLead, uid } from "../support/data";

test.use({ storageState: AUTH_FILE, locale: "en-GB" });

test.describe("admin dashboard", () => {
  test("KPI cards reflect the leads that were created", async ({ page, api }) => {
    const before = await api.overview();
    const tag = uid();
    const refs = [
      await api.createLead(makeLead({ city: `Kpi ${tag}` })),
      await api.createLead(makeLead({ city: `Kpi ${tag}` })),
      await api.createLead(makeLead({ city: `Kpi ${tag}` })),
    ];
    const target = await api.findLead(refs[2]!);
    await api.setLeadStatus(target._id, "under_review");

    await page.goto("/admin");
    const shell = new AdminShellPage(page);
    await expect(shell.kpi("Total leads")).toBeVisible();

    // Other tests create leads concurrently, so compare the UI with the API's current numbers (retrying the pair).
    await expect(async () => {
      const now = await api.overview();
      await page.reload();
      await expect(shell.kpi("Total leads")).toContainText(String(now.totalLeads));
      await expect(shell.kpi("New")).toContainText(String(now.newLeads));
      await expect(shell.kpi("Under review")).toContainText(String(now.underReview));
      await expect(shell.kpi("Qualified")).toContainText(String(now.qualified));
      await expect(shell.kpi("Converted")).toContainText(String(now.converted));
    }).toPass({ timeout: 30_000 });

    const after = await api.overview();
    expect(after.totalLeads).toBeGreaterThanOrEqual(before.totalLeads + 3);
    expect(after.underReview).toBeGreaterThanOrEqual(before.underReview + 1);

    await expect(page.getByRole("table", { name: "Latest leads" })).toBeVisible();
  });

  test("dashboard shows charts without errors", async ({ page }) => {
    await page.goto("/admin");
    await expect(page.getByText("Could not load")).toHaveCount(0);
    await expect(page.getByRole("heading", { name: "Latest leads" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Needs attention" })).toBeVisible();
  });
});

test.describe("admin leads list", () => {
  test("search, status and city filters narrow the list; URL keeps the state", async ({
    page,
    api,
  }) => {
    const tag = uid();
    const city = `Filterstad ${tag}`;
    const other = `Andersdorf ${tag}`;
    const a = makeLead({ city, firstName: "Alma", type: "apartment" });
    const b = makeLead({ city, firstName: "Bram", type: "house" });
    const c = makeLead({ city: other, firstName: "Cato", type: "house" });
    const [refA, refB, refC] = [
      await api.createLead(a),
      await api.createLead(b),
      await api.createLead(c),
    ];
    await api.setLeadStatus((await api.findLead(refB))._id, "contacted");

    await page.goto("/admin/leads");
    const table = page.getByRole("table", { name: "Leads" });
    const row = (ref: string) => table.getByRole("row").filter({ hasText: ref });

    // city filter
    await page.getByLabel("City", { exact: true }).fill(city);
    await expect(row(refA)).toBeVisible();
    await expect(row(refB)).toBeVisible();
    await expect(row(refC)).toHaveCount(0);
    await expect(page).toHaveURL(/city=Filterstad/);
    await expect(table.getByRole("row")).toHaveCount(3); // header + 2

    // status filter on top
    await page.getByLabel("Status", { exact: true }).selectOption({ label: "Contacted" });
    await expect(row(refB)).toBeVisible();
    await expect(row(refA)).toHaveCount(0);
    await expect(page).toHaveURL(/status=contacted/);

    // clear filters
    await page.getByRole("button", { name: "Clear filters" }).first().click();
    await expect(page.getByLabel("City", { exact: true })).toHaveValue("");
    await expect(page).not.toHaveURL(/city=|status=/);

    // free-text search by e-mail and by reference
    await page.getByLabel("Search", { exact: true }).fill(c.email);
    await expect(row(refC)).toBeVisible();
    await expect(row(refA)).toHaveCount(0);
    await page.getByLabel("Search", { exact: true }).fill(refA);
    await expect(row(refA)).toBeVisible();
    await expect(row(refC)).toHaveCount(0);

    // property type filter + empty state
    await page.getByLabel("Search", { exact: true }).fill(refA);
    await page.getByLabel("Property type", { exact: true }).selectOption({ label: "House" });
    await expect(page.getByText("No leads match your filters")).toBeVisible();
  });

  test("deep link with filters in the URL restores the filtered view", async ({ page, api }) => {
    const tag = uid();
    const city = `Linkstad ${tag}`;
    const ref = await api.createLead(makeLead({ city }));
    await api.createLead(makeLead({ city: `Elders ${tag}` }));
    await page.goto(`/admin/leads?city=${encodeURIComponent(city)}`);
    await expect(page.getByLabel("City", { exact: true })).toHaveValue(city);
    await expect(
      page.getByRole("table", { name: "Leads" }).getByRole("row").filter({ hasText: ref }),
    ).toBeVisible();
    await expect(page.getByRole("table", { name: "Leads" }).getByRole("row")).toHaveCount(2);
  });

  test("exports the filtered leads as CSV", async ({ page, api }) => {
    const tag = uid();
    const city = `Csvstad ${tag}`;
    const lead = makeLead({ city, firstName: "Cäcilie" });
    const ref = await api.createLead(lead);
    await api.createLead(makeLead({ city: `Elders ${tag}` }));

    await page.goto(`/admin/leads?city=${encodeURIComponent(city)}`);
    await expect(
      page.getByRole("table", { name: "Leads" }).getByRole("row").filter({ hasText: ref }),
    ).toBeVisible();
    const [download] = await Promise.all([
      page.waitForEvent("download"),
      page.getByRole("button", { name: "Export CSV" }).click(),
    ]);
    expect(download.suggestedFilename()).toMatch(/\.csv$/);
    const stream = await download.createReadStream();
    const chunks: Buffer[] = [];
    for await (const chunk of stream) chunks.push(Buffer.from(chunk));
    const csv = Buffer.concat(chunks).toString("utf8").replace(/^﻿/, "");
    const lines = csv.trim().split(/\r?\n/);
    expect(lines[0]).toContain("reference");
    expect(lines).toHaveLength(2); // header + the one filtered lead
    expect(lines[1]).toContain(ref);
    expect(lines[1]).toContain(city);
    expect(lines[1]).toContain(lead.email);
    expect(csv).not.toContain(`Elders ${tag}`);
  });
});

test.describe("admin lead detail", () => {
  test("shows stored data, changes the status with a note (history entry) and adds an internal note", async ({
    page,
    api,
  }) => {
    const lead = makeLead({
      rented: true,
      tenantCount: 2,
      monthlyRent: 1800,
      description: "Bright flat near the park.",
    });
    const ref = await api.createLead(lead);
    const row = await api.findLead(ref);

    await page.goto(`/admin/leads/${row._id}`);
    await expect(page.getByRole("heading", { name: ref })).toBeVisible();
    await expect(page.getByText(lead.email).first()).toBeVisible();
    await expect(
      page.getByText(`${lead.street} ${lead.houseNumber}, ${lead.postalCode} ${lead.city}`),
    ).toBeVisible();
    await expect(page.getByText("Bright flat near the park.")).toBeVisible();

    // status change with a note
    await page
      .getByRole("group", { name: "Set status" })
      .getByRole("button", { name: "Contacted" })
      .click();
    const dialog = page.getByRole("dialog", { name: "Change status" });
    await expect(dialog).toBeVisible();
    await dialog.getByLabel("Note (optional)").fill("Called the owner, call back Monday.");
    await dialog.getByRole("button", { name: "Confirm" }).click();
    await expect(page.getByText('Status changed to "Contacted".')).toBeVisible();
    await expect(dialog).toBeHidden();
    await expect(
      page.getByRole("group", { name: "Set status" }).getByRole("button", { name: "Contacted" }),
    ).toBeDisabled();

    const history = page.getByRole("region", { name: "Status history" });
    await expect(history).toContainText("Contacted");
    await expect(history).toContainText("Called the owner, call back Monday.");

    // internal note
    await page.getByLabel("New internal note").fill(`Follow up ${ref}`);
    await page.getByLabel("Flag as follow-up").check();
    await page.getByRole("button", { name: "Add note" }).click();
    await expect(page.getByText("Note added.")).toBeVisible();
    const notes = page.getByRole("region", { name: "Internal notes" });
    await expect(notes).toContainText(`Follow up ${ref}`);
    await expect(notes).toContainText("Follow-up");
    await expect(page.getByLabel("New internal note")).toHaveValue("");

    // persisted
    const { lead: stored, activities } = await api.getLead(row._id);
    expect(stored.status).toBe("contacted");
    expect(
      stored.notes.map((n: { text: string; isFollowUp: boolean }) => [n.text, n.isFollowUp]),
    ).toContainEqual([`Follow up ${ref}`, true]);
    const change = activities.find(
      (a) => a.action === "status_changed" && a.newStatus === "contacted",
    );
    expect(change, "status history entry").toBeTruthy();
    expect(change!.previousStatus).toBe("new");

    // status filter in the list now shows the lead under "Contacted"
    await page.goto(`/admin/leads?status=contacted&search=${ref}`);
    await expect(
      page.getByRole("table", { name: "Leads" }).getByRole("row").filter({ hasText: ref }),
    ).toBeVisible();
  });

  test("cancelling the status dialog changes nothing; an empty note is rejected client-side", async ({
    page,
    api,
  }) => {
    const ref = await api.createLead(makeLead());
    const row = await api.findLead(ref);
    await page.goto(`/admin/leads/${row._id}`);
    await page
      .getByRole("group", { name: "Set status" })
      .getByRole("button", { name: "Qualified" })
      .click();
    await page
      .getByRole("dialog", { name: "Change status" })
      .getByRole("button", { name: "Cancel" })
      .click();
    await expect(page.getByRole("dialog")).toBeHidden();
    expect((await api.getLead(row._id)).lead.status).toBe("new");
    await expect(page.getByRole("button", { name: "Add note" })).toBeDisabled();
  });

  test("unknown lead id shows a not-found state, not a crash", async ({ page }) => {
    await page.goto("/admin/leads/000000000000000000000000");
    await expect(page.getByText(/not found|could not load/i).first()).toBeVisible();
  });
});
