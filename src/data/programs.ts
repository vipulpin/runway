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
    keywords: ["computer sci", "comp sci", "computing", "cs", "informatics", "game dev"],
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
    keywords: ["accounting", "afm", "cpa"],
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
    keywords: ["commerce", "business", "bba", "bcom", "management", "entrepreneur"],
    areaId: "business",
    fieldOfStudy: BUSINESS,
    roleCategory: "business-analysis",
  },
  { keywords: ["mathemat", "math"], areaId: "math", fieldOfStudy: MATH_CS, roleCategory: "data" },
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
