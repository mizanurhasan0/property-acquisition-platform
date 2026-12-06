"use client";
import * as React from "react";
import { Download, Search, X } from "lucide-react";
import { LEAD_STATUSES, PROPERTY_TYPES } from "@huurbaken/shared";
import { Input, Select } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { Panel } from "../panel";
import { Spinner } from "../ui/spinner";
import { PROPERTY_TYPE_LABELS, STATUS_LABELS } from "../labels";
import type { ParamsPatch } from "./use-leads-params";

function FilterLabel({
  id,
  label,
  children,
  className,
}: {
  id: string;
  label: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("min-w-0", className)}>
      <label htmlFor={id} className="mb-1 block text-xs font-medium text-muted">
        {label}
      </label>
      {children}
    </div>
  );
}
const ctl = "h-10 text-sm";

interface LeadsFiltersProps {
  search: string;
  onSearchChange: (v: string) => void;
  city: string;
  onCityChange: (v: string) => void;
  /** Current URL value of a filter key. */
  raw: (key: string) => string;
  setParams: (patch: ParamsPatch) => void;
  hasFilters: boolean;
  onClear: () => void;
  canExport: boolean;
  exporting: boolean;
  onExport: () => void;
}

export function LeadsFilters({
  search,
  onSearchChange,
  city,
  onCityChange,
  raw,
  setParams,
  hasFilters,
  onClear: clearFilters,
  canExport,
  exporting,
  onExport,
}: LeadsFiltersProps) {
  const searchRef = React.useRef<HTMLInputElement>(null);

  // "/" focuses the search box (unless typing somewhere).
  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (
        e.key === "/" &&
        !e.metaKey &&
        !e.ctrlKey &&
        !/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) &&
        !t.isContentEditable
      ) {
        e.preventDefault();
        searchRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <Panel bodyClassName="p-4 sm:p-5">
      <FilterFields
        searchRef={searchRef}
        search={search}
        onSearchChange={onSearchChange}
        city={city}
        onCityChange={onCityChange}
        raw={raw}
        setParams={setParams}
      />
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
        <div>
          {hasFilters && (
            <Button variant="ghost" size="sm" onClick={clearFilters}>
              <X aria-hidden className="size-4" /> Clear filters
            </Button>
          )}
        </div>
        {canExport && (
          <Button
            variant="secondary"
            size="sm"
            onClick={onExport}
            disabled={exporting}
            title="Download the leads matching the current filters as CSV"
          >
            {exporting ? (
              <>
                <Spinner /> Exporting…
              </>
            ) : (
              <>
                <Download aria-hidden className="size-4" /> Export CSV
              </>
            )}
          </Button>
        )}
      </div>
    </Panel>
  );
}

function FilterFields({
  searchRef,
  search,
  onSearchChange,
  city,
  onCityChange,
  raw,
  setParams,
}: Pick<
  LeadsFiltersProps,
  "search" | "onSearchChange" | "city" | "onCityChange" | "raw" | "setParams"
> & { searchRef: React.RefObject<HTMLInputElement | null> }) {
  return (
    <form
      method="get"
      role="search"
      aria-label="Filter leads"
      onSubmit={(e) => e.preventDefault()}
      className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6"
    >
      <FilterLabel id="f-search" label="Search" className="col-span-2 sm:col-span-1">
        <div className="relative">
          <Search
            aria-hidden
            className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted"
          />
          <Input
            ref={searchRef}
            id="f-search"
            type="search"
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Owner, email or ref  (press /)"
            className={`${ctl} pl-9`}
          />
        </div>
      </FilterLabel>
      <FilterLabel id="f-status" label="Status">
        <Select
          id="f-status"
          value={raw("status")}
          onChange={(e) => setParams({ status: e.target.value || undefined })}
          className={ctl}
        >
          <option value="">All statuses</option>
          {LEAD_STATUSES.map((s) => (
            <option key={s} value={s}>
              {STATUS_LABELS[s]}
            </option>
          ))}
        </Select>
      </FilterLabel>
      <FilterLabel id="f-type" label="Property type">
        <Select
          id="f-type"
          value={raw("propertyType")}
          onChange={(e) => setParams({ propertyType: e.target.value || undefined })}
          className={ctl}
        >
          <option value="">All types</option>
          {PROPERTY_TYPES.map((t) => (
            <option key={t} value={t}>
              {PROPERTY_TYPE_LABELS[t]}
            </option>
          ))}
        </Select>
      </FilterLabel>
      <FilterLabel id="f-city" label="City" className="col-span-2 sm:col-span-1">
        <Input
          id="f-city"
          value={city}
          onChange={(e) => onCityChange(e.target.value)}
          placeholder="Any city"
          className={ctl}
        />
      </FilterLabel>
      <FilterLabel id="f-from" label="From date">
        <Input
          id="f-from"
          type="date"
          value={raw("from")}
          max={raw("to") || undefined}
          onChange={(e) => setParams({ from: e.target.value || undefined })}
          className={ctl}
        />
      </FilterLabel>
      <FilterLabel id="f-to" label="To date">
        <Input
          id="f-to"
          type="date"
          value={raw("to")}
          min={raw("from") || undefined}
          onChange={(e) => setParams({ to: e.target.value || undefined })}
          className={ctl}
        />
      </FilterLabel>
    </form>
  );
}
