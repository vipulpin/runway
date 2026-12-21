import Link from "next/link";

export function SiteFooter() {
  return (
    <footer className="border-t border-border">
      <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-2 px-4 py-6 text-sm text-muted sm:px-6">
        {/* Said once, calmly: estimates are labelled, never presented as advice. */}
        <p>Estimates only. Not tax or financial advice.</p>
        <div className="flex gap-4">
          <Link
            href="/privacy"
            className="rounded-input underline underline-offset-4 hover:text-ink"
          >
            Privacy
          </Link>
          <Link
            href="/settings"
            className="rounded-input underline underline-offset-4 hover:text-ink"
          >
            Settings
          </Link>
        </div>
      </div>
    </footer>
  );
}
