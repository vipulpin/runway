import type { Metadata } from "next";
import Link from "next/link";
import { PageShell } from "@/components/page-shell";

export const metadata: Metadata = { title: "Privacy" };

const sectionClass = "rounded-card border border-border bg-surface p-6 shadow-card";
const listClass = "mt-3 grid list-disc gap-2 pl-5 text-muted";

/** Plain-English privacy page. Keep it in step with the short list on the Settings page. */
export default function PrivacyPage() {
  return (
    <PageShell
      title="Privacy"
      lead="Runway has no accounts. Your plan lives in your browser, and the little that leaves it is listed here."
    >
      <div className="grid max-w-prose gap-6">
        <section aria-labelledby="stored-title" className={sectionClass}>
          <h2 id="stored-title" className="text-xl font-semibold">
            What stays in your browser
          </h2>
          <ul className={listClass}>
            <li>
              Your profile, terms, amounts, saved scenarios and settings are saved in this
              browser&apos;s local storage. They are not sent to a Runway server.
            </li>
            <li>
              Clearing your browser data, or using Delete on the Profile page, removes them for
              good. Export a backup from the{" "}
              <Link href="/profile" className="underline underline-offset-4 hover:text-ink">
                Profile page
              </Link>{" "}
              if you want to keep a copy.
            </li>
          </ul>
        </section>

        <section aria-labelledby="ai-title" className={sectionClass}>
          <h2 id="ai-title" className="text-xl font-semibold">
            What goes to the AI
          </h2>
          <ul className={listClass}>
            <li>
              The one-line summary on your plan and &ldquo;Ask your plan&rdquo; send your
              plan&apos;s numbers (terms, amounts, province, city) and your question to Google
              Gemini, through Runway&apos;s server. Nothing else in the app uses AI.
            </li>
            <li>
              Before anything is sent, job titles, company names and the names of one-time items are
              removed. Anything you type into the question itself is sent as written, so leave out
              anything you don&apos;t want to share.
            </li>
            <li>
              On Gemini&apos;s free tier, Google may use what it receives to improve its products.
              Runway does not store your questions or the answers.
            </li>
            <li>
              The AI only reads questions and puts results into words. Every number comes from the
              app&apos;s own calculations, and any AI sentence with a number the app didn&apos;t
              produce is replaced.
            </li>
          </ul>
        </section>

        <section aria-labelledby="stats-title" className={sectionClass}>
          <h2 id="stats-title" className="text-xl font-semibold">
            Visit counts
          </h2>
          <ul className={listClass}>
            <li>
              Vercel Web Analytics and Speed Insights count visits anonymously: which pages are
              viewed, country, device type and page speed.
            </li>
            <li>
              No cookies and no user IDs. Plan details are never put in page addresses, so they
              never reach these stats.
            </li>
            <li>
              Vercel, which hosts the site, keeps short-lived server logs (such as IP addresses) to
              run and protect it. Runway uses your IP address only to limit how often the AI can be
              asked. It is held only in the server&apos;s memory, never written to disk, and is gone
              when the server restarts.
            </li>
          </ul>
        </section>

        <section aria-labelledby="never-title" className={sectionClass}>
          <h2 id="never-title" className="text-xl font-semibold">
            What Runway never does
          </h2>
          <ul className={listClass}>
            <li>No ads, no selling of data, and no tracking across other sites.</li>
            <li>No sign-up, so no names or email addresses are collected.</li>
          </ul>
        </section>

        <p className="text-sm text-muted">
          Questions? Open an issue on the project&apos;s{" "}
          <a
            href="https://github.com/vipulpin/runway"
            className="underline underline-offset-4 hover:text-ink"
          >
            GitHub page
          </a>
          .
        </p>
      </div>
    </PageShell>
  );
}
