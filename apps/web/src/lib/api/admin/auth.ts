import type { AuthSessionDto, ChangePasswordInput, LoginInput } from "@huurbaken/shared";
import { API_PATHS } from "@huurbaken/shared";
import { setCsrfToken } from "../client";
import { admin } from "./core";

export async function login(input: LoginInput): Promise<AuthSessionDto> {
  const { data } = await admin<AuthSessionDto>(API_PATHS.login, {
    method: "POST",
    body: input,
    skip401: true,
  });
  setCsrfToken(data.csrfToken);
  return data;
}

export async function logout(): Promise<void> {
  try {
    await admin<unknown>(API_PATHS.logout, { method: "POST", skip401: true });
  } finally {
    setCsrfToken(null);
  }
}

export async function me(signal?: AbortSignal): Promise<AuthSessionDto> {
  const { data } = await admin<AuthSessionDto>(API_PATHS.me, { signal });
  setCsrfToken(data.csrfToken);
  return data;
}

export async function changePassword(input: ChangePasswordInput): Promise<void> {
  const { data } = await admin<{ csrfToken?: string } | null>(API_PATHS.changePassword, {
    method: "POST",
    body: input,
  });
  if (data && typeof data === "object" && typeof data.csrfToken === "string")
    setCsrfToken(data.csrfToken);
}
