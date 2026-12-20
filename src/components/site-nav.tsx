"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { APP_ROUTES } from "@/lib/routes";
import { cn } from "@/lib/utils";

export function SiteNav() {
  const pathname = usePathname();
  return (
    <nav aria-label="Main">
      <ul className="flex flex-wrap items-center gap-1">
        {APP_ROUTES.filter((r) => r.inNav).map((route) => {
          const current = pathname === route.path;
          return (
            <li key={route.path}>
              <Link
                href={route.path}
                aria-current={current ? "page" : undefined}
                className={cn(
                  "inline-flex min-h-9 items-center rounded-input px-3 text-sm transition-colors duration-[120ms]",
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
