import type { ExtraItem, WithholdingFn } from "../cashflow";
import { tuitionSchedule } from "../cashflow";
import { type Cents, sum } from "../money";
import { addMonths, yearMonth, yearOf } from "../months";
import { workTermPay } from "../pay";
import { isSupportedProvince, RULE_YEARS, rulesFor } from "../rules";
import type { Plan, Province } from "../schema";
import { type AnnualResult, annualTax } from "./annual";
import { type MonthDeductions, termWithholding } from "./payroll";

export interface PlanTax {
  supported: boolean;
  /** Why tax couldn't be estimated (e.g. Quebec), in plain words. */
  unsupportedReason?: string;
  years: AnnualResult[];
  /** Per work term, what was withheld each month. */
  deductions: Record<string, MonthDeductions[]>;
  withholding: WithholdingFn;
  /** Refunds (or balances owing) dated in the plan's refund month of the following year. */
  refundItems: ExtraItem[];
  vacationPayRate: (province: Province) => number;
}

const LATEST_RULES_YEAR = RULE_YEARS[RULE_YEARS.length - 1] as number;

/** Minimum vacation pay % for a province, from the rules files (0 where unknown, e.g. Quebec). */
export function vacationPayRate(province: Province): number {
  return isSupportedProvince(province)
    ? rulesFor(LATEST_RULES_YEAR, province).province.vacationPayRate.value
    : 0;
}

export function residenceFor(plan: Plan, year: number): Province {
  return plan.residenceByYear[String(year)] ?? plan.homeProvince;
}

/**
 * Estimate tax for the whole plan: payroll withholding for each work term, then a return estimate
 * for each calendar year (tuition used or carried forward), then each refund dated in the plan's
 * refund month of the following year.
 */
export function planTax(plan: Plan): PlanTax {
  const first = plan.terms[0];
  const last = plan.terms[plan.terms.length - 1];
  const firstYear = first ? yearOf(first.startMonth) : 0;
  const lastYear = last ? yearOf(addMonths(last.startMonth, last.lengthMonths - 1)) : -1;
  const years = Array.from(
    { length: Math.max(0, lastYear - firstYear + 1) },
    (_, i) => firstYear + i,
  );

  const quebec =
    plan.terms.some((t) => t.kind === "work" && t.province === "QC") ||
    years.some((y) => residenceFor(plan, y) === "QC");
  if (quebec) {
    return {
      supported: false,
      unsupportedReason:
        "Quebec has its own provincial tax system, which Runway doesn't estimate yet. Pay is shown before tax.",
      years: [],
      deductions: {},
      withholding: () => [],
      refundItems: [],
      vacationPayRate,
    };
  }

  const deductions: Record<string, MonthDeductions[]> = {};
  for (const term of plan.terms) {
    if (term.kind !== "work") continue;
    deductions[term.id] = termWithholding(term, workTermPay(term, vacationPayRate(term.province)));
  }
  const allDeductions = Object.values(deductions).flat();

  const tuitionByYear = new Map<number, Cents>();
  for (const term of plan.terms) {
    if (term.kind !== "study") continue;
    for (const { month, amount } of tuitionSchedule(term)) {
      tuitionByYear.set(yearOf(month), (tuitionByYear.get(yearOf(month)) ?? 0) + amount);
    }
  }

  let carryForward = { ...plan.tuitionCarryForward };
  const results: AnnualResult[] = [];
  const refundItems: ExtraItem[] = [];
  for (const year of years) {
    const inYear = allDeductions.filter((d) => yearOf(d.month) === year);
    const result = annualTax({
      year,
      province: residenceFor(plan, year),
      employmentIncome: sum(inYear.map((d) => d.taxablePay)),
      withheld: {
        incomeTax: sum(inYear.map((d) => d.incomeTax)),
        cpp: sum(inYear.map((d) => d.cpp)),
        ei: sum(inYear.map((d) => d.ei)),
      },
      tuitionPaid: tuitionByYear.get(year) ?? 0,
      carryForward,
    });
    results.push(result);
    carryForward = result.carryForward;
    if (result.refund !== 0) {
      refundItems.push({
        month: yearMonth(year + 1, plan.refundMonth),
        amount: result.refund,
        category: "refund",
        label: result.refund > 0 ? `${year} tax refund (estimate)` : `${year} tax owing (estimate)`,
      });
    }
  }

  const withholding: WithholdingFn = ({ term }) =>
    (deductions[term.id] ?? []).map((d) => ({
      month: d.month,
      amount: d.incomeTax + d.cpp + d.ei,
    }));

  return { supported: true, years: results, deductions, withholding, refundItems, vacationPayRate };
}
