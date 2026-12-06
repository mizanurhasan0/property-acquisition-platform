"use client";
import * as React from "react";
import Link from "next/link";
import { ArrowRight, BellRing } from "lucide-react";
import { analyticsOverview, listLeads } from "@/lib/api/admin";
import { StatCard } from "./stat-card";
import { Panel } from "./panel";
import { AnalyticsCharts } from "./charts/analytics-charts";
import { useAsync } from "./use-async";
import { ErrorState } from "./error-state";
import { EmptyState } from "./empty-state";
import { DataTable, type Column } from "./data-table";
import { StatusBadge } from "./status-badge";
import { Skeleton } from "./ui/skeleton";
import { formatDate, formatNumber, formatPercent, propertyTypeLabel, timeAgo } from "./labels";
import type { LeadListItemDto } from "@huurbaken/shared";

function KpiGrid() {
  const { state, reload } = useAsync((s) => analyticsOverview(s), []);
  if (state.status === "error" && !state.data) {
    return (
      <Panel>
        <ErrorState message={state.error} onRetry={reload} title="Could not load key figures" />
      </Panel>
    );
  }
  const d = state.data;
  const loading = !d;
  return (
    <dl aria-busy={loading} className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-5">
      <StatCard
        accent
        label="Total leads"
        loading={loading}
        count={d?.totalLeads}
        format={formatNumber}
        hint={d ? `${formatPercent(d.conversionRate)} converted` : undefined}
      />
      <StatCard label="New" loading={loading} count={d?.newLeads} format={formatNumber} />
      <StatCard
        label="Under review"
        loading={loading}
        count={d?.underReview}
        format={formatNumber}
      />
      <StatCard label="Qualified" loading={loading} count={d?.qualified} format={formatNumber} />
      <StatCard label="Converted" loading={loading} count={d?.converted} format={formatNumber} />
    </dl>
  );
}

const leadLink = (l: LeadListItemDto) => (
  <Link
    href={`/admin/leads/${l._id}`}
    className="whitespace-nowrap font-medium text-brand underline-offset-2 hover:underline"
  >
    {l.leadNumber}
  </Link>
);

const recentColumns: Column<LeadListItemDto>[] = [
  { key: "ref", header: "Lead", cell: leadLink },
  { key: "owner", header: "Owner", cell: (l) => l.ownerName },
  {
    key: "type",
    header: "Property",
    hideOnMobile: true,
    cell: (l) => `${propertyTypeLabel(l.propertyType)}, ${l.city}`,
  },
  { key: "status", header: "Status", cell: (l) => <StatusBadge status={l.status} /> },
  {
    key: "date",
    header: "Received",
    className: "whitespace-nowrap",
    cell: (l) => formatDate(l.createdAt),
  },
];

const card = (l: LeadListItemDto) => (
  <Link href={`/admin/leads/${l._id}`} className="block space-y-1.5 p-4 hover:bg-sand/60">
    <div className="flex items-center justify-between gap-2">
      <span className="font-medium text-brand">{l.leadNumber}</span>
      <StatusBadge status={l.status} />
    </div>
    <p className="text-sm text-ink">{l.ownerName}</p>
    <p className="text-xs text-muted">
      {propertyTypeLabel(l.propertyType)}, {l.city} · {formatDate(l.createdAt)}
    </p>
  </Link>
);

function RecentLeads() {
  const { state, reload } = useAsync(
    (s) => listLeads({ limit: 6, sortBy: "createdAt", sortDir: "desc" }, s),
    [],
  );
  return (
    <Panel
      id="recent"
      title="Latest leads"
      bodyClassName="p-0 sm:p-0"
      className="overflow-hidden"
      actions={
        <Link
          href="/admin/leads"
          className="inline-flex items-center gap-1 text-sm text-brand hover:underline"
        >
          View all <ArrowRight aria-hidden className="size-3.5" />
        </Link>
      }
    >
      {state.status === "error" && !state.data ? (
        <ErrorState message={state.error} onRetry={reload} />
      ) : state.data && state.data.items.length === 0 ? (
        <EmptyState
          title="No leads yet"
          description="Submissions from the website will appear here."
        />
      ) : (
        <DataTable
          caption="Latest leads"
          columns={recentColumns}
          rows={state.data?.items ?? []}
          rowKey={(l) => l._id}
          loading={!state.data}
          skeletonRows={5}
          mobileCard={card}
        />
      )}
    </Panel>
  );
}

/** New leads that have been waiting longest. */
function NeedsAttention() {
  const { state, reload } = useAsync(
    (s) => listLeads({ limit: 5, status: "new", sortBy: "createdAt", sortDir: "asc" }, s),
    [],
  );
  const d = state.data;
  return (
    <Panel
      id="attention"
      title="Needs attention"
      description="New leads, oldest first"
      actions={
        d && d.meta.total > 0 ? (
          <Link
            href="/admin/leads?status=new&sortBy=createdAt&sortDir=asc"
            className="inline-flex items-center gap-1 text-sm text-brand hover:underline"
          >
            All {formatNumber(d.meta.total)} <ArrowRight aria-hidden className="size-3.5" />
          </Link>
        ) : undefined
      }
      bodyClassName="p-0 sm:p-0"
      className="overflow-hidden"
    >
      {state.status === "error" && !d ? (
        <ErrorState message={state.error} onRetry={reload} />
      ) : !d ? (
        <div role="status" aria-label="Loading" className="space-y-3 p-5">
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} className="h-12 w-full" />
          ))}
        </div>
      ) : d.items.length === 0 ? (
        <EmptyState
          icon={<BellRing className="size-5" />}
          title="All caught up"
          description="No new leads are waiting for a first look."
        />
      ) : (
        <ul className="divide-y divide-line">
          {d.items.map((l) => (
            <li key={l._id}>
              <Link
                href={`/admin/leads/${l._id}`}
                className="flex items-center gap-3 px-4 py-3 transition-colors hover:bg-sand/60 sm:px-6"
              >
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-ink">{l.ownerName}</p>
                  <p className="text-xs text-muted">
                    {l.leadNumber} · {propertyTypeLabel(l.propertyType)}, {l.city}
                  </p>
                </div>
                <span className="shrink-0 rounded-full bg-brand-soft px-2.5 py-0.5 text-xs font-medium text-[#7d3419]">
                  {timeAgo(l.createdAt)}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}

export function DashboardOverview() {
  return (
    <div className="space-y-6 sm:space-y-8">
      <KpiGrid />
      <AnalyticsCharts variant="overview" />
      <div className="grid min-w-0 gap-4 sm:gap-6 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <RecentLeads />
        <NeedsAttention />
      </div>
    </div>
  );
}
