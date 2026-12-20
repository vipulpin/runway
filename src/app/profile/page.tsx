import type { Metadata } from "next";
import Link from "next/link";
import { EmptyState, PageShell } from "@/components/page-shell";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = { title: "Profile" };

export default function Page() {
  return (
    <PageShell
      title="Profile"
      lead="Your school, program, province and defaults. Saved in this browser."
    >
      <EmptyState
        title="No profile yet"
        description="Your profile is created when you build your first plan. You can add co-op history and defaults here later."
        action={
          <Button asChild>
            <Link href="/start">Build my plan — 1 minute</Link>
          </Button>
        }
      />
    </PageShell>
  );
}
