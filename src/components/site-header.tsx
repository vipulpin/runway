import Link from "next/link";
import { CommandPalette } from "@/components/command-palette";
import { SiteNav } from "@/components/site-nav";
import { ThemeToggle } from "@/components/theme-toggle";

export function SiteHeader() {
  return (
    <header className="relative border-b border-border">
      <div className="mx-auto flex max-w-5xl items-center justify-between gap-x-6 gap-y-2 px-4 py-3 sm:px-6">
        <Link
          href="/"
          className="inline-flex min-h-9 items-center rounded-input text-lg font-semibold tracking-tight"
        >
          Runway
        </Link>
        <div className="flex min-w-0 items-center gap-2">
          <SiteNav />
          <CommandPalette />
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}
