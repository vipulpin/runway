import { type Cents, splitEvenly, sum } from "./money";
import { addMonths, compareMonths, monthRange, monthsBetween, type YearMonth } from "./months";
import { type TermPay, workTermPay } from "./pay";
import type { Plan, Province, StudyTerm, Term, WorkTerm } from "./schema";

export type Category =
  | "tuition"
  | "fees"
  | "residence"
  | "books"
  | "rent"
  | "study-lease"
  | "living"
  | "moving"
  | "pay"
  | "withholding"
  | "bonus"
  | "relocation"
  | "stipend"
  | "part-time"
  | "scholarship"
  | "student-aid"
  | "student-loan"
  | "refund"
  | "one-time";

export interface LineItem {
  category: Category;
  /** Positive = money in, negative = money out. */
  amount: Cents;
  label?: string;
}

export interface MonthRow {
  month: YearMonth;
  termId: string | null;
  /** "gap" = between terms; "after" = after the last term (e.g. a refund arriving later). */
  kind: "study" | "work" | "gap" | "after";
  items: LineItem[];
  moneyIn: Cents;
  /** Positive number. */
  moneyOut: Cents;
  net: Cents;
  /** Balance at the end of the month. */
  balance: Cents;
}

export interface WithholdingInput {
  term: WorkTerm;
  pay: TermPay;
}

/** Income tax, CPP and EI taken off each month's pay. Positive cents per month. */
export type WithholdingFn = (input: WithholdingInput) => { month: YearMonth; amount: Cents }[];

export const NO_WITHHOLDING: WithholdingFn = () => [];

export interface ExtraItem {
  month: YearMonth;
  amount: Cents;
  category: Category;
  label?: string;
}

export interface CashflowOptions {
  withholding: WithholdingFn;
  /** Vacation pay rate for a province (from the rules files). Default 0. */
  vacationPayRate?: (province: Province) => number;
  /** Extra dated items computed elsewhere, such as tax refunds. */
  extraItems?: readonly ExtraItem[];
}

export interface CashflowResult {
  startingBalance: Cents;
  months: MonthRow[];
  pay: TermPay[];
}

export class CashflowError extends Error {}

function termEnd(term: Term): YearMonth {
  return addMonths(term.startMonth, term.lengthMonths);
}

/** The most recent study term before `index`, used for "keep my study-city lease". */
function previousStudyTerm(terms: readonly Term[], index: number): StudyTerm | undefined {
  for (let i = index - 1; i >= 0; i--) {
    const t = terms[i];
    if (t?.kind === "study") return t;
  }
  return undefined;
}

/** When a study term's tuition is charged: all in the first month, or spread across the term. */
export function tuitionSchedule(term: StudyTerm): { month: YearMonth; amount: Cents }[] {
  return termSchedule(term, term.tuition);
}

/** Tuition and compulsory fees follow the same timing (they're on the same bill). */
function termSchedule(term: StudyTerm, total: Cents): { month: YearMonth; amount: Cents }[] {
  const months = monthRange(term.startMonth, term.lengthMonths);
  const amounts =
    term.tuitionTiming === "spread"
      ? splitEvenly(total, months.length)
      : months.map((_, i) => (i === 0 ? total : 0));
  return months.map((month, i) => ({ month, amount: amounts[i] ?? 0 }));
}

function studyItems(term: StudyTerm, plan: Plan): Map<YearMonth, LineItem[]> {
  const schedule = tuitionSchedule(term);
  const months = schedule.map((s) => s.month);
  const tuition = schedule.map((s) => s.amount);
  const fees = termSchedule(term, term.fees).map((s) => s.amount);
  const living = term.monthlyLiving ?? plan.defaults.monthlyLiving;
  const out = new Map<YearMonth, LineItem[]>();
  months.forEach((month, i) => {
    const items: LineItem[] = [];
    if (tuition[i]) items.push({ category: "tuition", amount: -(tuition[i] ?? 0) });
    if (fees[i]) items.push({ category: "fees", amount: -(fees[i] ?? 0) });
    if (i === 0 && term.residenceFee) {
      items.push({ category: "residence", amount: -term.residenceFee });
    }
    if (i === 0 && term.books) items.push({ category: "books", amount: -term.books });
    items.push({ category: "rent", amount: -term.monthlyRent });
    items.push({ category: "living", amount: -living });
    if (term.partTimeIncomeMonthly) {
      items.push({ category: "part-time", amount: term.partTimeIncomeMonthly });
    }
    if (i === 0 && term.scholarships)
      items.push({ category: "scholarship", amount: term.scholarships });
    if (i === 0 && term.studentAid + term.aidGrant)
      items.push({ category: "student-aid", amount: term.studentAid + term.aidGrant });
    if (i === 0 && term.aidLoan) items.push({ category: "student-loan", amount: term.aidLoan });
    out.set(month, items);
  });
  return out;
}

