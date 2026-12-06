export const LIMITS = [10, 20, 50, 100];
const DEFAULT_LIMIT = 20;
const PREFS_KEY = "hb_leads_prefs";

interface Prefs {
  limit?: number;
  sortBy?: string;
  sortDir?: string;
}

/** Saved defaults (rows per page, sort order) that should be applied because the URL does not specify them. */
export function savedPrefsPatch(current: URLSearchParams): Record<string, string> {
  const patch: Record<string, string> = {};
  try {
    const p = JSON.parse(window.localStorage.getItem(PREFS_KEY) ?? "null") as Prefs | null;
    if (!p) return patch;
    if (!current.get("limit") && p.limit && LIMITS.includes(p.limit) && p.limit !== DEFAULT_LIMIT)
      patch.limit = String(p.limit);
    if (
      !current.get("sortBy") &&
      p.sortBy &&
      (p.sortBy !== "createdAt" || (p.sortDir && p.sortDir !== "desc"))
    ) {
      patch.sortBy = p.sortBy;
      if (p.sortDir) patch.sortDir = p.sortDir;
    }
  } catch {
    /* unreadable prefs are ignored */
  }
  return patch;
}

export function savePrefs(p: Prefs) {
  try {
    window.localStorage.setItem(
      PREFS_KEY,
      JSON.stringify({ ...JSON.parse(window.localStorage.getItem(PREFS_KEY) ?? "{}"), ...p }),
    );
  } catch {
    /* storage unavailable: prefs are best-effort */
  }
}
