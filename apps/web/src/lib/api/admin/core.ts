import type { PaginationMeta } from "@huurbaken/shared";
import { CSRF_HEADER } from "@huurbaken/shared";
import { ADMIN_API_BASE, ApiError, apiRequest, getCsrfToken, setCsrfToken } from "../client";

export const LOGIN_PATH = "/admin/login";

export type Query = Record<string, string | number | boolean | undefined | null>;

let redirecting = false;
/** Session is gone: forget the CSRF token and send the user to the login page with a reason. */
export function handleUnauthorized(reason: "expired" | "idle" | "password" = "expired") {
  setCsrfToken(null);
  if (typeof window === "undefined" || redirecting) return;
  if (window.location.pathname.startsWith(LOGIN_PATH)) return;
  redirecting = true;
  // Hard navigation on purpose: drops all client state of the dead session (no router available here).
  // eslint-disable-next-line @next/next/no-location-assign-relative-destination -- full reload, not a client transition
  window.location.assign(`${LOGIN_PATH}?reason=${reason}`);
}

/** Wrapper: always uses the same-origin base and redirects to login on 401 (except for login itself). */
export async function admin<T>(
  path: string,
  opts: {
    method?: string;
    body?: unknown;
    query?: Query;
    signal?: AbortSignal;
    skip401?: boolean;
  } = {},
) {
  const { skip401, ...rest } = opts;
  try {
    return await apiRequest<T>(path, { ...rest, base: ADMIN_API_BASE });
  } catch (e) {
    if (e instanceof ApiError && e.status === 401 && !skip401) handleUnauthorized();
    throw e;
  }
}

/** Raw same-origin fetch with session cookie + CSRF, for responses that are not the JSON envelope (CSV) or may be empty. */
export async function rawAdmin(
  path: string,
  opts: { method?: string; query?: Query; signal?: AbortSignal } = {},
): Promise<Response> {
  const { method = "GET", query, signal } = opts;
  const qs = new URLSearchParams();
  if (query)
    for (const [k, v] of Object.entries(query))
      if (v !== undefined && v !== null && v !== "") qs.set(k, String(v));
  const headers: Record<string, string> = {};
  const t = getCsrfToken();
  if (t && method !== "GET") headers[CSRF_HEADER] = t;
  let res: Response;
  try {
    res = await fetch(`${ADMIN_API_BASE}${path}${qs.size ? `?${qs}` : ""}`, {
      method,
      headers,
      credentials: "include",
      signal,
    });
  } catch (e) {
    if (e instanceof DOMException && e.name === "AbortError") throw e;
    throw new ApiError(0, "NETWORK_ERROR", "Network error");
  }
  if (!res.ok) {
    const json = (await res.json().catch(() => null)) as {
      error?: { code?: string; message?: string; details?: Record<string, string[]> };
    } | null;
    if (res.status === 401) handleUnauthorized();
    throw new ApiError(
      res.status,
      json?.error?.code ?? "UNKNOWN",
      json?.error?.message ?? res.statusText,
      json?.error?.details,
    );
  }
  return res;
}

/** GET a paginated list; falls back to a single-page meta when the API sends none. */
export async function adminList<T>(
  path: string,
  query: Query,
  signal?: AbortSignal,
): Promise<{ items: T[]; meta: PaginationMeta }> {
  const { data, meta } = await admin<T[]>(path, { query, signal });
  return {
    items: data,
    meta: meta ?? { page: 1, limit: data.length, total: data.length, totalPages: 1 },
  };
}
