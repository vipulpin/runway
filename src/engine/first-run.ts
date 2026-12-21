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
        hoursPerWeek: 37.5,
        frequency: "biweekly" as const,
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
