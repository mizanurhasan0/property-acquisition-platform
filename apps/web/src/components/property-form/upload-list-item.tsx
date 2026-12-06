"use client";

import { AlertCircle, CheckCircle2, FileText, RotateCw, X } from "lucide-react";
import { useTranslations } from "next-intl";
import type { UploadItem } from "./use-uploads";

const formatSize = (bytes: number) =>
  bytes >= 1024 * 1024
    ? `${(bytes / 1024 / 1024).toFixed(1)} MB`
    : `${Math.max(1, Math.round(bytes / 1024))} KB`;

/** One uploaded (or uploading) file: preview, name, progress / status and retry / remove actions. */
export function UploadListItem({
  item: it,
  onRetry,
  onRemove,
}: {
  item: UploadItem;
  onRetry: () => void;
  onRemove: () => void;
}) {
  const t = useTranslations("form.upload");
  return (
    <li className="flex items-center gap-3 rounded-2xl border border-line bg-white/80 p-2.5 pr-1.5 sm:gap-4">
      {it.previewUrl ? (
        // eslint-disable-next-line @next/next/no-img-element -- blob: preview URL, not optimizable
        <img src={it.previewUrl} alt="" className="h-14 w-14 shrink-0 rounded-xl object-cover" />
      ) : (
        <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-brand-soft">
          <FileText aria-hidden className="h-6 w-6 text-brand" />
        </span>
      )}
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium text-ink">{it.file.name}</p>
        <p className="text-xs text-muted">{formatSize(it.file.size)}</p>
        {it.status === "uploading" && (
          <div className="mt-1.5">
            <div
              role="progressbar"
              aria-label={it.file.name}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={it.progress}
              className="h-1.5 w-full overflow-hidden rounded-full bg-line"
            >
              <div
                className="h-full rounded-full bg-brand transition-[width] duration-150"
                style={{ width: `${it.progress}%` }}
              />
            </div>
            <p className="mt-1 text-xs text-muted">{t("uploading", { progress: it.progress })}</p>
          </div>
        )}
        {it.status === "done" && (
          <p className="mt-1 flex items-center gap-1 text-xs font-medium text-success">
            <CheckCircle2 aria-hidden className="h-3.5 w-3.5" />
            {t("done")}
          </p>
        )}
        {it.status === "error" && (
          <p
            role="alert"
            className="mt-1 flex items-start gap-1 text-xs font-medium leading-snug text-danger"
          >
            <AlertCircle aria-hidden className="mt-px h-3.5 w-3.5 shrink-0" />
            {t(`errors.${it.error ?? "server"}`)}
          </p>
        )}
      </div>
      {it.status === "error" && it.error !== "rejected" && (
        <button
          type="button"
          onClick={() => onRetry()}
          className="inline-flex h-11 shrink-0 items-center gap-1.5 rounded-full px-3.5 text-xs font-medium text-brand hover:bg-brand-soft/60"
        >
          <RotateCw aria-hidden className="h-3.5 w-3.5" />
          {t("retry")}
        </button>
      )}
      <button
        type="button"
        onClick={() => onRemove()}
        aria-label={t("remove", { name: it.file.name })}
        className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-muted hover:bg-sand hover:text-ink"
      >
        <X aria-hidden className="h-4 w-4" />
      </button>
    </li>
  );
}
