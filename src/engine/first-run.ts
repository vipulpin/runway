import { dollars } from "./money";
import { monthsBetween, type YearMonth } from "./months";
import {
  estimateFeesPerTerm,
  estimateHourlyPay,
  estimateTuitionPerTerm,
  type Estimate,
  type FeeRow,
  type TuitionRow,
  type WageRow,
} from "./estimates";
import {
  BOOKS_PER_TERM,
  EVERYDAY_MONTHLY,
  GROCERIES_MONTHLY,
  RESIDENCE_WITH_MEAL_PLAN_PER_TERM,
} from "./rules/living-costs";
import { PLAN_SCHEMA_VERSION, type PlanInput, type Province } from "./schema";
import { type TermKind, termsFromPattern } from "./sequence";

/** docs/09 #3: $800 a month for food, phone, transit and personal spending. An estimate. */
export const DEFAULT_MONTHLY_LIVING = dollars(800);
/** Used only when no Job Bank wage exists for the role category anywhere. Clearly an estimate. */
const FALLBACK_HOURLY = dollars(20);

/** Where a student lives during a school year's study terms. */
export type Housing = "residence" | "off-campus" | "home";
export const HOUSING_OPTIONS: readonly Housing[] = ["residence", "off-campus", "home"];

/** The per-term and per-month costs on the cost sheet. Every field is cents. */
export interface StudyCosts {
  tuitionPerTerm: number;
  feesPerTerm: number;
  booksPerTerm: number;
  residencePerTerm: number;
  /** Off-campus rent in the school's city. */
  rentMonthly: number;
  groceriesMonthly: number;
  /** Phone, transit, personal: everything that isn't food or housing. */
  everydayMonthly: number;
}

/** A typical full-time co-op week. Most co-op jobs are 35 to 40 hours. */
export const DEFAULT_HOURS_PER_WEEK = 37.5;

export interface FirstRunAnswers {
  province: Province;
  /** StatCan field of study for tuition, e.g. "Engineering". */
  fieldOfStudy: string;
  /** Role category for Job Bank wages, e.g. "software". */
  roleCategory: string;
  city?: string;
  startMonth: YearMonth;
  pattern: readonly TermKind[];
  /** Off-campus rent while studying, and the default rent during work terms (cents a month). */
  monthlyRent: number;
  startingBalance: number;
  /** Food + everyday spending in months that aren't covered by a meal plan. */
  monthlyLiving?: number;
  /**
   * Where the student lives in each school year, first year first. Years past the end of the
   * list repeat its last entry. Leaving it out means off campus throughout (the old behaviour).
   */
  housingByYear?: readonly Housing[];
  /** The cost sheet, after the student has reviewed it. Missing fields use the estimates. */
  costs?: Partial<StudyCosts>;
  /** Co-op pay the student expects, cents an hour. Missing: Job Bank's low wage (an estimate). */
  hourlyPay?: number;
  /** Hours a week at co-op jobs. Missing: 37.5, a typical full-time week. */
  hoursPerWeek?: number;
  /** OSAP or other student aid for every study term, from the student's notice (cents a term). */
  aidPerTerm?: { grant: number; loan: number };
}

export interface ReferenceData {
  tuition: readonly TuitionRow[];
  wages: readonly WageRow[];
  fees?: readonly FeeRow[];
}

export interface CostEstimates {
  costs: StudyCosts;
  /** Where each prefilled figure came from, shown on the cost sheet. */
  sources: Record<keyof StudyCosts, string>;
}

/**
 * The cost sheet's starting values: Statistics Canada for tuition, fees and rent, the
 * living-costs rules file for the rest. Every one is an estimate the student can change.
 */
