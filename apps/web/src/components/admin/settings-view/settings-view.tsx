"use client";
import * as React from "react";
import { useRouter } from "next/navigation";
import { LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { logout, me } from "@/lib/api/admin";
import { Panel } from "../panel";
import { ErrorState } from "../error-state";
import { Skeleton } from "../ui/skeleton";
import { Spinner } from "../ui/spinner";
import { useAsync } from "../use-async";
import { formatDateTime } from "../labels";
import { IDLE_MINUTES } from "../idle-guard";
import { DetailList, DetailRow } from "../detail-list";
import { ChangePassword } from "./change-password";

export function SettingsView() {
  const router = useRouter();
  const { state, reload } = useAsync((s) => me(s), []);
  const [busy, setBusy] = React.useState(false);
  const admin = state.data?.admin;

  async function signOut() {
    if (busy) return;
    setBusy(true);
    try {
      await logout();
    } catch {
      /* local session cleared regardless */
    }
    router.replace("/admin/login");
    router.refresh();
  }

  return (
    <div className="grid max-w-3xl gap-4 sm:gap-6">
      <Panel id="profile" title="Profile" description="Read from your current session">
        {state.status === "error" && !admin ? (
          <ErrorState message={state.error} onRetry={reload} />
        ) : !admin ? (
          <div role="status" aria-label="Loading profile" className="space-y-3">
            <Skeleton className="h-5 w-48" />
            <Skeleton className="h-5 w-64" />
            <Skeleton className="h-5 w-32" />
          </div>
        ) : (
          <DetailList>
            <DetailRow wide label="Name">
              {admin.name}
            </DetailRow>
            <DetailRow wide label="Email">
              {admin.email}
            </DetailRow>
            <DetailRow wide label="Role">
              <span className="capitalize">{admin.role}</span>
            </DetailRow>
            <DetailRow wide label="Last sign-in">
              {formatDateTime(admin.lastLoginAt)}
            </DetailRow>
          </DetailList>
        )}
      </Panel>
      <ChangePassword />
      <Panel
        id="session"
        title="Session"
        description={`Sessions end automatically after ${IDLE_MINUTES} minutes without activity.`}
      >
        <Button variant="secondary" size="sm" onClick={signOut} disabled={busy}>
          {busy ? <Spinner /> : <LogOut aria-hidden className="size-4" />} Sign out of this device
        </Button>
      </Panel>
    </div>
  );
}
