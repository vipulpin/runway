import type { Metadata } from "next";
import { PageShell } from "@/components/page-shell";
import { SavingsView } from "@/components/savings/savings-view";

export const metadata: Metadata = { title: "Savings" };

export default function Page() {
  return (
    <PageShell
      title="Savings"
      lead="Where extra money could go: next term first, then an emergency fund, TFSA, FHSA or RRSP. Explained, not advice."
    >
      <SavingsView />
    </PageShell>
  );
}
