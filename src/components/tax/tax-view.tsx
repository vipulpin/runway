"use client";

import Link from "next/link";
import type { AnnualResult } from "@/engine/tax/annual";
import { termLabel, yearMonth, type YearMonth } from "@/engine/months";
import { TAX_DATES } from "@/engine/rules/tax-dates";
import type { Plan } from "@/engine/schema";
import { taxTimeline, type TaxYearTimeline, type WorkTermTaxSlice } from "@/engine/tax/timeline";
import { EmptyState } from "@/components/page-shell";
import { usePlanView } from "@/components/plan/use-plan-result";
import { Button } from "@/components/ui/button";
import { EstimateBadge } from "@/components/ui/estimate-badge";
import { PROVINCE_NAMES } from "@/data/provinces";
import { formatMoney } from "@/lib/money-input";
import { longDate, longMonth } from "@/lib/plan-text";

const HOW =
  "Worked out with CRA's payroll formulas (T4127) and each year's federal and provincial tax rules, saved in the app with their sources.";

/** F5: withheld vs owed for each calendar year, with "how we got this" (docs/01). */
export function TaxView() {
  const view = usePlanView();
  if (view.status === "loading") return <p aria-busy="true">Loading your plan…</p>;
  if (view.status !== "ready") {
    return (
      <EmptyState
        title="Nothing to estimate yet"
        description="Build a plan with a work term and your refund estimate, and when it should arrive, will show here."
        action={
          <Button asChild>
            <Link href="/start">Set up my profile</Link>
          </Button>
        }
      />
    );
  }
  const { plan, result } = view;
  if (!result.tax.supported) {
    return (
      <p role="note" className="rounded-input border border-warning/50 bg-surface p-4">
        {result.tax.unsupportedReason}
      </p>
    );
  }
  const years = result.tax.years.filter((y) => y.employmentIncome > 0 || y.tuition.paid > 0);
  if (years.length === 0) {
    return (
      <EmptyState
        title="No tax years yet"
        description="Add a work term to your plan and the tax on it will show here."
      />
    );
  }
  return (
    <div className="flex flex-col gap-6">
      {years.map((y) => (
        <YearCard
          key={y.year}
          y={y}
          refundMonth={yearMonth(y.year + 1, plan.refundMonth)}
          timeline={taxTimeline(plan, result.tax, y.year)}
          plan={plan}
        />
      ))}
      <p className="text-sm text-muted">
        These are estimates from your plan, not a tax return. Your real refund depends on your T4
        slips and anything else on your return. This is not tax advice.
      </p>
    </div>
  );
}

