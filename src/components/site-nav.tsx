"use client";

import { Menu, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useId, useState } from "react";
import { APP_ROUTES } from "@/lib/routes";
import { cn } from "@/lib/utils";

/**
 * Main navigation. On narrow screens the links fold behind a Menu button (a disclosure, so the
 * nav landmark is always there); from 768 px they show in a row.
 */
export function SiteNav() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const listId = useId();

  // Escape closes the open menu and returns focus to its button.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpen(false);
      document.getElementById(`${listId}-button`)?.focus();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, listId]);
  return (
    <nav aria-label="Main">
      <button
        id={`${listId}-button`}
        type="button"
        className="inline-flex min-h-11 items-center gap-2 rounded-input px-3 text-sm font-medium md:hidden"
        aria-expanded={open}
        aria-controls={listId}
        onClick={() => setOpen((o) => !o)}
      >
        {open ? (
          <X aria-hidden="true" className="size-4" />
        ) : (
          <Menu aria-hidden="true" className="size-4" />
        )}
        Menu
      </button>
      <ul
        id={listId}
        className={cn(
          "items-center gap-1 md:flex",
          open
            ? "absolute inset-x-0 top-full z-30 flex flex-col items-stretch border-b border-border bg-bg px-4 py-2 shadow-card md:static md:flex-row md:items-center md:border-0 md:p-0 md:shadow-none"
            : "hidden",
        )}
      >
        {APP_ROUTES.filter((r) => r.inNav).map((route) => {
          const current = pathname === route.path;
          return (
            <li key={route.path}>
              <Link
                href={route.path}
                aria-current={current ? "page" : undefined}
                onClick={() => setOpen(false)}
                className={cn(
                  "inline-flex min-h-11 w-full items-center rounded-input px-3 text-sm transition-colors duration-[120ms] md:min-h-9 md:w-auto",
                  current ? "bg-ink/5 font-medium text-ink" : "text-muted hover:text-ink",
                )}
              >
                {route.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
