import {
  API_PATHS,
  type ApiResponse,
  type ContactMessageInput,
  type CreateLeadInput,
  type CreateLeadResultDto,
  type UploadKind,
  type UploadedFileInput,
} from "@huurbaken/shared";
import { ApiError, apiRequest, PUBLIC_API_BASE } from "./client";

/** Generates a v4 UUID; falls back when crypto.randomUUID is unavailable (insecure contexts). */
export function generateIdempotencyKey(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function")
    return crypto.randomUUID();
  const b = crypto.getRandomValues(new Uint8Array(16));
  b[6] = (b[6] & 0x0f) | 0x40;
  b[8] = (b[8] & 0x3f) | 0x80;
  const h = Array.from(b, (x) => x.toString(16).padStart(2, "0")).join("");
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
}

const REQUEST_TIMEOUT_MS = 30_000;
const timeoutSignal = (): AbortSignal | undefined =>
  typeof AbortSignal !== "undefined" && typeof AbortSignal.timeout === "function"
    ? AbortSignal.timeout(REQUEST_TIMEOUT_MS)
    : undefined;

/**
 * POST /leads. The same idempotency key must be reused when retrying the same submission.
 * A timeout surfaces as a network error (status 0) so the UI offers a safe retry with the same key.
 */
export async function createLead(
  payload: CreateLeadInput,
  idempotencyKey: string,
): Promise<CreateLeadResultDto> {
  const { data } = await apiRequest<CreateLeadResultDto>(API_PATHS.leads, {
    method: "POST",
    body: payload,
    headers: { "Idempotency-Key": idempotencyKey },
    signal: timeoutSignal(),
  });
  if (!data || typeof data.leadNumber !== "string" || !data.leadNumber) {
    throw new ApiError(502, "INVALID_RESPONSE", "Unexpected response from server");
  }
  return data;
}

export async function sendContactMessage(payload: ContactMessageInput): Promise<void> {
  await apiRequest<unknown>(API_PATHS.contact, {
    method: "POST",
    body: payload,
    signal: timeoutSignal(),
  });
}

export interface UploadHandle {
  promise: Promise<UploadedFileInput>;
  abort: () => void;
}

/** POST /uploads via XHR so we get upload progress (fetch has none). */
export function uploadFile(
  file: File,
  kind: UploadKind,
  onProgress: (percent: number) => void,
): UploadHandle {
  const xhr = new XMLHttpRequest();
  const promise = new Promise<UploadedFileInput>((resolve, reject) => {
    xhr.open("POST", PUBLIC_API_BASE + API_PATHS.uploads);
    xhr.setRequestHeader("Accept", "application/json");
    xhr.withCredentials = false;
    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable) onProgress(Math.min(99, Math.round((e.loaded / e.total) * 100)));
    };
    xhr.onerror = () => reject(new ApiError(0, "NETWORK_ERROR", "Network error"));
    xhr.ontimeout = () => reject(new ApiError(0, "NETWORK_ERROR", "Timeout"));
    xhr.onabort = () => reject(new ApiError(0, "ABORTED", "Aborted"));
    xhr.onload = () => {
      let json: ApiResponse<UploadedFileInput> | null = null;
      try {
        json = JSON.parse(xhr.responseText) as ApiResponse<UploadedFileInput>;
      } catch {
        json = null;
      }
      if (xhr.status >= 200 && xhr.status < 300 && json && json.success) {
        onProgress(100);
        resolve(json.data);
      } else {
        const e = json && !json.success ? json.error : undefined;
        reject(
          new ApiError(xhr.status, e?.code ?? "UNKNOWN", e?.message ?? xhr.statusText, e?.details),
        );
      }
    };
    const body = new FormData();
    // Text fields before the file so streaming multipart parsers see `kind` first.
    body.append("kind", kind);
    body.append("file", file, file.name);
    xhr.timeout = 120_000;
    xhr.send(body);
  });
  return { promise, abort: () => xhr.abort() };
}
