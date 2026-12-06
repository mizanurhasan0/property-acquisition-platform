import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getServerSession } from "@/lib/api/admin-server";
import { LoginForm } from "@/components/admin/login-form";

export const metadata: Metadata = { title: "Sign in" };
export const dynamic = "force-dynamic";

const REASONS: Record<string, string> = {
  expired: "Your session has expired. Please sign in again.",
  idle: "You were signed out after a period of inactivity.",
  password: "Your password was changed. Please sign in again.",
};

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ reason?: string }>;
}) {
  if (await getServerSession()) redirect("/admin");
  const { reason } = await searchParams;
  const notice = reason ? REASONS[reason] : undefined;
  return (
    <main className="grid min-h-dvh lg:grid-cols-2">
      <section className="relative hidden flex-col justify-between bg-ink-deep p-12 text-cream lg:flex">
        <p className="flex items-baseline gap-2">
          <span className="font-heading text-4xl font-semibold">Huurbaken</span>
          <span className="text-[10px] font-medium uppercase tracking-[0.18em] text-brand-soft">
            Admin
          </span>
        </p>
        <div>
          <span aria-hidden className="mb-6 block h-px w-16 bg-brand" />
          <p className="max-w-md font-heading text-5xl font-medium leading-tight">
            Every lead, handled with care.
          </p>
          <p className="mt-4 max-w-sm text-sm text-cream/70">
            Review incoming property submissions, track their progress and keep owners informed.
          </p>
        </div>
        <p className="text-xs text-cream/50">Restricted area. Authorised team members only.</p>
      </section>
      <section className="flex items-center justify-center px-5 py-12">
        <div className="w-full max-w-sm">
          <p className="mb-8 flex items-baseline gap-2 lg:hidden">
            <span className="font-heading text-3xl font-semibold text-ink">Huurbaken</span>
            <span className="text-[10px] font-medium uppercase tracking-[0.18em] text-brand-dark">
              Admin
            </span>
          </p>
          <h1 className="text-4xl font-semibold text-ink">Sign in</h1>
          <p className="mb-8 mt-2 text-sm text-muted">
            Use your team account to access the dashboard.
          </p>
          {notice && (
            <p
              role="status"
              className="mb-5 rounded-xl border border-brand/30 bg-brand-soft/60 px-3.5 py-3 text-sm text-[#6e2c14]"
            >
              {notice}
            </p>
          )}
          <LoginForm />
        </div>
      </section>
    </main>
  );
}
