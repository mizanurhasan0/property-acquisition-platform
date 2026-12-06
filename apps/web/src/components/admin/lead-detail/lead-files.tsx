"use client";
import * as React from "react";
import { ChevronLeft, ChevronRight, ExternalLink, FileText } from "lucide-react";
import type { LeadFileDto } from "@huurbaken/shared";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "../ui/dialog";
import { formatBytes } from "../labels";

const stepIndex = (i: number | null, d: number, count: number) =>
  i === null ? i : (i + d + count) % count;

export function LeadFiles({ files }: { files: LeadFileDto[] }) {
  const images = files.filter((f) => f.kind === "image");
  const docs = files.filter((f) => f.kind !== "image");
  const [idx, setIdx] = React.useState<number | null>(null);
  const count = images.length;
  const go = (d: number) => setIdx((i) => stepIndex(i, d, count));
  const lightboxOpen = idx !== null;

  React.useEffect(() => {
    if (!lightboxOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") {
        e.preventDefault();
        setIdx((i) => stepIndex(i, 1, count));
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        setIdx((i) => stepIndex(i, -1, count));
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [lightboxOpen, count]);
  if (files.length === 0) return <p className="text-sm text-muted">No files were uploaded.</p>;
  const cur = idx !== null ? images[idx] : null;
  return (
    <div className="space-y-4">
      {images.length > 0 && (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {images.map((f, i) => (
            <li key={f.publicId}>
              <button
                type="button"
                onClick={() => setIdx(i)}
                className="group block w-full overflow-hidden rounded-xl border border-line bg-sand"
                aria-label={`Open image ${f.originalName}`}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={f.url}
                  alt={f.originalName}
                  loading="lazy"
                  className="aspect-[4/3] w-full object-cover transition-transform duration-300 group-hover:scale-[1.04]"
                />
              </button>
              <p className="mt-1 truncate text-xs text-muted">{f.originalName}</p>
            </li>
          ))}
        </ul>
      )}
      {docs.length > 0 && (
        <ul className="space-y-2">
          {docs.map((f) => (
            <li key={f.publicId}>
              <a
                href={f.url}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-3 rounded-xl border border-line px-3 py-2.5 text-sm hover:bg-sand/60"
              >
                <FileText aria-hidden className="size-4 shrink-0 text-brand" />
                <span className="min-w-0 flex-1 truncate">{f.originalName}</span>
                <span className="shrink-0 text-xs text-muted">{formatBytes(f.size)}</span>
                <span className="sr-only">(opens in a new tab)</span>
              </a>
            </li>
          ))}
        </ul>
      )}
      <Dialog
        open={idx !== null}
        onOpenChange={(o) => {
          if (!o) setIdx(null);
        }}
      >
        <DialogContent className="max-w-4xl" aria-describedby="lightbox-desc">
          <DialogTitle className="mb-3 truncate pr-8 text-lg">{cur?.originalName}</DialogTitle>
          <DialogDescription id="lightbox-desc" className="sr-only">
            Image {idx !== null ? idx + 1 : 0} of {images.length}. Use the left and right arrow keys
            to browse.
          </DialogDescription>
          {cur && (
            <>
              <div className="relative">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={cur.url}
                  alt={cur.originalName}
                  className="max-h-[68dvh] w-full rounded-xl object-contain"
                />
                {images.length > 1 && (
                  <>
                    <button
                      type="button"
                      onClick={() => go(-1)}
                      aria-label="Previous image"
                      className="absolute left-2 top-1/2 -translate-y-1/2 rounded-full bg-ink-deep/70 p-2 text-cream hover:bg-ink-deep"
                    >
                      <ChevronLeft aria-hidden className="size-5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => go(1)}
                      aria-label="Next image"
                      className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full bg-ink-deep/70 p-2 text-cream hover:bg-ink-deep"
                    >
                      <ChevronRight aria-hidden className="size-5" />
                    </button>
                  </>
                )}
              </div>
              <div className="mt-3 flex items-center justify-between text-sm text-muted">
                <span aria-hidden>
                  {(idx ?? 0) + 1} / {images.length}
                </span>
                <a
                  href={cur.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-brand underline"
                >
                  Open original <ExternalLink aria-hidden className="size-3.5" />
                  <span className="sr-only">(new tab)</span>
                </a>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
