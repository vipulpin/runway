import type { Metadata } from "next";
import { PageShell } from "@/components/page-shell";
import { Dashboard } from "@/components/plan/dashboard";
import { aiConfig } from "@/ai/config";

export const metadata: Metadata = { title: "Your plan" };

export default function Page() {
  return (
    <PageShell title="Your plan">
      <Dashboard aiEnabled={aiConfig().enabled} />
    </PageShell>
  );
}
