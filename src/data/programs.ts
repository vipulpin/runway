/**
 * Program areas for the first run. Each maps to a Statistics Canada field of study (for tuition)
 * and a default role category (for Job Bank pay, data-pipeline/seeds/role_categories.csv).
 * Students can change the role for each work term later.
 */
export interface ProgramArea {
  id: string;
  label: string;
  fieldOfStudy: string;
  roleCategory: string;
}

export const PROGRAM_AREAS: readonly ProgramArea[] = [
  {
    id: "cs",
    label: "Computer science or software",
    fieldOfStudy: "Mathematics, computer and information sciences",
    roleCategory: "software",
  },
  {
    id: "engineering",
    label: "Engineering",
    fieldOfStudy: "Engineering",
    roleCategory: "engineering-mechanical",
  },
  {
    id: "math",
    label: "Math, statistics or data",
    fieldOfStudy: "Mathematics, computer and information sciences",
    roleCategory: "data",
  },
  {
    id: "business",
    label: "Business or commerce",
    fieldOfStudy: "Business, management and public administration",
    roleCategory: "business-analysis",
  },
  {
    id: "accounting",
    label: "Accounting or finance",
    fieldOfStudy: "Business, management and public administration",
    roleCategory: "accounting",
  },
  {
    id: "science",
    label: "Science",
    fieldOfStudy: "Physical and life sciences and technologies",
    roleCategory: "science-lab",
  },
  {
    id: "arts",
    label: "Arts or social science",
    fieldOfStudy: "Social and behavioural sciences, and legal studies",
    roleCategory: "policy-research",
  },
  {
    id: "design",
    label: "Design or media",
    fieldOfStudy: "Visual and performing arts, and communications technologies",
    roleCategory: "design",
  },
  {
    id: "health",
    label: "Health",
    fieldOfStudy: "Other health, parks, recreation and fitness",
    roleCategory: "science-lab",
  },
  {
    id: "other",
    label: "Something else",
    fieldOfStudy: "Total, field of study",
    roleCategory: "admin",
  },
];

export function programArea(id: string | undefined): ProgramArea {
  return PROGRAM_AREAS.find((p) => p.id === id) ?? PROGRAM_AREAS[PROGRAM_AREAS.length - 1]!;
}

/**
 * Common co-op program names, offered as suggestions. Students can type anything: schools name
 * the same program differently (Waterloo has no "Commerce", Laurier has no "Software
 * Engineering"), so the typed name is matched to a field of study by keywords below.
 */
export const PROGRAM_SUGGESTIONS: readonly string[] = [
  "Computer Science",
  "Software Engineering",
  "Computer Engineering",
  "Electrical Engineering",
  "Mechanical Engineering",
  "Mechatronics Engineering",
  "Civil Engineering",
  "Chemical Engineering",
  "Systems Design Engineering",
  "Management Engineering",
  "Mathematics",
  "Statistics",
  "Data Science",
  "Actuarial Science",
  "Financial Mathematics",
  "Business Administration (BBA)",
  "Commerce",
  "Accounting and Financial Management",
  "Accounting",
  "Finance",
  "Economics",
  "Marketing",
  "Human Resources",
  "Biology",
  "Biomedical Science",
  "Chemistry",
  "Physics",
  "Environmental Science",
  "Kinesiology",
  "Health Studies",
  "Nursing",
  "Pharmacy",
  "Psychology",
  "Political Science",
  "English",
  "History",
  "Communication Studies",
  "Global Business and Digital Arts",
  "User Experience Design",
  "Architecture",
  // Double degrees, majors and options: each part is matched on its own.
  "Business Administration and Computer Science (double degree)",
  "Business Administration and Mathematics (double degree)",
  "Computer Science and Financial Management",
  "Mathematics and Chartered Professional Accountancy",
  "Honours Mathematics, Major in Actuarial Science",
  "Honours Arts, Major in Economics",
  "Honours Science, Major in Biology",
  "Arts and Business",
  "Biotechnology and Economics",
  "Engineering, Option in Entrepreneurship",
  "Business Technology Management",
  "Information Technology",
  "Cybersecurity",
  "Aerospace Engineering",
  "Biomedical Engineering",
  "Nanotechnology Engineering",
  "Environmental Engineering",
  "Life Sciences",
  "Health Sciences",
  "Public Health",
  "Medical Radiation Sciences",
  "Nutrition and Food",
  "Supply Chain Management",
  "Hospitality and Tourism",
  "Fashion",
  "Journalism",
  "Media Production",
  "Game Design",
  "Industrial Design",
  "Social Work",
  "Criminology",
  "Sociology",
  "Philosophy",
  "Geography",
  "Earth Sciences",
  "Music",
  "Concurrent Education",
  "Computer Programming (college)",
  "Business Administration (college diploma)",
  "Early Childhood Education (college)",
];

