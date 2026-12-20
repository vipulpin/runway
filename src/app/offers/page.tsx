import type { Metadata } from "next";
import { EmptyState, PageShell } from "@/components/page-shell";

export const metadata: Metadata = { title: "Compare offers" };

export default function Page() {
  return (
    <PageShell
      title="Compare offers"
      lead="Put two or three co-op offers side by side: pay, hours, city, rent and bonus."
    >
      <EmptyState
        title="No offers yet"
        description="Once you have a plan, add offers here to see how each one changes your take-home pay and your balance at graduation."
      />
    </PageShell>
  );
}
