import { request, expect, type APIRequestContext } from "@playwright/test";
import { ADMIN_EMAIL, ADMIN_PASSWORD, API_URL } from "./env";
import { toApiPayload, type LeadInput } from "./data";

const CSRF_HEADER = "x-csrf-token";

export interface LeadListRow {
  _id: string;
  leadNumber: string;
  status: string;
  city: string;
  ownerName: string;
  ownerEmail: string;
}

/** The parts of the lead DTO the tests assert on. */
export interface StoredLead {
  status: string;
  property: Record<string, unknown>;
  rental: Record<string, unknown> & { isRented: boolean };
  owner: Record<string, unknown>;
  consents: Record<string, unknown>;
  message?: string;
  notes: { text: string; isFollowUp: boolean }[];
}
export interface StoredActivity {
  action: string;
  newStatus?: string;
  previousStatus?: string;
}

/**
 * Thin client for the e2e API (sandbox on its own port). Public calls need no session; admin calls log in lazily
 * with the per-run credentials from env. Used for fast, deterministic test data and for verifying what the UI stored.
 */
export class Api {
  private csrf = "";
  private constructor(
    readonly ctx: APIRequestContext,
    private readonly email: string,
    private readonly password: string,
  ) {}

  static async create(email = ADMIN_EMAIL, password = ADMIN_PASSWORD): Promise<Api> {
    const ctx = await request.newContext();
    return new Api(ctx, email, password);
  }

  async dispose(): Promise<void> {
    await this.ctx.dispose();
  }

  async login(): Promise<{
    csrfToken: string;
    storageState: Awaited<ReturnType<APIRequestContext["storageState"]>>;
  }> {
    const res = await this.ctx.post(`${API_URL}/auth/login`, {
      data: { email: this.email, password: this.password },
    });
    expect(res.status(), "admin API login").toBe(200);
    this.csrf = (await res.json()).data.csrfToken as string;
    return { csrfToken: this.csrf, storageState: await this.ctx.storageState() };
  }

  private async ensureLogin(): Promise<void> {
    if (!this.csrf) await this.login();
  }

  /** Creates a lead through the public endpoint (what the website form does) and returns its reference. */
  async createLead(lead: LeadInput): Promise<string> {
    const res = await this.ctx.post(`${API_URL}/leads`, {
      data: toApiPayload(lead),
      headers: { "Idempotency-Key": crypto.randomUUID() },
    });
    expect(res.status(), await res.text()).toBe(201);
    return (await res.json()).data.leadNumber as string;
  }

  async listLeads(
    query: Record<string, string | number> = {},
  ): Promise<{ items: LeadListRow[]; total: number }> {
    await this.ensureLogin();
    const res = await this.ctx.get(`${API_URL}/leads`, { params: { limit: 100, ...query } });
    expect(res.status()).toBe(200);
    const json = await res.json();
    return { items: json.data as LeadListRow[], total: json.meta.total as number };
  }

  async findLead(leadNumber: string): Promise<LeadListRow> {
    const { items } = await this.listLeads({ search: leadNumber });
    const hit = items.find((l) => l.leadNumber === leadNumber);
    expect(hit, `lead ${leadNumber} exists`).toBeTruthy();
    return hit!;
  }

  /** Full lead document incl. activities. */
  async getLead(id: string): Promise<{ lead: StoredLead; activities: StoredActivity[] }> {
    await this.ensureLogin();
    const res = await this.ctx.get(`${API_URL}/leads/${id}`);
    expect(res.status()).toBe(200);
    return (await res.json()).data;
  }

  async setLeadStatus(id: string, status: string): Promise<void> {
    await this.ensureLogin();
    const res = await this.ctx.patch(`${API_URL}/leads/${id}/status`, {
      data: { status },
      headers: { [CSRF_HEADER]: this.csrf },
    });
    expect(res.status(), await res.text()).toBe(200);
  }

  async overview(): Promise<{
    totalLeads: number;
    newLeads: number;
    underReview: number;
    qualified: number;
    converted: number;
  }> {
    await this.ensureLogin();
    const res = await this.ctx.get(`${API_URL}/analytics/overview`);
    expect(res.status()).toBe(200);
    return (await res.json()).data;
  }

  async listContact(query: Record<string, string | number> = {}): Promise<{
    items: { _id: string; subject: string; status: string; email: string; message: string }[];
    total: number;
  }> {
    await this.ensureLogin();
    const res = await this.ctx.get(`${API_URL}/contact`, { params: { limit: 100, ...query } });
    expect(res.status()).toBe(200);
    const json = await res.json();
    return { items: json.data, total: json.meta.total };
  }

  async sendContact(input: {
    name: string;
    email: string;
    subject: string;
    message: string;
  }): Promise<void> {
    const res = await this.ctx.post(`${API_URL}/contact`, {
      data: { ...input, privacyAccepted: true },
    });
    expect(res.status(), await res.text()).toBe(201);
  }

  async changePassword(currentPassword: string, newPassword: string): Promise<void> {
    await this.ensureLogin();
    const res = await this.ctx.post(`${API_URL}/auth/change-password`, {
      data: { currentPassword, newPassword },
      headers: { [CSRF_HEADER]: this.csrf },
    });
    expect(res.status(), await res.text()).toBe(200);
  }
}

/**
 * Puts a shared-password admin back on the run password if an earlier (failed/retried) attempt left it changed.
 * Keeps the change-password test retry-safe.
 */
export async function restoreAdminPassword(email: string, changedTo: string): Promise<void> {
  const ctx = await request.newContext();
  try {
    const ok = await ctx.post(`${API_URL}/auth/login`, {
      data: { email, password: ADMIN_PASSWORD },
    });
    if (ok.status() === 200) return;
    const api = await Api.create(email, changedTo);
    try {
      await api.changePassword(changedTo, ADMIN_PASSWORD);
    } finally {
      await api.dispose();
    }
  } finally {
    await ctx.dispose();
  }
}
