import * as React from "react";
import { cn } from "@/lib/utils";

/** Titled card section used across dashboard pages. */
export function Panel({
  title,
  description,
  actions,
  children,
  className,
  bodyClassName,
  id,
}: {
  title?: string;
  description?: string;
  actions?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  bodyClassName?: string;
  id?: string;
}) {
  const hid = id ? `${id}-title` : undefined;
  return (
    <section
      aria-labelledby={title ? hid : undefined}
      className={cn(
        "min-w-0 rounded-2xl border border-line bg-white/70 print:break-inside-avoid print:border-ink/30 print:bg-white",
        className,
      )}
    >
      {(title || actions) && (
        <div className="flex flex-wrap items-start justify-between gap-2 border-b border-line px-4 py-3.5 sm:px-6">
          <div className="min-w-0">
            {title && (
              <h2 id={hid} className="text-xl font-semibold text-ink sm:text-[1.4rem]">
                {title}
              </h2>
            )}
            {description && <p className="mt-0.5 text-xs text-muted">{description}</p>}
          </div>
          {actions}
        </div>
      )}
      <div className={cn("p-4 sm:p-6", bodyClassName)}>{children}</div>
    </section>
  );
}
