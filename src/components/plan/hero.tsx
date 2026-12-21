import { AlertTriangle, CircleCheck, CircleX } from "lucide-react";
import type { PlanFacts } from "@/engine/facts";
import { heroText, summarySentence } from "@/lib/plan-text";
import { cn } from "@/lib/utils";
import { AiLabel } from "@/components/ui/ai-label";
import { CountUp } from "@/components/ui/count-up";
import { formatMoney } from "@/lib/money-input";

const TONE = {
  positive: { icon: CircleCheck, className: "text-positive", word: "Safe" },
  warning: { icon: AlertTriangle, className: "text-warning", word: "Close to $0" },
  negative: { icon: CircleX, className: "text-negative", word: "Below $0" },
} as const;

/** The first thing on the dashboard: will my money last? (docs/04). Icon + word, never colour alone. */
export function Hero({ facts, aiSummary }: { facts: PlanFacts; aiSummary?: string | null }) {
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
      <h2
        id="hero-heading"
        className="mt-2 font-display text-3xl leading-tight font-extrabold tracking-tight sm:text-[2.6rem]"
      >
        <HeadlineWithCount headline={headline} cents={facts.lowestBalance} />
      </h2>
      {/* The app's own sentence, replaced by the AI's once it passes the number check (docs/03). */}
      <div aria-live="polite">
        <p className="mt-2 max-w-prose text-muted">{aiSummary ?? summarySentence(facts)}</p>
        {aiSummary ? (
          <p className="mt-2">
            <AiLabel />
          </p>
        ) : null}
      </div>
    </section>
  );
}

/** The headline with its amount counting to new values (docs/04 "Hero number change"). */
function HeadlineWithCount({ headline, cents }: { headline: string; cents: number }) {
  const amount = formatMoney(cents);
  const at = headline.indexOf(amount);
  if (at < 0) return headline;
  return (
    <>
      {headline.slice(0, at)}
      <CountUp cents={cents} />
      {headline.slice(at + amount.length)}
    </>
  );
}
