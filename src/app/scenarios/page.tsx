import type { Metadata } from "next";
import { PageShell } from "@/components/page-shell";
import { ScenarioList } from "@/components/scenarios/scenario-list";

export const metadata: Metadata = { title: "Scenarios" };

export default function Page() {
  return (
    <PageShell
      title="Scenarios"
      lead="Saved versions of your plan, like a different city or a longer work term, next to your plan now."
    >
      <ScenarioList />
    </PageShell>
  );
}
