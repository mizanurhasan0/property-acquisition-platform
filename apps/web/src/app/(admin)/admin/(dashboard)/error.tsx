"use client";
import { useEffect } from "react";
import { ErrorState } from "@/components/admin/error-state";
import { Panel } from "@/components/admin/panel";

export default function AdminError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);
  return (
    <Panel>
      <ErrorState
        title="Something went wrong"
        message="This page hit an unexpected error. You can try again or go back to the dashboard."
        onRetry={reset}
      />
    </Panel>
  );
}
