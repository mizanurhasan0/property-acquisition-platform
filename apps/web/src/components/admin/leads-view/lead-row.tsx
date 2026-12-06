import Link from "next/link";
import type { LeadListItemDto } from "@huurbaken/shared";
import { StatusBadge } from "../status-badge";
import type { Column } from "../data-table";
import { formatDate, propertyTypeLabel } from "../labels";

export const leadColumns: Column<LeadListItemDto>[] = [
  {
    key: "ref",
    header: "Lead",
    sortKey: "leadNumber",
    className: "whitespace-nowrap",
    cell: (l) => (
      <Link
        href={`/admin/leads/${l._id}`}
        className="font-medium text-brand underline-offset-2 hover:underline"
      >
        {l.leadNumber}
      </Link>
    ),
  },
  {
    key: "owner",
    header: "Owner",
    cell: (l) => (
      <div className="min-w-0">
        <p className="font-medium">{l.ownerName}</p>
        <p
          className="max-w-[10rem] truncate text-xs text-muted xl:max-w-[16rem]"
          title={l.ownerEmail}
        >
          {l.ownerEmail}
        </p>
      </div>
    ),
  },
  {
    key: "type",
    header: "Type",
    className: "hidden xl:table-cell",
    cell: (l) => propertyTypeLabel(l.propertyType),
  },
  { key: "city", header: "City", sortKey: "city", cell: (l) => l.city },
  {
    key: "status",
    header: "Status",
    sortKey: "status",
    cell: (l) => <StatusBadge status={l.status} />,
  },
  {
    key: "date",
    header: "Received",
    sortKey: "createdAt",
    className: "whitespace-nowrap",
    cell: (l) => formatDate(l.createdAt),
  },
];

export function LeadMobileCard({ lead: l }: { lead: LeadListItemDto }) {
  return (
    <Link
      href={`/admin/leads/${l._id}`}
      className="block space-y-1.5 p-4 transition-colors hover:bg-sand/60"
    >
      <div className="flex items-center justify-between gap-2">
        <span className="font-medium text-brand">{l.leadNumber}</span>
        <StatusBadge status={l.status} />
      </div>
      <p className="text-sm font-medium text-ink">{l.ownerName}</p>
      <p className="truncate text-xs text-muted">{l.ownerEmail}</p>
      <p className="text-xs text-muted">
        {propertyTypeLabel(l.propertyType)}, {l.city} · {formatDate(l.createdAt)}
      </p>
    </Link>
  );
}
