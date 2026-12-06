import { PROPERTY_TYPES, type PropertyType } from "@huurbaken/shared";

export interface DeepLink {
  type?: PropertyType;
  postalCode?: string;
}

/** Anything with a URLSearchParams-like `get` (also next/navigation's ReadonlyURLSearchParams). */
type ParamsLike = { get(name: string): string | null };

const POSTAL_CODE = /^\d{5}$/;

/**
 * Reads the quick-start deep link `/sell-property?type=<apartment|house|multi_family|other>&postalCode=<5 digits>`.
 * Invalid or unknown values are ignored, never thrown on.
 */
export function parseDeepLink(input: ParamsLike | string | null | undefined): DeepLink {
  if (!input) return {};
  const params: ParamsLike =
    typeof input === "string" ? new URLSearchParams(input.replace(/^\?/, "")) : input;
  const out: DeepLink = {};
  const type = params.get("type")?.trim().toLowerCase();
  if (type && (PROPERTY_TYPES as readonly string[]).includes(type)) out.type = type as PropertyType;
  const postalCode = params.get("postalCode")?.trim();
  if (postalCode && POSTAL_CODE.test(postalCode)) out.postalCode = postalCode;
  return out;
}

/** A valid property type skips step 1; otherwise the form starts at step 1 (postal code alone is only prefilled). */
export const deepLinkStartStep = (link: DeepLink): number => (link.type ? 2 : 1);

export const hasDeepLink = (link: DeepLink): boolean => !!(link.type || link.postalCode);
