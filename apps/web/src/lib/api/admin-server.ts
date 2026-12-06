import { cookies } from "next/headers";
import type { ApiResponse, AuthSessionDto } from "@huurbaken/shared";
import { API_PATHS, SESSION_COOKIE } from "@huurbaken/shared";

const API_INTERNAL_URL = process.env.API_INTERNAL_URL ?? "http://localhost:4000";

/** Server-side session check: forwards the session cookie to the API. Returns null when not authenticated. */
export async function getServerSession(): Promise<AuthSessionDto | null> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return null;
  try {
    const res = await fetch(`${API_INTERNAL_URL}/api/v1${API_PATHS.me}`, {
      headers: { cookie: `${SESSION_COOKIE}=${token}`, Accept: "application/json" },
      cache: "no-store",
    });
    if (!res.ok) return null;
    const json = (await res.json()) as ApiResponse<AuthSessionDto>;
    return json.success ? json.data : null;
  } catch {
    return null;
  }
}

/** True when a session cookie is present (it may still be expired or revoked). */
export async function hasSessionCookie(): Promise<boolean> {
  return Boolean((await cookies()).get(SESSION_COOKIE)?.value);
}
