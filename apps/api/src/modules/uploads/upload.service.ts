import path from "node:path";
import { v2 as cloudinary } from "cloudinary";
import { UPLOAD_LIMITS, type UploadKind, type UploadedFileInput } from "@huurbaken/shared";
import { env } from "../../config/env";
import { logger } from "../../config/logger";
import { AppError } from "../../utils/app-error";
import { detectMime } from "./file-signature";

let configured = false;
function configureCloudinary(): void {
  if (configured) return;
  cloudinary.config({
    cloud_name: env.CLOUDINARY_CLOUD_NAME,
    api_key: env.CLOUDINARY_API_KEY,
    api_secret: env.CLOUDINARY_API_SECRET,
    secure: true,
  });
  configured = true;
}

const invalid = (key: string, code = "INVALID_FILE", status = 400): AppError =>
  new AppError(status, code, "File rejected", { file: [key] });

const safeName = (name: string): string =>
  path
    .basename(name)
    .replace(/[\u0000-\u001f\u007f<>:"|?*\\/]/g, "_")
    .slice(0, 255) || "file";

/** Validates kind, extension, declared mime, size and magic bytes. Throws AppError(400) on any mismatch. */
function validateUpload(
  kind: unknown,
  file: Express.Multer.File | undefined,
): { kind: UploadKind; mime: string; name: string } {
  if (kind !== "image" && kind !== "document") {
    throw AppError.badRequest("VALIDATION_ERROR", "Validation failed", {
      kind: ["validation.required"],
    });
  }
  if (!file)
    throw AppError.badRequest("VALIDATION_ERROR", "Validation failed", {
      file: ["validation.required"],
    });
  if (file.size === 0) throw invalid("validation.invalidFile");
  if (file.size > UPLOAD_LIMITS.maxFileBytes)
    throw invalid("validation.fileTooLarge", "FILE_TOO_LARGE", 413);

  const name = safeName(file.originalname);
  const ext = path.extname(name).toLowerCase();
  const allowedExt: readonly string[] =
    kind === "image" ? UPLOAD_LIMITS.imageExtensions : UPLOAD_LIMITS.documentExtensions;
  const allowedMime: readonly string[] =
    kind === "image" ? UPLOAD_LIMITS.imageMimeTypes : UPLOAD_LIMITS.documentMimeTypes;
  if (!allowedExt.includes(ext)) throw invalid("validation.fileType");
  if (!allowedMime.includes(file.mimetype)) throw invalid("validation.fileType");

  const detected = detectMime(file.buffer);
  // Real content must match both the declared mime and the extension family.
  if (!detected || detected !== file.mimetype) throw invalid("validation.fileContent");
  const extOk =
    (detected === "image/jpeg" && (ext === ".jpg" || ext === ".jpeg")) ||
    (detected === "image/png" && ext === ".png") ||
    (detected === "image/webp" && ext === ".webp") ||
    (detected === "application/pdf" && ext === ".pdf");
  if (!extOk) throw invalid("validation.fileContent");
  return { kind, mime: detected, name };
}

export async function storeUpload(
  kind: unknown,
  file: Express.Multer.File | undefined,
): Promise<UploadedFileInput> {
  const v = validateUpload(kind, file);
  if (!env.cloudinaryConfigured) {
    throw new AppError(503, "UPLOADS_NOT_CONFIGURED", "File uploads are not configured");
  }
  configureCloudinary();
  const f = file!;
  const result = await new Promise<{ secure_url: string; public_id: string }>((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder: `huurbaken/${v.kind}`,
        // Tags make orphaned public uploads (never attached to a lead) findable for periodic cleanup.
        tags: ["huurbaken", "public-upload"],
        context: { source: "website" },
        resource_type: v.kind === "document" ? "raw" : "image",
        use_filename: false,
        unique_filename: true,
        overwrite: false,
      },
      (err, res) =>
        err || !res ? reject(err ?? new Error("Empty Cloudinary response")) : resolve(res),
    );
    stream.end(f.buffer);
  }).catch((err: unknown) => {
    logger.error(
      { err: err instanceof Error ? err.message : String(err) },
      "Cloudinary upload failed",
    );
    throw new AppError(502, "UPLOAD_FAILED", "Could not store the file, please try again");
  });
  return {
    url: result.secure_url,
    publicId: result.public_id,
    kind: v.kind,
    originalName: v.name,
    mimeType: v.mime,
    size: f.size,
  };
}

/**
 * Best-effort removal of Cloudinary assets (e.g. when a lead is deleted). Never throws; failures are logged.
 * NOTE (orphans): files uploaded through POST /uploads but never attached to a lead stay in Cloudinary under
 * `huurbaken/` with tag `public-upload`. Clean them up periodically from the Cloudinary console / Admin API
 * (e.g. delete tag `public-upload` assets older than 7 days that are not referenced by any lead).
 */
export async function deleteCloudinaryAssets(
  assets: { publicId: string; kind: UploadKind }[],
): Promise<void> {
  if (!assets.length) return;
  if (!env.cloudinaryConfigured) {
    logger.warn(
      { count: assets.length },
      "Cloudinary not configured: lead files were not removed from storage",
    );
    return;
  }
  configureCloudinary();
  const results = await Promise.allSettled(
    assets.map((a) =>
      cloudinary.uploader
        .destroy(a.publicId, {
          resource_type: a.kind === "document" ? "raw" : "image",
          invalidate: true,
        })
        .then((r: { result?: string }) => {
          if (r.result !== "ok" && r.result !== "not found")
            throw new Error(`unexpected result "${String(r.result)}"`);
        }),
    ),
  );
  results.forEach((r, i) => {
    if (r.status === "rejected") {
      logger.error(
        {
          publicId: assets[i]!.publicId,
          err: r.reason instanceof Error ? r.reason.message : String(r.reason),
        },
        "failed to delete Cloudinary asset",
      );
    }
  });
}
