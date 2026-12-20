import type { Metadata } from "next";
import Link from "next/link";
import { EmptyState, PageShell } from "@/components/page-shell";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = { title: "Your plan" };

export default function Page() {
  return (
    <PageShell
      title="Your plan"
      lead="Your balance, month by month, across every study and work term."
    >
      <EmptyState
        title="No plan yet"
        description="Answer five quick questions and your balance chart appears here."
        action={
          <Button asChild>
            <Link href="/start">Build my plan — 1 minute</Link>
          </Button>
        }
      />
    </PageShell>
  );
}
