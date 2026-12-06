import { redirect } from "next/navigation";
import { getServerSession, hasSessionCookie } from "@/lib/api/admin-server";
import { AdminShell } from "@/components/admin/admin-shell";
import { SessionProvider } from "@/components/admin/session";
import { ToastProvider } from "@/components/admin/ui/toast";

export const dynamic = "force-dynamic";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const session = await getServerSession();
  if (!session)
    redirect((await hasSessionCookie()) ? "/admin/login?reason=expired" : "/admin/login");
  return (
    <SessionProvider admin={session.admin} csrfToken={session.csrfToken}>
      <ToastProvider>
        <AdminShell>{children}</AdminShell>
      </ToastProvider>
    </SessionProvider>
  );
}
