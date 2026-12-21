import { type Cents, multiply, sum } from "./money";
import { addMonths, termLabel, type YearMonth } from "./months";
import {
  ONTARIO_LOAN_SHARE_DEFAULT,
  ONTARIO_LOAN_SHARE_VERIFIED,
  OSAP_REPAYMENT,
} from "./rules/student-aid";
import type { Plan, Province, StudyTerm } from "./schema";

export interface AidTerm {
  termId: string;
  label: string;
  startMonth: YearMonth;
  grant: Cents;
  loan: Cents;
}

export interface Repayment {
  /** First month after the last study term in the plan. */
  leftSchool: YearMonth;
  /** Six months later. */
  firstPayment: YearMonth;
  canadaPrincipal: Cents;
  ontarioPrincipal: Cents;
  /** Ontario interest charged during the grace period, added to the loan. */
  graceInterest: Cents;
  ontarioRatePercent: number;
  months: number;
  monthlyPayment: Cents;
  /** Everything paid over the standard term, and the interest part of it. */
  totalRepaid: Cents;
  totalInterest: Cents;
  /** False when the Ontario/Canada split is the default estimate, not the student's own. */
  splitIsTyped: boolean;
  splitVerified: boolean;
}

export interface StudentDebt {
  terms: AidTerm[];
  grants: Cents;
  loans: Cents;
  /** Repayment is estimated with Ontario's rules only, so it's null elsewhere or with no loans. */
  repayment: Repayment | null;
  province: Province;
}

/** Monthly payment that pays off `principal` in `months` at `annualPercent` (standard annuity). */
export function monthlyPayment(principal: Cents, annualPercent: number, months: number): Cents {
  if (principal <= 0 || months <= 0) return 0;
  const i = annualPercent / 100 / 12;
  if (i === 0) return Math.ceil(principal / months);
  return Math.ceil((principal * i) / (1 - (1 + i) ** -months));
}

/**
 * Grants and loans across the plan, and what paying the loans back looks like after school
 * (docs/02 "Student aid"). Loans are interest-free while you're in full-time study or on a co-op
 * term (with your enrolment confirmed); the clock starts after the last study term in the plan.
 */
export function studentDebt(plan: Plan): StudentDebt {
  const studies = plan.terms.filter((t): t is StudyTerm => t.kind === "study");
  const terms: AidTerm[] = studies
    .map((t) => ({
      termId: t.id,
      label: termLabel(t.startMonth, plan.seasonNames),
      startMonth: t.startMonth,
      grant: t.aidGrant + t.studentAid,
      loan: t.aidLoan,
    }))
    .filter((t) => t.grant > 0 || t.loan > 0);
  const grants = sum(terms.map((t) => t.grant));
  const loans = sum(terms.map((t) => t.loan));
  const last = studies[studies.length - 1];
  const province = last?.province ?? plan.homeProvince;
  if (loans === 0 || !last || province !== "ON") {
    return { terms, grants, loans, repayment: null, province };
  }

  const rules = OSAP_REPAYMENT;
  const share = plan.ontarioLoanShare ?? ONTARIO_LOAN_SHARE_DEFAULT;
  const ontarioPrincipal = multiply(loans, share);
  const canadaPrincipal = loans - ontarioPrincipal;
  const ontarioRatePercent = rules.primeRatePercent + rules.ontarioSpreadPercent;
  const graceInterest = multiply(
    ontarioPrincipal,
    (ontarioRatePercent / 100) * (rules.graceMonths / 12),
  );
  const months = rules.repaymentMonths;
  const ontarioPayment = monthlyPayment(
    ontarioPrincipal + graceInterest,
    ontarioRatePercent,
    months,
  );
  const canadaPayment = monthlyPayment(canadaPrincipal, rules.canadaRatePercent, months);
  const payment = ontarioPayment + canadaPayment;
  const totalRepaid = payment * months;
  const leftSchool = addMonths(last.startMonth, last.lengthMonths);
  return {
    terms,
    grants,
    loans,
    province,
    repayment: {
      leftSchool,
      firstPayment: addMonths(leftSchool, rules.graceMonths),
      canadaPrincipal,
      ontarioPrincipal,
      graceInterest,
      ontarioRatePercent,
      months,
      monthlyPayment: payment,
      totalRepaid,
      totalInterest: totalRepaid - loans,
      splitIsTyped: plan.ontarioLoanShare !== undefined,
      splitVerified: plan.ontarioLoanShare !== undefined || ONTARIO_LOAN_SHARE_VERIFIED,
    },
  };
}
