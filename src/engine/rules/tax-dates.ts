/**
 * CRA dates for individuals (federal). Used by the tax timeline. Checked 2026-12-20.
 * - Filing and payment: "Generally, your return for the tax year has to be filed on or before
 *   April 30 of the following year"; "Pay your balance owing on or before April 30". A deadline on
 *   a weekend or holiday moves to the next business day.
 *   https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/p105/p105-students-income-tax.html
 *   https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/important-dates-individuals.html
 * - T4 slips: "The filing due date is the last day of February after the preceding calendar year".
 *   https://www.canada.ca/en/revenue-agency/services/tax/businesses/topics/payroll/file-information-returns-slip-summaries/when-to-file.html
 * - Refund timing: CRA aims to assess "within two weeks of receiving your electronically filed
 *   return; twelve weeks of receiving your paper filed return" (P105).
 * - Late filing when you owe: 5% of the balance plus 1% for each full month late, up to 12 months.
 *   https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/interest-penalties/late-filing-penalty.html
 */
export const TAX_DATES = {
  checkedOn: "2026-12-20",
  filingDeadline: { month: 4, day: 30 },
  /** Employers' T4 deadline: the last day of February. */
  slipsMonth: 2,
  /**
   * NETFILE opened Monday, February 23, 2026 for 2025 returns. CRA hasn't published the 2027
   * opening yet, so this is shown as "late February", an estimate.
   */
  netfileOpensMonth: 2,
  netfileVerified: false,
  refundWeeksOnline: 2,
  refundWeeksPaper: 12,
  lateFilingPenaltyPercent: 5,
  lateFilingPenaltyPerMonthPercent: 1,
  lateFilingPenaltyMaxMonths: 12,
} as const;
