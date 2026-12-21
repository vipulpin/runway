"use client";

import { HandCoins } from "lucide-react";
import { useId } from "react";
import { addMonths } from "@/engine/months";
import { ONTARIO_LOAN_SHARE_DEFAULT, OSAP_REPAYMENT } from "@/engine/rules/student-aid";
import type { Plan, PlanInput } from "@/engine/schema";
import { studentDebt } from "@/engine/student-debt";
import { EstimateBadge } from "@/components/ui/estimate-badge";
import { inputClass } from "@/components/ui/field";
import { formatMoney } from "@/lib/money-input";
import { longMonth } from "@/lib/plan-text";
import { cn } from "@/lib/utils";
import { usePlanStore } from "@/store/plan";

const HOW =
  "Ontario's rules: six months after your last study term, then 114 monthly payments. The Canada part has no interest; the Ontario part is prime + 1%, charged from the end of school.";

/**
 * Student aid across the plan: grants, loans, and what paying the loans back looks like
 * (docs/02 "Student aid"). Every number comes from studentDebt() in the engine.
 */
export function StudentAidCard({ plan, input }: { plan: Plan; input: PlanInput }) {
  const setPlan = usePlanStore((s) => s.setPlan);
  const shareId = useId();
  const debt = studentDebt(plan);
  if (debt.grants === 0 && debt.loans === 0) return null;
  const name = debt.province === "ON" ? "OSAP" : "Student aid";
  const r = debt.repayment;

  return (
    <section
      aria-labelledby="aid-card-heading"
      className="rounded-card border border-border bg-surface p-4 shadow-card sm:p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="aid-card-heading" className="flex items-center gap-2 text-lg font-semibold">
          <HandCoins aria-hidden="true" className="size-5 text-brand" />
          {name}: what you get and what you owe
        </h2>
        {r ? <EstimateBadge source={HOW} /> : null}
      </div>

      <dl className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-3">
        <div className="rounded-[16px] bg-tint-mint p-4">
          <dt className="text-sm text-muted">Grants (yours to keep)</dt>
          <dd className="mt-1 font-display text-2xl font-extrabold tabular-nums">
            {formatMoney(debt.grants)}
          </dd>
        </div>
        <div className="rounded-[16px] bg-tint-peach p-4">
          <dt className="text-sm text-muted">Loans (paid back later)</dt>
          <dd className="mt-1 font-display text-2xl font-extrabold tabular-nums">
            {formatMoney(debt.loans)}
          </dd>
        </div>
        {r ? (
          <div className="col-span-2 rounded-[16px] bg-tint-lavender p-4 lg:col-span-1">
            <dt className="text-sm text-muted">Monthly payment after school</dt>
            <dd className="mt-1 font-display text-2xl font-extrabold tabular-nums">
              {formatMoney(r.monthlyPayment, { showCents: true })}
            </dd>
            <dd className="text-xs text-muted">
              {r.months} payments, {formatMoney(r.totalInterest)} of it interest
            </dd>
          </div>
        ) : null}
      </dl>

      {r ? (
        <ol className="mt-5 grid gap-2 sm:grid-cols-3" aria-label="Paying back your loans">
          <Step
            when={longMonth(r.leftSchool)}
            title="School ends"
            text="The last study term in your plan is done. Loans were interest-free until now."
          />
          <Step
            when={`${longMonth(r.leftSchool)} to ${longMonth(addMonths(r.firstPayment, -1))}`}
            title="Six-month grace period"
            text={`No payments. The Ontario part gathers about ${formatMoney(r.graceInterest)} of interest, added to the loan.`}
          />
          <Step
            when={longMonth(r.firstPayment)}
            title="First payment"
            text={`About ${formatMoney(r.monthlyPayment, { showCents: true })} a month until ${longMonth(addMonths(r.firstPayment, r.months - 1))}.`}
            highlight
          />
        </ol>
      ) : (
        <p className="mt-4 max-w-prose text-sm text-muted">
          {debt.loans > 0
            ? "Repayment estimates cover OSAP (Ontario) for now. Canada's part of any student loan has no interest; your province's part may."
            : "Grants don't need to be paid back."}
        </p>
      )}

      {r ? (
        <div className="mt-5 grid gap-4 sm:grid-cols-[1fr_auto] sm:items-end">
          <div className="max-w-prose text-sm">
            <p>
              Ontario part of your loans:{" "}
              <span className="font-semibold tabular-nums">{formatMoney(r.ontarioPrincipal)}</span>{" "}
              at {r.ontarioRatePercent.toFixed(2)}%. Canada part:{" "}
              <span className="font-semibold tabular-nums">{formatMoney(r.canadaPrincipal)}</span>{" "}
              at 0%.
            </p>
            {!r.splitIsTyped ? (
              <p className="mt-1 text-muted">
                The split is an estimate. Your OSAP notice shows the Ontario and Canada amounts;
                type the Ontario share to make this exact.
              </p>
            ) : null}
          </div>
          <div className="grid gap-1">
            <label htmlFor={shareId} className="text-sm font-medium">
              Ontario share of loans
            </label>
            <div className="flex items-center gap-2">
              <input
                id={shareId}
                type="number"
                inputMode="numeric"
                min={0}
                max={100}
                step={1}
                className={cn(inputClass, "w-24")}
                value={Math.round((plan.ontarioLoanShare ?? ONTARIO_LOAN_SHARE_DEFAULT) * 100)}
                onChange={(e) => {
                  const n = Number(e.target.value);
                  if (Number.isFinite(n) && n >= 0 && n <= 100) {
                    setPlan({ ...input, ontarioLoanShare: n / 100 });
                  }
                }}
              />
              <span className="text-sm text-muted">%</span>
            </div>
          </div>
        </div>
      ) : null}

      {debt.province === "ON" ? (
        <details className="mt-5 rounded-input border border-border p-4">
          <summary className="cursor-pointer font-medium">
            Things that catch co-op students out
          </summary>
          <ul className="mt-3 grid list-disc gap-2 pl-5 text-sm">
            <li>
              On a co-op term, your loans can start counting toward repayment unless OSAP knows
              you&apos;re still a student. If you don&apos;t get OSAP for the terms around a work
              term, you may need a Continuation of Interest-Free Status (CIFS) form. Your financial
              aid office can tell you.
            </li>
            <li>
              OSAP looks at your income. Report co-op pay when it asks: wrong or unverified income
              can turn grants into loans.
            </li>
            <li>
              OSAP pays your school first when you owe fees, then sends the rest to your bank.
            </li>
            <li>
              Apply about two months before a study term so the money arrives on time. Most schools
              want one application per school year.
            </li>
          </ul>
          <p className="mt-3 text-sm">
            <a
              href={OSAP_REPAYMENT.debtCalculatorUrl}
              className="font-medium text-brand underline underline-offset-2"
              rel="noreferrer"
              target="_blank"
            >
              OSAP&apos;s repayment calculator (opens in a new tab)
            </a>
          </p>
        </details>
      ) : null}
    </section>
  );
}

function Step({
  when,
  title,
  text,
  highlight = false,
}: {
  when: string;
  title: string;
  text: string;
  highlight?: boolean;
}) {
  return (
    <li
      className={cn(
        "rounded-[16px] border p-4",
        highlight ? "border-brand/40 bg-tint-lavender" : "border-border bg-surface",
      )}
    >
      <p className={cn("text-sm", highlight ? "font-semibold text-brand" : "text-muted")}>{when}</p>
      <p className="mt-1 font-semibold">{title}</p>
      <p className="mt-1 text-sm text-muted">{text}</p>
    </li>
  );
}
