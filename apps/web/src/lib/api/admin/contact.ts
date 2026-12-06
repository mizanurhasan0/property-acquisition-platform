import type { ContactMessageDto, ContactMessageStatus } from "@huurbaken/shared";
import { API_PATHS } from "@huurbaken/shared";
import { admin, adminList, type Query } from "./core";

export const listContact = (query: Query, signal?: AbortSignal) =>
  adminList<ContactMessageDto>(API_PATHS.contact, query, signal);

export async function updateContactStatus(id: string, status: ContactMessageStatus): Promise<void> {
  await admin<unknown>(API_PATHS.contactStatus(id), { method: "PATCH", body: { status } });
}

/** Lightweight unread (status=new) count for the sidebar badge. Returns null when the endpoint is unavailable. */
export async function unreadContactCount(signal?: AbortSignal): Promise<number | null> {
  try {
    const { meta, data } = await admin<ContactMessageDto[]>(API_PATHS.contact, {
      query: { status: "new", limit: 1, page: 1 },
      signal,
    });
    return meta?.total ?? data.length;
  } catch (e) {
    if (e instanceof DOMException && e.name === "AbortError") throw e;
    return null;
  }
}
