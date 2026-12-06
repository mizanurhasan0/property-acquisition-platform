import type { PaginationMeta } from "@huurbaken/shared";
import { PageNav, RowsPerPage } from "../pagination";
import { formatNumber } from "../labels";
import { LIMITS, savePrefs } from "./leads-prefs";
import type { ParamsPatch } from "./use-leads-params";

export function LeadsPagination({
  meta,
  limit,
  setParams,
}: {
  meta: PaginationMeta;
  limit: number;
  setParams: (patch: ParamsPatch, resetPage?: boolean) => void;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line px-4 py-3 text-sm">
      <p className="text-muted">
        {formatNumber((meta.page - 1) * meta.limit + 1)}–
        {formatNumber(Math.min(meta.page * meta.limit, meta.total))} of {formatNumber(meta.total)}
      </p>
      <div className="flex flex-wrap items-center gap-3">
        <RowsPerPage
          value={limit}
          options={LIMITS}
          onChange={(next) => {
            savePrefs({ limit: Number(next) });
            setParams({ limit: next === "20" ? undefined : next });
          }}
        />
        <PageNav
          meta={meta}
          onPage={(page) => setParams({ page: page > 1 ? String(page) : undefined }, false)}
        />
      </div>
    </div>
  );
}
