import type { Metadata } from "next";
import { EmptyState, PageShell } from "@/components/page-shell";

export const metadata: Metadata = { title: "Tax and refund" };

export default function Page() {
  return (
    <PageShell
      title="Tax and refund"
      lead="Tax withheld from your pay versus tax you actually owe, year by year. Estimates only."
    >
      <EmptyState
        title="Nothing to estimate yet"
        description="Add a work term to your plan and your refund estimate, and when it should arrive, will show here."
      />
    </PageShell>
  );
}
