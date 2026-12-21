import type { FeeRow, RentRow, TuitionRow, WageRow } from "@/engine/estimates";
import fees from "./fees_by_province.json";
import rent from "./rent_by_city.json";
import tuition from "./tuition_by_province_field.json";
import wages from "./jobbank_wages.json";

/**
 * Public data exported by data-pipeline/build_all.py, typed for the engine's estimate functions.
 * Each file also lists its sources and licences, shown on the settings page.
 */
export const REFERENCE = {
  tuition: tuition.rows as TuitionRow[],
  wages: wages.rows as WageRow[],
  rent: rent.rows as RentRow[],
  fees: fees.rows as FeeRow[],
};

export const DATA_SOURCES = [
  ...wages.sources,
  ...rent.sources,
  ...tuition.sources,
  ...fees.sources,
];
