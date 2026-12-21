import type { TermKind } from "@/engine/sequence";

const S: TermKind = "study";
const W: TermKind = "work";

/**
 * Generic starting points for the pattern builder. These aren't any school's official sequence;
 * students adjust them term by term (docs/09 #2: school presets come once each is confirmed).
 */
export const COMMON_PATTERNS: readonly {
  id: string;
  label: string;
  pattern: readonly TermKind[];
}[] = [
  {
    id: "after-first-year",
    label: "Two study terms, then alternate",
    pattern: [S, S, W, S, W, S, W, S, W, S],
  },
  { id: "alternate", label: "Alternate from the start", pattern: [S, W, S, W, S, W, S, W, S] },
  { id: "eight-month", label: "With 8-month work terms", pattern: [S, S, S, W, W, S, W, W, S, S] },
];