function YearCard({
  y,
  refundMonth,
  timeline,
  plan,
}: {
  y: AnnualResult;
  refundMonth: YearMonth;
  timeline: TaxYearTimeline | null;
  plan: Plan;
}) {
  const owed = y.owed.federal + y.owed.provincial;
  const withheldTotal = y.withheld.incomeTax + y.withheld.cpp + y.withheld.ei;
  const owedTotal = owed + y.owed.cpp + y.owed.ei;
  const cppOver = Math.max(0, y.withheld.cpp - y.owed.cpp);
  const eiOver = Math.max(0, y.withheld.ei - y.owed.ei);
  const headingId = `tax-${y.year}`;
  const refund = y.refund >= 0;
  return (
    <section
      aria-labelledby={headingId}
      className="rounded-card border border-border bg-surface p-6 shadow-card"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id={headingId} className="text-xl font-semibold">
          {y.year} tax year
        </h2>
        <EstimateBadge
          source={y.borrowedRules ? `${HOW} ${y.year} uses ${y.rulesYear} tax rules.` : HOW}
        />
      </div>
      <p className="mt-3 text-2xl font-semibold tabular-nums">
        {y.refund === 0
          ? "No refund or balance owing expected"
          : refund
            ? `About ${formatMoney(y.refund)} back`
            : `You may owe about ${formatMoney(-y.refund)}`}
      </p>
      <p className="mt-1 text-muted">
        {y.refund === 0
          ? `Filing a ${y.year} return still records your tuition, so it can be used in later years.`
          : `${refund ? "Expected" : "Due"} around ${longMonth(refundMonth)}, after you file.`}{" "}
        Resident of {PROVINCE_NAMES[y.province]} on December 31.
        {y.borrowedRules ? ` Uses ${y.rulesYear} tax rules until ${y.year}'s are published.` : ""}
      </p>

      {timeline && timeline.workTerms.length > 0 ? (
        <PayBreakdown slices={timeline.workTerms} plan={plan} year={y.year} />
      ) : null}
      {timeline ? <Timeline t={timeline} /> : null}

      <dl className="mt-5 grid gap-x-8 gap-y-2 sm:grid-cols-2">
        <Row label="Pay from work" value={y.employmentIncome} />
        <Row label="Taken off your pay (tax, CPP, EI)" value={withheldTotal} />
        <Row label="What you actually owe (tax, CPP, EI)" value={owedTotal} />
        <Row label="Tuition carried forward to next year" value={y.carryForward.federal} />
      </dl>

      <details className="mt-5 rounded-input border border-border p-4">
        <summary className="cursor-pointer font-medium">How we got this</summary>
        <ol className="mt-3 grid list-decimal gap-2 pl-5">
          <li>
            Your work terms pay {formatMoney(y.employmentIncome)} in {y.year}. Taxable income is{" "}
            {formatMoney(y.taxableIncome)} (enhanced CPP contributions are deducted).
          </li>
          <li>
            Federal tax after the basic personal amount, Canada employment amount and CPP/EI
            credits: {formatMoney(y.owed.federal)}.
          </li>
          <li>
            {PROVINCE_NAMES[y.province]} tax: {formatMoney(y.owed.provincial)}
            {y.provincialDetail.surtax > 0
              ? `, including ${formatMoney(y.provincialDetail.surtax)} surtax`
              : ""}
            {y.provincialDetail.healthPremium > 0
              ? `, including ${formatMoney(y.provincialDetail.healthPremium)} health premium`
              : ""}
            {y.provincialDetail.reduction > 0
              ? `, after a ${formatMoney(y.provincialDetail.reduction)} tax reduction`
              : ""}
            .
          </li>
          <li>
            Tuition: {formatMoney(y.tuition.paid)} paid this year plus earlier unused amounts.{" "}
            {formatMoney(y.tuition.usedFederal)} is used federally (only what&apos;s needed to bring
            tax to $0), and {formatMoney(y.carryForward.federal)} carries forward.
          </li>
          <li>
            CPP owed: {formatMoney(y.owed.cpp)} (withheld {formatMoney(y.withheld.cpp)}). EI owed:{" "}
            {formatMoney(y.owed.ei)} (withheld {formatMoney(y.withheld.ei)}). Extra CPP or EI comes
            back as part of the refund.
          </li>
          <li>
            {refund ? "Refund" : "Amount owing"} = income tax withheld (
            {formatMoney(y.withheld.incomeTax)}) − income tax owed ({formatMoney(owed)}) + extra CPP
            ({formatMoney(cppOver)}) + extra EI ({formatMoney(eiOver)}) = {formatMoney(y.refund)}.
          </li>
        </ol>
      </details>
    </section>
  );
}

function Row({ label, value }: { label: string; value: number }) {
  return (
    <div className="flex justify-between gap-4 border-b border-border py-2">
      <dt className="text-muted">{label}</dt>
      <dd className="font-medium tabular-nums">{formatMoney(value)}</dd>
    </div>
  );
}

const PARTS = [
  { key: "takeHome", label: "You keep", swatch: "bg-work" },
  { key: "incomeTax", label: "Income tax", swatch: "bg-accent" },
  { key: "cpp", label: "CPP", swatch: "bg-study" },
  { key: "ei", label: "EI", swatch: "bg-border-strong" },
] as const;