interface ProgramRule {
  /** Lower-case keywords. A short one (4 letters or fewer) must be a whole word. */
  keywords: readonly string[];
  areaId: string;
  fieldOfStudy: string;
  roleCategory: string;
}

const MATH_CS = "Mathematics, computer and information sciences";
const BUSINESS = "Business, management and public administration";
const ENGINEERING = "Engineering";
const SCIENCE = "Physical and life sciences and technologies";
const SOCIAL = "Social and behavioural sciences, and legal studies";
const ARTS = "Visual and performing arts, and communications technologies";
const HEALTH = "Other health, parks, recreation and fitness";

/** First match wins, so specific names come before general ones. */
const PROGRAM_RULES: readonly ProgramRule[] = [
  { keywords: ["actuar"], areaId: "math", fieldOfStudy: MATH_CS, roleCategory: "math-actuarial" },
  {
    keywords: ["software eng", "software"],
    areaId: "cs",
    fieldOfStudy: ENGINEERING,
    roleCategory: "software",
  },
  {
    keywords: ["computer eng", "electrical", "ece", "electronic"],
    areaId: "engineering",
    fieldOfStudy: ENGINEERING,
    roleCategory: "engineering-electrical",
  },
  {
    keywords: ["mechanical", "mechatronic", "aerospace", "automotive"],
    areaId: "engineering",
    fieldOfStudy: ENGINEERING,
    roleCategory: "engineering-mechanical",
  },
  {
    keywords: ["civil", "environmental eng", "geological", "structural"],
    areaId: "engineering",
    fieldOfStudy: ENGINEERING,
    roleCategory: "engineering-civil",
  },
  {
    keywords: ["chemical eng", "nanotech", "biomedical eng"],
    areaId: "engineering",
    fieldOfStudy: ENGINEERING,
    roleCategory: "engineering-chemical",
  },
  {
    keywords: ["industrial", "systems design", "management eng", "manufacturing"],
    areaId: "engineering",
    fieldOfStudy: ENGINEERING,
    roleCategory: "engineering-industrial",
  },
  {
    keywords: ["engineer"],
    areaId: "engineering",
    fieldOfStudy: ENGINEERING,
    roleCategory: "engineering-mechanical",
  },
  {
    keywords: [
      "computer sci",
      "comp sci",
      "computing",
      "cs",
      "informatics",
      "game dev",
      "programming",
    ],
    areaId: "cs",
    fieldOfStudy: MATH_CS,
    roleCategory: "software",
  },
  {
    keywords: ["information tech", "it", "cyber", "network"],
    areaId: "cs",
    fieldOfStudy: MATH_CS,
    roleCategory: "it",
  },
  {
    keywords: ["data sci", "statistic", "data", "analytics"],
    areaId: "math",
    fieldOfStudy: MATH_CS,
    roleCategory: "data",
  },
  {
    keywords: ["accounting", "accountan", "afm", "cpa"],
    areaId: "accounting",
    fieldOfStudy: BUSINESS,
    roleCategory: "accounting",
  },
  {
    keywords: ["financial math", "math finance"],
    areaId: "math",
    fieldOfStudy: MATH_CS,
    roleCategory: "finance",
  },
  {
    keywords: ["finance", "fintech"],
    areaId: "accounting",
    fieldOfStudy: BUSINESS,
    roleCategory: "finance",
  },
  {
    keywords: ["marketing"],
    areaId: "business",
    fieldOfStudy: BUSINESS,
    roleCategory: "marketing",
  },
  {
    keywords: ["human resource", "hr", "labour"],
    areaId: "business",
    fieldOfStudy: BUSINESS,
    roleCategory: "hr",
  },
  {
    keywords: [
      "commerce",
      "business",
      "bba",
      "bcom",
      "management",
      "entrepreneur",
      "hospitality",
      "tourism",
    ],
    areaId: "business",
    fieldOfStudy: BUSINESS,
    roleCategory: "business-analysis",
  },
  {
    keywords: ["mathemat", "math", "bmath"],
    areaId: "math",
    fieldOfStudy: MATH_CS,
    roleCategory: "data",
  },
  {
    keywords: ["architect"],
    areaId: "design",
    fieldOfStudy: "Architecture",
    roleCategory: "design",
  },
  {
    keywords: [
      "design",
      "ux",
      "media",
      "film",
      "fine art",
      "music",
      "communication",
      "digital art",
      "fashion",
      "journalism",
    ],
    areaId: "design",
    fieldOfStudy: ARTS,
    roleCategory: "design",
  },
  { keywords: ["nursing"], areaId: "health", fieldOfStudy: "Nursing", roleCategory: "science-lab" },
  {
    keywords: ["pharmac"],
    areaId: "health",
    fieldOfStudy: "Pharmacy",
    roleCategory: "science-lab",
  },
  {
    keywords: ["kinesiology", "health", "recreation", "nutrition"],
    areaId: "health",
    fieldOfStudy: HEALTH,
    roleCategory: "science-lab",
  },
  {
    keywords: [
      "economic",
      "psych",
      "sociolog",
      "political",
      "social",
      "law",
      "criminolog",
      "policy",
    ],
    areaId: "arts",
    fieldOfStudy: SOCIAL,
    roleCategory: "policy-research",
  },
  {
    keywords: ["english", "history", "philosoph", "language", "humanities", "religio", "classic"],
    areaId: "arts",
    fieldOfStudy: "Humanities",
    roleCategory: "policy-research",
  },
  {
    keywords: [
      "biolog",
      "biomed",
      "chemistry",
      "physics",
      "science",
      "environment",
      "geograph",
      "geolog",
    ],
    areaId: "science",
    fieldOfStudy: SCIENCE,
    roleCategory: "science-lab",
  },
  {
    keywords: ["education", "teach"],
    areaId: "other",
    fieldOfStudy: "Education",
    roleCategory: "admin",
  },
  {
    keywords: ["agricultur", "forestry", "food sci"],
    areaId: "science",
    fieldOfStudy: "Agriculture, natural resources and conservation",
    roleCategory: "science-lab",
  },
];

