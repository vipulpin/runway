import type { Metadata } from "next";
import { PageShell } from "@/components/page-shell";
import { OfferComparer } from "@/components/offers/offer-comparer";

export const metadata: Metadata = { title: "Compare offers" };

export default function Page() {
  return (
    <PageShell
      title="Compare offers"
      lead="Put two or three co-op offers side by side: pay, hours, city, rent and bonus."
    >
      <OfferComparer />
    </PageShell>
  );
}
