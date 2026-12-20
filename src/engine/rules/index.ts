/**
 * Tax rules by year. Years without published rules reuse the nearest year that has them,
 * and are flagged so the UI can say "estimate: uses 2027 tax rules" (docs/09 #6).
 */
import { rules as r2026_federal } from "./2026/federal";
import { rules as r2026_ab } from "./2026/ab";
import { rules as r2026_bc } from "./2026/bc";
import { rules as r2026_mb } from "./2026/mb";
import { rules as r2026_nb } from "./2026/nb";
import { rules as r2026_nl } from "./2026/nl";
import { rules as r2026_ns } from "./2026/ns";
import { rules as r2026_nt } from "./2026/nt";
import { rules as r2026_nu } from "./2026/nu";
import { rules as r2026_on } from "./2026/on";
import { rules as r2026_pe } from "./2026/pe";
import { rules as r2026_sk } from "./2026/sk";
import { rules as r2026_yt } from "./2026/yt";
import { rules as r2027_federal } from "./2027/federal";
import { rules as r2027_ab } from "./2027/ab";
import { rules as r2027_bc } from "./2027/bc";
import { rules as r2027_mb } from "./2027/mb";
import { rules as r2027_nb } from "./2027/nb";
import { rules as r2027_nl } from "./2027/nl";
import { rules as r2027_ns } from "./2027/ns";
import { rules as r2027_nt } from "./2027/nt";
import { rules as r2027_nu } from "./2027/nu";
import { rules as r2027_on } from "./2027/on";
import { rules as r2027_pe } from "./2027/pe";
import { rules as r2027_sk } from "./2027/sk";
import { rules as r2027_yt } from "./2027/yt";
import type { Province } from "../schema";
import type { FederalTaxRules, ProvincialTaxRules } from "../tax/types";

type SupportedProvince = Exclude<Province, "QC">;

interface YearRules {
  federal: FederalTaxRules;
  provinces: Record<SupportedProvince, ProvincialTaxRules>;
}

const BY_YEAR: Record<number, YearRules> = {
  2026: {
    federal: r2026_federal,
    provinces: {
      AB: r2026_ab,
      BC: r2026_bc,
      MB: r2026_mb,
      NB: r2026_nb,
      NL: r2026_nl,
      NS: r2026_ns,
      NT: r2026_nt,
      NU: r2026_nu,
      ON: r2026_on,
      PE: r2026_pe,
      SK: r2026_sk,
      YT: r2026_yt,
    },
  },
  2027: {
    federal: r2027_federal,
    provinces: {
      AB: r2027_ab,
      BC: r2027_bc,
      MB: r2027_mb,
      NB: r2027_nb,
      NL: r2027_nl,
      NS: r2027_ns,
      NT: r2027_nt,
      NU: r2027_nu,
      ON: r2027_on,
      PE: r2027_pe,
      SK: r2027_sk,
      YT: r2027_yt,
    },
  },
};

export const RULE_YEARS = Object.keys(BY_YEAR)
  .map(Number)
  .sort((a, b) => a - b);
const FIRST = RULE_YEARS[0] as number;
const LAST = RULE_YEARS[RULE_YEARS.length - 1] as number;

export class RulesError extends Error {}

export interface ResolvedRules {
  /** The tax year asked for. */
  year: number;
  /** The year whose published rules are actually used. */
  rulesYear: number;
  /** True when rulesYear !== year, so the numbers are a rougher estimate. */
  borrowed: boolean;
  federal: FederalTaxRules;
  province: ProvincialTaxRules;
}

export function isSupportedProvince(province: Province): province is SupportedProvince {
  return province !== "QC";
}

/** Rules for a tax year and province. Quebec has its own tax system and isn't supported yet. */
export function rulesFor(year: number, province: Province): ResolvedRules {
  if (!isSupportedProvince(province)) {
    throw new RulesError("Quebec tax isn't supported yet (it has its own provincial system).");
  }
  const rulesYear = Math.min(LAST, Math.max(FIRST, year));
  const set = BY_YEAR[rulesYear] as YearRules;
  return {
    year,
    rulesYear,
    borrowed: rulesYear !== year,
    federal: set.federal,
    province: set.provinces[province],
  };
}
