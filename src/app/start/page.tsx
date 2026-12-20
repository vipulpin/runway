import type { Metadata } from "next";
import { EmptyState, PageShell } from "@/components/page-shell";

export const metadata: Metadata = { title: "Build your plan" };

export default function Page() {
  return (
    <PageShell
      title="Build your plan"
      lead="Five quick questions, then your chart. Everything else is optional."
    >
      <EmptyState
        title="Coming soon"
        description="The five setup questions will appear here: province, school, co-op sequence, rent and the money you have now."
      />
    </PageShell>
  );
}
