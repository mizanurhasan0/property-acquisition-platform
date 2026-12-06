import type { NextConfig } from "next";
import path from "node:path";
import createNextIntlPlugin from "next-intl/plugin";

const withNextIntl = createNextIntlPlugin("./src/i18n/request.ts");

const isDev = process.env.NODE_ENV !== "production";

/** Origin of the public API (the browser calls it directly, see NEXT_PUBLIC_API_URL). */
function apiOrigin(): string {
  try {
    return new URL(process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000").origin;
  } catch {
    return "";
  }
}

/**
 * Nonce-free Content-Security-Policy, report-only. Next.js needs inline scripts (RSC payload, the `js` flag and
 * JSON-LD), so `script-src` allows 'unsafe-inline'; everything else is locked to same-origin plus the API.
 * Switch the header name to `Content-Security-Policy` to enforce once reports stay clean.
 */
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https://res.cloudinary.com https://images.unsplash.com",
  "font-src 'self' data:",
  `connect-src 'self' ${apiOrigin()}${isDev ? " ws:" : ""}`.trim(),
  "worker-src 'self' blob:",
  "manifest-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'self'",
].join("; ");

const LONG_CACHE = "public, max-age=2592000, stale-while-revalidate=86400";

const nextConfig: NextConfig = {
  agentRules: false,
  distDir: process.env.NEXT_DIST_DIR || ".next",
  // Dev only: lets two dev servers on 127.0.0.1 / localhost keep separate cookie jars (session cookies ignore ports).
  allowedDevOrigins: ["127.0.0.1"],
  turbopack: {
    root: path.join(__dirname, "../.."),
    rules: { "*.css": { loaders: ["@tailwindcss/turbopack"] } },
  },
  transpilePackages: ["@huurbaken/shared"],
  async rewrites() {
    const target = process.env.API_INTERNAL_URL ?? "http://localhost:4000";
    return [{ source: "/api/v1/:path*", destination: `${target}/api/v1/:path*` }];
  },
  experimental: { inlineCss: true },
  poweredByHeader: false,
  compress: true,
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
          { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
          { key: "Content-Security-Policy-Report-Only", value: csp },
        ],
      },
      // Unversioned public assets: long but revalidatable cache (file names are not content-hashed).
      { source: "/images/:path*", headers: [{ key: "Cache-Control", value: LONG_CACHE }] },
      { source: "/brand/:path*", headers: [{ key: "Cache-Control", value: LONG_CACHE }] },
    ];
  },
  images: {
    formats: ["image/avif", "image/webp"],
    minimumCacheTTL: 2592000,
    remotePatterns: [
      { protocol: "https", hostname: "res.cloudinary.com" },
      { protocol: "https", hostname: "images.unsplash.com" },
    ],
  },
};
export default withNextIntl(nextConfig);
