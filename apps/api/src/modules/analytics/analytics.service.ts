import {
  LEAD_SOURCES,
  LEAD_STATUSES,
  PROPERTY_TYPES,
  type AnalyticsLeadsDto,
  type AnalyticsOverviewDto,
  type CountBucket,
} from "@huurbaken/shared";
import { LeadModel } from "../leads/lead.model";

const rate = (converted: number, total: number): number =>
  total === 0 ? 0 : Math.round((converted / total) * 1000) / 10;

interface Bucket {
  _id: string | null;
  count: number;
}
const toBuckets = (rows: Bucket[], keys?: readonly string[]): CountBucket[] => {
  const map = new Map(rows.map((r) => [String(r._id ?? "unknown"), r.count]));
  if (keys) return keys.map((k) => ({ key: k, count: map.get(k) ?? 0 }));
  return rows.map((r) => ({ key: String(r._id ?? "unknown"), count: r.count }));
};

export async function overview(): Promise<AnalyticsOverviewDto> {
  const rows = await LeadModel.aggregate<Bucket>([
    { $group: { _id: "$status", count: { $sum: 1 } } },
  ]);
  const by = new Map(rows.map((r) => [r._id, r.count]));
  const totalLeads = rows.reduce((n, r) => n + r.count, 0);
  const converted = by.get("converted") ?? 0;
  return {
    totalLeads,
    newLeads: by.get("new") ?? 0,
    underReview: by.get("under_review") ?? 0,
    qualified: by.get("qualified") ?? 0,
    converted,
    conversionRate: rate(converted, totalLeads),
  };
}

/** Business time zone: month buckets follow the calendar of the (German) team, not UTC. */
const ANALYTICS_TIME_ZONE = "Europe/Berlin";

/** Year + month (1-12) of `date` in the analytics time zone. */
function zonedYearMonth(date: Date): { y: number; m: number } {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: ANALYTICS_TIME_ZONE,
    year: "numeric",
    month: "2-digit",
  }).formatToParts(date);
  return {
    y: Number(parts.find((p) => p.type === "year")?.value),
    m: Number(parts.find((p) => p.type === "month")?.value),
  };
}

/** Last `n` calendar months in the analytics time zone including the current one, oldest first, "YYYY-MM". */
export function lastMonths(n: number, now = new Date()): string[] {
  const { y, m } = zonedYearMonth(now);
  const out: string[] = [];
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date(Date.UTC(y, m - 1 - i, 1));
    out.push(`${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`);
  }
  return out;
}

export async function leads(months = 12, now = new Date()): Promise<AnalyticsLeadsDto> {
  // One day of slack before the first month; rows outside the generated month list are ignored below.
  const first = lastMonths(months, now)[0]!;
  const start = new Date(
    Date.UTC(Number(first.slice(0, 4)), Number(first.slice(5, 7)) - 1, 1) - 24 * 3600 * 1000,
  );
  const group = (field: string) => [
    { $group: { _id: field, count: { $sum: 1 } } },
    { $sort: { count: -1 as const, _id: 1 as const } },
  ];

  const [res] = await LeadModel.aggregate<{
    monthly: Bucket[];
    byStatus: Bucket[];
    byPropertyType: Bucket[];
    byCity: Bucket[];
    bySource: Bucket[];
    total: { n: number }[];
  }>([
    {
      $facet: {
        monthly: [
          { $match: { createdAt: { $gte: start } } },
          {
            $group: {
              _id: {
                $dateToString: {
                  format: "%Y-%m",
                  date: "$createdAt",
                  timezone: ANALYTICS_TIME_ZONE,
                },
              },
              count: { $sum: 1 },
            },
          },
        ],
        byStatus: group("$status"),
        byPropertyType: group("$property.type"),
        byCity: [...group("$property.address.city"), { $limit: 10 }],
        bySource: group("$source"),
        total: [{ $count: "n" }],
      },
    },
  ]);

  const monthMap = new Map((res?.monthly ?? []).map((r) => [String(r._id), r.count]));
  const totalLeads = res?.total[0]?.n ?? 0;
  const converted = (res?.byStatus ?? []).find((b) => b._id === "converted")?.count ?? 0;
  return {
    monthly: lastMonths(months, now).map((month) => ({ month, count: monthMap.get(month) ?? 0 })),
    byStatus: toBuckets(res?.byStatus ?? [], LEAD_STATUSES),
    byPropertyType: toBuckets(res?.byPropertyType ?? [], PROPERTY_TYPES),
    byCity: toBuckets(res?.byCity ?? []),
    bySource: toBuckets(res?.bySource ?? [], LEAD_SOURCES),
    conversionRate: rate(converted, totalLeads),
    totalLeads,
  };
}
