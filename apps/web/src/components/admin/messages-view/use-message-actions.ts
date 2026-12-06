"use client";
import * as React from "react";
import type { ContactMessageDto, ContactMessageStatus } from "@huurbaken/shared";
import { updateContactStatus } from "@/lib/api/admin";
import { useToast } from "../ui/toast";
import { useUnread } from "../unread";
import { errorMessage } from "../use-async";
import { CONTACT_STATUS_LABELS } from "../labels";

/**
 * Open-message drawer state plus optimistic status changes: `fetched` is the server list, the returned
 * `items` apply pending status overrides on top (rolled back if the update fails).
 */
export function useMessageActions(fetched: ContactMessageDto[] | undefined) {
  const toast = useToast();
  const unread = useUnread();
  const [overrides, setOverrides] = React.useState<Record<string, ContactMessageStatus>>({});
  const [pending, setPending] = React.useState<Record<string, boolean>>({});
  const [openId, setOpenId] = React.useState<string | null>(null);

  React.useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- fresh server data supersedes optimistic overrides
    setOverrides({});
  }, [fetched]);

  const items = (fetched ?? []).map((m) =>
    overrides[m._id] ? { ...m, status: overrides[m._id] } : m,
  );
  const open = items.find((m) => m._id === openId) ?? null;
  const openIdx = open ? items.findIndex((m) => m._id === open._id) : -1;

  const setStatus = async (m: ContactMessageDto, next: ContactMessageStatus, silent = false) => {
    if (m.status === next || pending[m._id]) return;
    setOverrides((o) => ({ ...o, [m._id]: next }));
    setPending((p) => ({ ...p, [m._id]: true }));
    try {
      await updateContactStatus(m._id, next);
      if (!silent) toast.success(`Marked as ${CONTACT_STATUS_LABELS[next].toLowerCase()}.`);
      unread.refresh();
    } catch (e) {
      setOverrides((o) => ({ ...o, [m._id]: m.status }));
      toast.error(errorMessage(e, "Could not update the message."));
    } finally {
      setPending((p) => ({ ...p, [m._id]: false }));
    }
  };

  function openMessage(m: ContactMessageDto) {
    setOpenId(m._id);
    if (m.status === "new") void setStatus(m, "read", true);
  }
  function step(d: number) {
    const n = items[openIdx + d];
    if (n) openMessage(n);
  }

  return {
    items,
    open,
    openIdx,
    pending,
    unreadCount: unread.count,
    setStatus,
    openMessage,
    step,
    closeMessage: () => setOpenId(null),
  };
}
