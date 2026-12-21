import type { Metadata } from "next";
import { PageShell } from "@/components/page-shell";
import { Profile } from "@/components/profile/profile";

export const metadata: Metadata = { title: "Profile" };

export default function Page() {
  return (
    <PageShell
      title="Profile"
      lead="Your school, province and defaults. Saved only in this browser."
    >
      <Profile />
    </PageShell>
  );
}
