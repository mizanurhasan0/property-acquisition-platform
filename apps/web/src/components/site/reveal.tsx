import type { ElementType, ReactNode } from "react";
import { cn } from "@/lib/utils";

interface RevealProps {
  as?: ElementType;
  /** Delay in milliseconds, for staggering siblings. */
  delay?: number;
  className?: string;
  children: ReactNode;
}

/** Marks content for the scroll reveal (handled by RevealObserver). Server component: no client JS of its own. */
export function Reveal({ as: Tag = "div", delay = 0, className, children }: RevealProps) {
  return (
    <Tag
      data-reveal=""
      className={cn(className)}
      style={delay ? ({ "--rv-delay": `${delay}ms` } as React.CSSProperties) : undefined}
    >
      {children}
    </Tag>
  );
}
