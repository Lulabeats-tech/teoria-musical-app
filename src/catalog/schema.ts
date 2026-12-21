export type CatalogId = string;
export type Locale = "es" | "en";
export type EditorialStatus = "active" | "draft" | "deprecated" | "quarantined";

export type NodeType =
  | "area"
  | "concept"
  | "author"
  | "series"
  | "work"
  | "volume"
  | "chapter"
  | "section"
  | "material"
  | "standard"
  | "tool"
  | "instrument"
  | "genre"
  | "style"
  | "glossaryTerm";

export interface LocalizedLabel {
  locale: Locale;
  text: string;
  kind: "preferred" | "alias" | "translation" | "abbreviation" | "legacy";
  status?: "approved" | "pending" | "rejected";
  source?: string;
}

export interface Locator {
  locatorStatus: "known" | "unknown" | "not_applicable";
  pdfPage?: number;
  printPage?: string;
  compass?: string;
  sectionCode?: string;
  notes?: string;
}

export interface PracticeLaunchSpec {
  conceptId?: CatalogId;
  toolId?: string;
  instrumentId?: string;
  key?: number;
  mode?: string;
  sourceNodeId: CatalogId;
  sourceLocator?: Locator;
  reason: string;
}

export interface AreaNode {
  id: CatalogId;
  type: "area";
  slug: string;
  labels: LocalizedLabel[];
  parentAreaId?: CatalogId;
  subAreaIds: CatalogId[];
  editorialStatus: EditorialStatus;
}

export interface ConceptNode {
  id: CatalogId;
  type: "concept";
  primaryAreaId: CatalogId;
  areaIds: CatalogId[];
  labels: LocalizedLabel[];
  definition: string;
  pedagogicalLevelHints?: Record<string, number>;
  instrumentApplicability?: Record<string, "native" | "adapted" | "transposed" | "not_applicable">;
  relatedConceptIds: CatalogId[];
  editorialStatus: EditorialStatus;
}

export interface AuthorNode {
  id: CatalogId;
  type: "author";
  authorKind: "person" | "organization";
  labels: LocalizedLabel[];
  primaryInstrumentIds?: CatalogId[];
  specialtyConceptIds?: CatalogId[];
  methodSummary?: string;
  recommendedStart?: PracticeLaunchSpec;
  editorialStatus: EditorialStatus;
}

export interface SeriesNode {
  id: CatalogId;
  type: "series";
  authorId?: CatalogId;
  labels: LocalizedLabel[];
  workIds: CatalogId[];
  editorialStatus: EditorialStatus;
}

export interface WorkNode {
  id: CatalogId;
  type: "work";
  seriesId?: CatalogId;
  authorId?: CatalogId;
  labels: LocalizedLabel[];
  volumeIds: CatalogId[];
  editorialStatus: EditorialStatus;
}

export interface VolumeNode {
  id: CatalogId;
  type: "volume";
  workId: CatalogId;
  volumeNumber?: number;
  labels: LocalizedLabel[];
  chapterIds: CatalogId[];
  editorialStatus: EditorialStatus;
}

export interface ChapterNode {
  id: CatalogId;
  type: "chapter";
  volumeId: CatalogId;
  chapterNumber?: number;
  labels: LocalizedLabel[];
  sectionIds: CatalogId[];
  locator: Locator;
  editorialStatus: EditorialStatus;
}

export interface SectionNode {
  id: CatalogId;
  type: "section";
  chapterId?: CatalogId;
  workId?: CatalogId;
  labels: LocalizedLabel[];
  primaryAreaId: CatalogId;
  areaIds: CatalogId[];
  pilar: string;
  nivel: number;
  autor: string;
  resumen: string;
  tags: string[];
  locator: Locator;
  conceptIds: CatalogId[];
  launchSpec?: PracticeLaunchSpec;
  editorialStatus: EditorialStatus;
}

export type BookNode = SeriesNode | WorkNode | VolumeNode | ChapterNode | SectionNode;

