"use client";

import { useEffect, useId, useRef, useState } from "react";
import { AlertCircle, FileText, ImagePlus } from "lucide-react";
import { UPLOAD_LIMITS, type UploadKind } from "@huurbaken/shared";
import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";
import { UploadListItem } from "./upload-list-item";
import type { Rejection, UploadItem } from "./use-uploads";

const MB = UPLOAD_LIMITS.maxFileBytes / (1024 * 1024);

const hasFiles = (e: React.DragEvent) => Array.from(e.dataTransfer?.types ?? []).includes("Files");

export function FileDropzone({
  kind,
  title,
  hint,
  items,
  onAdd,
  onRemove,
  onRetry,
}: {
  kind: UploadKind;
  title: string;
  hint: string;
  items: UploadItem[];
  onAdd: (files: File[], kind: UploadKind) => Rejection[];
  onRemove: (id: string) => void;
  onRetry: (id: string) => void;
}) {
  const t = useTranslations("form.upload");
  const uid = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const depth = useRef(0);
  const [dragging, setDragging] = useState(false);
  const [rejections, setRejections] = useState<Rejection[]>([]);
  const max = kind === "image" ? UPLOAD_LIMITS.maxImages : UPLOAD_LIMITS.maxDocuments;
  const accept = (
    kind === "image"
      ? [...UPLOAD_LIMITS.imageMimeTypes, ...UPLOAD_LIMITS.imageExtensions]
      : [...UPLOAD_LIMITS.documentMimeTypes, ...UPLOAD_LIMITS.documentExtensions]
  ).join(",");
  const full = items.length >= max;

  // A file dropped beside the zone must not make the browser navigate away from the form.
  useEffect(() => {
    const stop = (e: DragEvent) => {
      if (Array.from(e.dataTransfer?.types ?? []).includes("Files")) e.preventDefault();
    };
    window.addEventListener("dragover", stop);
    window.addEventListener("drop", stop);
    return () => {
      window.removeEventListener("dragover", stop);
      window.removeEventListener("drop", stop);
    };
  }, []);

  const handle = (list: FileList | File[] | null | undefined) => {
    const files = list ? Array.from(list) : [];
    if (files.length === 0) return;
    setRejections(onAdd(files, kind));
  };

  const Icon = kind === "image" ? ImagePlus : FileText;

  return (
    <div>
      <div className="mb-2.5 flex items-baseline justify-between gap-4">
        <h3 id={`${uid}-t`} className="font-sans text-sm font-medium text-ink">
          {title}
        </h3>
        <span className="text-xs tabular-nums text-muted" aria-hidden>
          {t("count", { count: items.length, max })}
        </span>
      </div>
      <div
        data-testid={`dropzone-${kind}`}
        onDragEnter={(e) => {
          if (!hasFiles(e)) return;
          e.preventDefault();
          depth.current += 1;
          if (!full) setDragging(true);
        }}
        onDragOver={(e) => {
          if (!hasFiles(e)) return;
          e.preventDefault();
          e.dataTransfer.dropEffect = full ? "none" : "copy";
        }}
        onDragLeave={() => {
          depth.current = Math.max(0, depth.current - 1);
          if (depth.current === 0) setDragging(false);
        }}
        onDrop={(e) => {
          if (!hasFiles(e)) return;
          e.preventDefault();
          depth.current = 0;
          setDragging(false);
          if (!full) handle(e.dataTransfer.files);
        }}
        className={cn(
          "rounded-2xl border-[1.5px] border-dashed border-muted/40 bg-white/60 px-5 py-7 text-center transition-[border-color,background-color] duration-200",
          dragging && "border-brand bg-brand-soft/50",
          full && "opacity-60",
        )}
      >
        <span className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-brand-soft text-brand">
          <Icon aria-hidden className="h-5 w-5" />
        </span>
        <p className="mt-3 text-sm text-ink">
          <span className="hidden sm:inline">
            {t("drop")} {t("or")}{" "}
          </span>
          <button
            type="button"
            disabled={full}
            onClick={() => inputRef.current?.click()}
            aria-describedby={`${uid}-h`}
            className="inline-flex min-h-11 items-center rounded-full px-3 font-medium text-brand underline underline-offset-4 hover:text-brand-dark disabled:no-underline"
          >
            {t("choose")}
          </button>
        </p>
        <p id={`${uid}-h`} className="text-xs leading-relaxed text-muted">
          {hint}
        </p>
        <input
          ref={inputRef}
          type="file"
          multiple
          accept={accept}
          tabIndex={-1}
          aria-labelledby={`${uid}-t`}
          className="sr-only"
          onChange={(e) => {
            handle(e.target.files);
            e.target.value = "";
          }}
        />
      </div>

      {rejections.length > 0 && (
        <ul role="alert" className="mt-3 space-y-1">
          {rejections.map((r, i) => (
            <li key={`${r.name}-${i}`} className="flex gap-2 text-[13px] font-medium text-danger">
              <AlertCircle aria-hidden className="mt-px h-3.5 w-3.5 shrink-0" />
              {t(`errors.${r.reason}`, { name: r.name, size: MB })}
            </li>
          ))}
        </ul>
      )}

      {items.length > 0 && (
        <ul className="mt-4 space-y-2.5">
          {items.map((it) => (
            <UploadListItem
              key={it.id}
              item={it}
              onRetry={() => onRetry(it.id)}
              onRemove={() => onRemove(it.id)}
            />
          ))}
        </ul>
      )}
    </div>
  );
}
