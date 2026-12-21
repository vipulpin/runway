"use client";

import Link from "next/link";
import { EmptyState, PageShell } from "@/components/page-shell";
import { Button } from "@/components/ui/button";

/**
 * Shown when a page crashes. The saved plan is untouched (it lives in this browser), so the
 * message says so and offers a retry or a backup.
 */
export default function Error({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <PageShell
      title="Something went wrong"
      lead="This page hit a problem. Your saved plan is safe in this browser."
    >
      <EmptyState
        title="Try again"
        description="Trying again usually fixes it. If it keeps happening, export your plan from the Profile page as a backup."
        action={
          <div className="flex flex-wrap gap-3">
            <Button onClick={reset}>Try again</Button>
            <Button asChild variant="secondary">
              <Link href="/profile">Go to Profile</Link>
            </Button>
          </div>
        }
      />
    </PageShell>
  );
}
