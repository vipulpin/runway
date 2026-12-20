import { z } from "zod";

/** Canada (federal) plus the 13 provinces and territories. */
export const JURISDICTIONS = [
  "CA",
  "AB",
  "BC",
  "MB",
  "NB",
  "NL",
  "NS",
  "NT",
  "NU",
  "ON",
  "PE",
  "QC",
  "SK",
  "YT",
] as const;

export type Jurisdiction = (typeof JURISDICTIONS)[number];

/** The rules file name each jurisdiction must use: rules/<year>/<file>.ts */
export function rulesFileName(jurisdiction: Jurisdiction): string {
  return jurisdiction === "CA" ? "federal" : jurisdiction.toLowerCase();
}

/**
 * Metadata every rules file must export as `meta` (see src/engine/README.md).
 * It records where the figures came from and when someone last checked them.
 */
export const ruleMetaSchema = z
  .object({
    jurisdiction: z.enum(JURISDICTIONS),
    taxYear: z.int().min(2000).max(2100),
    /** Official page the figures were checked against. Must be https. */
    source: z.url({ protocol: /^https$/ }),
    /** Other official pages used, if any. */
    alsoSee: z.array(z.url({ protocol: /^https$/ })).optional(),
    /** Date the figures were checked against the source, YYYY-MM-DD. */
    checkedOn: z.iso.date(),
    status: z.enum(["verified", "UNVERIFIED"]),
    note: z.string().optional(),
  })
  .strict()
  .refine((m) => m.status === "verified" || /\bTODO\b/.test(m.note ?? ""), {
    message: 'UNVERIFIED rules need a `note` that includes a "TODO" saying what to check.',
    path: ["note"],
  });

export type RuleMeta = z.infer<typeof ruleMetaSchema>;
