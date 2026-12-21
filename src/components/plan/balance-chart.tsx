"use client";

import { motion } from "motion/react";
import { useId, useMemo, useState } from "react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ReferenceDot,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { MonthRow } from "@/engine/cashflow";
import type { PlanFacts } from "@/engine/facts";
import { monthLabel } from "@/engine/months";
import { Button } from "@/components/ui/button";
import { useReduceMotion } from "@/lib/use-reduce-motion";
import { formatMoney } from "@/lib/money-input";
import { longMonth, summarySentence } from "@/lib/plan-text";
import { BalanceTable } from "./balance-table";

interface Props {
  months: MonthRow[];
  facts: PlanFacts;
  termLabels: Record<string, string>;
  title?: string;
}

/**
 * Month-by-month balance (docs/05 charts): a one-sentence summary, keyboard-navigable points
 * (Recharts' accessibility layer: Tab to the chart, then arrow keys), and a real data table.
 */
export function BalanceChart({
  months,
  facts,
  termLabels,
  title = "Your balance, month by month",
}: Props) {
  const [asTable, setAsTable] = useState(false);
  const reduce = useReduceMotion();
  const regionId = useId();
  const gradientId = useId().replace(/:/g, "");
  // Memoised: a new array on every render would restart Recharts' line-drawing animation.
  const { data, zero } = useMemo(() => {
    const points = months.map((m) => ({
      month: m.month,
      label: monthLabel(m.month),
      balance: m.balance / 100,
    }));
    const values = points.map((d) => d.balance);
    const max = Math.max(0, ...values);
    const min = Math.min(0, ...values);
    // Where $0 sits in the fill gradient, so the area turns red below zero.
    return { data: points, zero: max === min ? 1 : max / (max - min) };
  }, [months]);

  return (
    <section
      aria-labelledby="chart-heading"
      className="rounded-card border border-border bg-surface p-4 shadow-card sm:p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="chart-heading" className="text-lg font-semibold">
          {title}
        </h2>
        <Button
          variant="secondary"
          size="sm"
          aria-controls={regionId}
          aria-pressed={asTable}
          onClick={() => setAsTable(!asTable)}
        >
          View as table
        </Button>
      </div>
      <p className="mt-1 text-sm text-muted">
        Lowest: {formatMoney(facts.lowestBalance)} in {longMonth(facts.lowestBalanceMonth)}. Ending:{" "}
        {formatMoney(facts.endingBalance)} in {longMonth(facts.endingMonth)}.
      </p>
      <div id={regionId} className="mt-4">
        {asTable ? (
          <BalanceTable months={months} termLabels={termLabels} />
        ) : (
          <div
            className="h-72 w-full"
            role="figure"
            aria-label={`Balance chart. ${summarySentence(facts)}`}
          >
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={data}
                margin={{ top: 8, right: 8, bottom: 0, left: 8 }}
                accessibilityLayer
              >
                <defs>
                  <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                    <stop offset={0} stopColor="var(--color-brand)" stopOpacity={0.25} />
                    <stop offset={zero} stopColor="var(--color-brand)" stopOpacity={0.05} />
                    <stop offset={zero} stopColor="var(--color-negative)" stopOpacity={0.15} />
                    <stop offset={1} stopColor="var(--color-negative)" stopOpacity={0.3} />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke="var(--color-border)" vertical={false} />
                <XAxis
                  dataKey="label"
                  tick={{ fill: "var(--color-muted)", fontSize: 12 }}
                  tickLine={false}
                  minTickGap={24}
                />
                <YAxis
                  width={64}
                  tick={{ fill: "var(--color-muted)", fontSize: 12 }}
                  tickLine={false}
                  axisLine={false}
                  tickFormatter={(v: number) => formatMoney(v * 100)}
                />
                <Tooltip
                  formatter={(v) => [formatMoney(Number(v) * 100), "Balance"]}
                  labelFormatter={(l) => String(l)}
                  contentStyle={{
                    background: "var(--color-surface)",
                    border: "1px solid var(--color-border)",
                    borderRadius: 10,
                    color: "var(--color-ink)",
                  }}
                />
                <ReferenceLine y={0} stroke="var(--color-border-strong)" strokeDasharray="4 4" />
                <Area
                  type="monotone"
                  dataKey="balance"
                  name="Balance"
                  stroke="var(--color-brand)"
                  strokeWidth={2}
                  fill={`url(#${gradientId})`}
                  isAnimationActive={!reduce}
                  animationDuration={600}
                />
                <ReferenceDot
                  x={monthLabel(facts.lowestBalanceMonth)}
                  y={facts.lowestBalance / 100}
                  r={5}
                  fill={facts.lowestBalance < 0 ? "var(--color-negative)" : "var(--color-warning)"}
                  stroke="var(--color-surface)"
                  shape={(props: { cx?: unknown; cy?: unknown }) => (
                    <LowestMarker
                      key={facts.lowestBalanceMonth}
                      cx={Number(props.cx)}
                      cy={Number(props.cy)}
                      fill={
                        facts.lowestBalance < 0 ? "var(--color-negative)" : "var(--color-warning)"
                      }
                      reduce={reduce}
                    />
                  )}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>
    </section>
  );
}

/** The lowest-month dot. It pulses once when the lowest month moves (docs/04), never on a loop. */
function LowestMarker({
  cx = 0,
  cy = 0,
  fill,
  reduce,
}: {
  cx?: number;
  cy?: number;
  fill: string;
  reduce: boolean;
}) {
  return (
    <g>
      {reduce ? null : (
        <motion.circle
          cx={cx}
          cy={cy}
          fill={fill}
          initial={{ r: 5, opacity: 0.5 }}
          animate={{ r: 14, opacity: 0 }}
          transition={{ duration: 0.3, ease: "easeOut" }}
        />
      )}
      <circle cx={cx} cy={cy} r={5} fill={fill} stroke="var(--color-surface)" strokeWidth={2} />
    </g>
  );
}