export interface ProgramMatch {
  /** The program area id (kept in the saved profile). */
  areaId: string;
  fieldOfStudy: string;
  roleCategory: string;
  /** False when nothing matched and the all-programs average is used. */
  matched: boolean;
}

function hasKeyword(text: string, keyword: string): boolean {
  if (keyword.length > 4) return text.includes(keyword);
  return new RegExp(`(^|[^a-z])${keyword}([^a-z]|$)`).test(text);
}

/** Words that name a degree's structure, not its subject. */
const STRUCTURE =
  /\((?:double|dual|joint|combined|concurrent)[^)]*\)|\b(?:double|dual|joint|combined)\s+degrees?\b|\b(?:honours|honors|bachelor of|bachelors?|degree|diploma|program)\b/g;
/** Minors, options and specialisations don't change tuition or pay estimates. */
const SIDE = /\b(?:minor|option|speciali[sz]ation|concentration|stream)\s+(?:in\s+)?[^,;()]*/g;
const SPLIT = /\s+and\s+|\s*&\s*|\s*\+\s*|\s*\/\s*|\s*,\s*|\s*;\s*/;

/**
 * Every subject in a typed program name, most important first: a major comes before the rest,
 * and double degrees ("BBA and Math", "CS + Business", "X/Y") give one match per part. Parts
 * that match the same field of study are kept once. Falls back to the whole name.
 */
export function matchProgramParts(name: string): ProgramMatch[] {
  let text = name.toLowerCase().replace(SIDE, " ");
  const major = /\bmajor\s+(?:in\s+)?([^,;()]+)/.exec(text);
  if (major) text = `${major[1]}, ${text.replace(major[0], " ")}`;
  text = text.replace(STRUCTURE, " ");
  const out: ProgramMatch[] = [];
  for (const part of text.split(SPLIT)) {
    const m = matchProgram(part);
    if (m.matched && !out.some((o) => o.fieldOfStudy === m.fieldOfStudy)) out.push(m);
  }
  return out.length > 0 ? out : [matchProgram(name)];
}

/** Match a typed program name to a Statistics Canada field of study and a Job Bank role. */
export function matchProgram(name: string): ProgramMatch {
  const text = name.toLowerCase().trim();
  if (text) {
    for (const rule of PROGRAM_RULES) {
      if (rule.keywords.some((k) => hasKeyword(text, k))) {
        return {
          areaId: rule.areaId,
          fieldOfStudy: rule.fieldOfStudy,
          roleCategory: rule.roleCategory,
          matched: true,
        };
      }
    }
  }
  return {
    areaId: "other",
    fieldOfStudy: "Total, field of study",
    roleCategory: "business-analysis",
    matched: false,
  };
}
