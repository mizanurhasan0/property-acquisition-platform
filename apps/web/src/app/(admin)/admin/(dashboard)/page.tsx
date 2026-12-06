import type { Metadata } from "next";
import { PageHeader } from "@/components/admin/page-header";
import { DashboardOverview } from "@/components/admin/dashboard-overview";

export const metadata: Metadata = { title: "Dashboard" };

export default function DashboardPage() {
  return (
    <>
      <PageHeader
        title="Dashboard"
        description="A live overview of incoming property leads."
        crumbs={[{ label: "Admin" }, { label: "Dashboard" }]}
      />
      <DashboardOverview />
    </>
  );
}
