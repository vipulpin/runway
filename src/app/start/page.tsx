import type { Metadata } from "next";
import { PageShell } from "@/components/page-shell";
import { SetupFlow } from "@/components/setup/setup-flow";

export const metadata: Metadata = { title: "Set up your profile" };

export default function Page() {
  return (
    <PageShell
      title="Set up your profile"
      lead="Five short steps: school, terms, where you live, costs and pay. Then your chart."
    >
      <SetupFlow />
    </PageShell>
  );
}
