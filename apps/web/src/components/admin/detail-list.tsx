import type * as React from "react";

/** Label / value row inside a <DetailList> (definition list); `wide` widens the label column. */
export function DetailRow({
  label,
  wide,
  children,
}: {
  label: string;
  wide?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div
      className={`grid gap-0.5 py-2.5 sm:gap-4 ${wide ? "sm:grid-cols-[11rem_1fr]" : "sm:grid-cols-[10rem_1fr]"}`}
    >
      <dt className="text-[11px] font-medium uppercase tracking-[0.1em] text-muted">{label}</dt>
      <dd className="min-w-0 break-words text-sm text-ink">{children}</dd>
    </div>
  );
}

export const DetailList = ({ children }: { children: React.ReactNode }) => (
  <dl className="divide-y divide-line/70">{children}</dl>
);
