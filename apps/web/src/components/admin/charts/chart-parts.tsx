import { formatNumber } from "../labels";

export const BRAND = "#b8512f";
export const AXIS = { fontSize: 12, fill: "#6e4f3d" } as const;
export const GRID = "#e4cdb8";

export interface Datum {
  name: string;
  value: number;
  color?: string;
}

/** Screen-reader-only data table so chart values are available as text. */
export function SrTable({
  caption,
  rows,
  nameHeader,
}: {
  caption: string;
  rows: Datum[];
  nameHeader: string;
}) {
  return (
    // sr-only on a block wrapper: a <table> ignores the 1px clip and would widen the page on phones.
    <div className="sr-only">
      <table>
        <caption>{caption}</caption>
        <thead>
          <tr>
            <th scope="col">{nameHeader}</th>
            <th scope="col">Leads</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.name}>
              <th scope="row">{r.name}</th>
              <td>{r.value}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function ChartTooltip({
  active,
  payload,
  label,
}: {
  active?: boolean;
  payload?: ReadonlyArray<{ value?: number | string; payload?: Datum }>;
  label?: string | number;
}) {
  if (!active || !payload?.length) return null;
  const p = payload[0];
  return (
    <div className="rounded-xl border border-line bg-white px-3 py-2 text-xs shadow-md">
      <p className="font-medium text-ink">{p.payload?.name ?? label}</p>
      <p className="text-muted">{formatNumber(Number(p.value ?? 0))} leads</p>
    </div>
  );
}
