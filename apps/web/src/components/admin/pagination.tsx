import { ChevronLeft, ChevronRight } from "lucide-react";
import type { PaginationMeta } from "@huurbaken/shared";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/input";

/** "Rows [n]" page-size picker. */
export function RowsPerPage({
  value,
  options,
  onChange,
}: {
  value: number;
  options: number[];
  onChange: (next: string) => void;
}) {
  return (
    <label className="flex items-center gap-2 text-xs text-muted">
      Rows
      <Select
        aria-label="Rows per page"
        value={String(value)}
        onChange={(e) => onChange(e.target.value)}
        className="h-9 w-20 rounded-full text-sm"
      >
        {options.map((n) => (
          <option key={n} value={n}>
            {n}
          </option>
        ))}
      </Select>
    </label>
  );
}

/** Previous / next buttons with a "Page x of y" label. `onPage` receives the target page number. */
export function PageNav({
  meta,
  onPage,
}: {
  meta: PaginationMeta;
  onPage: (page: number) => void;
}) {
  return (
    <nav aria-label="Pagination" className="flex items-center gap-1">
      <Button
        variant="secondary"
        size="sm"
        disabled={meta.page <= 1}
        onClick={() => onPage(meta.page - 1)}
        aria-label="Previous page"
      >
        <ChevronLeft aria-hidden className="size-4" />
      </Button>
      <span className="px-2 text-xs text-muted">
        Page {meta.page} of {Math.max(1, meta.totalPages)}
      </span>
      <Button
        variant="secondary"
        size="sm"
        disabled={meta.page >= meta.totalPages}
        onClick={() => onPage(meta.page + 1)}
        aria-label="Next page"
      >
        <ChevronRight aria-hidden className="size-4" />
      </Button>
    </nav>
  );
}
