import type { Metadata } from "next";
import Link from "next/link";
import { EmptyState, PageShell } from "@/components/page-shell";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = { title: "Scenarios" };

export default function Page() {
  return (
    <PageShell
      title="Scenarios"
      lead="Save versions of your plan and compare them, like a different city or a longer work term."
    >
      <EmptyState
        title="No scenarios yet"
        description="Save your first scenario from your plan, and it will be listed here."
        action={
          <Button asChild>
            <Link href="/start">Build my plan — 1 minute</Link>
          </Button>
        }
      />
    </PageShell>
  );
}