export function estimateStudyCosts(
  data: ReferenceData,
  province: Province,
  fieldOfStudy: string,
  rent: Estimate | null,
): CostEstimates {
  const tuition = estimateTuitionPerTerm(data.tuition, province, fieldOfStudy);
  const fees = data.fees ? estimateFeesPerTerm(data.fees, province) : null;
  return {
    costs: {
      tuitionPerTerm: tuition?.amount ?? 0,
      feesPerTerm: fees?.amount ?? 0,
      booksPerTerm: BOOKS_PER_TERM,
      residencePerTerm: RESIDENCE_WITH_MEAL_PLAN_PER_TERM,
      rentMonthly: rent?.amount ?? 0,
      groceriesMonthly: GROCERIES_MONTHLY,
      everydayMonthly: EVERYDAY_MONTHLY,
    },
    sources: {
      tuitionPerTerm: tuition?.source ?? "No estimate available. Type your own.",
      feesPerTerm: fees?.source ?? "No estimate available. Type your own.",
      booksPerTerm: "Typical amount, not checked against your school yet",
      residencePerTerm:
        "Typical first-year room with meal plan, from 2026/27 Waterloo and Carleton fees",
      rentMonthly: rent?.source ?? "Type your rent",
      groceriesMonthly: "Typical student groceries and eating out",
      everydayMonthly: "Phone, transit and personal spending, Runway's default",
    },
  };
}

/** School year of a study term, counted from the first study term (0 = first year). */
export function schoolYearIndex(firstStudyStart: YearMonth, termStart: YearMonth): number {
  return Math.max(0, Math.floor(monthsBetween(firstStudyStart, termStart) / 12));
}

/**
 * The first plan from the first-run answers (docs/01). Everything not asked is filled with a
 * labelled estimate: tuition and fees from Statistics Canada, pay from Job Bank's low wage,
 * residence, groceries and books from the living-costs rules file. The student can replace any
 * of them later.
 */
export function planFromFirstRun(answers: FirstRunAnswers, data: ReferenceData): PlanInput {
  const estimated = estimateStudyCosts(
    data,
    answers.province,
    answers.fieldOfStudy,
    answers.monthlyRent ? { amount: answers.monthlyRent, source: "typed" } : null,
  ).costs;
  const costs: StudyCosts = { ...estimated, ...answers.costs };
  // The old first run asked only for rent: without a cost sheet, keep its simpler model.
  const detailed = answers.housingByYear !== undefined || answers.costs !== undefined;
  const monthlyLiving =
    answers.monthlyLiving ??
    (detailed ? costs.groceriesMonthly + costs.everydayMonthly : DEFAULT_MONTHLY_LIVING);
  const housingByYear: readonly Housing[] = answers.housingByYear?.length
    ? answers.housingByYear
    : ["off-campus"];

  const jobBank = estimateHourlyPay(data.wages, answers.roleCategory, answers.province, "low");
  const pay = answers.hourlyPay
    ? { amount: answers.hourlyPay, source: "offer" as const }
    : { amount: jobBank?.amount ?? FALLBACK_HOURLY, source: "jobbank" as const };

  const slots = termsFromPattern(answers.startMonth, answers.pattern);
  const firstStudy = slots.find((s) => s.kind === "study")?.startMonth ?? answers.startMonth;
  let study = 0;
  let work = 0;

  const terms = slots.map((slot) => {
    if (slot.kind === "study") {
      study += 1;
      const year = schoolYearIndex(firstStudy, slot.startMonth);
      const housing: Housing =
        housingByYear[Math.min(year, housingByYear.length - 1)] ?? "off-campus";
      const rent = housing === "off-campus" ? costs.rentMonthly : 0;
      // A meal plan covers food in residence; family covers it at home.
      const living = housing === "off-campus" ? monthlyLiving : costs.everydayMonthly;
      return {
        kind: "study" as const,
        id: `study-${study}`,
        startMonth: slot.startMonth,
        lengthMonths: slot.lengthMonths,
        city: answers.city,
        province: answers.province,
        tuition: costs.tuitionPerTerm,
        tuitionSource: costs.tuitionPerTerm ? ("statcan" as const) : ("typed" as const),
        ...(detailed
          ? {
              housing,
              fees: costs.feesPerTerm,
              books: costs.booksPerTerm,
              residenceFee: housing === "residence" ? costs.residencePerTerm : 0,
              monthlyLiving: living,
            }
          : {}),
        monthlyRent: rent,
        ...(answers.aidPerTerm
          ? { aidGrant: answers.aidPerTerm.grant, aidLoan: answers.aidPerTerm.loan }
          : {}),
      };
    }
    work += 1;
    return {
      kind: "work" as const,
      id: `work-${work}`,
      startMonth: slot.startMonth,
      lengthMonths: slot.lengthMonths,
      roleCategory: answers.roleCategory,
      city: answers.city,
      province: answers.province,
      pay: {
        type: "hourly" as const,
        amount: pay.amount,
        hoursPerWeek: answers.hoursPerWeek ?? DEFAULT_HOURS_PER_WEEK,
        // Twice a month: every month of the term gets the same pay, so the plan reads steadily.
        // (Biweekly gives one month in each term a third paycheque.) Editable per term.
        frequency: "semimonthly" as const,
        source: pay.source,
      },
      monthlyRent: answers.monthlyRent,
    };
  });

  return {
    schemaVersion: PLAN_SCHEMA_VERSION,
    startingBalance: answers.startingBalance,
    defaults: { monthlyRent: answers.monthlyRent, monthlyLiving },
    homeProvince: answers.province,
    terms,
  };
}

