// src/types/catalog.ts
// Catalog quality & coverage audit types for v2.0 Quality Panel

import type { SourceCatalogStatus, SourceStatusKind } from "./concepts";

export type { SourceCatalogStatus, SourceStatusKind };

export interface BooksQualitySummary {
  total: number;
  linked: number;
  theoreticalOnly: number;
  pending: number;
  orphan: number;
  linkedPct: number;
  theoreticalOnlyPct: number;
  pendingPct: number;
  orphanPct: number;
}

export interface ConceptsQualitySummary {
  total: number;
  singleSource: number;
  sharedMultiSource: number;
  validFeatured: number;
  invalidFeatured: number;
  withoutExercises: number;
  withPlaceholder: number;
  needsReview: number;
  invalidFeaturedIds: string[];
  withoutExerciseIds: string[];
  needsReviewIds: string[];
}

export interface CatalogQualityV2Report {
  generatedAt: string;
  books: BooksQualitySummary;
  concepts: ConceptsQualitySummary;
  totalEdges: number;
  totalSourceExercises: number;
}
