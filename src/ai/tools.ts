import { z } from "zod";
import { runPlan } from "@/engine/plan";
import { roundHalfAwayFromZero } from "@/engine/money";
import { termLabel } from "@/engine/months";
import { PROVINCES, type Plan, type Term } from "@/engine/schema";
import { applyChange, findTerm, type ScenarioChange } from "@/engine/scenarios";
import { formatMoney } from "@/lib/money-input";
import { longMonth } from "@/lib/plan-text";

/**
 * "Ask your plan" tools (docs/03 F10). The AI chooses a tool and fills in what the student said;
 * every argument is checked with Zod, then the engine does the math. Tool results go back to the
 * AI already formatted, so it only has to repeat them.
 */
const term = z
  .string()
  .trim()
  .min(1)
  .max(40)
  .describe('The term, by name as shown, e.g. "Spring 2027"');
const city = z.string().trim().max(60).optional().describe("City, if the student named one");

export const TOOL_SCHEMAS = {
  run_rent_scenario: z
    .object({
      term,
      monthlyRent: z.number().min(0).max(10_000).describe("Dollars per month"),
      city,
    })
    .describe("What if rent during a term were a different amount?"),
  run_offer_scenario: z
    .object({
      term,
      payType: z.enum(["hourly", "salary"]),
      payAmount: z
        .number()
        .min(1)
        .max(500_000)
        .describe("Dollars per hour, or per year for salary"),
      hoursPerWeek: z.number().min(1).max(80).optional(),
      city,
      province: z.enum(PROVINCES).optional().describe("Two-letter province code"),
      termLengthMonths: z.int().min(1).max(24).optional(),
      signingBonus: z.number().min(0).max(100_000).optional().describe("Dollars"),
    })
    .refine((a) => (a.payType === "hourly" ? a.payAmount <= 300 : a.payAmount >= 5_000), {
      message: "Hourly pay must be at most $300 an hour; a salary must be at least $5,000 a year.",
    })
    .describe("What if a work term paid this (a job offer)?"),
  run_spend_scenario: z
    .object({
      term,
      oneTimeCost: z.number().min(1).max(200_000).describe("Dollars"),
      label: z.string().trim().min(1).max(60).describe('Short name, e.g. "laptop"'),
    })
    .describe("What if the student spent a one-time amount at the start of a term?"),
  run_term_length_scenario: z
    .object({ term, termLengthMonths: z.int().min(1).max(24) })
    .describe("What if a term were longer or shorter? Later terms move."),
  explain_term: z
    .object({ term })
    .describe("Month-by-month money in, money out and balance for one term."),
} as const;

export type ToolName = keyof typeof TOOL_SCHEMAS;

export interface ToolDeclaration {
  name: string;
  description: string;
  parametersJsonSchema: unknown;
}

export const TOOL_DECLARATIONS: ToolDeclaration[] = Object.entries(TOOL_SCHEMAS).map(
  ([name, schema]) => {
    const parameters = z.toJSONSchema(schema, { io: "input" }) as Record<string, unknown>;
    const description = parameters.description;
    delete parameters.$schema;
    delete parameters.description;
    return { name, description: String(description ?? name), parametersJsonSchema: parameters };
  },
);

export type ToolOutcome =
  | {
      ok: true;
      name: ToolName;
      /** Sent back to the AI. Every number is already formatted. */
      facts: Record<string, unknown>;
      /** "What I changed" chips. */
      changes: string[];
      /** The what-if change, so the browser can apply it to the full plan. Absent for explain_term. */
      change?: ScenarioChange;
      /** The changed plan (on the server). Absent for explain_term. */
      scenario?: Plan;
      /** Used when the AI's sentence fails the number check. */
      template: string;
    }
  | { ok: false; name: string; error: string };

/** Dollars typed by the student → cents. Rounds at the boundary only. */
const cents = (dollars: number) => roundHalfAwayFromZero(dollars * 100);

function snapshot(plan: Plan) {
  const f = runPlan(plan).facts;
  return {
    lowestBalance: formatMoney(f.lowestBalance),
    lowestBalanceMonth: longMonth(f.lowestBalanceMonth),
    endingBalance: formatMoney(f.endingBalance),
    monthsBelowZero: f.monthsBelowZero,
  };
}

function labelOf(plan: Plan, t: Term) {
  return termLabel(t.startMonth, plan.seasonNames);
}

