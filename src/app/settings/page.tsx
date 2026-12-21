import type { Metadata } from "next";
import { PageShell } from "@/components/page-shell";
import { AppearanceSettings } from "@/components/settings/appearance-settings";

export const metadata: Metadata = { title: "Settings and privacy" };

export default function SettingsPage() {
  return (
    <PageShell title="Settings and privacy">
      <div className="grid gap-6">
        <AppearanceSettings />
        <section
          aria-labelledby="privacy-title"
          className="rounded-card border border-border bg-surface p-6 shadow-card"
        >
          <h2 id="privacy-title" className="text-xl font-semibold">
            Privacy
          </h2>
          <ul className="mt-3 grid list-disc gap-2 pl-5 text-muted">
            <li>Your plan and settings are saved only in this browser.</li>
            <li>
              Runway counts visits anonymously with Vercel Web Analytics: which pages are viewed,
              country, device type and page speed. No cookies, nothing that identifies you, and
              nothing from your plan.
            </li>
            <li>No ads, and no selling or sharing of data.</li>
            <li>
              Clearing your browser data deletes your plan. Export a backup from the Profile page.
            </li>
          </ul>
        </section>
      </div>
    </PageShell>
  );
}
