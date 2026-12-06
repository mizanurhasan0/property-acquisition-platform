"use client";
import {
  Bar,
  BarChart,
  Cell,
  LabelList,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { CountBucket } from "@huurbaken/shared";
import { EmptyState } from "../empty-state";
import { usePrefersReducedMotion } from "../hooks";
import { AXIS, BRAND, ChartTooltip, SrTable, type Datum } from "./chart-parts";

export function DistributionChart({
  buckets,
  labelFor,
  caption,
  limit,
  dimension,
}: {
  buckets: CountBucket[];
  labelFor: (k: string) => string;
  caption: string;
  limit?: number;
  dimension: string;
}) {
  const reduced = usePrefersReducedMotion();
  const sorted = [...buckets].sort((a, b) => b.count - a.count);
  const rows: Datum[] = (limit ? sorted.slice(0, limit) : sorted).map((b) => ({
    name: labelFor(b.key),
    value: b.count,
  }));
  if (rows.length === 0 || rows.every((r) => r.value === 0))
    return (
      <EmptyState title="No data yet" description="This chart fills in as leads are submitted." />
    );
  const height = Math.max(120, rows.length * 38 + 16);
  return (
    <figure className="m-0">
      <div
        role="img"
        aria-label={`${caption}. Values are listed in the table below.`}
        className="w-full min-w-0"
        style={{ height }}
      >
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={rows}
            layout="vertical"
            margin={{ top: 0, right: 32, bottom: 0, left: 0 }}
            barCategoryGap={8}
          >
            <XAxis type="number" hide allowDecimals={false} />
            <YAxis
              type="category"
              dataKey="name"
              width={104}
              tick={AXIS}
              tickLine={false}
              axisLine={false}
              interval={0}
            />
            <Tooltip content={<ChartTooltip />} cursor={{ fill: "#efdcc6", opacity: 0.6 }} />
            <Bar
              dataKey="value"
              radius={[0, 6, 6, 0]}
              isAnimationActive={!reduced}
              animationDuration={700}
              fill={BRAND}
            >
              {rows.map((r) => (
                <Cell key={r.name} fill={BRAND} />
              ))}
              <LabelList
                dataKey="value"
                position="right"
                style={{ fontSize: 12, fill: "#3a2418" }}
              />
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
      <SrTable caption={caption} rows={rows} nameHeader={dimension} />
    </figure>
  );
}
