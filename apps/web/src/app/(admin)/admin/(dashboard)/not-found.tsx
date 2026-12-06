import Link from "next/link";
import { Compass } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/admin/empty-state";
import { Panel } from "@/components/admin/panel";

export const metadata = { title: "Page not found" };

export default function AdminNotFound() {
  return (
    <Panel>
      <EmptyState
        icon={<Compass className="size-5" />}
        title="Page not found"
        description="This admin page does not exist or has moved."
        action={
          <Button asChild size="sm">
            <Link href="/admin">Back to dashboard</Link>
          </Button>
        }
      />
    </Panel>
  );
}
