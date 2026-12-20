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
