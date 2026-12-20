import type { Metadata } from "next";
import Link from "next/link";
import { EmptyState, PageShell } from "@/components/page-shell";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <PageShell title="Page not found" lead="That page doesn't exist, or it moved.">
      <EmptyState
        title="Try the home page"
        description="Start from the home page, or use the menu above."
        action={
          <Button asChild variant="secondary">
            <Link href="/">Go to the home page</Link>
          </Button>
        }
      />
    </PageShell>
  );
}
