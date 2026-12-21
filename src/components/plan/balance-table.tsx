import { CircleX } from "lucide-react";
import type { MonthRow } from "@/engine/cashflow";
import { formatMoney } from "@/lib/money-input";
import { longMonth } from "@/lib/plan-text";

const KIND = {
  study: "School",
  work: "Work",
  gap: "Between terms",
  after: "After your plan",
} as const;

/** The chart as a proper data table (docs/05). Below-$0 months get an icon and words too. */
export function BalanceTable({
  months,
  termLabels,
}: {
  months: MonthRow[];
  termLabels: Record<string, string>;
}) {
  return (
    <div
      className="max-h-96 overflow-auto rounded-input border border-border"
      tabIndex={0}
      role="region"
      aria-label="Balance table, scrollable"
    >
      <table className="w-full border-collapse text-sm">
        <caption className="sr-only">Money in, money out and balance for each month</caption>
        <thead className="sticky top-0 bg-surface">
          <tr className="border-b border-border text-left">
            <th scope="col" className="px-3 py-2 font-medium">
              Month
            </th>
            <th scope="col" className="px-3 py-2 font-medium">
              Term
            </th>
            <th scope="col" className="px-3 py-2 text-right font-medium">
              Money in
            </th>
            <th scope="col" className="px-3 py-2 text-right font-medium">
              Money out
            </th>
            <th scope="col" className="px-3 py-2 text-right font-medium">
              Balance
            </th>
          </tr>
        </thead>
        <tbody className="font-mono tabular-nums">
          {months.map((m) => (
            <tr key={m.month} className="border-b border-border last:border-0">
              <th scope="row" className="px-3 py-2 text-left font-sans font-normal">
                {longMonth(m.month)}
              </th>
              <td className="px-3 py-2 font-sans">
                {m.termId ? termLabels[m.termId] : KIND[m.kind]}
              </td>
              <td className="px-3 py-2 text-right">{formatMoney(m.moneyIn)}</td>
              <td className="px-3 py-2 text-right">{formatMoney(m.moneyOut)}</td>
              <td
                className={
                  m.balance < 0 ? "px-3 py-2 text-right text-negative" : "px-3 py-2 text-right"
                }
              >
                {m.balance < 0 ? (
                  <span className="inline-flex items-center gap-1">
                    <CircleX aria-hidden="true" className="size-3.5" />
                    {formatMoney(m.balance)} <span className="font-sans text-xs">below $0</span>
                  </span>
                ) : (
                  formatMoney(m.balance)
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
