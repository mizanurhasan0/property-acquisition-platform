import crypto from "node:crypto";
import type { CookieOptions } from "express";
import jwt from "jsonwebtoken";
import { env } from "../../config/env";

export interface SessionClaims {
  sub: string;
  sv: number;
}

export const signSession = (adminId: string, sessionVersion: number): string =>
  jwt.sign({ sub: adminId, sv: sessionVersion }, env.JWT_SECRET, {
    algorithm: "HS256",
    expiresIn: Math.round(env.SESSION_TTL_HOURS * 3600),
    issuer: "huurbaken-api",
  });

export function verifySession(token: string): SessionClaims | null {
  try {
    const p = jwt.verify(token, env.JWT_SECRET, { algorithms: ["HS256"], issuer: "huurbaken-api" });
    if (typeof p === "object" && typeof p.sub === "string" && typeof p.sv === "number")
      return { sub: p.sub, sv: p.sv };
    return null;
  } catch {
    return null;
  }
}

/** CSRF token bound to the session: HMAC(JWT_SECRET, "csrf:<adminId>:<sessionVersion>"). */
export const csrfTokenFor = (adminId: string, sessionVersion: number): string =>
  crypto
    .createHmac("sha256", env.JWT_SECRET)
    .update(`csrf:${adminId}:${sessionVersion}`)
    .digest("hex");

export function safeEqual(a: string, b: string): boolean {
  const ba = Buffer.from(a);
  const bb = Buffer.from(b);
  if (ba.length !== bb.length) return false;
  return crypto.timingSafeEqual(ba, bb);
}

export const sessionCookieOptions = (): CookieOptions => ({
  httpOnly: true,
  secure: env.cookieSecure,
  sameSite: env.COOKIE_SAMESITE,
  path: "/",
  ...(env.COOKIE_DOMAIN ? { domain: env.COOKIE_DOMAIN } : {}),
});
