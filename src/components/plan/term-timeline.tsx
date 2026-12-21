import { Briefcase, GraduationCap } from "lucide-react";
import type { Term } from "@/engine/schema";
import type { WorkTermMonthly } from "@/engine/take-home";
import { formatMoney } from "@/lib/money-input";
import { cn } from "@/lib/utils";

interface Props {
  terms: readonly Term[];
  labels: Record<string, string>;
  onOpen: (termId: string) => void;
  /** Average pay a month for each work term, from the engine. */
  monthly?: Record<string, WorkTermMonthly>;
}

function detail(term: Term): { text: string; estimate: boolean } {
  if (term.kind === "study") {
    return {
      text: `Tuition ${formatMoney(term.tuition)}`,
      estimate: term.tuitionSource === "statcan",
    };
  }
  const unit = term.pay.type === "hourly" ? `/h · ${term.pay.hoursPerWeek} h/wk` : "/yr";
  return {
    text: `${formatMoney(term.pay.amount, { showCents: term.pay.type === "hourly" })}${unit}`,
    estimate: term.pay.source !== "offer",
  };
}

/** Terms in order. Scrolls sideways on small screens and stays keyboard-scrollable (docs/05). */
export function TermTimeline({ terms, labels, onOpen, monthly = {} }: Props) {
  return (
    <section aria-labelledby="timeline-heading">
      <h2 id="timeline-heading" className="text-lg font-semibold">
        Your terms
      </h2>
      <p className="mt-1 text-sm text-muted">
        Open a term to change its tuition, rent, pay or hours. Everything above updates as you type.
      </p>
      <div
        className="mt-3 overflow-x-auto pb-2"
        tabIndex={0}
        role="region"
        aria-label="Terms, scrollable"
      >
        <ol className="flex gap-2">
          {terms.map((t) => {
            const Icon = t.kind === "study" ? GraduationCap : Briefcase;
            return (
              <li key={t.id} className="shrink-0">
                <button
                  type="button"
                  data-term-button={t.id}
                  onClick={() => onOpen(t.id)}
                  className={cn(
                    "flex w-48 flex-col items-start gap-1 rounded-card border bg-surface p-3 text-left transition-colors duration-150 hover:border-brand",
                    t.kind === "work" ? "border-border-strong" : "border-border",
                  )}
                >
                  <span className="flex items-center gap-1.5 text-sm font-semibold">
                    <Icon aria-hidden="true" className="size-4 text-muted" />
                    {labels[t.id]}
                  </span>
                  <span className="text-xs text-muted">
                    {t.kind === "study" ? "School" : "Work"} · {t.lengthMonths} months
                  </span>
                  <span className="font-mono text-xs tabular-nums">{detail(t).text}</span>
                  {monthly[t.id] ? (
                    <span className="text-xs">
                      <span className="font-semibold tabular-nums">
                        {formatMoney(monthly[t.id]!.takeHomePerMonth)}
                      </span>{" "}
                      a month after tax
                    </span>
                  ) : null}
                  {detail(t).estimate ? <span className="text-xs text-muted">Estimate</span> : null}
                </button>
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}
