import type { Metadata } from "next";
import { PageHeader } from "@/components/admin/page-header";
import { SettingsView } from "@/components/admin/settings-view/settings-view";

export const metadata: Metadata = { title: "Settings" };

export default function SettingsPage() {
  return (
    <>
      <PageHeader
        title="Settings"
        description="Your profile, password and session."
        crumbs={[{ label: "Admin", href: "/admin" }, { label: "Settings" }]}
      />
      <SettingsView />
    </>
  );
}
