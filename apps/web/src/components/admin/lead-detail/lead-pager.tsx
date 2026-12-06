"use client";
import * as React from "react";
import { useRouter } from "next/navigation";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { leadsQueryFromParams, listLeads } from "@/lib/api/admin";
import { useToast } from "../ui/toast";
import { loadLeadNav, saveLeadNav, type LeadNavContext } from "../lead-nav";
import { errorMessage } from "../use-async";
import { formatNumber } from "../labels";

export function LeadPager({ id }: { id: string }) {
  const router = useRouter();
  const toast = useToast();
  const [ctx, setCtx] = React.useState<LeadNavContext | null>(null);
  const [busy, setBusy] = React.useState(false);
  React.useEffect(() => {
    // sessionStorage is only readable after hydration, so the list context is loaded in an effect.
    // eslint-disable-next-line react-hooks/set-state-in-effect -- client-only storage read
    setCtx(loadLeadNav());
  }, [id]);
  const i = ctx ? ctx.ids.indexOf(id) : -1;
  if (!ctx || i < 0) return null;
  const hasPrev = i > 0 || ctx.page > 1;
  const hasNext = i < ctx.ids.length - 1 || ctx.page < ctx.totalPages;
  const position = (ctx.page - 1) * ctx.limit + i + 1;

  async function move(dir: -1 | 1) {
    if (!ctx || busy) return;
    const j = i + dir;
    if (j >= 0 && j < ctx.ids.length) {
      router.push(`/admin/leads/${ctx.ids[j]}`);
      return;
    }
    setBusy(true);
    try {
      const page = ctx.page + dir;
      const q = leadsQueryFromParams(new URLSearchParams(ctx.qs));
      const res = await listLeads({ ...q, page, limit: ctx.limit });
      if (res.items.length === 0) return;
      const next: LeadNavContext = {
        ...ctx,
        page: res.meta.page,
        total: res.meta.total,
        totalPages: res.meta.totalPages,
        ids: res.items.map((l) => l._id),
      };
      saveLeadNav(next);
      router.push(`/admin/leads/${next.ids[dir === 1 ? 0 : next.ids.length - 1]}`);
    } catch (e) {
      toast.error(errorMessage(e, "Could not load the neighbouring lead."));
    } finally {
      setBusy(false);
    }
  }
  const btn =
    "inline-flex size-9 items-center justify-center rounded-full border border-ink text-ink transition-colors hover:bg-ink hover:text-cream disabled:pointer-events-none disabled:opacity-40";
  return (
    <div
      className="flex items-center gap-2 text-xs text-muted"
      role="group"
      aria-label="Browse leads in list order"
    >
      <button
        type="button"
        className={btn}
        disabled={!hasPrev || busy}
        onClick={() => move(-1)}
        aria-label="Previous lead"
      >
        <ChevronLeft aria-hidden className="size-4" />
      </button>
      <span className="tabular-nums">
        {formatNumber(position)} of {formatNumber(ctx.total)}
      </span>
      <button
        type="button"
        className={btn}
        disabled={!hasNext || busy}
        onClick={() => move(1)}
        aria-label="Next lead"
      >
        <ChevronRight aria-hidden className="size-4" />
      </button>
    </div>
  );
}
