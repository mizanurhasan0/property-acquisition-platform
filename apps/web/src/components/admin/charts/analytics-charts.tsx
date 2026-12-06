"use client";
import * as React from "react";
import type { AnalyticsLeadsDto } from "@huurbaken/shared";
import { analyticsLeads } from "@/lib/api/admin";
import { Panel } from "../panel";
import { Skeleton } from "../ui/skeleton";
import { ErrorState } from "../error-state";
import { formatNumber, formatPercent, propertyTypeLabel, sourceLabel } from "../labels";
import { useAsync } from "../use-async";
import { StatCard } from "../stat-card";
import { DistributionChart } from "./distribution-chart";
import { MonthlyChart } from "./monthly-chart";
import { PipelineBar } from "./pipeline-bar";
import { RangeSelector, useRange } from "./range";

function ChartSkeleton({ h = "h-64" }: { h?: string }) {
  return (
    <div role="status" aria-label="Loading chart">
      <Skeleton className={`${h} w-full`} />
    </div>
  );
}

type Props = { variant: "overview" | "full" };

/** Charts section: `overview` = monthly + pipeline; `full` = everything. The range is sent to the API (`months`). */
export function AnalyticsCharts({ variant }: Props) {
  const [range, setRange] = useRange();
  const { state, reload } = useAsync((signal) => analyticsLeads(range, signal), [range]);
  const data = state.data;
  const body = (render: (d: AnalyticsLeadsDto) => React.ReactNode, h?: string) => {
    if (state.status === "error" && !data)
      return <ErrorState message={state.error} onRetry={reload} />;
    if (!data) return <ChartSkeleton h={h} />;
    return render(data);
  };
  const full = variant === "full";
  return (
    <div
      className="grid min-w-0 gap-4 sm:gap-6 lg:grid-cols-2"
      aria-busy={state.status === "loading"}
    >
      <Panel
        id="monthly"
        title="Leads per month"
        description={`New submissions, last ${range} months`}
        className="lg:col-span-2"
        actions={<RangeSelector value={range} onChange={setRange} />}
      >
        {body(
          (d) => (
            <MonthlyChart data={d.monthly} />
          ),
          "h-72",
        )}
      </Panel>
      <Panel
        id="pipeline"
        title="Pipeline"
        description="Where leads currently stand"
        className="lg:col-span-2"
      >
        {body(
          (d) => (
            <PipelineBar buckets={d.byStatus} />
          ),
          "h-24",
        )}
      </Panel>
      {full && (
        <>
          <Panel id="ptype" title="Property type" description="Share of submissions by type">
            {body((d) => (
              <DistributionChart
                buckets={d.byPropertyType}
                caption="Leads by property type"
                dimension="Property type"
                labelFor={propertyTypeLabel}
              />
            ))}
          </Panel>
          <Panel id="city" title="Top cities" description="Ten cities with the most leads">
            {body((d) => (
              <DistributionChart
                buckets={d.byCity}
                limit={10}
                caption="Leads by city, top 10"
                dimension="City"
                labelFor={(k) => k}
              />
            ))}
          </Panel>
          <Panel id="source" title="Lead source" description="Where submissions come from">
            {body((d) => (
              <DistributionChart
                buckets={d.bySource}
                caption="Leads by source"
                dimension="Source"
                labelFor={sourceLabel}
              />
            ))}
          </Panel>
          <Panel id="conv" title="Conversion" description="Converted leads as a share of all leads">
            {body(
              (d) => (
                <dl className="grid gap-4 sm:grid-cols-2">
                  <StatCard
                    label="Conversion rate"
                    value={formatPercent(d.conversionRate)}
                    accent
                  />
                  <StatCard label="Total leads" count={d.totalLeads} format={formatNumber} />
                </dl>
              ),
              "h-28",
            )}
          </Panel>
        </>
      )}
    </div>
  );
}
