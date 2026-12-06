import type { Metadata } from "next";
import { Suspense } from "react";
import { PageHeader } from "@/components/admin/page-header";
import { MessagesView } from "@/components/admin/messages-view/messages-view";
import { Skeleton } from "@/components/admin/ui/skeleton";

export const metadata: Metadata = { title: "Messages" };

export default function MessagesPage() {
  return (
    <>
      <PageHeader
        title="Messages"
        description="Enquiries sent through the website contact form."
        crumbs={[{ label: "Admin", href: "/admin" }, { label: "Messages" }]}
      />
      <Suspense fallback={<Skeleton className="h-64 w-full" />}>
        <MessagesView />
      </Suspense>
    </>
  );
}