export function runTool(plan: Plan, name: string, rawArgs: unknown): ToolOutcome {
  if (!(name in TOOL_SCHEMAS)) return { ok: false, name, error: `There's no tool called ${name}.` };
  const toolName = name as ToolName;
  const parsed = TOOL_SCHEMAS[toolName].safeParse(rawArgs);
  if (!parsed.success) {
    return { ok: false, name, error: parsed.error.issues.map((i) => i.message).join(" ") };
  }
  try {
    const args = parsed.data as Record<string, unknown> & { term: string };
    const target = findTerm(plan, args.term);
    const label = labelOf(plan, target);

    if (toolName === "explain_term") return explainTerm(plan, target, label);

    let change: ScenarioChange;
    let changes: string[];
    let what: string;
    if (toolName === "run_rent_scenario") {
      const a = parsed.data as z.infer<(typeof TOOL_SCHEMAS)["run_rent_scenario"]>;
      change = { type: "rent", term: target.id, monthlyRent: cents(a.monthlyRent), city: a.city };
      what = `rent of ${formatMoney(cents(a.monthlyRent))} a month in ${label}`;
      changes = [label, `${formatMoney(cents(a.monthlyRent))} rent`, ...(a.city ? [a.city] : [])];
    } else if (toolName === "run_offer_scenario") {
      const a = parsed.data as z.infer<(typeof TOOL_SCHEMAS)["run_offer_scenario"]>;
      const amount = formatMoney(cents(a.payAmount), { showCents: a.payType === "hourly" });
      change = {
        type: "offer",
        term: target.id,
        pay: {
          type: a.payType,
          amount: cents(a.payAmount),
          ...(a.hoursPerWeek ? { hoursPerWeek: a.hoursPerWeek } : {}),
        },
        city: a.city,
        province: a.province,
        lengthMonths: a.termLengthMonths,
        signingBonus: a.signingBonus === undefined ? undefined : cents(a.signingBonus),
      };
      const unit = a.payType === "hourly" ? "an hour" : "a year";
      what = `pay of ${amount} ${unit} in ${label}`;
      changes = [
        label,
        `${amount} ${unit}`,
        ...(a.hoursPerWeek ? [`${a.hoursPerWeek} h/week`] : []),
        ...(a.city ? [a.city] : []),
        ...(a.termLengthMonths ? [`${a.termLengthMonths} months`] : []),
        ...(a.signingBonus ? [`${formatMoney(cents(a.signingBonus))} bonus`] : []),
      ];
    } else if (toolName === "run_spend_scenario") {
      const a = parsed.data as z.infer<(typeof TOOL_SCHEMAS)["run_spend_scenario"]>;
      change = {
        type: "spend",
        month: target.startMonth,
        amount: cents(a.oneTimeCost),
        label: a.label,
      };
      what = `spending ${formatMoney(cents(a.oneTimeCost))} on ${a.label} in ${label}`;
      changes = [label, `${formatMoney(cents(a.oneTimeCost))} ${a.label}`];
    } else {
      const a = parsed.data as z.infer<(typeof TOOL_SCHEMAS)["run_term_length_scenario"]>;
      change = { type: "term-length", term: target.id, lengthMonths: a.termLengthMonths };
      what = `${label} lasting ${a.termLengthMonths} months`;
      changes = [label, `${a.termLengthMonths} months`];
    }

    const scenario = applyChange(plan, change);
    const before = snapshot(plan);
    const after = snapshot(scenario);
    return {
      ok: true,
      name: toolName,
      facts: { change: what, before, after },
      changes,
      change,
      scenario,
      template:
        `With ${what}, your lowest point would be ${after.lowestBalance} in ${after.lowestBalanceMonth}` +
        ` (now ${before.lowestBalance}). You'd end with ${after.endingBalance}.`,
    };
  } catch (err) {
    return {
      ok: false,
      name,
      error: err instanceof Error ? err.message : "That change couldn't be made.",
    };
  }
}

function explainTerm(plan: Plan, t: Term, label: string): ToolOutcome {
  const result = runPlan(plan);
  const months = result.cashflow.months.filter((m) => m.termId === t.id);
  const first = months[0];
  const last = months[months.length - 1];
  const start = first ? first.balance - first.net : 0;
  const rows = months.map((m) => ({
    month: longMonth(m.month),
    moneyIn: formatMoney(m.moneyIn),
    moneyOut: formatMoney(m.moneyOut),
    balance: formatMoney(m.balance),
    biggest: [...m.items]
      .sort((a, b) => a.amount - b.amount)
      .slice(0, 2)
      .filter((i) => i.amount < 0)
      .map((i) => ({ what: i.label ?? i.category, amount: formatMoney(-i.amount) })),
  }));
  return {
    ok: true,
    name: "explain_term",
    facts: {
      term: label,
      kind: t.kind === "work" ? "work term" : "school term",
      startBalance: formatMoney(start),
      months: rows,
    },
    changes: [label],
    template: `In ${label}, your balance goes from ${formatMoney(start)} to ${formatMoney(last?.balance ?? start)}.`,
  };
}