export interface MaterialNode {
  id: CatalogId;
  type: "material";
  labels: LocalizedLabel[];
  studyBlock: number;
  level: number;
  materialKind?: "notes" | "exercise" | "sheet" | "audio" | "reference";
  conceptIds: CatalogId[];
  relatedSectionIds?: CatalogId[];
  sourceLocator?: string;
  editorialStatus: EditorialStatus;
}

export interface StandardNode {
  id: CatalogId;
  type: "standard";
  labels: LocalizedLabel[];
  composer: string;
  style: string;
  conceptIds: CatalogId[];
  relatedSectionIds?: CatalogId[];
  editorialStatus: EditorialStatus;
}

export interface ToolNode {
  id: CatalogId;
  type: "tool";
  toolId: string;
  labels: LocalizedLabel[];
  pillar: string;
  subTab?: string;
  supportedConceptIds: CatalogId[];
  editorialStatus: EditorialStatus;
}

export interface InstrumentNode {
  id: CatalogId;
  type: "instrument";
  instrumentId: string;
  labels: LocalizedLabel[];
  clefs: string[];
  tuning?: string[];
  editorialStatus: EditorialStatus;
}

export interface GenreNode {
  id: CatalogId;
  type: "genre" | "style";
  labels: LocalizedLabel[];
  originCountry?: string;
  keyConceptIds: CatalogId[];
  editorialStatus: EditorialStatus;
}

export interface GlossaryTermNode {
  id: CatalogId;
  type: "glossaryTerm";
  conceptId?: CatalogId;
  labels: LocalizedLabel[];
  definition: string;
  category: string;
  editorialStatus: EditorialStatus;
}

export type AnyCatalogNode =
  | AreaNode
  | ConceptNode
  | AuthorNode
  | SeriesNode
  | WorkNode
  | VolumeNode
  | ChapterNode
  | SectionNode
  | MaterialNode
  | StandardNode
  | ToolNode
  | InstrumentNode
  | GenreNode
  | GlossaryTermNode;

export type RelationKind =
  | "belongs_to_area"
  | "prerequisite_of"
  | "co_requisite_with"
  | "related_to"
  | "author_of"
  | "series_contains_work"
  | "work_contains_volume"
  | "volume_contains_chapter"
  | "chapter_contains_section"
  | "concept_mentioned_in_section"
  | "material_supports_concept"
  | "tool_practices_concept"
  | "standard_uses_concept"
  | "instrument_applicability"
  | "alias_of"
  | "translation_of";

export interface RelationEdge {
  id: string;
  sourceId: CatalogId;
  targetId: CatalogId;
  relationKind: RelationKind;
  provenance: string;
  locator?: Locator;
  strength?: number;
}

export interface LegacyAlias {
  legacyId: string;
  legacySource: string;
  canonicalId: CatalogId;
  nodeType: NodeType;
  match: "exact" | "curated" | "fuzzy_pending";
  status: "active" | "pending" | "rejected";
  notes?: string;
}

export interface SearchIndexItem {
  id: CatalogId;
  nodeType: NodeType;
  title: string;
  subtitle: string;
  normalizedText: string;
  breadcrumbs: string[];
  pillar?: string;
  subTab?: string;
  toolId?: string;
  conceptId?: string;
  sectionId?: string;
  bookId?: string;
  launchSpec?: PracticeLaunchSpec;
}

export interface CatalogQualityReport {
  totalNodes: number;
  orphanedNodes: CatalogId[];
  unknownLocators: CatalogId[];
  quarantinedNodes: { id: CatalogId; reason: string }[];
  legacyAliasCount: number;
  warnings: string[];
}

export interface CatalogBundle {
  nodes: Record<CatalogId, AnyCatalogNode>;
  edges: RelationEdge[];
  aliases: Record<string, LegacyAlias>;
  areas: AreaNode[];
  qualityReport: CatalogQualityReport;
}
