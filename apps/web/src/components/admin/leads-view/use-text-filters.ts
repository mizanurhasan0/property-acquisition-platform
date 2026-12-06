"use client";
import * as React from "react";
import type { ReadonlyURLSearchParams } from "next/navigation";
import { LEAD_FILTER_KEYS } from "@/lib/api/admin";
import { useDebounced } from "../hooks";
import { liveParams, type ParamsPatch } from "./use-leads-params";

/** Search and city inputs: kept in local state while typing, debounced into the URL, re-synced on back/clear. */
export function useTextFilters(
  sp: ReadonlyURLSearchParams,
  setParams: (patch: ParamsPatch, resetPage?: boolean) => void,
) {
  const urlSearch = sp.get("search") ?? "";
  const urlCity = sp.get("city") ?? "";
  const [search, setSearch] = React.useState(urlSearch);
  const [city, setCity] = React.useState(urlCity);
  const dSearch = useDebounced(search, 350);
  const dCity = useDebounced(city, 350);

  React.useEffect(() => {
    if (dSearch.trim() !== (liveParams().get("search") ?? ""))
      setParams({ search: dSearch.trim() || undefined });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- push only when the debounced value changes
  }, [dSearch]);
  React.useEffect(() => {
    if (dCity.trim() !== (liveParams().get("city") ?? ""))
      setParams({ city: dCity.trim() || undefined });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- push only when the debounced value changes
  }, [dCity]);

  // Keep local inputs in sync when the URL changes externally (back button, clear).
  React.useEffect(() => {
    /* eslint-disable react-hooks/set-state-in-effect -- mirrors external URL changes into the inputs */
    if (search.trim() !== urlSearch) setSearch(urlSearch);
    if (city.trim() !== urlCity) setCity(urlCity);
    /* eslint-enable react-hooks/set-state-in-effect */
    // eslint-disable-next-line react-hooks/exhaustive-deps -- react to URL changes only, not to typing
  }, [urlSearch, urlCity]);

  const hasFilters = LEAD_FILTER_KEYS.some((k) => sp.get(k));
  const clearFilters = () => {
    setSearch("");
    setCity("");
    setParams(Object.fromEntries(LEAD_FILTER_KEYS.map((k) => [k, undefined])));
  };

  return { search, setSearch, city, setCity, hasFilters, clearFilters };
}
