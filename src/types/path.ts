// src/types/path.ts
// Branching StudyPath types and persistence contract

import type { KeyName, StudyPath, StudyPathStep } from "./concepts";

export type { KeyName, StudyPath, StudyPathStep };

export interface BranchingPathsStore {
  activePathId: string;
  paths: StudyPath[];
  updatedAt: string;
}

export interface UnlockedConceptSuggestion {
  conceptId: string;
  relationType: "leads-to" | "prerequisite" | "variant-of";
  fromConceptId: string;
  rationale?: string;
  isLocked: boolean;
  missingPrerequisiteIds: string[];
}