/** Where each work term's pay goes: one stacked bar per term, with every amount written out. */
function PayBreakdown({
  slices,
  plan,
  year,
}: {
  slices: WorkTermTaxSlice[];
  plan: Plan;
  year: number;
}) {
  const names = new Map(plan.terms.map((t) => [t.id, t]));
  return (
    <div className="mt-6">
      <h3 className="font-semibold">Where your {year} pay goes</h3>
      <p className="mt-1 text-sm text-muted">
        Your employer takes tax, CPP and EI off every paycheque and sends it to CRA. Filing your
        return squares it up.
      </p>
      <ul className="mt-4 grid gap-5">
        {slices.map((w) => {
          const term = names.get(w.termId);
          const name =
            term?.kind === "work" && term.roleTitle
              ? `${termLabel(term.startMonth)} · ${term.roleTitle}`
              : term
                ? `${termLabel(term.startMonth)} work term`
                : "Work term";
          const range =
            w.from === w.to ? longMonth(w.from) : `${longMonth(w.from)} to ${longMonth(w.to)}`;
          const takenOff = w.incomeTax + w.cpp + w.ei;
          return (
            <li key={w.termId}>
              <div className="flex flex-wrap items-baseline justify-between gap-x-4">
                <p className="font-medium">{name}</p>
                <p className="text-sm text-muted">{range}</p>
              </div>
              <p className="mt-1 text-sm">
                <span className="font-medium tabular-nums">{formatMoney(w.pay)}</span> earned,{" "}
                <span className="font-medium tabular-nums">{formatMoney(takenOff)}</span> taken off
                ({100 - w.percent.takeHome}%)
              </p>
              <div
                aria-hidden="true"
                className="mt-2 flex h-3 w-full gap-0.5 overflow-hidden rounded-full"
              >
                {PARTS.map((part) =>
                  w[part.key] > 0 ? (
                    <span
                      key={part.key}
                      className={part.swatch}
                      style={{ flexGrow: w[part.key], flexBasis: 0 }}
                    />
                  ) : null,
                )}
              </div>
              <dl className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-sm">
                {PARTS.map((part) => (
                  <div key={part.key} className="flex items-center gap-1.5">
                    <span aria-hidden="true" className={`size-2.5 rounded-full ${part.swatch}`} />
                    <dt className="text-muted">{part.label}</dt>
                    <dd className="tabular-nums">
                      {formatMoney(w[part.key])} ({w.percent[part.key]}%)
                    </dd>
                  </div>
                ))}
              </dl>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/** The dates that matter for one tax year, from the last paycheque to the refund. */
function Timeline({ t }: { t: TaxYearTimeline }) {
  const next = t.year + 1;
  const owes = t.refund < 0;
  const steps: { when: string; title: string; detail: string; key?: boolean }[] = [];
  for (const w of t.workTerms) {
    steps.push({
      when: w.from === w.to ? longMonth(w.from) : `${longMonth(w.from)} to ${longMonth(w.to)}`,
      title: "You work and get paid",
      detail: `About ${100 - w.percent.takeHome}% of each paycheque goes to tax, CPP and EI.`,
    });
  }
  steps.push(
    {
      when: longDate(t.yearEnds),
      title: `The ${t.year} tax year ends`,
      detail: "Where you live on this day sets which province taxes the whole year.",
    },
    {
      when: `By ${longDate(t.slipsBy)}`,
      title: "Your slips arrive",
      detail:
        "A T4 from each employer. Your school posts a T2202 for tuition, usually by the end of February.",
    },
    {
      when: `Late February ${next}`,
      title: "Online filing opens",
      detail: TAX_DATES.netfileVerified
        ? "File online for free with certified tax software."
        : "File online for free with certified tax software. The exact date is an estimate until CRA announces it.",
    },
    {
      when: longDate(t.deadline),
      title: owes ? "Deadline to file and pay" : "Deadline to file",
      detail: owes
        ? `Pay about ${formatMoney(-t.refund)} by this date. Filing late adds ${TAX_DATES.lateFilingPenaltyPercent}% plus ${TAX_DATES.lateFilingPenaltyPerMonthPercent}% a month, so file on time even if you can't pay yet.`
        : t.refund === 0
          ? "Nothing to pay, but filing records your tuition so you can use it in later years."
          : "No penalty if you're owed money, but your refund and credits wait until you file.",
      key: true,
    },
  );
  if (t.refund !== 0) {
    steps.push({
      when: owes
        ? longMonth(t.planMonth)
        : `About ${TAX_DATES.refundWeeksOnline} weeks after you file`,
      title: owes ? "Your plan takes the payment" : "Your refund arrives",
      detail: owes
        ? "Your chart shows the payment in this month."
        : `Paper returns take about ${TAX_DATES.refundWeeksPaper} weeks. Your chart puts ${formatMoney(t.refund)} in ${longMonth(t.planMonth)}.`,
    });
  }
  return (
    <div className="mt-6">
      <h3 className="font-semibold">Timeline</h3>
      <ol className="mt-3 grid">
        {steps.map((s, i) => (
          <li
            key={`${s.when}-${s.title}`}
            className="relative grid grid-cols-[1.25rem_1fr] gap-x-3"
          >
            <span aria-hidden="true" className="relative flex justify-center">
              <span
                className={`relative z-10 mt-1.5 size-3 rounded-full border-2 ${
                  s.key ? "border-accent bg-accent" : "border-border-strong bg-surface"
                }`}
              />
              {i < steps.length - 1 ? (
                <span className="absolute top-5 bottom-0 w-0.5 bg-border" />
              ) : null}
            </span>
            <div className="pb-5">
              <p
                className={`text-sm tabular-nums ${s.key ? "font-semibold text-accent" : "text-muted"}`}
              >
                {s.when}
              </p>
              <p className="font-medium">{s.title}</p>
              <p className="text-sm text-muted">{s.detail}</p>
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}
