"use client";
import {
  Bar,
  BarChart,
  CartesianGrid,
  LabelList,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { AnalyticsLeadsDto } from "@huurbaken/shared";
import { EmptyState } from "../empty-state";
import { usePrefersReducedMotion } from "../hooks";
import { AXIS, BRAND, ChartTooltip, GRID, SrTable, type Datum } from "./chart-parts";

function formatMonth(m: string): string {
  const d = /^\d{4}-\d{2}$/.test(m) ? new Date(`${m}-01T00:00:00Z`) : new Date(m);
  return Number.isNaN(d.getTime())
    ? m
    : new Intl.DateTimeFormat("en-GB", { month: "short", year: "2-digit", timeZone: "UTC" }).format(
        d,
      );
}

export function MonthlyChart({ data }: { data: AnalyticsLeadsDto["monthly"] }) {
  const reduced = usePrefersReducedMotion();
  const rows: Datum[] = data.map((d) => ({ name: formatMonth(d.month), value: d.count }));
  if (rows.length === 0 || rows.every((r) => r.value === 0))
    return (
      <EmptyState
        title="No leads in this period"
        description="Monthly submissions will appear here once leads arrive."
      />
    );
  return (
    <figure className="m-0">
      <div
        role="img"
        aria-label={`Bar chart of leads per month, ${rows.length} months. Values are listed in the table below.`}
        className="h-64 w-full min-w-0 sm:h-72"
      >
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={rows} margin={{ top: 16, right: 8, bottom: 0, left: -12 }}>
            <CartesianGrid vertical={false} stroke={GRID} strokeDasharray="2 4" />
            <XAxis
              dataKey="name"
              tick={AXIS}
              tickLine={false}
              axisLine={{ stroke: GRID }}
              interval="preserveStartEnd"
            />
            <YAxis allowDecimals={false} tick={AXIS} tickLine={false} axisLine={false} width={44} />
            <Tooltip content={<ChartTooltip />} cursor={{ fill: "#efdcc6", opacity: 0.6 }} />
            <Bar
              dataKey="value"
              fill={BRAND}
              radius={[6, 6, 0, 0]}
              maxBarSize={44}
              isAnimationActive={!reduced}
              animationDuration={700}
              animationEasing="ease-out"
            >
              <LabelList dataKey="value" position="top" style={{ fontSize: 11, fill: "#6e4f3d" }} />
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
      <SrTable caption="Leads per month" rows={rows} nameHeader="Month" />
    </figure>
  );
}