function workItems(
  term: WorkTerm,
  pay: TermPay,
  withheld: Map<YearMonth, Cents>,
  plan: Plan,
  leaseRent: Cents,
): Map<YearMonth, LineItem[]> {
  const living = term.monthlyLiving ?? plan.defaults.monthlyLiving;
  const out = new Map<YearMonth, LineItem[]>();
  pay.months.forEach(({ month, gross }, i) => {
    const items: LineItem[] = [];
    if (gross) items.push({ category: "pay", amount: gross });
    for (const lump of pay.lumpSums) {
      if (lump.month === month) items.push({ category: lump.kind, amount: lump.amount });
    }
    const tax = withheld.get(month) ?? 0;
    if (tax) items.push({ category: "withholding", amount: -tax });
    if (term.housingStipendMonthly) {
      items.push({ category: "stipend", amount: term.housingStipendMonthly });
    }
    items.push({ category: "rent", amount: -term.monthlyRent });
    if (term.keepStudyLease) items.push({ category: "study-lease", amount: -leaseRent });
    items.push({ category: "living", amount: -living });
    if (i === 0 && term.movingCost) items.push({ category: "moving", amount: -term.movingCost });
    out.set(month, items);
  });
  return out;
}

/**
 * Walk the plan month by month and return every month's money in, money out and end balance.
 * Pure: the same plan and options always give the same result.
 */
export function runCashflow(plan: Plan, options: CashflowOptions): CashflowResult {
  const first = plan.terms[0];
  const last = plan.terms[plan.terms.length - 1];
  if (!first || !last) throw new CashflowError("A plan needs at least one term.");

  const rows = new Map<
    YearMonth,
    { termId: string | null; kind: MonthRow["kind"]; items: LineItem[] }
  >();
  const allPay: TermPay[] = [];

  // Every month from the first term's start to the last term's end. Gaps use the plan defaults.
  for (const month of monthRange(
    first.startMonth,
    monthsBetween(first.startMonth, termEnd(last)),
  )) {
    rows.set(month, {
      termId: null,
      kind: "gap",
      items: [
        { category: "rent", amount: -plan.defaults.monthlyRent },
        { category: "living", amount: -plan.defaults.monthlyLiving },
      ],
    });
  }

  plan.terms.forEach((term, index) => {
    let items: Map<YearMonth, LineItem[]>;
    if (term.kind === "study") {
      items = studyItems(term, plan);
    } else {
      const rate = options.vacationPayRate?.(term.province) ?? 0;
      const pay = workTermPay(term, rate);
      allPay.push(pay);
      const withheld = new Map<YearMonth, Cents>();
      for (const { month, amount } of options.withholding({ term, pay })) {
        if (!pay.months.some((m) => m.month === month)) {
          throw new CashflowError(`Withholding for ${month} is outside term ${term.id}.`);
        }
        withheld.set(month, (withheld.get(month) ?? 0) + amount);
      }
      const leaseRent =
        term.studyLeaseRent ??
        previousStudyTerm(plan.terms, index)?.monthlyRent ??
        plan.defaults.monthlyRent;
      items = workItems(term, pay, withheld, plan, leaseRent);
    }
    for (const [month, monthItems] of items) {
      rows.set(month, { termId: term.id, kind: term.kind, items: monthItems });
    }
  });

  const extras = [
    ...plan.oneTimeItems.map((i) => ({
      month: i.month,
      amount: i.amount,
      category: "one-time" as const,
      label: i.label,
    })),
    ...(options.extraItems ?? []),
  ];
  for (const extra of extras) {
    if (compareMonths(extra.month, first.startMonth) < 0) {
      throw new CashflowError(
        `${extra.label ?? extra.category} in ${extra.month} is before the plan starts.`,
      );
    }
    // Items after the last term (like next year's refund) extend the timeline with "after" months.
    let month = termEnd(last);
    while (compareMonths(month, extra.month) <= 0) {
      if (!rows.has(month)) rows.set(month, { termId: null, kind: "after", items: [] });
      month = addMonths(month, 1);
    }
    const item: LineItem = { category: extra.category, amount: extra.amount };
    if (extra.label) item.label = extra.label;
    rows.get(extra.month)?.items.push(item);
  }

  let balance = plan.startingBalance;
  const months: MonthRow[] = [...rows.entries()]
    .sort(([a], [b]) => compareMonths(a, b))
    .map(([month, row]) => {
      const moneyIn = sum(row.items.filter((i) => i.amount > 0).map((i) => i.amount));
      const moneyOut = -sum(row.items.filter((i) => i.amount < 0).map((i) => i.amount));
      const net = moneyIn - moneyOut;
      balance += net;
      return {
        month,
        termId: row.termId,
        kind: row.kind,
        items: row.items,
        moneyIn,
        moneyOut,
        net,
        balance,
      };
    });

  return { startingBalance: plan.startingBalance, months, pay: allPay };
}
