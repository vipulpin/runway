"use client";

import Link from "next/link";
import type { AnnualResult } from "@/engine/tax/annual";
import { yearMonth, type YearMonth } from "@/engine/months";
import { EmptyState } from "@/components/page-shell";
import { usePlanView } from "@/components/plan/use-plan-result";
import { Button } from "@/components/ui/button";
import { EstimateBadge } from "@/components/ui/estimate-badge";
import { PROVINCE_NAMES } from "@/data/provinces";
import { formatMoney } from "@/lib/money-input";
import { longMonth } from "@/lib/plan-text";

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
            <Link href="/start">Build my plan — 1 minute</Link>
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
        <YearCard key={y.year} y={y} refundMonth={yearMonth(y.year + 1, plan.refundMonth)} />
      ))}
      <p className="text-sm text-muted">
        These are estimates from your plan, not a tax return. Your real refund depends on your T4
        slips and anything else on your return. This is not tax advice.
      </p>
    </div>
  );
}

function YearCard({ y, refundMonth }: { y: AnnualResult; refundMonth: YearMonth }) {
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
