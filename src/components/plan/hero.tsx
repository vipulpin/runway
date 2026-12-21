import { AlertTriangle, CircleCheck, CircleX } from "lucide-react";
import type { PlanFacts } from "@/engine/facts";
import { heroText, summarySentence } from "@/lib/plan-text";
import { cn } from "@/lib/utils";

const TONE = {
  positive: { icon: CircleCheck, className: "text-positive", word: "Safe" },
  warning: { icon: AlertTriangle, className: "text-warning", word: "Close to $0" },
  negative: { icon: CircleX, className: "text-negative", word: "Below $0" },
} as const;

/** The first thing on the dashboard: will my money last? (docs/04). Icon + word, never colour alone. */
export function Hero({ facts }: { facts: PlanFacts }) {
  const { headline, tone } = heroText(facts);
  const t = TONE[tone];
  const Icon = t.icon;
  return (
    <section
      aria-labelledby="hero-heading"
      className="rounded-card border border-border bg-surface p-6 shadow-card sm:p-8"
    >
      <p className={cn("flex items-center gap-1.5 text-sm font-medium", t.className)}>
        <Icon aria-hidden="true" className="size-4" />
        {t.word}
      </p>
      <h2 id="hero-heading" className="mt-2 text-2xl font-semibold tracking-tight sm:text-3xl">
        {headline}
      </h2>
      <p className="mt-2 max-w-prose text-muted" aria-live="polite">
        {summarySentence(facts)}
      </p>
    </section>
  );
}
