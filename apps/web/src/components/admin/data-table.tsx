"use client";
import * as React from "react";
import { ArrowDown, ArrowUp, ChevronsUpDown } from "lucide-react";
import { cn } from "@/lib/utils";
import { Skeleton } from "./ui/skeleton";

export interface Column<T> {
  key: string;
  header: string;
  /** Sort key sent to the API; omit for non-sortable columns. */
  sortKey?: string;
  cell: (row: T) => React.ReactNode;
  className?: string;
  /** Hide below the `md` breakpoint to keep the table compact. */
  hideOnMobile?: boolean;
}

/**
 * Table on md+; when `mobileCard` is given, below md it renders as a stacked card list (no horizontal scroll).
 * `sticky` makes the header stick inside a bounded scroll area.
 */
export function DataTable<T>({
  columns,
  rows,
  rowKey,
  sortBy,
  sortDir,
  onSort,
  loading,
  caption,
  skeletonRows = 8,
  onRowClick,
  mobileCard,
  sticky,
}: {
  columns: Column<T>[];
  rows: T[];
  rowKey: (r: T) => string;
  sortBy?: string;
  sortDir?: "asc" | "desc";
  onSort?: (key: string) => void;
  loading?: boolean;
  caption: string;
  skeletonRows?: number;
  onRowClick?: (r: T) => void;
  mobileCard?: (r: T) => React.ReactNode;
  sticky?: boolean;
}) {
  const showSkeleton = loading && rows.length === 0;
  return (
    <>
      {mobileCard && (
        <ul
          className={cn(
            "divide-y divide-line md:hidden",
            loading && rows.length > 0 && "opacity-60 transition-opacity",
          )}
          aria-label={caption}
        >
          {showSkeleton
            ? Array.from({ length: Math.min(skeletonRows, 5) }, (_, i) => (
                <li key={i} className="space-y-2 p-4">
                  <Skeleton className="h-4 w-32" />
                  <Skeleton className="h-4 w-48" />
                  <Skeleton className="h-4 w-24" />
                </li>
              ))
            : rows.map((r) => <li key={rowKey(r)}>{mobileCard(r)}</li>)}
        </ul>
      )}
      <div
        className={cn(
          "max-w-full overflow-x-auto",
          sticky && "max-h-[calc(100dvh-14rem)] min-h-40 overflow-y-auto",
          mobileCard && "hidden md:block",
        )}
        tabIndex={0}
        role="region"
        aria-label={`${caption} (scrollable)`}
      >
        <table className="w-full min-w-[520px] border-collapse text-left text-sm">
          <caption className="sr-only">{caption}</caption>
          <thead className={cn(sticky && "sticky top-0 z-10")}>
            <tr className="border-b border-line bg-sand">
              {columns.map((c) => (
                <ColumnHeader
                  key={c.key}
                  column={c}
                  sortBy={sortBy}
                  sortDir={sortDir}
                  onSort={onSort}
                />
              ))}
            </tr>
          </thead>
          <tbody
            className={cn(loading && rows.length > 0 && "opacity-60 transition-opacity")}
            aria-busy={loading}
          >
            {showSkeleton
              ? Array.from({ length: skeletonRows }, (_, i) => (
                  <SkeletonRow key={i} columns={columns} />
                ))
              : rows.map((r) => (
                  <DataRow key={rowKey(r)} row={r} columns={columns} onRowClick={onRowClick} />
                ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

function ColumnHeader<T>({
  column: c,
  sortBy,
  sortDir,
  onSort,
}: {
  column: Column<T>;
  sortBy?: string;
  sortDir?: "asc" | "desc";
  onSort?: (key: string) => void;
}) {
  const active = c.sortKey && sortBy === c.sortKey;
  return (
    <th
      scope="col"
      aria-sort={
        active ? (sortDir === "asc" ? "ascending" : "descending") : c.sortKey ? "none" : undefined
      }
      className={cn(
        "whitespace-nowrap bg-sand px-3 py-3 text-[11px] xl:px-4 font-medium uppercase tracking-[0.1em] text-muted-700",
        c.hideOnMobile && "hidden md:table-cell",
        c.className,
      )}
    >
      {c.sortKey && onSort ? (
        <button
          type="button"
          onClick={() => onSort(c.sortKey as string)}
          className="-mx-1.5 inline-flex items-center gap-1 rounded-full px-1.5 py-0.5 uppercase tracking-[0.1em] hover:text-brand"
        >
          {c.header}
          {active ? (
            sortDir === "asc" ? (
              <ArrowUp aria-hidden className="size-3 text-brand" />
            ) : (
              <ArrowDown aria-hidden className="size-3 text-brand" />
            )
          ) : (
            <ChevronsUpDown aria-hidden className="size-3 opacity-50" />
          )}
        </button>
      ) : (
        c.header
      )}
    </th>
  );
}

function SkeletonRow<T>({ columns }: { columns: Column<T>[] }) {
  return (
    <tr className="border-b border-line/70 last:border-0">
      {columns.map((c) => (
        <td
          key={c.key}
          className={cn("px-3 py-3.5 xl:px-4", c.hideOnMobile && "hidden md:table-cell")}
        >
          <Skeleton className="h-4 w-full max-w-[140px]" />
        </td>
      ))}
    </tr>
  );
}

function DataRow<T>({
  row: r,
  columns,
  onRowClick,
}: {
  row: T;
  columns: Column<T>[];
  onRowClick?: (r: T) => void;
}) {
  return (
    <tr
      onClick={
        onRowClick
          ? (e) => {
              if (!(e.target as HTMLElement).closest("a,button,input,select")) onRowClick(r);
            }
          : undefined
      }
      className={cn(
        "border-b border-line/70 transition-colors last:border-0 hover:bg-sand/60",
        onRowClick && "cursor-pointer",
      )}
    >
      {columns.map((c) => (
        <td
          key={c.key}
          className={cn(
            "px-3 py-3.5 align-middle text-ink xl:px-4",
            c.hideOnMobile && "hidden md:table-cell",
            c.className,
          )}
        >
          {c.cell(r)}
        </td>
      ))}
    </tr>
  );
}
