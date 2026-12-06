"use client";
import * as React from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { CONTACT_MESSAGE_STATUSES, type ContactMessageStatus } from "@huurbaken/shared";
import { listContact } from "@/lib/api/admin";
import { useAsync } from "../use-async";

export const LIMITS = [10, 20, 50];

/** URL-backed message list (status filter, page, rows per page); keeps the page within range. */
export function useMessagesList() {
  const router = useRouter();
  const pathname = usePathname();
  const sp = useSearchParams();

  const statusParam = sp.get("status");
  const status = (CONTACT_MESSAGE_STATUSES as readonly string[]).includes(statusParam ?? "")
    ? (statusParam as ContactMessageStatus)
    : undefined;
  const page = Math.max(1, Number(sp.get("page")) || 1);
  const limitRaw = Number(sp.get("limit"));
  const limit = LIMITS.includes(limitRaw) ? limitRaw : 20;

  const setParams = (patch: Record<string, string | undefined>) => {
    const next = new URLSearchParams(window.location.search);
    for (const [k, v] of Object.entries(patch)) {
      if (v) next.set(k, v);
      else next.delete(k);
    }
    if (!("page" in patch)) next.delete("page");
    const qs = next.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  };

  const { state, reload } = useAsync(
    (s) => listContact({ page, limit, status }, s),
    [page, limit, status],
  );
  const meta = state.data?.meta;

  React.useEffect(() => {
    if (state.status === "success" && meta && meta.totalPages > 0 && page > meta.totalPages)
      setParams({ page: meta.totalPages > 1 ? String(meta.totalPages) : undefined });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only react to a changed result/page
  }, [state.status, meta?.totalPages, page]);

  return { status, limit, setParams, state, reload, meta };
}
