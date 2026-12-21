/**
 * Typical student living costs, used only to prefill the cost sheet. Every one is labelled as an
 * estimate in the app and the student can change it. Tuition, compulsory fees and rent come from
 * Statistics Canada data instead (src/data/).
 */
import { dollars } from "../money";

export const LIVING_COSTS_META = {
  jurisdiction: "CA",
  academicYear: "2026/2027",
  checkedOn: "2026-12-20",
  sources: [
    "https://uwaterloo.ca/campus-housing/fees-contracts/residence",
    "https://housing.carleton.ca/future-residents/fees",
  ],
} as const;

/**
 * First-year residence with the required meal plan, per 4-month term. Published 2026/27 figures:
 * Waterloo's cheapest traditional double is $8,254 for 8 months ($4,127 a term) plus a mandatory
 * meal plan of $3,440 to $4,600 a term (about $7,570 to $8,150 a term together); Carleton's
 * cheapest traditional room with its meal plan is $6,901.18 a term. $7,500 sits between them.
 */
export const RESIDENCE_WITH_MEAL_PLAN_PER_TERM = dollars(7_500);

/**
 * Groceries and eating out when not on a meal plan, per month. Waterloo's residence page tells
 * students without a meal plan to budget $3,000 to $5,000 for an 8-month year ($375 to $625 a
 * month); $500 is the middle.
 * TODO: UNVERIFIED. Read on the Waterloo page via a search summary, not checked line by line.
 */
export const GROCERIES_MONTHLY = dollars(500);
export const GROCERIES_VERIFIED = false;

/**
 * Phone, transit, clothes and personal spending, per month, not counting food. The plan-wide
 * default of $800 a month (docs/09 #3) minus groceries, so an off-campus student's total is
 * unchanged.
 */
export const EVERYDAY_MONTHLY = dollars(300);

/**
 * Textbooks and course supplies, per term.
 * TODO: UNVERIFIED. No open dataset found; schools' own estimators (e.g. McMaster's) list books
 * as a separate line but their defaults didn't load. Confirm against two or three schools.
 */
export const BOOKS_PER_TERM = dollars(500);
export const BOOKS_VERIFIED = false;
