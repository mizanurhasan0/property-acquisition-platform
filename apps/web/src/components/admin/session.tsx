"use client";
import * as React from "react";
import type { AdminDto } from "@huurbaken/shared";
import { setCsrfToken } from "@/lib/api/client";

interface SessionValue {
  admin: AdminDto;
}
const Ctx = React.createContext<SessionValue | null>(null);

export function SessionProvider({
  admin,
  csrfToken,
  children,
}: {
  admin: AdminDto;
  csrfToken: string;
  children: React.ReactNode;
}) {
  // Set synchronously so child effects (data fetches) already have the CSRF token.
  setCsrfToken(csrfToken);
  const value = React.useMemo(() => ({ admin }), [admin]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useSession(): SessionValue {
  const v = React.useContext(Ctx);
  if (!v) throw new Error("useSession must be used inside SessionProvider");
  return v;
}
