import type { AnalyticsLeadsDto, AnalyticsOverviewDto } from "@huurbaken/shared";
import { API_PATHS } from "@huurbaken/shared";
import { admin } from "./core";

export async function analyticsOverview(signal?: AbortSignal): Promise<AnalyticsOverviewDto> {
  const { data } = await admin<AnalyticsOverviewDto>(API_PATHS.analyticsOverview, { signal });
  return data;
}

/** `months` = length of the monthly series (1-24); the distribution buckets are always all-time. */
export async function analyticsLeads(
  months?: number,
  signal?: AbortSignal,
): Promise<AnalyticsLeadsDto> {
  const { data } = await admin<AnalyticsLeadsDto>(API_PATHS.analyticsLeads, {
    query: { months },
    signal,
  });
  return data;
}
