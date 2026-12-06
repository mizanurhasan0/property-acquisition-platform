"use client";
import * as React from "react";
import type { ReadonlyURLSearchParams } from "next/navigation";
import { exportLeadsCsv, leadsQueryFromParams } from "@/lib/api/admin";
import { useToast } from "../ui/toast";
import { errorMessage } from "../use-async";

/** Downloads the leads matching the current filters as CSV. */
export function useLeadsExport(sp: ReadonlyURLSearchParams) {
  const toast = useToast();
  const [exporting, setExporting] = React.useState(false);

  async function onExport() {
    if (exporting) return;
    setExporting(true);
    try {
      const { blob, filename } = await exportLeadsCsv(
        leadsQueryFromParams(new URLSearchParams(sp.toString()), { paged: false }),
      );
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 10_000);
      toast.success(`Exported ${filename}.`);
    } catch (e) {
      toast.error(errorMessage(e, "Could not export the leads."));
    } finally {
      setExporting(false);
    }
  }

  return { exporting, onExport };
}
