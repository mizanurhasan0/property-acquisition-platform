import type { Metadata } from "next";
import { Suspense } from "react";
import { PageHeader } from "@/components/admin/page-header";
import { LeadsView } from "@/components/admin/leads-view/leads-view";
import { Skeleton } from "@/components/admin/ui/skeleton";

export const metadata: Metadata = { title: "Leads" };

export default function LeadsPage() {
  return (
    <>
      <PageHeader
        title="Leads"
        description="Search, filter and review every property submission."
        crumbs={[{ label: "Admin", href: "/admin" }, { label: "Leads" }]}
      />
      <Suspense fallback={<Skeleton className="h-96 w-full" />}>
        <LeadsView />
      </Suspense>
    </>
  );
}
