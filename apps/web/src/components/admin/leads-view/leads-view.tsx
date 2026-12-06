"use client";
import { useRouter } from "next/navigation";
import type { LeadListItemDto } from "@huurbaken/shared";
import { Button } from "@/components/ui/button";
import { DataTable } from "../data-table";
import { EmptyState } from "../empty-state";
import { ErrorState } from "../error-state";
import { Panel } from "../panel";
import { useSession } from "../session";
import { LeadMobileCard, leadColumns } from "./lead-row";
import { LeadsFilters } from "./leads-filters";
import { LeadsPagination } from "./leads-pagination";
import { savePrefs } from "./leads-prefs";
import { useLeadsExport } from "./use-leads-export";
import { useLeadsList } from "./use-leads-list";
import { useLeadsParams } from "./use-leads-params";
import { useTextFilters } from "./use-text-filters";

export function LeadsView() {
  const router = useRouter();
  const { admin } = useSession();
  const { sp, setParams, prefsReady } = useLeadsParams();
  const filters = useTextFilters(sp, setParams);
  const { state, reload, data, meta, limit, sortBy, sortDir, loading } = useLeadsList(
    sp,
    setParams,
    prefsReady,
  );
  const { exporting, onExport } = useLeadsExport(sp);

  const onSort = (key: string) => {
    const dir =
      sortBy === key ? (sortDir === "asc" ? "desc" : "asc") : key === "createdAt" ? "desc" : "asc";
    savePrefs({ sortBy: key, sortDir: dir });
    setParams({ sortBy: key, sortDir: dir });
  };

  return (
    <div className="space-y-4 print:hidden">
      <LeadsFilters
        search={filters.search}
        onSearchChange={filters.setSearch}
        city={filters.city}
        onCityChange={filters.setCity}
        raw={(k) => sp.get(k) ?? ""}
        setParams={setParams}
        hasFilters={filters.hasFilters}
        onClear={filters.clearFilters}
        canExport={admin.role === "admin"}
        exporting={exporting}
        onExport={onExport}
      />

      <Panel bodyClassName="p-0 sm:p-0" className="overflow-hidden">
        <div aria-live="polite" aria-busy={loading}>
          {state.status === "error" && !data ? (
            <ErrorState message={state.error} onRetry={reload} title="Could not load leads" />
          ) : data && data.items.length === 0 && meta && meta.total === 0 ? (
            <EmptyState
              title={filters.hasFilters ? "No leads match your filters" : "No leads yet"}
              description={
                filters.hasFilters
                  ? "Try widening the search or clearing a filter."
                  : "Submissions from the website will appear here."
              }
              action={
                filters.hasFilters ? (
                  <Button variant="secondary" size="sm" onClick={filters.clearFilters}>
                    Clear filters
                  </Button>
                ) : undefined
              }
            />
          ) : (
            <DataTable
              caption="Leads"
              columns={leadColumns}
              rows={data?.items ?? []}
              rowKey={(l) => l._id}
              loading={loading || !prefsReady}
              sticky
              sortBy={sortBy}
              sortDir={sortDir}
              onSort={onSort}
              onRowClick={(l: LeadListItemDto) => router.push(`/admin/leads/${l._id}`)}
              mobileCard={(l) => <LeadMobileCard lead={l} />}
            />
          )}
          {state.status === "error" && data && (
            <div
              role="alert"
              className="flex items-center justify-between gap-3 border-t border-line px-4 py-2 text-sm text-danger"
            >
              <span>{state.error}</span>
              <Button variant="ghost" size="sm" onClick={reload}>
                Retry
              </Button>
            </div>
          )}
        </div>
        {meta && meta.total > 0 && (
          <LeadsPagination meta={meta} limit={limit} setParams={setParams} />
        )}
      </Panel>
    </div>
  );
}
