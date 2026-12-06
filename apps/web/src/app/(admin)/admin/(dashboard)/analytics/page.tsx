import type { Metadata } from "next";
import { PageHeader } from "@/components/admin/page-header";
import { AnalyticsCharts } from "@/components/admin/charts/analytics-charts";

export const metadata: Metadata = { title: "Analytics" };

export default function AnalyticsPage() {
  return (
    <>
      <PageHeader
        title="Analytics"
        description="Lead volume, mix and conversion across the pipeline."
        crumbs={[{ label: "Admin", href: "/admin" }, { label: "Analytics" }]}
      />
      <AnalyticsCharts variant="full" />
    </>
  );
}
