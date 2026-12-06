"use client";
import * as React from "react";
import * as D from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";

export const Dialog = D.Root;

export const DialogTitle = React.forwardRef<
  HTMLHeadingElement,
  React.ComponentPropsWithoutRef<typeof D.Title>
>(({ className, ...p }, ref) => (
  <D.Title
    ref={ref}
    className={cn("font-heading text-2xl font-semibold text-ink", className)}
    {...p}
  />
));
DialogTitle.displayName = "DialogTitle";
export const DialogDescription = D.Description;

export function DialogContent({
  className,
  children,
  hideClose,
  ...props
}: React.ComponentPropsWithoutRef<typeof D.Content> & { hideClose?: boolean }) {
  return (
    <D.Portal>
      <D.Overlay className="fixed inset-0 z-50 bg-ink-deep/55 backdrop-blur-[2px] print:hidden" />
      <D.Content
        className={cn(
          "fixed left-1/2 top-1/2 z-50 max-h-[90dvh] w-[calc(100vw-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-2xl border border-line bg-cream p-6 shadow-2xl print:hidden",
          className,
        )}
        {...props}
      >
        {children}
        {!hideClose && (
          <D.Close
            aria-label="Close"
            className="absolute right-3 top-3 rounded-full p-2 text-muted hover:bg-sand"
          >
            <X aria-hidden className="size-4" />
          </D.Close>
        )}
      </D.Content>
    </D.Portal>
  );
}
