"use client";

import { Search } from "lucide-react";
import { useTheme } from "next-themes";
import { useRouter } from "next/navigation";
import { Dialog } from "radix-ui";
import { useEffect, useId, useMemo, useState } from "react";
import { termLabel } from "@/engine/months";
import type { Term } from "@/engine/schema";
import { Button } from "@/components/ui/button";
import { APP_ROUTES } from "@/lib/routes";
import { cn } from "@/lib/utils";
import { usePlanStore } from "@/store/plan";
import { usePreferences } from "@/store/preferences";
import { useScenarioStore } from "@/store/scenarios";
import { useUiStore } from "@/store/ui";

interface Command {
  id: string;
  group: "Pages" | "Terms" | "Actions";
  label: string;
  keywords?: string;
  run: () => void;
}

/**
 * ⌘K / Ctrl+K command palette (docs/04): jump to a page or a term, save a scenario, switch theme.
 * Built on the ARIA combobox + listbox pattern, so it works with a keyboard and screen readers.
 */
export function CommandPalette() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() === "k" && (e.metaKey || e.ctrlKey) && !e.altKey) {
        e.preventDefault();
        setOpen((o) => !o);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Trigger asChild>
        <Button variant="ghost" size="icon" aria-label="Search and commands (Ctrl+K)">
          <Search aria-hidden="true" />
        </Button>
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40 bg-ink/30 data-[state=open]:animate-in data-[state=open]:fade-in-0" />
        <Dialog.Content
          aria-describedby={undefined}
          className="fixed top-[12vh] left-1/2 z-50 w-[calc(100%-2rem)] max-w-lg -translate-x-1/2 overflow-hidden rounded-card border border-border bg-surface shadow-card data-[state=open]:animate-in data-[state=open]:duration-200 data-[state=open]:fade-in-0"
        >
          <Dialog.Title className="sr-only">Search and commands</Dialog.Title>
          {open ? <Palette close={() => setOpen(false)} /> : null}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

function Palette({ close }: { close: () => void }) {
  const router = useRouter();
  const { resolvedTheme, setTheme } = useTheme();
  const plan = usePlanStore((s) => s.plan);
  const saveScenario = useScenarioStore((s) => s.save);
  const motion = usePreferences((s) => s.motion);
  const setMotion = usePreferences((s) => s.setMotion);
  const openTerm = useUiStore((s) => s.openTerm);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const ids = { list: useId(), status: useId() };

  const commands = useMemo<Command[]>(() => {
    const go = (path: string) => () => router.push(path);
    const pages: Command[] = APP_ROUTES.filter((r) => r.inNav || r.path === "/").map((r) => ({
      id: `page:${r.path}`,
      group: "Pages",
      label: r.path === "/" ? "Home" : r.label,
      keywords: r.path,
      run: go(r.path),
    }));
    const seasons = plan?.seasonNames as Record<number, string> | undefined;
    const terms: Command[] = (plan?.terms ?? []).map((t) => ({
      id: `term:${t.id}`,
      group: "Terms",
      label: `${termLabel(t.startMonth, seasons)} (${(t as Term).kind === "work" ? "work" : "school"} term)`,
      keywords: "term edit open",
      run: () => {
        openTerm(t.id);
        router.push("/plan");
      },
    }));
    const isDark = resolvedTheme === "dark";
    const actions: Command[] = [
      ...(plan
        ? [
            {
              id: "save-scenario",
              group: "Actions" as const,
              label: "Save my plan as a scenario",
              keywords: "copy version",
              run: () => {
                saveScenario(`My plan, saved ${new Date().toLocaleDateString("en-CA")}`, plan);
                router.push("/scenarios");
              },
            },
          ]
        : []),
      {
        id: "new-plan",
        group: "Actions",
        label: plan ? "Start a new plan" : "Build my plan",
        keywords: "first run start",
        run: go("/start"),
      },
      {
        id: "theme",
        group: "Actions",
        label: isDark ? "Switch to light theme" : "Switch to dark theme",
        keywords: "dark light mode colour",
        run: () => setTheme(isDark ? "light" : "dark"),
      },
      {
        id: "motion",
        group: "Actions",
        label: motion === "reduce" ? "Turn off Reduce motion" : "Turn on Reduce motion",
        keywords: "animation accessibility",
        run: () => setMotion(motion === "reduce" ? "system" : "reduce"),
      },
    ];
    return [...pages, ...terms, ...actions];
  }, [plan, router, openTerm, resolvedTheme, setTheme, saveScenario, motion, setMotion]);

  const q = query.trim().toLowerCase();
  const matches = q
    ? commands.filter((c) => `${c.label} ${c.keywords ?? ""}`.toLowerCase().includes(q))
    : commands;
  const current = Math.min(active, Math.max(0, matches.length - 1));
  const optionId = (c: Command) => `${ids.list}-${c.id.replace(/[^a-z0-9-]/gi, "-")}`;

  const run = (c: Command | undefined) => {
    if (!c) return;
    close();
    c.run();
  };

  const groups = (["Pages", "Terms", "Actions"] as const)
    .map((g) => ({ g, items: matches.filter((c) => c.group === g) }))
    .filter((x) => x.items.length > 0);

  return (
    <div>
      <div className="flex items-center gap-2 border-b border-border px-4">
        <Search aria-hidden="true" className="size-4 text-muted" />
        <input
          role="combobox"
          aria-label="Search pages, terms and actions"
          aria-expanded={matches.length > 0}
          aria-controls={ids.list}
          aria-autocomplete="list"
          aria-activedescendant={matches[current] ? optionId(matches[current]) : undefined}
          aria-describedby={ids.status}
          className="h-12 w-full bg-transparent text-base text-ink outline-none placeholder:text-muted"
          placeholder="Search pages, terms and actions"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setActive(0);
          }}
          onKeyDown={(e) => {
            if (e.key === "ArrowDown" || e.key === "ArrowUp") {
              e.preventDefault();
              const step = e.key === "ArrowDown" ? 1 : -1;
              setActive((current + step + matches.length) % Math.max(1, matches.length));
            } else if (e.key === "Home" || e.key === "End") {
              e.preventDefault();
              setActive(e.key === "Home" ? 0 : matches.length - 1);
            } else if (e.key === "Enter") {
              e.preventDefault();
              run(matches[current]);
            }
          }}
        />
      </div>
      <p id={ids.status} role="status" className="sr-only">
        {matches.length === 0
          ? "No matches"
          : `${matches.length} ${matches.length === 1 ? "result" : "results"}`}
      </p>
      {matches.length === 0 ? (
        <p className="p-4 text-muted">
          No matches. Try &ldquo;tax&rdquo; or a term like &ldquo;Fall&rdquo;.
        </p>
      ) : (
        <div
          id={ids.list}
          role="listbox"
          aria-label="Results"
          className="max-h-80 overflow-y-auto p-2"
        >
          {groups.map(({ g, items }) => (
            <div key={g}>
              <p aria-hidden="true" className="px-3 pt-2 pb-1 text-xs font-medium text-muted">
                {g}
              </p>
              <div role="group" aria-label={g}>
                {items.map((c) => {
                  const index = matches.indexOf(c);
                  const selected = index === current;
                  return (
                    // Keys are handled by the search box (the ARIA activedescendant pattern), so
                    // options only need a click handler.
                    // eslint-disable-next-line jsx-a11y/click-events-have-key-events
                    <div
                      key={c.id}
                      id={optionId(c)}
                      role="option"
                      tabIndex={-1}
                      aria-selected={selected}
                      className={cn(
                        "flex min-h-11 cursor-pointer items-center rounded-input px-3",
                        selected ? "bg-ink/5 font-medium" : "",
                      )}
                      onMouseMove={() => setActive(index)}
                      onClick={() => run(c)}
                    >
                      {c.label}
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}
      <p className="border-t border-border px-4 py-2 text-xs text-muted">
        ↑ ↓ to move · Enter to choose · Esc to close
      </p>
    </div>
  );
}
