"use client";

import { Info } from "lucide-react";
import { UPLOAD_LIMITS } from "@huurbaken/shared";
import { useTranslations } from "next-intl";
import { useFormContext } from "react-hook-form";
import { FileDropzone } from "./file-dropzone";
import { TextAreaField } from "./fields";
import type { LeadFormValues } from "./form-values";
import type { UploadNotice } from "./use-lead-form";
import { useFieldError } from "./use-field-error";
import type { useUploads } from "./use-uploads";

const MB = UPLOAD_LIMITS.maxFileBytes / (1024 * 1024);

export function StepAdditional({
  uploads,
  notice,
}: {
  uploads: ReturnType<typeof useUploads>;
  notice: UploadNotice;
}) {
  const t = useTranslations("form");
  const {
    formState: { errors },
  } = useFormContext<LeadFormValues>();
  const filesError = useFieldError()(errors.files as { message?: string } | undefined);
  const images = uploads.items.filter((i) => i.kind === "image");
  const documents = uploads.items.filter((i) => i.kind === "document");
  const noticeText =
    notice === "pending"
      ? t("nav.uploadsPending")
      : notice === "failed"
        ? t("nav.uploadsFailed")
        : null;
  const done = uploads.descriptors.length;
  const status = uploads.pending
    ? t("upload.statusUploading")
    : uploads.needsAttention
      ? t("upload.statusFailed")
      : t("upload.summary", { count: done });
  return (
    <>
      <TextAreaField
        name="message"
        label={t("fields.message")}
        hint={t("fields.messageHint")}
        rows={5}
        maxLength={3000}
      />
      <div id="f-files" tabIndex={-1} className="space-y-6 outline-none">
        <p className="flex items-start gap-3 rounded-2xl bg-sand/60 p-4 text-[13px] leading-relaxed text-muted">
          <Info aria-hidden className="mt-0.5 h-4 w-4 shrink-0 text-brand" />
          {t("upload.optionalNote")}
        </p>
        {filesError && (
          <p role="alert" className="text-[13px] font-medium text-danger">
            {filesError}
          </p>
        )}
        <FileDropzone
          kind="image"
          title={t("upload.imagesTitle")}
          hint={t("upload.imagesHint", { max: UPLOAD_LIMITS.maxImages, size: MB })}
          items={images}
          onAdd={uploads.addFiles}
          onRemove={uploads.remove}
          onRetry={uploads.retry}
        />
        <FileDropzone
          kind="document"
          title={t("upload.documentsTitle")}
          hint={t("upload.documentsHint", { max: UPLOAD_LIMITS.maxDocuments, size: MB })}
          items={documents}
          onAdd={uploads.addFiles}
          onRemove={uploads.remove}
          onRetry={uploads.retry}
        />
      </div>
      {uploads.unavailable && (
        <p
          role="status"
          className="flex items-start gap-3 rounded-2xl border border-line bg-white/70 p-4 text-sm leading-relaxed text-ink"
        >
          <Info aria-hidden className="mt-0.5 h-4 w-4 shrink-0 text-brand" />
          {t("upload.unavailableNote")}
        </p>
      )}
      <p aria-live="polite" className="sr-only">
        {status}
      </p>
      {notice && noticeText && (
        <p role="alert" className="text-sm font-medium text-danger">
          {noticeText}
        </p>
      )}
    </>
  );
}
