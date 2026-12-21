import type { Metadata } from "next";
import { FirstRun } from "@/components/first-run/first-run";
import { PageShell } from "@/components/page-shell";

export const metadata: Metadata = { title: "Build your plan" };

export default function Page() {
  return (
    <PageShell
      title="Build your plan"
      lead="Five quick questions, then your chart. Everything else is optional."
    >
      <FirstRun />
    </PageShell>
  );
}
