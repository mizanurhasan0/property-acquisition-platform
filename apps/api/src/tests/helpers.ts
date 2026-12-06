/**
 * Test harness: in-memory MongoDB + the real Express app on an ephemeral port.
 * Environment is pinned BEFORE any app module is imported (apps/api/.env and .env.atlas are never used:
 * dotenv does not override variables that are already set, and MONGODB_URI/JWT_SECRET are set here).
 * node:test runs every test file in its own process, so each file gets an isolated DB + app instance.
 */
import type { AddressInfo } from "node:net";
import type { Server } from "node:http";

export interface TestContext {
  base: string;
  /** Direct access to the models for arranging data. */
  models: {
    Admin: typeof import("../modules/auth/admin.model").AdminModel;
    Lead: typeof import("../modules/leads/lead.model").LeadModel;
    Activity: typeof import("../modules/leads/lead-activity.model").LeadActivityModel;
    Contact: typeof import("../modules/contact/contact-message.model").ContactMessageModel;
  };
  hashPassword: (pw: string) => Promise<string>;
  stop: () => Promise<void>;
}

export const ADMIN_PASSWORD = "correct-horse-battery-1";

export async function startTestApp(extraEnv: Record<string, string> = {}): Promise<TestContext> {
  const { MongoMemoryServer } = await import("mongodb-memory-server");
  const mongod = await MongoMemoryServer.create({ instance: { dbName: "huurbaken_test" } });
  Object.assign(process.env, {
    NODE_ENV: "test",
    MONGODB_URI: mongod.getUri("huurbaken_test"),
    JWT_SECRET: "test-secret-test-secret-test-secret-0123456789",
    CORS_ORIGINS: "http://localhost:3000",
    RATE_LIMIT_ENABLED: "false",
    RESEND_API_KEY: "",
    ADMIN_NOTIFY_EMAIL: "",
    CLOUDINARY_CLOUD_NAME: "",
    CLOUDINARY_API_KEY: "",
    CLOUDINARY_API_SECRET: "",
    SEED_ADMIN_EMAIL: "",
    SEED_ADMIN_PASSWORD: "",
    ...extraEnv,
  });
  const [
    { connectDb, disconnectDb },
    { createApp },
    { AdminModel },
    { LeadModel },
    { LeadActivityModel },
    { ContactMessageModel },
    pw,
  ] = await Promise.all([
    import("../config/db"),
    import("../app"),
    import("../modules/auth/admin.model"),
    import("../modules/leads/lead.model"),
    import("../modules/leads/lead-activity.model"),
    import("../modules/contact/contact-message.model"),
    import("../modules/auth/password"),
  ]);
  await connectDb();
  const server: Server = createApp().listen(0, "127.0.0.1");
  await new Promise<void>((r) => server.once("listening", r));
  const { port } = server.address() as AddressInfo;
  return {
    base: `http://127.0.0.1:${port}/api/v1`,
    models: {
      Admin: AdminModel,
      Lead: LeadModel,
      Activity: LeadActivityModel,
      Contact: ContactMessageModel,
    },
    hashPassword: pw.hashPassword,
    stop: async () => {
      server.closeAllConnections();
      await new Promise<void>((r) => server.close(() => r()));
      await disconnectDb();
      await mongod.stop();
    },
  };
}

export interface Reply<T = any> {
  status: number;
  headers: Headers;
  body: T;
  text: string;
  bytes: Buffer;
}

/** Minimal fetch client with a cookie jar and optional CSRF handling. */
export class Client {
  cookie = "";
  csrf = "";
  constructor(private readonly base: string) {}

  async request<T = any>(
    method: string,
    path: string,
    opts: {
      json?: unknown;
      headers?: Record<string, string>;
      csrf?: boolean | string;
      form?: FormData;
      raw?: string;
    } = {},
  ): Promise<Reply<T>> {
    const headers: Record<string, string> = { ...(opts.headers ?? {}) };
    if (opts.json !== undefined || opts.raw !== undefined)
      headers["content-type"] = "application/json";
    if (this.cookie) headers.cookie = this.cookie;
    if (opts.csrf === true) headers["x-csrf-token"] = this.csrf;
    else if (typeof opts.csrf === "string") headers["x-csrf-token"] = opts.csrf;
    const res = await fetch(this.base + path, {
      method,
      headers,
      body: opts.raw ?? (opts.json !== undefined ? JSON.stringify(opts.json) : opts.form),
    });
    for (const c of res.headers.getSetCookie()) {
      const pair = c.split(";")[0]!;
      const [name, value] = [pair.slice(0, pair.indexOf("=")), pair.slice(pair.indexOf("=") + 1)];
      if (name === "hb_session") this.cookie = value ? `hb_session=${value}` : "";
    }
    const bytes = Buffer.from(await res.arrayBuffer());
    const text = bytes.toString("utf8");
    let body: any = null;
    try {
      body = JSON.parse(text);
    } catch {
      /* non-JSON (csv) */
    }
    return { status: res.status, headers: res.headers, body, text, bytes };
  }
  get = <T = any>(p: string, o = {}) => this.request<T>("GET", p, o);
  post = <T = any>(p: string, json?: unknown, o = {}) => this.request<T>("POST", p, { json, ...o });
  patch = <T = any>(p: string, json?: unknown, o = {}) =>
    this.request<T>("PATCH", p, { json, ...o });
  del = <T = any>(p: string, o = {}) => this.request<T>("DELETE", p, o);

  async login(email: string, password: string): Promise<Reply> {
    const r = await this.post("/auth/login", { email, password });
    if (r.status === 200) this.csrf = r.body.data.csrfToken;
    return r;
  }
}

export async function createAdmin(
  ctx: TestContext,
  email = "admin@test.local",
  role: "admin" | "agent" = "admin",
  password = ADMIN_PASSWORD,
) {
  return ctx.models.Admin.create({
    name: `Test ${role}`,
    email,
    passwordHash: await ctx.hashPassword(password),
    role,
  });
}

export async function loggedIn(
  ctx: TestContext,
  email = "admin@test.local",
  role: "admin" | "agent" = "admin",
): Promise<Client> {
  if (!(await ctx.models.Admin.exists({ email }))) await createAdmin(ctx, email, role);
  const c = new Client(ctx.base);
  const r = await c.login(email, ADMIN_PASSWORD);
  if (r.status !== 200) throw new Error(`login failed: ${r.status}`);
  return c;
}

export const leadPayload = (over: Record<string, any> = {}) => ({
  property: {
    type: "apartment",
    address: { street: "Teststraße", houseNumber: "1", postalCode: "10115", city: "Berlin" },
    livingArea: 80,
    unitCount: 1,
    constructionYear: 1990,
    condition: "good",
  },
  rental: { isRented: false },
  owner: {
    type: "individual",
    firstName: "Erika",
    lastName: "Muster",
    email: "erika@example.com",
    phone: "+49 30 123456",
    preferredContactMethod: "email",
  },
  consents: { privacyAccepted: true },
  locale: "nl",
  ...over,
});

let keyCounter = 0;
export const idemKey = (): string => `test-key-${Date.now()}-${++keyCounter}-abcdefgh`;

export async function createLeadVia(c: Client, over: Record<string, any> = {}): Promise<Reply> {
  return c.post("/leads", leadPayload(over), { headers: { "idempotency-key": idemKey() } });
}
