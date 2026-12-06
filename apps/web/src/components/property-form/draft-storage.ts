import { generateIdempotencyKey } from "@/lib/api/public";
import { sanitizeDraft, type Draft } from "./draft";

const DRAFT_KEY = "hb_lead_draft_v1";
const KEY_KEY = "hb_lead_key_v1";

const storage = {
  get: (k: string): string | null => {
    try {
      return sessionStorage.getItem(k);
    } catch {
      return null;
    }
  },
  set: (k: string, v: string) => {
    try {
      sessionStorage.setItem(k, v);
    } catch {
      /* storage unavailable */
    }
  },
  del: (k: string) => {
    try {
      sessionStorage.removeItem(k);
    } catch {
      /* storage unavailable */
    }
  },
};

export function readDraft(): Draft | null {
  const raw = storage.get(DRAFT_KEY);
  if (!raw) return null;
  try {
    return sanitizeDraft(JSON.parse(raw));
  } catch {
    storage.del(DRAFT_KEY); // corrupt: drop it so it can never trip the form again
    return null;
  }
}

export function writeDraft(step: number, values: Record<string, unknown>) {
  storage.set(DRAFT_KEY, JSON.stringify({ step, values }));
}

/** Forgets the draft and its idempotency key after a successful submission. */
export function clearStoredSubmission() {
  storage.del(DRAFT_KEY);
  storage.del(KEY_KEY);
}

/** Idempotency key bound to the exact payload: same data => same key (safe retry), edited data => new key. */
export function keyFor(fp: string): string {
  try {
    const stored = JSON.parse(storage.get(KEY_KEY) ?? "null") as {
      key?: string;
      fp?: string;
    } | null;
    if (stored && typeof stored.key === "string" && stored.fp === fp) return stored.key;
  } catch {
    /* regenerate */
  }
  const key = generateIdempotencyKey();
  storage.set(KEY_KEY, JSON.stringify({ key, fp }));
  return key;
}