/**
 * What one study term costs with these costs and this housing, for the cost sheet's running
 * total: tuition, fees, books, plus residence, or rent and food, plus everyday spending.
 */
export function studyTermCost(costs: StudyCosts, housing: Housing, lengthMonths = 4): number {
  const once = costs.tuitionPerTerm + costs.feesPerTerm + costs.booksPerTerm;
  if (housing === "residence") {
    return once + costs.residencePerTerm + costs.everydayMonthly * lengthMonths;
  }
  if (housing === "home") return once + costs.everydayMonthly * lengthMonths;
  return once + (costs.rentMonthly + costs.groceriesMonthly + costs.everydayMonthly) * lengthMonths;
}

/**
 * Rebuild a plan after the student edits their setup, keeping what they added term by term in
 * the plan (job details, bonuses, scholarships, aid) and plan-wide extras (one-time items, tax
 * settings). Terms are matched by kind and start month (ids are just positions); pay, rent and
 * costs come from the new setup.
 */
export function rebuildPlan(next: PlanInput, previous: PlanInput | null): PlanInput {
  if (!previous) return next;
  const key = (t: { kind: string; startMonth: string }) => `${t.kind}:${t.startMonth}`;
  const old = new Map(previous.terms.map((t) => [key(t), t]));
  const terms = next.terms.map((term) => {
    const was = old.get(key(term));
    if (!was || was.kind !== term.kind) return term;
    if (term.kind === "work" && was.kind === "work") {
      return {
        ...term,
        roleTitle: was.roleTitle,
        company: was.company,
        workMode: was.workMode,
        signingBonus: was.signingBonus,
        relocation: was.relocation,
        housingStipendMonthly: was.housingStipendMonthly,
        status: was.status,
        movingCost: was.movingCost,
        keepStudyLease: was.keepStudyLease,
        studyLeaseRent: was.studyLeaseRent,
        // A city or province picked in the term drawer beats the setup default.
        city: was.city ?? term.city,
        province: was.province,
      };
    }
    if (term.kind === "study" && was.kind === "study") {
      return {
        ...term,
        scholarships: was.scholarships,
        studentAid: was.studentAid,
        partTimeIncomeMonthly: was.partTimeIncomeMonthly,
        tuitionTiming: was.tuitionTiming,
      };
    }
    return term;
  });
  return {
    ...next,
    terms,
    oneTimeItems: previous.oneTimeItems,
    residenceByYear: previous.residenceByYear,
    tuitionCarryForward: previous.tuitionCarryForward,
    refundMonth: previous.refundMonth,
  };
}
