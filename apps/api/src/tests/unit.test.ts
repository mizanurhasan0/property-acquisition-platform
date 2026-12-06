import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { hasUnsafeKeys } from "../middleware/sanitize";
import { csvCell } from "../modules/leads/lead-export";
import {
  renderAdminLeadEmail,
  renderOwnerLeadEmail,
} from "../modules/notifications/notification.service";
import { detectMime } from "../modules/uploads/file-signature";
import { ConfigError, parseEnv } from "../config/env";
import { lastMonths } from "../modules/analytics/analytics.service";

const good = {
  NODE_ENV: "production",
  MONGODB_URI: "mongodb+srv://u:p@cluster.example.mongodb.net/huurbaken",
  JWT_SECRET: "aK3$9fQz!xL0pRt7VbN2mWc8YhJd4GsE6uIo1ZqP",
  CORS_ORIGINS: "https://www.huurbaken.example",
  WEB_BASE_URL: "https://www.huurbaken.example",
  COOKIE_SAMESITE: "none",
};
const problems = (env: Record<string, string>): string[] => {
  try {
    parseEnv(env as NodeJS.ProcessEnv);
    return [];
  } catch (e) {
    assert.ok(e instanceof ConfigError);
    return e.problems;
  }
};

describe("env production guards", () => {
  test("a correct production config passes and derives cookie/index flags", () => {
    const e = parseEnv(good as NodeJS.ProcessEnv);
    assert.equal(e.isProd, true);
    assert.equal(e.cookieSecure, true);
    assert.equal(e.autoIndex, false);
    assert.deepEqual(e.corsOrigins, ["https://www.huurbaken.example"]);
  });
  test("rejects weak/placeholder JWT_SECRET, short secret, memory DB, http/localhost CORS, http WEB_BASE_URL", () => {
    assert.ok(
      problems({ ...good, JWT_SECRET: "change-me-to-a-long-random-string-min-32-chars" }).some(
        (p) => /JWT_SECRET/.test(p),
      ),
    );
    assert.ok(problems({ ...good, JWT_SECRET: "a".repeat(40) }).some((p) => /JWT_SECRET/.test(p)));
    assert.ok(problems({ ...good, JWT_SECRET: "short" }).some((p) => /JWT_SECRET/.test(p)));
    assert.ok(problems({ ...good, MONGODB_URI: "memory" }).some((p) => /MONGODB_URI/.test(p)));
    assert.ok(
      problems({ ...good, CORS_ORIGINS: "http://www.huurbaken.example" }).some((p) =>
        /https/.test(p),
      ),
    );
    assert.ok(
      problems({ ...good, CORS_ORIGINS: "https://localhost:3000" }).some((p) =>
        /localhost/.test(p),
      ),
    );
    assert.ok(problems({ ...good, CORS_ORIGINS: "*" }).length > 0);
    assert.ok(
      problems({ ...good, WEB_BASE_URL: "http://www.huurbaken.example" }).some((p) =>
        /WEB_BASE_URL/.test(p),
      ),
    );
    assert.ok(problems({ ...good, RATE_LIMIT_ENABLED: "false" }).some((p) => /RATE_LIMIT/.test(p)));
  });
  test("development allows http localhost and SameSite=None forces Secure", () => {
    const dev = parseEnv({
      ...good,
      NODE_ENV: "development",
      CORS_ORIGINS: "http://localhost:3000",
      COOKIE_SAMESITE: "none",
      MONGODB_URI: "memory",
    } as NodeJS.ProcessEnv);
    assert.equal(dev.cookieSecure, true);
    assert.equal(dev.autoIndex, true);
    assert.equal(
      parseEnv({ ...good, NODE_ENV: "development", COOKIE_SAMESITE: "lax" } as NodeJS.ProcessEnv)
        .cookieSecure,
      false,
    );
  });
});

describe("helpers", () => {
  test("csvCell escaping + injection guard", () => {
    assert.equal(csvCell("plain"), "plain");
    assert.equal(csvCell("a,b"), '"a,b"');
    assert.equal(csvCell('say "hi"'), '"say ""hi"""');
    assert.equal(csvCell("line1\nline2"), '"line1\nline2"');
    for (const c of ["=1+1", "+SUM(1)", "-2+3", "@cmd", "\t=1", " =1"])
      assert.ok(csvCell(c).replace(/^"/, "").startsWith("'"), c);
    assert.equal(csvCell(null), "");
    assert.equal(csvCell(0), "0");
    assert.equal(csvCell(true), "yes");
    assert.equal(csvCell("+49 30 123", { phone: true }), "+49 30 123");
    assert.equal(csvCell("+49 30 123", {}), "'+49 30 123");
    assert.equal(
      csvCell("+1+cmd|' /C calc'!A0", { phone: true }).startsWith("'+1+cmd"),
      true,
      "DDE payload is not exempted as a phone",
    );
  });
  test("hasUnsafeKeys", () => {
    assert.equal(hasUnsafeKeys({ a: { $ne: 1 } }), true);
    assert.equal(hasUnsafeKeys({ "a.b": 1 }), true);
    assert.equal(hasUnsafeKeys([{ ok: { $gt: "" } }]), true);
    assert.equal(hasUnsafeKeys({ a: { b: [1, "x$y"] } }), false);
  });
  test("lastMonths zero-pads and crosses year boundaries", () => {
    assert.deepEqual(lastMonths(3, new Date(Date.UTC(2026, 0, 31))), [
      "2025-11",
      "2025-12",
      "2026-01",
    ]);
    assert.equal(lastMonths(24, new Date(Date.UTC(2026, 11, 6))).length, 24);
  });
  test("detectMime", () => {
    assert.equal(detectMime(Buffer.from([0xff, 0xd8, 0xff, 0xe0])), "image/jpeg");
    assert.equal(detectMime(Buffer.from("RIFF\0\0\0\0WEBPVP8 ")), "image/webp");
    assert.equal(detectMime(Buffer.from("GIF89a")), null);
  });
  test("email templates: escaped, localized, text alternative, no phone/e-mail leakage to owner mail", () => {
    const n = {
      id: "abc",
      leadNumber: "HB-2026-000001",
      propertyType: "house",
      city: "<b>Berlin</b>",
      ownerFirstName: "Eva<script>",
      ownerLastName: "X",
      ownerEmail: "eva@example.com",
      locale: "nl",
    } as const;
    const admin = renderAdminLeadEmail(n);
    assert.ok(!admin.html.includes("<b>Berlin</b>") && admin.html.includes("&lt;b&gt;Berlin"));
    assert.ok(admin.text.includes("HB-2026-000001") && admin.html.includes('lang="en"'));
    const nl = renderOwnerLeadEmail(n);
    assert.ok(nl.html.includes('lang="nl"') && nl.subject.startsWith("Wij hebben"));
    assert.ok(
      !nl.html.includes("<script>") && nl.text.includes("Eva<script>"),
      "html escaped, plain text raw",
    );
    assert.ok(!nl.html.includes("eva@example.com") && !nl.text.includes("eva@example.com"));
    const en = renderOwnerLeadEmail({ ...n, locale: "en" });
    assert.ok(en.html.includes('lang="en"') && en.subject.startsWith("We received"));
  });
});
