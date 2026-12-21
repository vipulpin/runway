"use client";

import { ArrowDownRight, ArrowUpRight, CircleAlert, Landmark, TrendingDown } from "lucide-react";
import { motion } from "motion/react";
import { useId, useState } from "react";
import type { MonthRow } from "@/engine/cashflow";
import { monthOf } from "@/engine/months";
import { groupOf, type InGroup, type OutGroup, type YearSummary } from "@/engine/years";
import { Button } from "@/components/ui/button";
import { CountUp } from "@/components/ui/count-up";
import { formatMoney } from "@/lib/money-input";
import { longMonth } from "@/lib/plan-text";
import { useReduceMotion } from "@/lib/use-reduce-motion";
import { cn } from "@/lib/utils";
import { BalanceTable } from "./balance-table";

const SHORT = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const KIND_LABEL = {
  study: "School",
  work: "Work",
  gap: "Between terms",
  after: "After your plan",
};

interface Props {
  years: YearSummary[];
  termLabels: Record<string, string>;
  title?: string;
}

/**
 * The plan one calendar year at a time (docs/04): tabs for each year plus "All years", four
 * stat tiles, and twelve month bars coloured by school or work. Every bar is a button that
 * shows that month's numbers in words, and the same data is available as a table.
 */
export function YearView({ years, termLabels, title = "Year by year" }: Props) {
  const [selected, setSelected] = useState<number | "all">(years[0]?.year ?? "all");
  const tabsId = useId();
  if (years.length === 0) return null;
  const tabs: (number | "all")[] = [...years.map((y) => y.year), "all"];
  const current = years.find((y) => y.year === selected);

  const onKey = (e: React.KeyboardEvent, i: number) => {
    const next =
      e.key === "ArrowRight"
        ? (i + 1) % tabs.length
        : e.key === "ArrowLeft"
          ? (i - 1 + tabs.length) % tabs.length
          : e.key === "Home"
            ? 0
            : e.key === "End"
              ? tabs.length - 1
              : -1;
    if (next < 0) return;
    e.preventDefault();
    setSelected(tabs[next]!);
    document.getElementById(`${tabsId}-tab-${tabs[next]}`)?.focus();
  };

  return (
    <section
      aria-labelledby="year-heading"
      className="rounded-card border border-border bg-surface p-4 shadow-card sm:p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="year-heading" className="text-lg font-semibold">
          {title}
        </h2>
        <div
          role="tablist"
          aria-label="Choose a year"
          className="flex flex-wrap gap-1 rounded-full bg-tint-lavender p-1"
        >
          {tabs.map((tab, i) => {
            const active = tab === selected;
            return (
              <button
                key={tab}
                id={`${tabsId}-tab-${tab}`}
                type="button"
                role="tab"
                aria-selected={active}
                aria-controls={`${tabsId}-panel`}
                tabIndex={active ? 0 : -1}
                onClick={() => setSelected(tab)}
                onKeyDown={(e) => onKey(e, i)}
                className={cn(
                  "relative rounded-full px-3.5 py-1.5 text-sm font-medium transition-colors duration-150",
                  active ? "text-brand-ink" : "text-muted hover:text-ink",
                )}
              >
                {active ? (
                  <motion.span
                    layoutId={`${tabsId}-pill`}
                    className="absolute inset-0 rounded-full bg-brand"
                    transition={{ type: "spring", stiffness: 500, damping: 38 }}
                  />
                ) : null}
                <span className="relative">{tab === "all" ? "All years" : tab}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div
        id={`${tabsId}-panel`}
        role="tabpanel"
        aria-labelledby={`${tabsId}-tab-${selected}`}
        className="mt-5"
      >
        {current ? (
          <YearPanel key={current.year} y={current} termLabels={termLabels} />
        ) : (
          <AllYears years={years} onPick={setSelected} />
        )}
      </div>
    </section>
  );
}

const IN_LABEL: Record<InGroup, string> = {
  pay: "Co-op pay, after tax",
  grants: "Grants and scholarships",
  loans: "Student loans",
  refund: "Tax refund",
  "other-in": "Other money in",
};
const OUT_LABEL: Record<OutGroup, string> = {
  tuition: "Tuition and fees",
  housing: "Rent or residence",
  living: "Food and everyday",
  books: "Books and supplies",
  "tax-owing": "Tax owing",
  "other-out": "Moving and other",
};

function YearPanel({ y, termLabels }: { y: YearSummary; termLabels: Record<string, string> }) {
  const [asTable, setAsTable] = useState(false);
  const tableId = useId();
  const change = y.endBalance - y.startBalance;
  const endLabel = y.months.at(-1)?.month.endsWith("-12") ? "Dec 31" : "end of plan";
  return (
    <div className="grid gap-5">
      <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Tile
          label="Money in"
          tint="bg-tint-mint"
          icon={<ArrowDownRight className="size-4" />}
          note="Pay counted after tax"
        >
          <CountUp cents={y.moneyIn} />
        </Tile>
        <Tile
          label="Money out"
          tint="bg-tint-peach"
          icon={<ArrowUpRight className="size-4" />}
          note="School, rent, food and more"
        >
          <CountUp cents={y.moneyOut} />
        </Tile>
        <Tile
          label={`Your money, ${endLabel}`}
          tint="bg-tint-lavender"
          note={`${change >= 0 ? "Up" : "Down"} ${formatMoney(Math.abs(change))} this year`}
        >
          <span className={y.endBalance < 0 ? "text-negative" : undefined}>
            <CountUp cents={y.endBalance} />
          </span>
        </Tile>
        {y.loansOwed > 0 ? (
          <Tile
            label="Owed to the government"
            tint="bg-surface border border-border"
            icon={<Landmark className="size-4" />}
            note="Student loans. No interest while you're in school or on co-op"
          >
            <CountUp cents={y.loansOwed} />
          </Tile>
        ) : (
          <Tile
            label="Lowest point"
            tint={
              y.lowest.balance < 0
                ? "bg-surface border border-negative/40"
                : "bg-surface border border-border"
            }
            icon={
              y.lowest.balance < 0 ? (
                <CircleAlert className="size-4 text-negative" />
              ) : (
                <TrendingDown className="size-4" />
              )
            }
            note={`${longMonth(y.lowest.month)}${y.lowest.balance < 0 ? ", below $0" : ""}`}
          >
            <span className={y.lowest.balance < 0 ? "text-negative" : undefined}>
              <CountUp cents={y.lowest.balance} />
            </span>
          </Tile>
        )}
      </dl>

      <Breakdown y={y} />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <Legend />
        <Button
          variant="secondary"
          size="sm"
          aria-controls={tableId}
          aria-pressed={asTable}
          onClick={() => setAsTable(!asTable)}
        >
          View as table
        </Button>
      </div>
      <div id={tableId}>
        {asTable ? (
          <BalanceTable months={y.months} termLabels={termLabels} />
        ) : (
          <MonthBars months={y.months} termLabels={termLabels} lowest={y.lowest.month} />
        )}
      </div>
      {y.later.length > 0 ? (
        <p className="rounded-[16px] bg-tint-mint px-4 py-3 text-sm">
          After your last term:{" "}
          {y.later
            .map(
              (l) =>
                `${l.amount >= 0 ? "a tax refund of about" : "tax owing of about"} ${formatMoney(Math.abs(l.amount))} in ${longMonth(l.month)}`,
            )
            .join(", and ")}
          .
        </p>
      ) : null}
    </div>
  );
}

/** Where the year's money comes from and goes, one row per group, every amount written out. */
function Breakdown({ y }: { y: YearSummary }) {
  const reduce = useReduceMotion();
  const max = Math.max(
    1,
    ...y.moneyInBy.map((g) => g.amount),
    ...y.moneyOutBy.map((g) => g.amount),
  );
  const column = (
    title: string,
    rows: { key: string; label: string; amount: number }[],
    bar: string,
  ) => (
    <div>
      <h3 className="text-sm font-semibold">{title}</h3>
      {rows.length === 0 ? (
        <p className="mt-2 text-sm text-muted">Nothing this year.</p>
      ) : (
        <ul className="mt-2 grid gap-2.5">
          {rows.map((r, i) => (
            <li key={r.key}>
              <div className="flex items-baseline justify-between gap-3 text-sm">
                <span className="text-muted">{r.label}</span>
                <span className="font-medium tabular-nums">{formatMoney(r.amount)}</span>
              </div>
              <div aria-hidden="true" className="mt-1 h-2 rounded-full bg-bg">
                <motion.div
                  className={cn("h-2 rounded-full", bar)}
                  style={{
                    width: `${Math.max(2, (r.amount / max) * 100)}%`,
                    transformOrigin: "left",
                  }}
                  initial={reduce ? false : { scaleX: 0 }}
                  animate={{ scaleX: 1 }}
                  transition={{ duration: 0.5, delay: i * 0.05, ease: [0.22, 1, 0.36, 1] }}
                />
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
  return (
    <div className="grid gap-6 rounded-[16px] border border-border p-4 sm:grid-cols-2">
      {column(
        "Where it comes from",
        y.moneyInBy.map((g) => ({ key: g.group, label: IN_LABEL[g.group], amount: g.amount })),
        "bg-positive",
      )}
      {column(
        "Where it goes",
        y.moneyOutBy.map((g) => ({ key: g.group, label: OUT_LABEL[g.group], amount: g.amount })),
        "bg-brand",
      )}
    </div>
  );
}

function Tile({
  label,
  tint,
  icon,
  note,
  children,
}: {
  label: string;
  tint: string;
  icon?: React.ReactNode;
  note?: string;
  children: React.ReactNode;
}) {
  return (
    <div className={cn("rounded-[16px] p-4", tint)}>
      <dt className="flex items-center gap-1.5 text-sm text-muted">
        {icon ? <span aria-hidden="true">{icon}</span> : null}
        {label}
      </dt>
      <dd className="mt-1 font-display text-2xl font-extrabold tracking-tight">{children}</dd>
      {note ? <dd className="mt-0.5 text-xs text-muted">{note}</dd> : null}
    </div>
  );
}

function Legend() {
  return (
    <ul className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted" aria-label="Bar colours">
      <li className="flex items-center gap-1.5">
        <span aria-hidden="true" className="size-2.5 rounded-full bg-study" />
        School month
      </li>
      <li className="flex items-center gap-1.5">
        <span aria-hidden="true" className="size-2.5 rounded-full bg-work" />
        Work month
      </li>
      <li className="flex items-center gap-1.5">
        <span aria-hidden="true" className="bar-below size-3 rounded-[3px] bg-study" />
        Striped: below $0
      </li>
    </ul>
  );
}

function barColour(m: MonthRow): string {
  const base = m.kind === "study" ? "bg-study" : m.kind === "work" ? "bg-work" : "bg-border-strong";
  return m.balance < 0 ? `${base} bar-below` : base;
}

/** Twelve bars of month-end balance around a $0 line. Select a bar to read its month in full. */
function MonthBars({
  months,
  termLabels,
  lowest,
}: {
  months: MonthRow[];
  termLabels: Record<string, string>;
  lowest: string;
}) {
  const reduce = useReduceMotion();
  const [active, setActive] = useState(lowest);
  const detailId = useId();
  const max = Math.max(0, ...months.map((m) => m.balance));
  const min = Math.min(0, ...months.map((m) => m.balance));
  const span = max - min || 1;
  const zeroFromTop = (max / span) * 100;
  const shown = months.find((m) => m.month === active) ?? months[0]!;
  // Term bands above the bars: runs of months that belong to the same term.
  const bands: { key: string; label: string; kind: MonthRow["kind"]; count: number }[] = [];
  for (const m of months) {
    const key = m.termId ?? m.kind;
    const last = bands[bands.length - 1];
    if (last && last.key === key) last.count += 1;
    else
      bands.push({
        key,
        label: m.termId ? (termLabels[m.termId] ?? KIND_LABEL[m.kind]) : KIND_LABEL[m.kind],
        kind: m.kind,
        count: 1,
      });
  }

  return (
    <div>
      <div
        aria-hidden="true"
        className="grid gap-1 text-xs font-medium"
        style={{ gridTemplateColumns: `repeat(${months.length}, minmax(0, 1fr))` }}
      >
        {bands.map((b, i) => (
          <span
            key={`${b.key}-${i}`}
            style={{ gridColumn: `span ${b.count}` }}
            className={cn(
              "truncate rounded-full px-2 py-1 text-center",
              b.kind === "study" && "bg-tint-lavender text-brand",
              b.kind === "work" && "bg-tint-peach text-warning",
              (b.kind === "gap" || b.kind === "after") && "bg-bg text-muted",
            )}
          >
            {b.label}
            {b.kind === "study" ? " · School" : b.kind === "work" ? " · Work" : ""}
          </span>
        ))}
      </div>

      <div className="relative mt-3 h-52 sm:h-60">
        {min < 0 ? (
          <div
            aria-hidden="true"
            className="absolute inset-x-0 bottom-0 rounded-b-[10px] bg-negative/[0.06]"
            style={{ top: `${zeroFromTop}%` }}
          />
        ) : null}
        <div
          aria-hidden="true"
          className="absolute inset-x-0 border-t border-dashed border-border-strong"
          style={{ top: `${zeroFromTop}%` }}
        />
        <ol
          className="absolute inset-0 grid gap-1 sm:gap-2"
          style={{ gridTemplateColumns: `repeat(${months.length}, minmax(0, 1fr))` }}
          aria-label="Balance at the end of each month"
        >
          {months.map((m, i) => {
            const height = (Math.abs(m.balance) / span) * 100;
            const up = m.balance >= 0;
            const isActive = m.month === active;
            return (
              <li key={m.month} className="relative">
                <button
                  type="button"
                  aria-pressed={isActive}
                  aria-describedby={isActive ? detailId : undefined}
                  aria-label={`${longMonth(m.month)}, ${KIND_LABEL[m.kind]}: balance ${formatMoney(m.balance)}`}
                  onClick={() => setActive(m.month)}
                  onMouseEnter={() => setActive(m.month)}
                  onFocus={() => setActive(m.month)}
                  className={cn(
                    "group absolute inset-0 rounded-[10px] transition-colors duration-150",
                    isActive ? "bg-tint-lavender/70" : "hover:bg-bg",
                  )}
                >
                  <motion.span
                    aria-hidden="true"
                    className={cn(
                      "absolute inset-x-[18%] sm:inset-x-[24%]",
                      up ? "rounded-t-[6px]" : "rounded-b-[6px]",
                      barColour(m),
                    )}
                    style={{
                      top: up ? `${zeroFromTop - height}%` : `${zeroFromTop}%`,
                      height: `${Math.max(height, 0.8)}%`,
                      transformOrigin: up ? "bottom" : "top",
                    }}
                    initial={reduce ? false : { scaleY: 0 }}
                    animate={{ scaleY: 1 }}
                    transition={{ duration: 0.45, delay: i * 0.03, ease: [0.22, 1, 0.36, 1] }}
                  />
                </button>
              </li>
            );
          })}
        </ol>
        <span
          aria-hidden="true"
          className="pointer-events-none absolute left-0 z-10 -translate-y-1/2 rounded-full bg-surface px-1.5 text-xs font-medium text-muted shadow-sm"
          style={{ top: `${zeroFromTop}%` }}
        >
          $0
        </span>
      </div>
      <div
        aria-hidden="true"
        className="mt-2 grid gap-1 text-center text-xs text-muted sm:gap-2"
        style={{ gridTemplateColumns: `repeat(${months.length}, minmax(0, 1fr))` }}
      >
        {months.map((m) => (
          <span key={m.month} className={m.month === active ? "font-semibold text-ink" : undefined}>
            {SHORT[monthOf(m.month) - 1]}
          </span>
        ))}
      </div>

      <motion.div
        key={shown.month}
        id={detailId}
        initial={reduce ? false : { opacity: 0, y: 4 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.18 }}
        className="mt-4 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2 rounded-[16px] bg-bg px-4 py-3"
        aria-live="polite"
      >
        <p className="font-semibold">
          {longMonth(shown.month)}{" "}
          <span className="font-normal text-muted">
            · {shown.termId ? termLabels[shown.termId] : KIND_LABEL[shown.kind]}
          </span>
        </p>
        <p className={shown.balance < 0 ? "font-semibold text-negative" : "font-semibold"}>
          <span className="font-normal text-muted">Your money at month end </span>
          <span className="tabular-nums">{formatMoney(shown.balance)}</span>
        </p>
        <ul className="flex w-full flex-wrap gap-x-5 gap-y-1 text-sm tabular-nums">
          {monthGroups(shown).map((g) => (
            <li key={g.label}>
              <span className="text-muted">{g.label} </span>
              {g.amount >= 0 ? "+" : "−"}
              {formatMoney(Math.abs(g.amount))}
            </li>
          ))}
        </ul>
      </motion.div>
    </div>
  );
}

/** One month's money by group, largest first: pay after tax, rent, food and so on. */
function monthGroups(m: MonthRow): { label: string; amount: number }[] {
  const totals = new Map<string, number>();
  for (const item of m.items) {
    const g = groupOf(item);
    const label = g.side === "in" ? IN_LABEL[g.group] : OUT_LABEL[g.group];
    totals.set(label, (totals.get(label) ?? 0) + item.amount);
  }
  return [...totals.entries()]
    .filter(([, amount]) => amount !== 0)
    .map(([label, amount]) => ({ label, amount }))
    .sort((x, y) => Math.abs(y.amount) - Math.abs(x.amount));
}

/** One card per year: where it ends, its lowest month and a small picture of its shape. */
function AllYears({ years, onPick }: { years: YearSummary[]; onPick: (year: number) => void }) {
  const reduce = useReduceMotion();
  const all = years.flatMap((y) => y.months.map((m) => m.balance));
  const top = Math.max(0, ...all);
  const span = top - Math.min(0, ...all) || 1;
  const zero = (top / span) * 100;
  return (
    <ul className="grid gap-3 sm:grid-cols-2">
      {years.map((y, i) => (
        <motion.li
          key={y.year}
          initial={reduce ? false : { opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25, delay: i * 0.05 }}
        >
          <button
            type="button"
            onClick={() => onPick(y.year)}
            className="flex w-full flex-col gap-3 rounded-[16px] border border-border bg-surface p-4 text-left transition-[border-color,transform] duration-150 hover:-translate-y-0.5 hover:border-brand"
          >
            <span className="flex w-full items-baseline justify-between gap-3">
              <span className="font-display text-xl font-extrabold">{y.year}</span>
              <span className="text-sm text-muted">
                {y.studyMonths} school · {y.workMonths} work months
              </span>
            </span>
            <span aria-hidden="true" className="relative flex h-14 gap-1">
              <span
                className="absolute inset-x-0 border-t border-dashed border-border-strong"
                style={{ top: `${zero}%` }}
              />
              {y.months.map((m) => {
                const h = Math.max(4, (Math.abs(m.balance) / span) * 100);
                const up = m.balance >= 0;
                return (
                  <span key={m.month} className="relative flex-1">
                    <span
                      className={cn(
                        "absolute inset-x-0",
                        up ? "rounded-t-[3px]" : "rounded-b-[3px]",
                        barColour(m),
                      )}
                      style={{ top: up ? `${zero - h}%` : `${zero}%`, height: `${h}%` }}
                    />
                  </span>
                );
              })}
            </span>
            <span className="text-sm">
              Ends at{" "}
              <span className="font-semibold tabular-nums">{formatMoney(y.endBalance)}</span>.
              Lowest{" "}
              <span
                className={cn(
                  "font-semibold tabular-nums",
                  y.lowest.balance < 0 && "text-negative",
                )}
              >
                {formatMoney(y.lowest.balance)}
              </span>{" "}
              in {longMonth(y.lowest.month)}.
            </span>
            <span className="text-sm font-medium text-brand">See {y.year}</span>
          </button>
        </motion.li>
      ))}
    </ul>
  );
}
