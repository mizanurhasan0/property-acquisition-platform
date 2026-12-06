/* eslint-disable react-hooks/set-state-in-effect -- intentional client-side data/hydration patterns */
"use client";
import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { BarChart3, LayoutDashboard, LogOut, Mail, Menu, Settings, Users, X } from "lucide-react";
import * as D from "@radix-ui/react-dialog";
import { cn } from "@/lib/utils";
import { logout } from "@/lib/api/admin";
import { useSession } from "./session";
import { Spinner } from "./ui/spinner";
import { useToast } from "./ui/toast";
import { UnreadProvider, useUnread } from "./unread";
import { IdleGuard } from "./idle-guard";

const NAV = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard, exact: true },
  { href: "/admin/leads", label: "Leads", icon: Users },
  { href: "/admin/messages", label: "Messages", icon: Mail, badge: true },
  { href: "/admin/analytics", label: "Analytics", icon: BarChart3 },
  { href: "/admin/settings", label: "Settings", icon: Settings },
] as const;

function Wordmark() {
  return (
    <Link href="/admin" className="flex items-baseline gap-2 rounded px-1">
      <span className="font-heading text-3xl font-semibold text-cream">Huurbaken</span>
      <span className="text-[10px] font-medium uppercase tracking-[0.18em] text-brand-soft">
        Admin
      </span>
    </Link>
  );
}

function NavList({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  const { count } = useUnread();
  return (
    <nav aria-label="Main" className="flex-1 px-3 py-4">
      <ul className="space-y-1">
        {NAV.map((item) => {
          const { href, label, icon: Icon } = item;
          const exact = "exact" in item && item.exact;
          const active = exact
            ? pathname === href
            : pathname === href || pathname.startsWith(`${href}/`);
          const badge = "badge" in item && item.badge && count ? count : 0;
          return (
            <li key={href}>
              <Link
                href={href}
                onClick={onNavigate}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex items-center gap-3 rounded-full px-4 py-2.5 text-sm transition-colors",
                  active
                    ? "bg-brand font-medium text-white"
                    : "text-cream/75 hover:bg-white/10 hover:text-cream",
                )}
              >
                <Icon aria-hidden className="size-4 shrink-0" />
                <span className="flex-1">{label}</span>
                {badge > 0 && (
                  <span
                    className={cn(
                      "min-w-5 rounded-full px-1.5 py-0.5 text-center text-[11px] font-semibold leading-none",
                      active ? "bg-white text-brand-dark" : "bg-brand text-white",
                    )}
                  >
                    {badge > 99 ? "99+" : badge}
                    <span className="sr-only"> unread</span>
                  </span>
                )}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

function SidebarFooter() {
  return (
    <p className="px-6 pb-5 text-[11px] leading-relaxed text-cream/55">
      Residential acquisition leads, Germany
    </p>
  );
}

export function AdminShell({ children }: { children: React.ReactNode }) {
  return (
    <UnreadProvider>
      <Shell>{children}</Shell>
    </UnreadProvider>
  );
}

function Shell({ children }: { children: React.ReactNode }) {
  const { admin } = useSession();
  const router = useRouter();
  const toast = useToast();
  const pathname = usePathname();
  const [open, setOpen] = React.useState(false);
  const [busy, setBusy] = React.useState(false);
  const menuBtn = React.useRef<HTMLButtonElement>(null);
  React.useEffect(() => setOpen(false), [pathname]);

  async function onLogout() {
    if (busy) return;
    setBusy(true);
    try {
      await logout();
    } catch {
      toast.error("Could not reach the server; the local session was cleared.");
    }
    router.replace("/admin/login");
    router.refresh();
  }

  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[16.5rem_minmax(0,1fr)] print:block">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[90] focus:rounded-full focus:bg-white focus:px-4 focus:py-2 focus:text-ink"
      >
        Skip to content
      </a>
      <aside className="sticky top-0 hidden h-dvh flex-col bg-ink-deep lg:flex print:hidden">
        <div className="flex h-16 items-center border-b border-white/10 px-5">
          <Wordmark />
        </div>
        <NavList />
        <SidebarFooter />
      </aside>

      <D.Root open={open} onOpenChange={setOpen}>
        <D.Portal>
          <D.Overlay className="fixed inset-0 z-50 bg-ink-deep/55 lg:hidden" />
          <D.Content
            aria-describedby={undefined}
            onCloseAutoFocus={(e) => {
              e.preventDefault();
              menuBtn.current?.focus();
            }}
            className="fixed inset-y-0 left-0 z-50 flex w-72 max-w-[85vw] flex-col bg-ink-deep shadow-xl lg:hidden"
          >
            <D.Title className="sr-only">Navigation</D.Title>
            <div className="flex h-16 items-center justify-between border-b border-white/10 pl-5 pr-2">
              <Wordmark />
              <D.Close
                aria-label="Close navigation"
                className="rounded-full p-2.5 text-cream hover:bg-white/10"
              >
                <X aria-hidden className="size-5" />
              </D.Close>
            </div>
            <NavList onNavigate={() => setOpen(false)} />
            <SidebarFooter />
          </D.Content>
        </D.Portal>
      </D.Root>

      <div className="flex min-w-0 flex-col">
        <div className="sticky top-0 z-30 flex h-16 items-center gap-2 border-b border-line bg-cream/90 px-3 backdrop-blur sm:px-6 print:hidden">
          <button
            ref={menuBtn}
            type="button"
            onClick={() => setOpen(true)}
            aria-label="Open navigation"
            className="rounded-full p-2.5 text-ink hover:bg-sand lg:hidden"
          >
            <Menu aria-hidden className="size-5" />
          </button>
          <div className="ml-auto flex items-center gap-3">
            <div className="min-w-0 text-right leading-tight">
              <p className="max-w-[9rem] truncate text-sm font-medium text-ink sm:max-w-[16rem]">
                {admin.name}
              </p>
              <p className="text-[11px] capitalize text-muted">{admin.role}</p>
            </div>
            <button
              type="button"
              onClick={onLogout}
              disabled={busy}
              className="inline-flex h-10 items-center gap-2 rounded-full border border-ink px-4 text-sm text-ink transition-colors hover:bg-ink hover:text-cream disabled:opacity-60"
            >
              {busy ? <Spinner label="Signing out" /> : <LogOut aria-hidden className="size-4" />}
              <span className="hidden sm:inline">Sign out</span>
              <span className="sr-only sm:hidden">Sign out</span>
            </button>
          </div>
        </div>
        <main
          id="main"
          tabIndex={-1}
          className="min-w-0 flex-1 px-4 py-6 focus:outline-none sm:px-6 sm:py-8 lg:px-10 print:p-0"
        >
          <div className="mx-auto w-full max-w-[1280px]">{children}</div>
        </main>
      </div>
      <IdleGuard />
    </div>
  );
}
