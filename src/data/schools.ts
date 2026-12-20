import type { Province } from "@/engine/schema";

/**
 * Schools with co-op programs. Schools are data, never logic (docs/06): this list only sets the
 * default province, the city used for the rent estimate (a Statistics Canada CMA name from
 * rent_by_city.json) and what the school calls its terms. "My school isn't listed" works too.
 */
export interface School {
  id: string;
  name: string;
  province: Province;
  rentCity?: string;
  seasonNames?: Record<string, string>;
}

const KW = "Kitchener - Cambridge - Waterloo";
const OTTAWA = "Ottawa - Gatineau (Ontario part)";

export const SCHOOLS: readonly School[] = [
  {
    id: "waterloo",
    name: "University of Waterloo",
    province: "ON",
    rentCity: KW,
    seasonNames: { "1": "Winter", "5": "Spring", "9": "Fall" },
  },
  { id: "laurier", name: "Wilfrid Laurier University", province: "ON", rentCity: KW },
  { id: "conestoga", name: "Conestoga College", province: "ON", rentCity: KW },
  { id: "uoft", name: "University of Toronto", province: "ON", rentCity: "Toronto" },
  { id: "tmu", name: "Toronto Metropolitan University", province: "ON", rentCity: "Toronto" },
  { id: "york", name: "York University", province: "ON", rentCity: "Toronto" },
  { id: "humber", name: "Humber Polytechnic", province: "ON", rentCity: "Toronto" },
  { id: "george-brown", name: "George Brown College", province: "ON", rentCity: "Toronto" },
  { id: "seneca", name: "Seneca Polytechnic", province: "ON", rentCity: "Toronto" },
  { id: "sheridan", name: "Sheridan College", province: "ON", rentCity: "Toronto" },
  { id: "carleton", name: "Carleton University", province: "ON", rentCity: OTTAWA },
  { id: "uottawa", name: "University of Ottawa", province: "ON", rentCity: OTTAWA },
  { id: "algonquin", name: "Algonquin College", province: "ON", rentCity: OTTAWA },
  { id: "guelph", name: "University of Guelph", province: "ON", rentCity: "Guelph" },
  { id: "mcmaster", name: "McMaster University", province: "ON", rentCity: "Hamilton" },
  { id: "mohawk", name: "Mohawk College", province: "ON", rentCity: "Hamilton" },
  { id: "western", name: "Western University", province: "ON", rentCity: "London" },
  { id: "fanshawe", name: "Fanshawe College", province: "ON", rentCity: "London" },
  { id: "brock", name: "Brock University", province: "ON", rentCity: "St. Catharines - Niagara" },
  { id: "windsor", name: "University of Windsor", province: "ON", rentCity: "Windsor" },
  { id: "ontario-tech", name: "Ontario Tech University", province: "ON", rentCity: "Oshawa" },
  { id: "queens", name: "Queen's University", province: "ON", rentCity: "Kingston" },
  { id: "trent", name: "Trent University", province: "ON", rentCity: "Peterborough" },
  { id: "lakehead", name: "Lakehead University", province: "ON", rentCity: "Thunder Bay" },
  { id: "ubc", name: "University of British Columbia", province: "BC", rentCity: "Vancouver" },
  { id: "sfu", name: "Simon Fraser University", province: "BC", rentCity: "Vancouver" },
  {
    id: "bcit",
    name: "British Columbia Institute of Technology",
    province: "BC",
    rentCity: "Vancouver",
  },
  { id: "uvic", name: "University of Victoria", province: "BC", rentCity: "Victoria" },
  { id: "ubco", name: "UBC Okanagan", province: "BC", rentCity: "Kelowna" },
  { id: "tru", name: "Thompson Rivers University", province: "BC", rentCity: "Kamloops" },
  { id: "viu", name: "Vancouver Island University", province: "BC", rentCity: "Nanaimo" },
  { id: "ucalgary", name: "University of Calgary", province: "AB", rentCity: "Calgary" },
  { id: "mru", name: "Mount Royal University", province: "AB", rentCity: "Calgary" },
  { id: "sait", name: "SAIT", province: "AB", rentCity: "Calgary" },
  { id: "ualberta", name: "University of Alberta", province: "AB", rentCity: "Edmonton" },
  { id: "macewan", name: "MacEwan University", province: "AB", rentCity: "Edmonton" },
  { id: "nait", name: "NAIT", province: "AB", rentCity: "Edmonton" },
  { id: "ulethbridge", name: "University of Lethbridge", province: "AB", rentCity: "Lethbridge" },
  { id: "usask", name: "University of Saskatchewan", province: "SK", rentCity: "Saskatoon" },
  { id: "uregina", name: "University of Regina", province: "SK", rentCity: "Regina" },
  { id: "umanitoba", name: "University of Manitoba", province: "MB", rentCity: "Winnipeg" },
  { id: "uwinnipeg", name: "University of Winnipeg", province: "MB", rentCity: "Winnipeg" },
  { id: "rrc", name: "Red River College Polytechnic", province: "MB", rentCity: "Winnipeg" },
  { id: "unb", name: "University of New Brunswick", province: "NB", rentCity: "Fredericton" },
  { id: "umoncton", name: "Université de Moncton", province: "NB", rentCity: "Moncton" },
  { id: "dalhousie", name: "Dalhousie University", province: "NS", rentCity: "Halifax" },
  { id: "smu", name: "Saint Mary's University", province: "NS", rentCity: "Halifax" },
  {
    id: "mun",
    name: "Memorial University of Newfoundland",
    province: "NL",
    rentCity: "St. John's",
  },
  { id: "upei", name: "University of Prince Edward Island", province: "PE" },
  { id: "concordia", name: "Concordia University", province: "QC", rentCity: "Montréal" },
  { id: "usherbrooke", name: "Université de Sherbrooke", province: "QC", rentCity: "Sherbrooke" },
];

export function findSchool(id: string | undefined): School | undefined {
  return SCHOOLS.find((s) => s.id === id);
}
