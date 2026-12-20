import type { Metadata } from "next";
import { EmptyState, PageShell } from "@/components/page-shell";

export const metadata: Metadata = { title: "Savings" };

export default function Page() {
  return (
    <PageShell
      title="Savings"
      lead="Where extra money could go: next term first, then an emergency fund, TFSA, RRSP or FHSA. Explained, not advice."
    >
      <EmptyState
        title="Nothing to split yet"
        description="When your plan shows money left over, you'll see a suggested order for it here."
      />
    </PageShell>
  );
}
