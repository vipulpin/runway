"use client";

import { Minus, Plus } from "lucide-react";
import { useRef, useState } from "react";
import { addMonths, termLabel, type YearMonth } from "@/engine/months";
import type { TermKind } from "@/engine/sequence";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { COMMON_PATTERNS } from "./patterns";

const MAX_TERMS = 16;
const KIND_NAME: Record<TermKind, string> = { study: "School", work: "Work" };

interface Props {
  startMonth: YearMonth;
  pattern: TermKind[];
  onChange: (pattern: TermKind[]) => void;
  seasonNames?: Record<string, string>;
}

/**
 * The term picker, drawn like a transit line: each term is a stop, school terms on the blue
 * line and work terms on the gold line. Tap a stop to switch it. Arrow keys move between stops
 * (one Tab stop for the whole line), Space or Enter switches the focused stop.
 */
export function TermLine({ startMonth, pattern, onChange, seasonNames }: Props) {
  const stops = useRef<(HTMLButtonElement | null)[]>([]);
  const [focusIndex, setFocusIndex] = useState(0);
  const study = pattern.filter((k) => k === "study").length;
  const work = pattern.length - study;
  const lastStart = addMonths(startMonth, (pattern.length - 1) * 4);
  const ends = termLabel(lastStart, seasonNames);

  // Rows of three terms: one school year each (Fall, Winter, Summer for a September start).
  const rows: number[][] = [];
  pattern.forEach((_, i) => {
    if (i % 3 === 0) rows.push([]);
    rows[rows.length - 1]!.push(i);
  });

  const toggle = (i: number) =>
    onChange(pattern.map((k, j) => (j === i ? (k === "study" ? "work" : "study") : k)));

  const move = (to: number) => {
    const next = Math.max(0, Math.min(pattern.length - 1, to));
    setFocusIndex(next);
    stops.current[next]?.focus();
  };

  return (
    <div className="flex flex-col gap-5">
      <fieldset className="flex flex-col gap-2">
        <legend className="mb-2 text-sm font-medium">Start from a common pattern</legend>
        <div className="flex flex-wrap gap-2">
          {COMMON_PATTERNS.map((p) => (
            <Button
              key={p.id}
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => onChange([...p.pattern])}
            >
              {p.label}
            </Button>
          ))}
        </div>
      </fieldset>

      <div className="rounded-card border border-border bg-surface p-4 shadow-card sm:p-6">
        <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2">
          <p className="flex flex-wrap gap-x-5 gap-y-1 text-sm">
            <span className="inline-flex items-center gap-2">
              <span aria-hidden="true" className="size-3 rounded-full bg-study" />
              <span className="font-mono tabular-nums">{study}</span> school terms
            </span>
            <span className="inline-flex items-center gap-2">
              <span aria-hidden="true" className="size-3 rounded-full bg-work" />
              <span className="font-mono tabular-nums">{work}</span> work terms
            </span>
          </p>
          <p className="text-sm text-muted">Last stop: {ends}</p>
        </div>

        <p id="term-line-help" className="mt-3 text-sm text-muted">
          Tap a stop to switch it between school and work. With a keyboard, use the arrow keys to
          move and Space to switch.
        </p>

        <div
          role="group"
          aria-label="Your terms"
          aria-describedby="term-line-help"
          className="mt-5 flex flex-col gap-6"
        >
          {rows.map((row, r) => (
            <ol key={r} className="grid grid-cols-3">
              {row.map((i) => {
                const kind = pattern[i]!;
                const label = termLabel(addMonths(startMonth, i * 4), seasonNames);
                const next = pattern[i + 1];
                const lastInRow = i === row[row.length - 1];
                return (
                  <li key={i} className="relative flex flex-col items-center">
                    {/* The line to the next stop, in the colour of this stop's line. */}
                    {next !== undefined && !lastInRow ? (
                      <span
                        aria-hidden="true"
                        className={cn(
                          "absolute top-[18px] left-1/2 h-2 w-full",
                          kind !== next
                            ? "bg-border-strong/40"
                            : kind === "study"
                              ? "bg-study"
                              : "bg-work",
                        )}
                      />
                    ) : null}
                    <button
                      ref={(el) => {
                        stops.current[i] = el;
                      }}
                      type="button"
                      tabIndex={i === Math.min(focusIndex, pattern.length - 1) ? 0 : -1}
                      aria-label={`${label}: ${KIND_NAME[kind]}`}
                      onFocus={() => setFocusIndex(i)}
                      onClick={() => toggle(i)}
                      onKeyDown={(e) => {
                        if (e.key === "ArrowRight" || e.key === "ArrowDown") {
                          e.preventDefault();
                          move(i + (e.key === "ArrowDown" ? 3 : 1));
                        } else if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
                          e.preventDefault();
                          move(i - (e.key === "ArrowUp" ? 3 : 1));
                        } else if (e.key === "Home") {
                          e.preventDefault();
                          move(0);
                        } else if (e.key === "End") {
                          e.preventDefault();
                          move(pattern.length - 1);
                        }
                      }}
                      className={cn(
                        "relative z-10 flex size-11 items-center justify-center rounded-full border-4 border-surface font-mono text-sm font-semibold shadow-[0_0_0_2px_var(--color-ink)] transition-transform duration-150 active:scale-95",
                        kind === "study" ? "bg-study text-study-ink" : "bg-work text-work-ink",
                      )}
                    >
                      {kind === "study" ? "S" : "W"}
                    </button>
                    <span aria-hidden="true" className="mt-2 text-center text-sm font-medium">
                      {label}
                    </span>
                    <span aria-hidden="true" className="text-center text-xs text-muted">
                      {KIND_NAME[kind]}
                    </span>
                  </li>
                );
              })}
            </ol>
          ))}
        </div>

        <p aria-live="polite" className="sr-only">
          {study} school terms and {work} work terms, ending {ends}.
        </p>

        <div className="mt-6 flex flex-wrap gap-2">
          <Button
            type="button"
            variant="secondary"
            size="sm"
            disabled={pattern.length >= MAX_TERMS}
            onClick={() => onChange([...pattern, pattern.at(-1) === "study" ? "work" : "study"])}
          >
            <Plus aria-hidden="true" /> Add a term
          </Button>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            disabled={pattern.length <= 1}
            onClick={() => onChange(pattern.slice(0, -1))}
          >
            <Minus aria-hidden="true" /> Remove last term
          </Button>
        </div>
      </div>
      <p className="text-sm text-muted">
        Not your school&apos;s official schedule. Check your co-op sequence and match it here. Two
        work terms in a row become one 8-month work term.
      </p>
    </div>
  );
}
