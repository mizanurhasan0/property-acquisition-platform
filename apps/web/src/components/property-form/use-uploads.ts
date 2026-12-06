"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { UPLOAD_LIMITS, type UploadKind, type UploadedFileInput } from "@huurbaken/shared";
import { ApiError } from "@/lib/api/client";
import { uploadFile } from "@/lib/api/public";

export type UploadErrorKey = "network" | "rate" | "rejected" | "unavailable" | "server";
export type RejectReason = "type" | "size" | "count" | "empty";

export interface UploadItem {
  id: string;
  file: File;
  kind: UploadKind;
  previewUrl?: string;
  status: "uploading" | "done" | "error";
  progress: number;
  error?: UploadErrorKey;
  descriptor?: UploadedFileInput;
}
export interface Rejection {
  name: string;
  reason: RejectReason;
}

const extOf = (name: string) => {
  const i = name.lastIndexOf(".");
  return i >= 0 ? name.slice(i).toLowerCase() : "";
};

function validateFile(file: File, kind: UploadKind): RejectReason | null {
  const mimes: readonly string[] =
    kind === "image" ? UPLOAD_LIMITS.imageMimeTypes : UPLOAD_LIMITS.documentMimeTypes;
  const exts: readonly string[] =
    kind === "image" ? UPLOAD_LIMITS.imageExtensions : UPLOAD_LIMITS.documentExtensions;
  if (!mimes.includes(file.type) || !exts.includes(extOf(file.name))) return "type";
  if (file.size === 0) return "empty";
  if (file.size > UPLOAD_LIMITS.maxFileBytes) return "size";
  return null;
}

const toErrorKey = (e: unknown): UploadErrorKey => {
  if (e instanceof ApiError) {
    if (e.status === 0) return "network";
    if (e.status === 429) return "rate";
    if (e.status === 503 && e.code === "UPLOADS_NOT_CONFIGURED") return "unavailable";
    if (e.status === 400 || e.status === 413 || e.status === 415 || e.status === 422)
      return "rejected";
  }
  return "server";
};

let counter = 0;

/** Manages client-side file validation + immediate uploads. Blobs live only in memory, never in storage. */
export function useUploads() {
  const [items, setItems] = useState<UploadItem[]>([]);
  const itemsRef = useRef<UploadItem[]>([]);
  const aborts = useRef(new Map<string, () => void>());

  const commit = useCallback((next: UploadItem[]) => {
    itemsRef.current = next;
    setItems(next);
  }, []);
  const patch = useCallback(
    (id: string, p: Partial<UploadItem>) => {
      commit(itemsRef.current.map((it) => (it.id === id ? { ...it, ...p } : it)));
    },
    [commit],
  );

  const start = useCallback(
    (item: UploadItem) => {
      const handle = uploadFile(item.file, item.kind, (progress) => patch(item.id, { progress }));
      aborts.current.set(item.id, handle.abort);
      handle.promise
        .then((descriptor) =>
          patch(item.id, { status: "done", progress: 100, descriptor, error: undefined }),
        )
        .catch((e: unknown) => {
          if (e instanceof ApiError && e.code === "ABORTED") return;
          patch(item.id, { status: "error", error: toErrorKey(e) });
        })
        .finally(() => aborts.current.delete(item.id));
    },
    [patch],
  );

  const addFiles = useCallback(
    (files: File[], kind: UploadKind): Rejection[] => {
      const rejections: Rejection[] = [];
      const max = kind === "image" ? UPLOAD_LIMITS.maxImages : UPLOAD_LIMITS.maxDocuments;
      let count = itemsRef.current.filter((i) => i.kind === kind).length;
      const added: UploadItem[] = [];
      for (const file of files) {
        const reason = validateFile(file, kind);
        if (reason) {
          rejections.push({ name: file.name, reason });
          continue;
        }
        if (count >= max) {
          rejections.push({ name: file.name, reason: "count" });
          continue;
        }
        count += 1;
        added.push({
          id: `u${++counter}`,
          file,
          kind,
          previewUrl: kind === "image" ? URL.createObjectURL(file) : undefined,
          status: "uploading",
          progress: 0,
        });
      }
      if (added.length) {
        commit([...itemsRef.current, ...added]);
        added.forEach(start);
      }
      return rejections;
    },
    [commit, start],
  );

  const remove = useCallback(
    (id: string) => {
      aborts.current.get(id)?.();
      aborts.current.delete(id);
      const it = itemsRef.current.find((i) => i.id === id);
      if (it?.previewUrl) URL.revokeObjectURL(it.previewUrl);
      commit(itemsRef.current.filter((i) => i.id !== id));
    },
    [commit],
  );

  const retry = useCallback(
    (id: string) => {
      const it = itemsRef.current.find((i) => i.id === id);
      if (!it || it.status !== "error") return;
      const next = { ...it, status: "uploading" as const, progress: 0, error: undefined };
      commit(itemsRef.current.map((i) => (i.id === id ? next : i)));
      start(next);
    },
    [commit, start],
  );

  /** Drops every failed item (they are not attached to the request). */
  const removeFailed = useCallback(() => {
    const failed = itemsRef.current.filter((i) => i.status === "error");
    failed.forEach((i) => i.previewUrl && URL.revokeObjectURL(i.previewUrl));
    if (failed.length) commit(itemsRef.current.filter((i) => i.status !== "error"));
  }, [commit]);

  const reset = useCallback(() => {
    aborts.current.forEach((a) => a());
    aborts.current.clear();
    itemsRef.current.forEach((i) => i.previewUrl && URL.revokeObjectURL(i.previewUrl));
    commit([]);
  }, [commit]);

  useEffect(() => {
    const abortMap = aborts.current;
    return () => {
      abortMap.forEach((a) => a());
      abortMap.clear();
      itemsRef.current.forEach((i) => i.previewUrl && URL.revokeObjectURL(i.previewUrl));
    };
  }, []);

  const descriptors = useMemo(
    () =>
      items
        .filter((i) => i.status === "done" && i.descriptor)
        .map((i) => i.descriptor as UploadedFileInput),
    [items],
  );
  return {
    items,
    addFiles,
    remove,
    retry,
    reset,
    removeFailed,
    descriptors,
    pending: items.some((i) => i.status === "uploading"),
    hasFailed: items.some((i) => i.status === "error"),
    /** Failed uploads worth warning about; "uploads not available" is a known state, not a user mistake. */
    needsAttention: items.some((i) => i.status === "error" && i.error !== "unavailable"),
    /** True once the server told us uploads are switched off. */
    unavailable: items.some((i) => i.error === "unavailable"),
  };
}
