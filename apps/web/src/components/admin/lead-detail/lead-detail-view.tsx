"use client";
import * as React from "react";
import Link from "next/link";
import { ArrowLeft, Printer } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getLead } from "@/lib/api/admin";
import { PageHeader } from "../page-header";
import { Panel } from "../panel";
import { StatusBadge } from "../status-badge";
import { ErrorState } from "../error-state";
import { Skeleton } from "../ui/skeleton";
import { CopyButton } from "../ui/copy-button";
import { useAsync } from "../use-async";
import { formatDateTime } from "../labels";
import { LeadDetailBody } from "./lead-detail-body";
import { LeadPager } from "./lead-pager";

export function LeadDetailView({ id }: { id: string }) {
  const { state, reload, setData } = useAsync((s) => getLead(id, s), [id]);
  const refresh = React.useCallback(async () => {
    setData(await getLead(id));
  }, [id, setData]);
  const lead = state.data?.lead;
  const crumbs = [
    { label: "Admin", href: "/admin" },
    { label: "Leads", href: "/admin/leads" },
    { label: lead?.leadNumber ?? "Lead" },
  ];

  if (state.status === "error" && !state.data) {
    const notFound = /not found/i.test(state.error);
    return (
      <>
        <PageHeader title="Lead" crumbs={crumbs} />
        <Panel>
          <ErrorState
            message={state.error}
            onRetry={notFound ? undefined : reload}
            title={notFound ? "Lead not found" : "Could not load this lead"}
          />
          <div className="pb-4 text-center">
            <Link href="/admin/leads" className="text-sm text-brand underline">
              Back to all leads
            </Link>
          </div>
        </Panel>
      </>
    );
  }
  if (!state.data || !lead) {
    return (
      <div role="status" aria-label="Loading lead">
        <PageHeader title="Loading lead…" crumbs={crumbs} />
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
          <Skeleton className="h-96" />
          <Skeleton className="h-96" />
        </div>
      </div>
    );
  }
  return (
    <>
      <PageHeader
        title={lead.leadNumber}
        crumbs={crumbs}
        meta={
          <>
            <StatusBadge status={lead.status} />
            <CopyButton value={lead.leadNumber} label="lead reference" />
          </>
        }
        description={`Submitted ${formatDateTime(lead.createdAt)} by ${lead.owner.firstName} ${lead.owner.lastName}`}
        actions={
          <>
            <LeadPager id={id} />
            <Button asChild variant="ghost" size="sm">
              <Link href="/admin/leads">
                <ArrowLeft aria-hidden className="size-4" /> All leads
              </Link>
            </Button>
            <Button variant="secondary" size="sm" onClick={() => window.print()}>
              <Printer aria-hidden className="size-4" /> Print
            </Button>
          </>
        }
      />
      <p className="mb-4 hidden text-xs text-muted print:block">
        Huurbaken lead file · printed {formatDateTime(new Date().toISOString())} · contains personal
        data
      </p>
      <LeadDetailBody detail={state.data} onChanged={refresh} />
    </>
  );
}
