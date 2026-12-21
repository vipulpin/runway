import type { Metadata } from "next";
import { PageShell } from "@/components/page-shell";
import { TaxView } from "@/components/tax/tax-view";

export const metadata: Metadata = { title: "Tax and refund" };

export default function Page() {
  return (
    <PageShell
      title="Tax and refund"
      lead="Tax taken off your pay versus tax you actually owe, year by year. Estimates only."
    >
      <TaxView />
    </PageShell>
  );
}
