import type { ApiResponse, PaginationMeta } from "@huurbaken/shared";
import { CSRF_HEADER } from "@huurbaken/shared";

export class ApiError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
    public details?: Record<string, string[]>,
  ) {
    super(message);
  }
}

/** Public endpoints (leads, uploads, contact) hit the API origin directly. */
export const PUBLIC_API_BASE = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000/api/v1";
/** Admin endpoints go through the same-origin rewrite (/api/v1 -> API) so the session cookie is first-party. */
export const ADMIN_API_BASE = "/api/v1";

let csrfToken: string | null = null;
export const setCsrfToken = (t: string | null) => {
  csrfToken = t;
  if (typeof window === "undefined") return;
  if (t) sessionStorage.setItem("hb_csrf", t);
  else sessionStorage.removeItem("hb_csrf");
};
export const getCsrfToken = () => {
  if (!csrfToken && typeof window !== "undefined") csrfToken = sessionStorage.getItem("hb_csrf");
  return csrfToken;
};

export interface RequestOptions extends Omit<RequestInit, "body"> {
  base?: string;
  body?: unknown;
  query?: Record<string, string | number | boolean | undefined | null>;
  headers?: Record<string, string>;
}

export async function apiRequest<T>(
  path: string,
  opts: RequestOptions = {},
): Promise<{ data: T; meta?: PaginationMeta }> {
  const { base = PUBLIC_API_BASE, body, query, headers = {}, method = "GET", ...rest } = opts;
  const url = new URL(
    base + path,
    typeof window === "undefined" ? "http://localhost" : window.location.origin,
  );
  if (query)
    for (const [k, v] of Object.entries(query))
      if (v !== undefined && v !== null && v !== "") url.searchParams.set(k, String(v));
  const isForm = typeof FormData !== "undefined" && body instanceof FormData;
  const h: Record<string, string> = { Accept: "application/json", ...headers };
  if (body !== undefined && !isForm) h["Content-Type"] = "application/json";
  if (method !== "GET" && base === ADMIN_API_BASE) {
    const t = getCsrfToken();
    if (t) h[CSRF_HEADER] = t;
  }
  let res: Response;
  try {
    res = await fetch(base.startsWith("http") ? url.toString() : url.pathname + url.search, {
      ...rest,
      method,
      headers: h,
      credentials: base === ADMIN_API_BASE ? "include" : "omit",
      body: body === undefined ? undefined : isForm ? (body as FormData) : JSON.stringify(body),
    });
  } catch {
    throw new ApiError(0, "NETWORK_ERROR", "Network error");
  }
  const json = (await res.json().catch(() => null)) as ApiResponse<T> | null;
  if (!res.ok || !json || json.success === false) {
    const e = json && json.success === false ? json.error : undefined;
    throw new ApiError(res.status, e?.code ?? "UNKNOWN", e?.message ?? res.statusText, e?.details);
  }
  return { data: json.data, meta: json.meta };
}
