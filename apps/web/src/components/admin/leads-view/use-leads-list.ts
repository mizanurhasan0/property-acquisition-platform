"use client";
import * as React from "react";
import type { ReadonlyURLSearchParams } from "next/navigation";
import { leadsQueryFromParams, listLeads } from "@/lib/api/admin";
import { useAsync } from "../use-async";
import { saveLeadNav } from "../lead-nav";
import type { ParamsPatch } from "./use-leads-params";

/** Loads the leads matching the URL, keeps the page in range and remembers the list for prev/next on the detail page. */
export function useLeadsList(
  sp: ReadonlyURLSearchParams,
  setParams: (patch: ParamsPatch, resetPage?: boolean) => void,
  enabled: boolean,
) {
  const q = React.useMemo(() => leadsQueryFromParams(new URLSearchParams(sp.toString())), [sp]);
  const page = Number(q.page);
  const queryKey = JSON.stringify(q);
  const { state, reload } = useAsync((signal) => listLeads(q, signal), [queryKey], enabled);
  const meta = state.data?.meta;

  // If the requested page no longer exists (filters changed, rows deleted), jump to the last one.
  React.useEffect(() => {
    if (state.status === "success" && meta && meta.totalPages > 0 && page > meta.totalPages)
      setParams({ page: meta.totalPages > 1 ? String(meta.totalPages) : undefined }, false);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only react to a changed result/page
  }, [state.status, meta?.totalPages, page]);

  React.useEffect(() => {
    if (state.status === "success" && state.data) {
      const m = state.data.meta;
      saveLeadNav({
        qs: sp.toString(),
        page: m.page,
        limit: m.limit,
        total: m.total,
        totalPages: m.totalPages,
        ids: state.data.items.map((l) => l._id),
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- save once per loaded result
  }, [state.status, state.data]);

  return {
    state,
    reload,
    data: state.data,
    meta,
    page,
    limit: Number(q.limit),
    sortBy: String(q.sortBy),
    sortDir: q.sortDir as "asc" | "desc",
    loading: state.status === "loading",
  };
}
