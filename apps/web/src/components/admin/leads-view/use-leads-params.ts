"use client";
import * as React from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { savedPrefsPatch } from "./leads-prefs";

export type ParamsPatch = Record<string, string | undefined>;

/** The URL as it is right now (not a stale render snapshot). */
export const liveParams = () => new URLSearchParams(window.location.search);

/**
 * URL-backed list state. `setParams` patches the *current* URL, so concurrent debounced inputs never
 * clobber each other. Saved defaults (rows per page, sort order) are restored once on mount.
 */
export function useLeadsParams() {
  const router = useRouter();
  const pathname = usePathname();
  const sp = useSearchParams();

  const setParams = React.useCallback(
    (patch: ParamsPatch, resetPage = true) => {
      const next = liveParams();
      for (const [k, v] of Object.entries(patch)) {
        if (v) next.set(k, v);
        else next.delete(k);
      }
      if (resetPage && !("page" in patch)) next.delete("page");
      const qs = next.toString();
      router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
    },
    [router, pathname],
  );

  const [prefsReady, setPrefsReady] = React.useState(false);
  React.useEffect(() => {
    const patch = savedPrefsPatch(liveParams());
    if (Object.keys(patch).length) setParams(patch, false);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- localStorage is only readable after hydration
    setPrefsReady(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- restore saved prefs once, on mount
  }, []);

  return { sp, setParams, prefsReady };
}
