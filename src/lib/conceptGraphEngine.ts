// src/lib/conceptGraphEngine.ts
// Lazy-loaded ConceptGraph & SourceCatalogStatus engine + localStorage persistence,
// fuzzy dedup matcher, branching StudyPaths store, and v2.0 Quality Audit + auto-fixes.

import type {
  ConceptCategoryV2,
  ConceptGraph,
  ConceptNode,
  ConceptRelation,
  ConceptRelationType,
  CurriculumAreaId,
  CurriculumLevel,
  KeyName,
  MergeAuditEntry,
  MergeCandidate,
  Note,
  SourceCatalogStatus,
  SourceExercise,
  StudyPath,
  StudyPathStep,
} from "../types/concepts";
import { CURRICULUM_AREAS } from "../types/concepts";
import type { InstrumentProfile } from "../context/InstrumentContext";
import type { CatalogQualityV2Report } from "../types/catalog";
import type { BranchingPathsStore, UnlockedConceptSuggestion } from "../types/path";
import type { AdaptiveScoreEvent } from "../components/AdaptiveInstrumentScore";

const STORAGE_OVERRIDES_KEY = "cuaderno_v2_graph_overrides_v1";
const STORAGE_BOOK_OVERRIDES_KEY = "cuaderno_v2_book_status_overrides_v1";
const STORAGE_PATHS_KEY = "cuaderno_v2_branching_paths_v1";
const STORAGE_NOTES_KEY = "cuaderno_v2_concept_notes_v1";
const STORAGE_MERGE_LOG_KEY = "cuaderno_v2_merge_audit_log_v1";
const GRAPH_SYNC_EVENT = "cuaderno:v2-graph-updated";

export interface GraphOverrides {
  /** Personal favorites keyed by `${conceptId}::${exerciseId}` (independent of isFeatured) */
  personalFavorites: Record<string, boolean>;
  /** Editorial featured overrides keyed by conceptId -> exerciseId */
  featuredOverrides: Record<string, string>;
  /** Extra SourceExercises appended to existing concepts via Merge/Dedup or auto-placeholder */
  addedExercises: Record<string, SourceExercise[]>;
  /** Brand-new ConceptNodes created via Merge/Dedup or orphan rescue */
  addedNodes: ConceptNode[];
  /** Custom edges added via ConceptTreeView inline editor */
  addedEdges: ConceptRelation[];
  /** Edge IDs deleted via ConceptTreeView inline editor */
  removedEdgeIds: string[];
  /** Edge type overrides keyed by edgeId */
  edgeTypeOverrides: Record<string, ConceptRelationType>;
  /** Extra aliases appended to existing concepts via Merge/Dedup */
  addedAliases: Record<string, string[]>;
  /** Concepts whose needsReview flag was manually resolved */
  resolvedReviewIds: string[];
}

const DEFAULT_OVERRIDES: GraphOverrides = {
  personalFavorites: {},
  featuredOverrides: {},
  addedExercises: {},
  addedNodes: [],
  addedEdges: [],
  removedEdgeIds: [],
  edgeTypeOverrides: {},
  addedAliases: {},
  resolvedReviewIds: [],
};

// Lazy cached base datasets (loaded on first call via dynamic import)
let cachedBaseGraph: ConceptGraph | null = null;
let cachedBaseBooks: SourceCatalogStatus[] | null = null;

export async function loadBaseConceptGraph(): Promise<ConceptGraph> {
  if (cachedBaseGraph) return cachedBaseGraph;
  const mod = await import("../data/conceptGraph.json");
  cachedBaseGraph = (mod.default ?? mod) as ConceptGraph;
  return cachedBaseGraph;
}

export async function loadBaseBookStatuses(): Promise<SourceCatalogStatus[]> {
  if (cachedBaseBooks) return cachedBaseBooks;
  const mod = await import("../data/sourceCatalogStatus.json");
  cachedBaseBooks = (mod.default ?? mod) as SourceCatalogStatus[];
  return cachedBaseBooks;
}

function safeReadJSON<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function safeWriteJSON<T>(key: string, value: T): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
    window.dispatchEvent(new CustomEvent(GRAPH_SYNC_EVENT));
  } catch {
    // ignore quota errors
  }
}

export function subscribeGraphUpdates(cb: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  const handler = () => cb();
  window.addEventListener(GRAPH_SYNC_EVENT, handler);
  return () => window.removeEventListener(GRAPH_SYNC_EVENT, handler);
}

export function loadGraphOverrides(): GraphOverrides {
  const parsed = safeReadJSON<Partial<GraphOverrides>>(STORAGE_OVERRIDES_KEY, {});
  return {
    personalFavorites: parsed.personalFavorites ?? {},
    featuredOverrides: parsed.featuredOverrides ?? {},
    addedExercises: parsed.addedExercises ?? {},
    addedNodes: Array.isArray(parsed.addedNodes) ? parsed.addedNodes : [],
    addedEdges: Array.isArray(parsed.addedEdges) ? parsed.addedEdges : [],
    removedEdgeIds: Array.isArray(parsed.removedEdgeIds) ? parsed.removedEdgeIds : [],
    edgeTypeOverrides: parsed.edgeTypeOverrides ?? {},
    addedAliases: parsed.addedAliases ?? {},
    resolvedReviewIds: Array.isArray(parsed.resolvedReviewIds) ? parsed.resolvedReviewIds : [],
  };
}

export function saveGraphOverrides(next: GraphOverrides): void {
  safeWriteJSON(STORAGE_OVERRIDES_KEY, next);
}

export function loadBookStatusOverrides(): Record<string, Partial<SourceCatalogStatus>> {
  return safeReadJSON<Record<string, Partial<SourceCatalogStatus>>>(STORAGE_BOOK_OVERRIDES_KEY, {});
}

export function saveBookStatusOverrides(next: Record<string, Partial<SourceCatalogStatus>>): void {
  safeWriteJSON(STORAGE_BOOK_OVERRIDES_KEY, next);
}

/** Hydrate full ConceptGraph by merging base JSON + user localStorage overrides */
export async function getHydratedConceptGraph(): Promise<ConceptGraph> {
  const base = await loadBaseConceptGraph();
  const ov = loadGraphOverrides();
  const removedEdgeSet = new Set(ov.removedEdgeIds);
  const resolvedSet = new Set(ov.resolvedReviewIds);

  const allRawNodes = [...base.nodes, ...ov.addedNodes];
  const nodes: ConceptNode[] = allRawNodes.map((n) => {
    const extraEx = ov.addedExercises[n.id] ?? [];
    const mergedExRaw = [...n.sourceExercises, ...extraEx];
    const featuredId = ov.featuredOverrides[n.id];
    const hasFeaturedMatch = featuredId
      ? mergedExRaw.some((e) => e.id === featuredId)
      : false;

    const exercises: SourceExercise[] = mergedExRaw.map((ex) => {
      const favKey = `${n.id}::${ex.id}`;
      const isFav =
        favKey in ov.personalFavorites
          ? ov.personalFavorites[favKey]
          : Boolean(ex.isPersonalFavorite);
      const isFeat = hasFeaturedMatch ? ex.id === featuredId : ex.isFeatured;
      return {
        ...ex,
        isFeatured: isFeat,
        isPersonalFavorite: isFav,
      };
    });

    const extraAliases = ov.addedAliases[n.id] ?? [];
    const aliases = Array.from(new Set([...n.aliases, ...extraAliases]));
    const realCount = exercises.filter((e) => !e.isPlaceholder).length;
    const featuredEx = exercises.find((e) => e.isFeatured) ?? exercises[0];

    return {
      ...n,
      aliases,
      sourceExercises: exercises,
      totalSources: realCount,
      primarySourceId: featuredEx?.sourceId ?? n.primarySourceId,
      needsReview: resolvedSet.has(n.id) ? false : n.needsReview,
    };
  });

  const baseEdges = base.edges
    .filter((e) => !removedEdgeSet.has(e.id))
    .map((e) => ({
      ...e,
      relationType: ov.edgeTypeOverrides[e.id] ?? e.relationType,
    }));

  const extraEdges = ov.addedEdges
    .filter((e) => !removedEdgeSet.has(e.id))
    .map((e) => ({
      ...e,
      relationType: ov.edgeTypeOverrides[e.id] ?? e.relationType,
    }));

  return {
    nodes,
    edges: [...baseEdges, ...extraEdges],
  };
}

export async function getHydratedBookStatuses(): Promise<SourceCatalogStatus[]> {
  const base = await loadBaseBookStatuses();
  const ov = loadBookStatusOverrides();
  return base.map((b) => (ov[b.sourceId] ? { ...b, ...ov[b.sourceId] } : b));
}

// ============================================================================
// PITCH / MIDI / VEXFLOW SCORE ADAPTERS (for AdaptiveInstrumentScore reuse)
// ============================================================================

const NOTE_NAME_TO_PC: Record<string, number> = {
  C: 0,
  "C#": 1,
  Db: 1,
  D: 2,
  "D#": 3,
  Eb: 3,
  E: 4,
  F: 5,
  "F#": 6,
  Gb: 6,
  G: 7,
  "G#": 8,
  Ab: 8,
  A: 9,
  "A#": 10,
  Bb: 10,
  B: 11,
};

export const ALL_12_KEYS: KeyName[] = [
  "C",
  "F",
  "Bb",
  "Eb",
  "Ab",
  "Db",
  "F#",
  "B",
  "E",
  "A",
  "D",
  "G",
];

export function keyNameToPc(key: KeyName | string | undefined): number {
  if (!key) return 0;
  return NOTE_NAME_TO_PC[key] ?? 0;
}

export function pitchStringToMidi(pitch: string): number {
  const m = pitch.trim().match(/^([A-Ga-g])([#b]?)(-?\d)$/);
  if (!m) return 60;
  const letter = m[1].toUpperCase();
  const acc = m[2] || "";
  const oct = parseInt(m[3], 10);
  const pc = NOTE_NAME_TO_PC[`${letter}${acc}`] ?? 0;
  return (oct + 1) * 12 + pc;
}

export function sourceExerciseToAdaptiveEvents(
  exercise: SourceExercise,
  targetKey: KeyName = "C"
): AdaptiveScoreEvent[] {
  const fromPc = keyNameToPc(exercise.key ?? "C");
  const toPc = keyNameToPc(targetKey);
  let delta = (toPc - fromPc + 12) % 12;
  if (delta > 6) delta -= 12; // keep comfortably near middle register

  return exercise.notes.map((n) => {
    const midi = Math.max(40, Math.min(86, pitchStringToMidi(n.pitch) + delta));
    const dur = (["w", "h", "q", "8", "16"].includes(n.duration)
      ? n.duration
      : "8") as "w" | "h" | "q" | "8" | "16";
    return {
      midis: [midi],
      duration: dur,
    };
  });
}

// ============================================================================
// PERSONAL FAVORITE, FEATURED EDITORIAL, CONCEPT NOTES, AND EDGE EDITING
// ============================================================================

export function togglePersonalFavorite(conceptId: string, exerciseId: string, nextVal?: boolean): boolean {
  const ov = loadGraphOverrides();
  const key = `${conceptId}::${exerciseId}`;
  const resolved = nextVal ?? !ov.personalFavorites[key];
  ov.personalFavorites[key] = resolved;
  saveGraphOverrides(ov);
  return resolved;
}

export function setEditorialFeaturedExercise(conceptId: string, exerciseId: string): void {
  const ov = loadGraphOverrides();
  ov.featuredOverrides[conceptId] = exerciseId;
  saveGraphOverrides(ov);
}

export function loadConceptPersonalNotes(): Record<string, string> {
  return safeReadJSON<Record<string, string>>(STORAGE_NOTES_KEY, {});
}

export function saveConceptPersonalNote(conceptId: string, text: string): void {
  const all = loadConceptPersonalNotes();
  all[conceptId] = text;
  safeWriteJSON(STORAGE_NOTES_KEY, all);
}

export function addCustomEdge(
  fromConceptId: string,
  toConceptId: string,
  relationType: ConceptRelationType,
  strength: 1 | 2 | 3 = 2,
  rationale = "Relación creada manualmente"
): ConceptRelation {
  const ov = loadGraphOverrides();
  const edge: ConceptRelation = {
    id: `custom-edge-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    fromConceptId,
    toConceptId,
    relationType,
    strength,
    rationale,
  };
  ov.addedEdges.push(edge);
  saveGraphOverrides(ov);
  return edge;
}

export function deleteConceptEdge(edgeId: string): void {
  const ov = loadGraphOverrides();
  if (!ov.removedEdgeIds.includes(edgeId)) {
    ov.removedEdgeIds.push(edgeId);
  }
  saveGraphOverrides(ov);
}

export function updateConceptEdgeType(edgeId: string, relationType: ConceptRelationType): void {
  const ov = loadGraphOverrides();
  ov.edgeTypeOverrides[edgeId] = relationType;
  saveGraphOverrides(ov);
}

// ============================================================================
// FUZZY MATCHING & MERGE / DEDUP ENGINE (FASE 5)
// ============================================================================

export function normalizeText(s: string): string {
  return (s || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .replace(/[^a-z0-9\s]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function levenshteinDistance(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  if (m === 0) return n;
  if (n === 0) return m;
  const prev = new Array<number>(n + 1);
  const curr = new Array<number>(n + 1);
  for (let j = 0; j <= n; j++) prev[j] = j;
  for (let i = 1; i <= m; i++) {
    curr[0] = i;
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      curr[j] = Math.min(prev[j] + 1, curr[j - 1] + 1, prev[j - 1] + cost);
    }
    for (let j = 0; j <= n; j++) prev[j] = curr[j];
  }
  return prev[n];
}

export function levenshteinSimilarity(a: string, b: string): number {
  const na = normalizeText(a);
  const nb = normalizeText(b);
  if (!na && !nb) return 1;
  if (!na || !nb) return 0;
  const maxLen = Math.max(na.length, nb.length);
  return 1 - levenshteinDistance(na, nb) / maxLen;
}

/**
 * Fuzzy matcher for Merge/Dedup:
 * 1. Exact normalized alias / title match
 * 2. Levenshtein similarity > 0.75 on title or aliases
 * 3. Shared tags + same category
 * Returns top 5 candidates sorted by score descending with human-readable explanation.
 */
export function findMergeCandidates(
  graph: ConceptGraph,
  input: {
    title: string;
    category?: ConceptCategoryV2;
    tags?: string[];
    aliases?: string[];
  }
): MergeCandidate[] {
  const qNorm = normalizeText(input.title);
  const qAliases = (input.aliases ?? []).map(normalizeText).filter(Boolean);
  const qTags = new Set((input.tags ?? []).map(normalizeText).filter(Boolean));
  if (!qNorm && qTags.size === 0) return [];

  const results: MergeCandidate[] = [];

  for (const node of graph.nodes) {
    const reasons: string[] = [];
    let score = 0;
    let aliasHit = false;
    let levHit = false;
    let tagCatHit = false;

    const nodeTitleNorm = normalizeText(node.title);
    const nodeAliasesNorm = node.aliases.map(normalizeText);
    const allNodeNames = [nodeTitleNorm, ...nodeAliasesNorm, normalizeText(node.id)];

    // 1. Exact alias or title match
    if (
      qNorm &&
      (allNodeNames.includes(qNorm) || qAliases.some((qa) => allNodeNames.includes(qa)))
    ) {
      aliasHit = true;
      score = Math.max(score, 0.98);
      reasons.push("Coincidencia exacta por título o alias normalizado");
    }

    // 2. Levenshtein > 0.75 against title or aliases (or strong substring containment)
    if (qNorm) {
      let bestSim = 0;
      let bestLabel = node.title;
      for (const candidateName of [node.title, ...node.aliases]) {
        const sim = levenshteinSimilarity(qNorm, candidateName);
        if (sim > bestSim) {
          bestSim = sim;
          bestLabel = candidateName;
        }
      }
      if (bestSim > 0.75) {
        levHit = true;
        score = Math.max(score, Math.min(0.95, bestSim));
        reasons.push(
          `Similitud Levenshtein ${Math.round(bestSim * 100)}% con «${bestLabel}»`
        );
      } else if (
        qNorm.length >= 4 &&
        (nodeTitleNorm.includes(qNorm) || qNorm.includes(nodeTitleNorm))
      ) {
        levHit = true;
        score = Math.max(score, 0.72);
        reasons.push(`Contiene término coincidente con «${node.title}»`);
      }
    }

    // 3. Shared tags + category
    const nodeTagSet = new Set(node.tags.map(normalizeText));
    const sharedTags = Array.from(qTags).filter((t) => nodeTagSet.has(t));
    const sameCat = Boolean(input.category && node.category === input.category);
    if (sharedTags.length > 0 && sameCat) {
      tagCatHit = true;
      const tagScore = Math.min(0.84, 0.52 + sharedTags.length * 0.12);
      score = Math.max(score, tagScore);
      reasons.push(
        `Misma categoría (${node.category}) + ${sharedTags.length} tag(s) en común: ${sharedTags.join(", ")}`
      );
    } else if (sharedTags.length >= 2) {
      tagCatHit = true;
      const tagScore = Math.min(0.7, 0.4 + sharedTags.length * 0.1);
      score = Math.max(score, tagScore);
      reasons.push(`Comparte ${sharedTags.length} tags: ${sharedTags.join(", ")}`);
    } else if (sameCat && qNorm) {
      // Token overlap boost inside same category
      const qTokens = qNorm.split(" ").filter((w) => w.length >= 4);
      const nText = normalizeText(`${node.title} ${node.description}`);
      const tokMatches = qTokens.filter((w) => nText.includes(w));
      if (tokMatches.length >= 1) {
        tagCatHit = true;
        score = Math.max(score, Math.min(0.74, 0.45 + tokMatches.length * 0.14));
        reasons.push(
          `Misma categoría + palabras clave compartidas (${tokMatches.join(", ")})`
        );
      }
    }

    if (score > 0.35 && reasons.length > 0) {
      const matchedCount = [aliasHit, levHit, tagCatHit].filter(Boolean).length;
      const matchedBy: MergeCandidate["matchedBy"] =
        matchedCount > 1
          ? "combined"
          : aliasHit
          ? "alias"
          : levHit
          ? "levenshtein"
          : "tags-category";
      results.push({
        concept: node,
        score: Number(score.toFixed(3)),
        reasons,
        matchedBy,
      });
    }
  }

  return results.sort((a, b) => b.score - a.score).slice(0, 5);
}

export function loadMergeAuditLog(): MergeAuditEntry[] {
  return safeReadJSON<MergeAuditEntry[]>(STORAGE_MERGE_LOG_KEY, []);
}

function appendMergeAuditLog(entry: Omit<MergeAuditEntry, "id" | "timestamp">): MergeAuditEntry {
  const list = loadMergeAuditLog();
  const full: MergeAuditEntry = {
    ...entry,
    id: `merge-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    timestamp: new Date().toISOString(),
  };
  safeWriteJSON(STORAGE_MERGE_LOG_KEY, [full, ...list].slice(0, 200));
  return full;
}

/**
 * Link incoming candidate into an existing ConceptNode:
 * - Adds new SourceExercise with isFeatured = false (keeps original featured intact!)
 * - Adds incomingTitle as alias if different
 * - Logs decision in persistent Merge Audit Log
 */
export function linkCandidateToConcept(params: {
  targetConcept: ConceptNode;
  incomingTitle: string;
  sourceId: string;
  authorName: string;
  sourceTitle: string;
  pageRef?: string;
  notesText?: string;
  notes?: Note[];
}): MergeAuditEntry {
  const ov = loadGraphOverrides();
  const exId = `${params.targetConcept.id}--merge-${Date.now()}`;
  const newExercise: SourceExercise = {
    id: exId,
    sourceId: params.sourceId || `src-${Date.now()}`,
    authorName: params.authorName || "Fuente vinculada",
    sourceTitle: params.sourceTitle || params.incomingTitle,
    pageRef: params.pageRef || "Vinculado vía Merge/Dedup",
    notes:
      params.notes && params.notes.length >= 4
        ? params.notes
        : [
            { pitch: "C4", duration: "8" },
            { pitch: "D4", duration: "8" },
            { pitch: "E4", duration: "8" },
            { pitch: "G4", duration: "8" },
            { pitch: "A4", duration: "8" },
            { pitch: "G4", duration: "8" },
            { pitch: "E4", duration: "8" },
            { pitch: "C4", duration: "8" },
          ],
    defaultTempo: 100,
    key: "C",
    difficulty: 3,
    notesText:
      params.notesText ||
      `Variante de ${params.authorName || "autor"} vinculada al concepto compartido «${params.targetConcept.title}».`,
    isFeatured: false, // STRICT: never overrides original featured exercise
  };

  if (!ov.addedExercises[params.targetConcept.id]) {
    ov.addedExercises[params.targetConcept.id] = [];
  }
  ov.addedExercises[params.targetConcept.id].push(newExercise);

  let addedAlias: string | undefined;
  if (
    normalizeText(params.incomingTitle) &&
    normalizeText(params.incomingTitle) !== normalizeText(params.targetConcept.title)
  ) {
    if (!ov.addedAliases[params.targetConcept.id]) {
      ov.addedAliases[params.targetConcept.id] = [];
    }
    if (!ov.addedAliases[params.targetConcept.id].includes(params.incomingTitle)) {
      ov.addedAliases[params.targetConcept.id].push(params.incomingTitle);
      addedAlias = params.incomingTitle;
    }
  }

  saveGraphOverrides(ov);

  return appendMergeAuditLog({
    action: "linked",
    incomingTitle: params.incomingTitle,
    targetConceptId: params.targetConcept.id,
    targetConceptTitle: params.targetConcept.title,
    addedSourceTitle: newExercise.sourceTitle,
    addedAlias,
    decidedBy: "Usuario (Merge/Dedup)",
  });
}

export function createNewConceptFromCandidate(params: {
  title: string;
  description: string;
  category: ConceptCategoryV2;
  tags: string[];
  authorName: string;
  sourceTitle: string;
  pageRef?: string;
}): { node: ConceptNode; audit: MergeAuditEntry } {
  const ov = loadGraphOverrides();
  const id = `concept-${normalizeText(params.title).replace(/\s+/g, "-").slice(0, 40)}-${Date.now().toString(36)}`;
  const now = new Date().toISOString();
  const hasRealSource = Boolean(params.authorName.trim() || params.sourceTitle.trim());
  const sourceId = hasRealSource
    ? normalizeText(`${params.authorName}-${params.sourceTitle}`).replace(/\s+/g, "-").slice(0, 48)
    : "placeholder-pending";

  const node: ConceptNode = {
    id,
    title: params.title.trim(),
    description: params.description.trim() || `Concepto musical: ${params.title.trim()}`,
    category: params.category,
    aliases: [],
    tags: params.tags.length > 0 ? params.tags : [params.category],
    sourceExercises: [
      {
        id: `${id}--ex1`,
        sourceId,
        authorName: params.authorName.trim() || "Pendiente de fuente",
        sourceTitle: params.sourceTitle.trim() || `${params.title.trim()} (Placeholder temporal)`,
        pageRef: params.pageRef?.trim() || (hasRealSource ? "Carga manual" : "Sin página"),
        notes: [
          { pitch: "C4", duration: "q" },
          { pitch: "E4", duration: "q" },
          { pitch: "G4", duration: "q" },
          { pitch: "B4", duration: "q" },
        ],
        defaultTempo: 96,
        key: "C",
        difficulty: 2,
        notesText: hasRealSource
          ? `Ejercicio base de ${params.authorName || params.sourceTitle}.`
          : "Placeholder — completar con fuente",
        isFeatured: true,
        isPlaceholder: !hasRealSource,
      },
    ],
    totalSources: hasRealSource ? 1 : 0,
    primarySourceId: sourceId,
    needsReview: !hasRealSource,
    createdAt: now,
    updatedAt: now,
  };

  ov.addedNodes.push(node);
  saveGraphOverrides(ov);

  const audit = appendMergeAuditLog({
    action: "created",
    incomingTitle: params.title,
    targetConceptId: node.id,
    targetConceptTitle: node.title,
    addedSourceTitle: params.sourceTitle || undefined,
    decidedBy: "Usuario (Merge/Dedup)",
  });

  return { node, audit };
}

export function logIgnoredCandidate(incomingTitle: string): MergeAuditEntry {
  return appendMergeAuditLog({
    action: "ignored",
    incomingTitle,
    decidedBy: "Usuario (Merge/Dedup)",
  });
}

// ============================================================================
// CATALOG QUALITY REPORT V2 + AUTO-FIX ACTIONS (FASE 5)
// ============================================================================

export function computeCatalogQualityV2Report(
  graph: ConceptGraph,
  books: SourceCatalogStatus[]
): CatalogQualityV2Report {
  const totalBooks = books.length;
  const linked = books.filter((b) => b.status === "linked").length;
  const theoreticalOnly = books.filter((b) => b.status === "theoretical-only").length;
  const pending = books.filter((b) => b.status === "pending").length;
  const orphan = books.filter((b) => b.status === "orphan").length;
  const pct = (n: number) => (totalBooks > 0 ? Number(((n / totalBooks) * 100).toFixed(1)) : 0);

  let singleSource = 0;
  let sharedMultiSource = 0;
  let validFeatured = 0;
  const invalidFeaturedIds: string[] = [];
  const withoutExerciseIds: string[] = [];
  let withPlaceholder = 0;
  const needsReviewIds: string[] = [];
  let totalSourceExercises = 0;

  for (const node of graph.nodes) {
    totalSourceExercises += node.sourceExercises.length;
    if (node.sourceExercises.length === 0) {
      withoutExerciseIds.push(node.id);
    }
    const realSources = node.sourceExercises.filter((e) => !e.isPlaceholder).length;
    if (realSources <= 1) singleSource++;
    else sharedMultiSource++;

    const featuredCount = node.sourceExercises.filter((e) => e.isFeatured).length;
    if (featuredCount === 1) validFeatured++;
    else invalidFeaturedIds.push(node.id);

    if (node.sourceExercises.some((e) => e.isPlaceholder)) withPlaceholder++;
    if (node.needsReview) needsReviewIds.push(node.id);
  }

  return {
    generatedAt: new Date().toISOString(),
    books: {
      total: totalBooks,
      linked,
      theoreticalOnly,
      pending,
      orphan,
      linkedPct: pct(linked),
      theoreticalOnlyPct: pct(theoreticalOnly),
      pendingPct: pct(pending),
      orphanPct: pct(orphan),
    },
    concepts: {
      total: graph.nodes.length,
      singleSource,
      sharedMultiSource,
      validFeatured,
      invalidFeatured: invalidFeaturedIds.length,
      withoutExercises: withoutExerciseIds.length,
      withPlaceholder,
      needsReview: needsReviewIds.length,
      invalidFeaturedIds,
      withoutExerciseIds,
      needsReviewIds,
    },
    totalEdges: graph.edges.length,
    totalSourceExercises,
  };
}

/** Auto-fix 1: Create placeholder for any concept without exercises */
export function autoCreatePlaceholdersForMissing(graph: ConceptGraph): number {
  const ov = loadGraphOverrides();
  let fixed = 0;
  for (const node of graph.nodes) {
    if (node.sourceExercises.length === 0) {
      const placeholder: SourceExercise = {
        id: `${node.id}--placeholder`,
        sourceId: "placeholder-pending",
        authorName: "Pendiente de fuente",
        sourceTitle: `${node.title} (Placeholder temporal)`,
        pageRef: "Sin página",
        notes: [
          { pitch: "C4", duration: "q" },
          { pitch: "E4", duration: "q" },
          { pitch: "G4", duration: "q" },
          { pitch: "B4", duration: "q" },
        ],
        defaultTempo: 96,
        key: "C",
        difficulty: 2,
        notesText: "Placeholder — completar con fuente",
        isFeatured: true,
        isPlaceholder: true,
      };
      if (!ov.addedExercises[node.id]) ov.addedExercises[node.id] = [];
      ov.addedExercises[node.id].push(placeholder);
      ov.featuredOverrides[node.id] = placeholder.id;
      fixed++;
    }
  }
  if (fixed > 0) saveGraphOverrides(ov);
  return fixed;
}

/** Auto-fix 2: Rebalance featured so every single concept has EXACTLY 1 isFeatured=true */
export function autoRebalanceFeatured(graph: ConceptGraph): number {
  const ov = loadGraphOverrides();
  let fixed = 0;
  for (const node of graph.nodes) {
    const featCount = node.sourceExercises.filter((e) => e.isFeatured).length;
    if (featCount !== 1 && node.sourceExercises.length > 0) {
      const best =
        node.sourceExercises.find((e) => !e.isPlaceholder) ?? node.sourceExercises[0];
      ov.featuredOverrides[node.id] = best.id;
      fixed++;
    }
  }
  if (fixed > 0) saveGraphOverrides(ov);
  return fixed;
}

/** Auto-fix 3: Classify any orphan book into theoretical-only or pending so orphan === 0 */
export function autoClassifyOrphanBooks(books: SourceCatalogStatus[]): number {
  const ov = loadBookStatusOverrides();
  let fixed = 0;
  for (const b of books) {
    if (b.status === "orphan") {
      ov[b.sourceId] = {
        status: "pending",
        pendingReason: "Auto-clasificado como pendiente desde Panel de Calidad",
      };
      fixed++;
    }
  }
  if (fixed > 0) saveBookStatusOverrides(ov);
  return fixed;
}

// ============================================================================
// BRANCHING STUDY PATHS STORE (FASE 4)
// ============================================================================

function buildInitialPaths(graph: ConceptGraph): BranchingPathsStore {
  const now = new Date().toISOString();
  const findFirstByCat = (cat: ConceptCategoryV2, offset = 0) =>
    graph.nodes.filter((n) => n.category === cat)[offset] ?? graph.nodes[0];

  const makeStep = (
    node: ConceptNode,
    key: KeyName,
    completed: boolean,
    context: string,
    rhythm: string,
    idx: number
  ): StudyPathStep => {
    const feat = node.sourceExercises.find((e) => e.isFeatured) ?? node.sourceExercises[0];
    return {
      id: `step-${node.id}-${idx}`,
      conceptId: node.id,
      chosenSourceId: feat?.id ?? node.primarySourceId,
      chosenKey: key,
      chosenContext: context,
      chosenRhythm: rhythm,
      startedAt: now,
      completedAt: completed ? now : undefined,
      completed,
    };
  };

  const bebop0 = findFirstByCat("jazz-language", 0);
  const bebop1 = findFirstByCat("jazz-language", 1);
  const bebop2 = findFirstByCat("jazz-language", 2);

  const arm0 = findFirstByCat("harmony", 0);
  const arm1 = findFirstByCat("voicing", 0);
  const arm2 = findFirstByCat("reharm", 0);

  const free0 = findFirstByCat("rhythm", 0);

  const paths: StudyPath[] = [
    {
      id: "path-bebop-2026",
      title: "Camino Bebop 2026",
      steps: [
        makeStep(bebop0, "C", true, "ii–V–I en Mayor", "Corcheas swing (120 BPM)", 1),
        makeStep(bebop1, "F", true, "Dominante V7", "Corcheas swing (132 BPM)", 2),
        makeStep(bebop2, "Bb", false, "Rhythm Changes A", "Tresillos + Enclosure", 3),
      ],
      currentStepId: `step-${bebop2.id}-3`,
      branchesTaken: [],
      createdAt: now,
      updatedAt: now,
    },
    {
      id: "path-armonia-voicings",
      title: "Camino Armonía y Voicings",
      steps: [
        makeStep(arm0, "C", true, "Cadencia tonal I–VI–II–V", "Blancas ligadas (80 BPM)", 1),
        makeStep(arm1, "Eb", false, "Drop 2 enlazado", "Redondas + notas guía", 2),
        makeStep(arm2, "G", false, "Rearmonización sustituto tritonal", "Comping balada", 3),
      ],
      currentStepId: `step-${arm1.id}-2`,
      branchesTaken: [],
      createdAt: now,
      updatedAt: now,
    },
    {
      id: "path-libre",
      title: "Camino Libre",
      steps: [
        makeStep(free0, "C", false, "Exploración abierta", "Pulso en 2 y 4", 1),
      ],
      currentStepId: `step-${free0.id}-1`,
      branchesTaken: [],
      createdAt: now,
      updatedAt: now,
    },
  ];

  return {
    activePathId: paths[0].id,
    paths,
    updatedAt: now,
  };
}

export function loadBranchingPathsStore(graph: ConceptGraph): BranchingPathsStore {
  const existing = safeReadJSON<BranchingPathsStore | null>(STORAGE_PATHS_KEY, null);
  if (existing && Array.isArray(existing.paths) && existing.paths.length > 0) {
    return existing;
  }
  const initial = buildInitialPaths(graph);
  safeWriteJSON(STORAGE_PATHS_KEY, initial);
  return initial;
}

export function saveBranchingPathsStore(store: BranchingPathsStore): void {
  safeWriteJSON(STORAGE_PATHS_KEY, {
    ...store,
    updatedAt: new Date().toISOString(),
  });
}

/**
 * Given a StudyPath and ConceptGraph, compute unlocked `leads-to` suggestions
 * from completed/current concepts, plus locked concepts whose prerequisites aren't met yet.
 */
export function computePathSuggestions(
  path: StudyPath,
  graph: ConceptGraph
): UnlockedConceptSuggestion[] {
  const completedConceptIds = new Set(
    path.steps.filter((s) => s.completed).map((s) => s.conceptId)
  );
  const inPathConceptIds = new Set(path.steps.map((s) => s.conceptId));

  const suggestions: UnlockedConceptSuggestion[] = [];
  const seen = new Set<string>();

  for (const step of path.steps) {
    const outgoing = graph.edges.filter(
      (e) =>
        e.fromConceptId === step.conceptId &&
        (e.relationType === "leads-to" || e.relationType === "variant-of")
    );
    for (const edge of outgoing) {
      if (inPathConceptIds.has(edge.toConceptId) || seen.has(edge.toConceptId)) continue;
      seen.add(edge.toConceptId);
      // Check prerequisites of target concept
      const prereqs = graph.edges
        .filter((e) => e.fromConceptId === edge.toConceptId && e.relationType === "prerequisite")
        .map((e) => e.toConceptId);
      const missingPrereqs = prereqs.filter(
        (pid) => !completedConceptIds.has(pid) && !inPathConceptIds.has(pid)
      );
      suggestions.push({
        conceptId: edge.toConceptId,
        relationType: edge.relationType === "variant-of" ? "variant-of" : "leads-to",
        fromConceptId: step.conceptId,
        rationale: edge.rationale,
        isLocked: missingPrereqs.length > 0 && !completedConceptIds.has(step.conceptId),
        missingPrerequisiteIds: missingPrereqs,
      });
    }
  }

  return suggestions;
}

// ============================================================================
// MASTER CURRICULUM HELPERS (10 AREAS x 48 SUBCATEGORIES · STEPS 1..177)
// ============================================================================

export interface CurriculumFilterState {
  level: CurriculumLevel | "all";
  areaId: CurriculumAreaId | "all";
  subcategory: string | "all";
  query?: string;
}

export function sortConceptsByMasterRoute(nodes: ConceptNode[]): ConceptNode[] {
  return [...nodes].sort((a, b) => {
    const oa = a.levelOrder ?? 999;
    const ob = b.levelOrder ?? 999;
    if (oa !== ob) return oa - ob;
    return a.title.localeCompare(b.title, "es");
  });
}

export function getSubcategoriesForArea(areaId: CurriculumAreaId | "all"): string[] {
  if (areaId === "all") {
    return CURRICULUM_AREAS.flatMap((a) => a.subcategories);
  }
  const found = CURRICULUM_AREAS.find((a) => a.id === areaId);
  return found ? found.subcategories : [];
}

export function filterConceptsCascade(
  nodes: ConceptNode[],
  filter: CurriculumFilterState
): ConceptNode[] {
  const q = normalizeText(filter.query ?? "");
  return sortConceptsByMasterRoute(
    nodes.filter((n) => {
      if (filter.level !== "all" && n.level !== filter.level) return false;
      if (filter.areaId !== "all" && n.areaId !== filter.areaId) return false;
      if (filter.subcategory !== "all" && n.subcategory !== filter.subcategory) return false;
      if (q) {
        const hay = normalizeText(
          `${n.title} ${n.description} ${n.area ?? ""} ${n.subcategory ?? ""} ${n.aliases.join(" ")} ${n.tags.join(" ")} ${n.sourceExercises.map((e) => `${e.authorName ?? ""} ${e.sourceTitle ?? ""}`).join(" ")}`
        );
        if (!hay.includes(q)) return false;
      }
      return true;
    })
  );
}

// ============================================================================
// INSTRUMENT SPECIALIZATION MATRIX & MONOPHONIC TRANSLATION ENGINE
// ============================================================================

export type InstrumentFilterMode = "applicable" | "exclusive" | "all";
export type ConceptInstrumentRelevance = "exclusive" | "shared" | "general";

export interface AdaptedConceptResult {
  node: ConceptNode;
  relevance: ConceptInstrumentRelevance;
  adaptationText: string;
  translationBadge?: string;
  isMonophonicTranslated: boolean;
}

const GENERIC_HINT_PREFIXES = [
  "tocá con articulación legato en corcheas swing",
  "buscá 2 digitaciones distintas (posición abierta y cerrada)",
  "conectá fundamentales con tonos guía y aproximaciones cromáticas manteniendo groove",
  "practicá lento con metrónomo en 2 y 4, buscando homogeneidad de registro",
  "traducí la frase melódica a una célula rítmica con acentos dinámicos",
  "entoná primero con sílabas neutras (du-ba / ta-ka)",
  "escuchá el movimiento del bajo y resolvé las notas guía por semitono",
  "distribuí 3ª y 7ª en mano izquierda o repartí en drop 2 cerrado",
  "acentuá el pulso interno con la mano izquierda y desplazá los ataques",
  "enlazá los acordes en la misma zona del mástil moviendo solo 1 o 2 voces",
  "probalo en set de cuerdas 4-3-2-1 y 5-4-3-2 manteniendo notas guía",
  "mantené púa alternada constante o comping seco destacando las síncopas",
  "delineá los tonos guía (3ª → 7ª) de la progresión rearmonizada",
  "arpegiá el voicing nota por nota en corcheas con aire sostenido",
  "articulá con ataque limpio de lengua (doo-bah) marcando claramente",
  "practicá primero con manos alternadas (r/l), luego distribuí acentos",
];

function isGenericPlaceholderHint(text?: string): boolean {
  if (!text) return true;
  const low = text.trim().toLowerCase();
  if (low.length < 18) return true;
  return GENERIC_HINT_PREFIXES.some((p) => low.startsWith(p));
}

// Explicit domain sets for exact musical pertinence across all 7 profiles
const PIANO_EXCLUSIVE_IDS = new Set([
  "tecnicapiano",
  "pianojazzjoven",
  "figuracionpianistica",
  "espejopartitura",
  "boogiewoogie",
  "pianotango",
  "pianobrasileno",
  "salsapiano",
  "cpopia",
  "blockchord",
  "bloqueshearing",
  "decimasswing",
  "tensiones",
  "textura",
  "neosoul",
  "tangoinstrumentos",
  "comping",
  "menuvoicings",
  "cuartal",
  "cuartalinv",
  "estructurasuperior",
  "vocesinternas",
  "drop2",
  "escrituravoces",
  "disposicionacordes",
]);

const GUITAR_EXCLUSIVE_IDS = new Set([
  "tecbasica",
  "diapasoninteractivo",
  "sweep",
  "rasguidos",
  "gtstriada",
  "drop2",
  "escrituravoces",
  "chordmelody",
  "cpguit",
  "guitarratango",
  "tangoinstrumentos",
  "triadasarea",
  "triadasbajo",
  "manouche",
  "flamenco",
  "inversionacordes",
  "sesentaacordes",
  "comping",
  "cuartal",
  "disposicionacordes",
]);

const BASS_EXCLUSIVE_IDS = new Set([
  "bajoelectrico",
  "digitacionbajo",
  "bajoacerc",
  "contrabajoacordes",
  "tappingbajo",
  "triadasbajo",
  "armonizarbajo",
  "movfundamentales",
  "acordesbarra",
  "clave",
  "candombe",
  "guidetone",
  "arpegioacorde",
  "arpegioextendido",
]);

const WIND_EXCLUSIVE_IDS = new Set([
  "tecnicaviento",
  "inflexionsax",
  "acusticaviento",
  "clarinete",
  "lengueta",
  "lenguetadoble",
  "sordinasmetales",
  "metales",
  "metalesorq",
  "spreadvientos",
  "soli",
  "bigband",
  "bebop",
  "patronesjazz",
  "preferenciascoltrane",
  "barryharris",
  "aproximaciones",
  "outlinemelodico",
  "goalnote",
]);

const PERCUSSION_EXCLUSIVE_IDS = new Set([
  // 1. Baqueta / Rudimentos / Stickings
  "patronesbateria",
  "compperc",
  "percusionorq",
  "ritmobebop",
  "ritmomelodico",
  "decimasswing",
  // 2. Congas / Timbal / Afro-Cubano
  "clave",
  "salsapiano",
  // 3. Bombo legüero / Folklore AR / Candombe
  "folkloreargentino",
  "rearmonizarfolklore",
  "candombe",
  // 4. Tango / Brasil / Flamenco
  "bateriatango",
  "ritmotango",
  "pianobrasileno",
  "flamenco",
  // 5. Subdivisión / Polimetría / Desplazamiento
  "nivelestiempo",
  "binternario",
  "genealogia",
  "sincopajazz",
  "anticipacion",
  "desplazamiento",
  "agrupairreg",
  // 6. Konnakkol / Corporal / Señas / Fraseo
  "konnakol",
  "preguntarespuesta",
  "formasolo",
  "rutinapractica",
]);

const VOICE_EXCLUSIVE_IDS = new Set([
  "matizsonoro",
  "rutinapractica",
  "konnakol",
  "preguntarespuesta",
  "analisismel",
  "funcionmelodica",
  "ornamentacion",
  "motivo",
  "celulamotivica",
  "outlinemelodico",
  "goalnote",
  "notameta",
  "modelosfrase",
  "recursosdramaticos",
  "lecturacifrado",
]);

const THEORY_EXCLUSIVE_IDS = new Set([
  "analisisfuncional",
  "analisisarmonico",
  "corchetesflechas",
  "cadencias",
  "cadenciamodal",
  "domsecundario",
  "dominanteoculto",
  "dominantescontiguos",
  "disminuidopreparacion",
  "resoluciondecept",
  "armarprogresion",
  "sustitucion",
  "armonizacionmelodia",
  "rearmonizarmelodia",
  "rearmonizacionmodal",
  "armonianofuncional",
  "acordenomodal",
  "estructurasconstantes",
  "matrixkey",
  "notapivote",
  "acordepivote",
  "pook",
  "centrotonal",
  "tonalidadescercanas",
  "realirreal",
  "grupoarmonico",
  "nivelesarmonicos",
  "bitonalidad",
  "contrapunto",
  "contrapuntoinvertible",
  "contracanto",
  "contornoarmonico",
  "seriearmonica",
  "volintens",
  "armonicos",
  "acusticaviento",
  "orquestacion",
  "direccion",
  "formaarreglo",
  "balanceorquestal",
  "texturafuncional",
  "arrflex",
  "base-arreglo",
  "lidiocromatico",
  "simetriaradial",
  "tetracordios",
  "relativosampliados",
  "intercambiomodal",
]);

// Concepts hidden in "applicable" mode for each instrument (strictly other-instrument mechanics)
const PIANO_HIDDEN_IDS = new Set([
  "sweep",
  "rasguidos",
  "gtstriada",
  "diapasoninteractivo",
  "cpguit",
  "guitarratango",
  "bajoelectrico",
  "digitacionbajo",
  "tappingbajo",
  "contrabajoacordes",
  "bajoacerc",
  "tecnicaviento",
  "inflexionsax",
  "clarinete",
  "lengueta",
  "lenguetadoble",
  "acusticaviento",
  "sordinasmetales",
  "patronesbateria",
  "bateriatango",
  "percusionorq",
  "efectospercusionviolin",
  "cuerdasarco",
]);

const GUITAR_HIDDEN_IDS = new Set([
  "tecnicapiano",
  "pianojazzjoven",
  "figuracionpianistica",
  "espejopartitura",
  "boogiewoogie",
  "pianotango",
  "pianobrasileno",
  "salsapiano",
  "cpopia",
  "blockchord",
  "bloqueshearing",
  "decimasswing",
  "textura",
  "bajoelectrico",
  "digitacionbajo",
  "tappingbajo",
  "contrabajoacordes",
  "tecnicaviento",
  "inflexionsax",
  "clarinete",
  "lengueta",
  "lenguetadoble",
  "acusticaviento",
  "sordinasmetales",
  "patronesbateria",
  "bateriatango",
  "percusionorq",
  "efectospercusionviolin",
  "cuerdasarco",
]);

const BASS_HIDDEN_IDS = new Set([
  "tecnicapiano",
  "pianojazzjoven",
  "figuracionpianistica",
  "espejopartitura",
  "boogiewoogie",
  "pianotango",
  "pianobrasileno",
  "salsapiano",
  "cpopia",
  "blockchord",
  "bloqueshearing",
  "textura",
  "sweep",
  "rasguidos",
  "gtstriada",
  "cpguit",
  "guitarratango",
  "chordmelody",
  "tecnicaviento",
  "inflexionsax",
  "clarinete",
  "lengueta",
  "lenguetadoble",
  "acusticaviento",
  "sordinasmetales",
  "patronesbateria",
  "bateriatango",
  "percusionorq",
  "efectospercusionviolin",
  "cuerdasarco",
]);

const WIND_HIDDEN_IDS = new Set([
  // Polyphonic simultaneous voicings
  "drop2",
  "blockchord",
  "bloqueshearing",
  "chordmelody",
  "menuvoicings",
  "comping",
  "cuartalinv",
  "textura",
  "sesentaacordes",
  "neosoul",
  "triadasarea",
  "escrituravoces",
  // Piano / Guitar / Bass / Percussion / Strings mechanics
  "tecnicapiano",
  "pianojazzjoven",
  "figuracionpianistica",
  "espejopartitura",
  "boogiewoogie",
  "pianotango",
  "pianobrasileno",
  "salsapiano",
  "cpopia",
  "decimasswing",
  "sweep",
  "rasguidos",
  "gtstriada",
  "diapasoninteractivo",
  "cpguit",
  "guitarratango",
  "bajoelectrico",
  "digitacionbajo",
  "tappingbajo",
  "contrabajoacordes",
  "bajoacerc",
  "patronesbateria",
  "bateriatango",
  "percusionorq",
  "efectospercusionviolin",
  "cuerdasarco",
  "tecbasica",
]);

const VOICE_HIDDEN_IDS = new Set([
  ...WIND_HIDDEN_IDS,
  "tecnicaviento",
  "inflexionsax",
  "clarinete",
  "lengueta",
  "lenguetadoble",
  "acusticaviento",
  "sordinasmetales",
  "metales",
  "metalesorq",
  "spreadvientos",
  "bigband",
  "soli",
  "base-arreglo",
  "arrflex",
  "orquestacion",
  "direccion",
  "formaarreglo",
  "triadasbajo",
  "tangoinstrumentos",
]);

export function isHarmonicConcept(node: ConceptNode): boolean {
  return (
    node.areaId === "armonia" ||
    node.category === "voicing" ||
    node.category === "harmony" ||
    node.category === "reharm"
  );
}

export function classifyConceptForInstrument(
  node: ConceptNode,
  instrumentId: InstrumentProfile,
  opts?: { percussionMelodic?: boolean }
): ConceptInstrumentRelevance {
  if (instrumentId === "theory") {
    return THEORY_EXCLUSIVE_IDS.has(node.id) ? "exclusive" : "shared";
  }

  if (instrumentId === "percussion") {
    if (PERCUSSION_EXCLUSIVE_IDS.has(node.id)) return "exclusive";
    if (opts?.percussionMelodic) {
      // Vibráfono / Marimba unlocks melody, harmony, ear, and repertoire
      if (
        node.areaId === "melodia" ||
        node.areaId === "armonia" ||
        node.areaId === "oido" ||
        node.areaId === "repertorio"
      ) {
        return "shared";
      }
    }
    return "general";
  }

  if (instrumentId === "piano") {
    if (PIANO_EXCLUSIVE_IDS.has(node.id)) return "exclusive";
    if (PIANO_HIDDEN_IDS.has(node.id)) return "general";
    return "shared";
  }

  if (instrumentId === "guitar") {
    if (GUITAR_EXCLUSIVE_IDS.has(node.id)) return "exclusive";
    if (GUITAR_HIDDEN_IDS.has(node.id)) return "general";
    return "shared";
  }

  if (instrumentId === "bass") {
    if (BASS_EXCLUSIVE_IDS.has(node.id)) return "exclusive";
    if (BASS_HIDDEN_IDS.has(node.id)) return "general";
    return "shared";
  }

  if (instrumentId === "melodic") {
    if (WIND_EXCLUSIVE_IDS.has(node.id)) return "exclusive";
    if (WIND_HIDDEN_IDS.has(node.id)) return "general";
    return "shared";
  }

  if (instrumentId === "voice") {
    if (VOICE_EXCLUSIVE_IDS.has(node.id)) return "exclusive";
    if (VOICE_HIDDEN_IDS.has(node.id)) return "general";
    return "shared";
  }

  return "shared";
}

function getTranslationBadge(
  node: ConceptNode,
  instrumentId: InstrumentProfile
): { badge?: string; isMonophonicTranslated: boolean } {
  const harmonic = isHarmonicConcept(node);
  if (instrumentId === "melodic" && harmonic) {
    return {
      badge: "Traducido → Arpegio + Tonos Guía (3ª–7ª)",
      isMonophonicTranslated: true,
    };
  }
  if (instrumentId === "voice" && harmonic) {
    return {
      badge: "Traducido → Arpegio vocal + Tonos Guía",
      isMonophonicTranslated: true,
    };
  }
  if (instrumentId === "bass" && harmonic) {
    return {
      badge: "Traducido → Arpegio desde Fundamental + 3ª–7ª/10ªs",
      isMonophonicTranslated: true,
    };
  }
  if (instrumentId === "guitar" && (harmonic || node.areaId === "melodia")) {
    return { badge: "TAB 6/7 + Diapasón", isMonophonicTranslated: false };
  }
  if (instrumentId === "piano" && harmonic) {
    return { badge: "Gran Pentagrama · 88 teclas", isMonophonicTranslated: false };
  }
  if (instrumentId === "percussion" && !PERCUSSION_EXCLUSIVE_IDS.has(node.id)) {
    return { badge: "Vibráfono / Traducción rítmica", isMonophonicTranslated: false };
  }
  return { isMonophonicTranslated: false };
}

/**
 * Generates concept-specific, subcategory-aware, instrument-tailored adaptation guidance
 * (never repeating generic boilerplate across cards).
 */
export function getInstrumentHintForConcept(
  node: ConceptNode,
  profile: InstrumentProfile
): string {
  const featured =
    node.sourceExercises.find((e) => e.isFeatured) ?? node.sourceExercises[0];
  const hints = featured?.instrumentHints;

  const explicitHint =
    profile === "piano"
      ? hints?.piano
      : profile === "guitar"
      ? hints?.guitar
      : profile === "bass"
      ? hints?.bass
      : profile === "melodic"
      ? hints?.sax
      : profile === "percussion"
      ? hints?.percussion
      : profile === "voice"
      ? hints?.voice
      : undefined;

  if (explicitHint && !isGenericPlaceholderHint(explicitHint)) {
    return explicitHint;
  }

  const title = node.title;
  const sub = (node.subcategory ?? "").toLowerCase();
  const id = node.id;
  const harmonic = isHarmonicConcept(node);
  const firstAuthor = featured?.authorName ? ` (${featured.authorName})` : "";

  switch (profile) {
    case "piano": {
      if (sub.includes("rootless") || id === "tensiones") {
        return `Piano: armá «${title}» en posiciones Rootless A (3-5-7-9) y B (7-9-3-5) en mano izquierda, dejando mano derecha libre para melodía o tensiones superiores${firstAuthor}.`;
      }
      if (sub.includes("block") || id === "blockchord" || id === "bloqueshearing") {
        return `Piano: doblá la melodía a la octava en «${title}» (4 voces en MD + pulgar duplicando en MI estilo Shearing) conectando notas de paso con acordes disminuidos.`;
      }
      if (sub.includes("drop 2") || sub.includes("drop 3") || id === "drop2") {
        return `Piano: repartí «${title}» en Gran Pentagrama (2 notas en MI + 2 en MD) recorriendo las 4 inversiones en enlace cerrado sobre ciclo de cuartas.`;
      }
      if (sub.includes("cuartal") || id === "cuartal" || id === "cuartalinv") {
        return `Piano: construí «${title}» apilando cuartas justas/aumentadas (So What / McCoy Tyner) en MI y desplazándolas en planing diatónico por toda la escala.`;
      }
      if (sub.includes("estructuras superiores") || id === "estructurasuperior") {
        return `Piano: tocá el tritono (3ª–7ª) en mano izquierda y superponé la tríada superior de «${title}» en mano derecha en sus 3 inversiones para resaltar #11, b13 y 9.`;
      }
      if (sub.includes("spread") || id === "textura" || id === "decimasswing") {
        return `Piano: abrí «${title}» a 5+ voces usando décimas o 1–7 en el registro grave de MI y tríada/tensiones en MD, cuidando el límite grave (LIL) para no empastar.`;
      }
      if (sub.includes("bebop") || sub.includes("encierros") || id === "barryharris") {
        return `Piano: digitá las aproximaciones cromáticas de «${title}» con pase de pulgar suave (1-2-3 / 1-2-3-4) en MD mientras marcás shells en MI en tiempos 1 y 3.`;
      }
      if (sub.includes("simétricas") || sub.includes("hexatónicas") || sub.includes("pares")) {
        return `Piano: alterná los grupos simétricos de «${title}» entre ambas manos (o MD sobre pedal de tritono en MI), escuchando la resolución hacia el centro tonal.`;
      }
      if (node.areaId === "ritmo" || id === "salsapiano" || id === "pianotango" || id === "pianobrasileno") {
        return `Piano: anclá el patrón rítmico de «${title}» (tumbao, marcato 3-3-2 o síncopa) coordinando bajos independientes en MI con acentos percusivos en MD.`;
      }
      if (harmonic) {
        return `Piano: enlazá «${title}» en Gran Pentagrama manteniendo notas comunes y moviendo 3ªs y 7ªs por semitono en las 12 tonalidades${firstAuthor}.`;
      }
      return `Piano: mecanizá «${title}» en Do en dos octavas en MD con articulación swing/legato mientras sostenés tonos guía (3ª–7ª) en MI antes de transponer.`;
    }

    case "guitar": {
      if (sub.includes("drop 2") || id === "drop2" || id === "chordmelody") {
        return `Guitarra 6/7: mapeá «${title}» en sets de cuerdas 4-3-2-1 y 5-4-3-2 recorriendo las 4 inversiones por el mástil sin saltos bruscos de mano izquierda.`;
      }
      if (sub.includes("drop 3") || sub.includes("2&4") || id === "escrituravoces") {
        return `Guitarra 6/7: usá sets con salto de cuerda (6-4-3-2 y 5-3-2-1) para «${title}», muteando la cuerda intermedia con el índice para voicings abiertos y claros.`;
      }
      if (sub.includes("tríadas") || id === "gtstriada" || id === "triadasarea") {
        return `Guitarra 6/7: tocá «${title}» en tríadas cerradas y abiertas (spread) a lo largo de cada set de 3 cuerdas, conectando inversiones por proximidad en posición fija.`;
      }
      if (sub.includes("shell") || sub.includes("tonos guía")) {
        return `Guitarra 6/7: armá «${title}» con shells Freddie Green (6-4-3 y 5-4-3: 1-7-3 / 1-3-7) dejando dedos 3 y 4 libres para sumar tensiones 9 y 13.`;
      }
      if (id === "sweep" || sub.includes("arpegio") || sub.includes("intervalos")) {
        return `Guitarra 6/7: digitá «${title}» en 5 posiciones Leavitt/CAGED combinando púa alterna y economy/sweep picking limpio en cambios de cuerda.`;
      }
      if (sub.includes("bebop") || sub.includes("patrones") || sub.includes("escalas")) {
        return `Guitarra 6/7: estudiá «${title}» en posición fija (3 notas por cuerda y posición Leavitt), aplicando ligado (hammer-on/pull-off) en notas de paso cromáticas.`;
      }
      if (node.areaId === "ritmo" || id === "rasguidos" || id === "guitarratango" || id === "flamenco" || id === "manouche") {
        return `Guitarra 6/7: trabajá el groove de «${title}» con péndulo constante de mano derecha (la pompe, rasgueo o marcato tango) y apagados percusivos en contratiempos.`;
      }
      if (harmonic) {
        return `Guitarra 6/7: traducí «${title}» al diapasón en voicings de 3–4 notas (sin duplicaciones redundantes) verificando la conducción de voz superior en TAB.`;
      }
      return `Guitarra 6/7: ubicá «${title}» en dos zonas del mástil (trastes 2–6 y 7–11) manteniendo púa alterna estricta y control de dinámica en cuerdas adyacentes.`;
    }

    case "bass": {
      if (id === "tappingbajo" || id === "bajoelectrico" || id === "digitacionbajo") {
        return `Bajo 4/5 y Contrabajo: practicá «${title}» aplicando digitación 1-2-4 (contrabajo) o 1-2-3-4 (bajo eléctrico) con pulgar centrado y peso de brazo sin tensión.`;
      }
      if (id === "bajoacerc" || id === "movfundamentales" || id === "armonizarbajo") {
        return `Bajo 4/5 y Contrabajo: construí líneas de walking sobre «${title}» aterrizando en fundamental/3ª en tiempo 1 y usando aproximación cromática/diatónica en tiempo 4.`;
      }
      if (harmonic) {
        return `Bajo (Clave de Fa): desplegá «${title}» como arpegio ascendente desde la fundamental (1–3–5–7–9) y luego en dobles cuerdas (1–7–3 o décimas) en registro medio-agudo.`;
      }
      if (node.areaId === "ritmo" || id === "clave" || id === "candombe") {
        return `Bajo 4/5 y Contrabajo: amarrá el tumbao/groove de «${title}» al bombo y a la clave, controlando silencios (muteo de mano izquierda) y peso en el pulso.`;
      }
      return `Bajo (Clave de Fa): tocá «${title}» en registro grave y medio (E1–G3) conectando dos octavas con articulación pizzicato pareja y notas fantasma claras.`;
    }

    case "melodic": {
      if (node.areaId === "lutheria" || node.areaId === "acustica" || id === "tecnicaviento" || id === "inflexionsax") {
        return `Vientos: aplicá «${title}» cuidando presión de embocadura, soporte diafragmático, afinación de armónicos/tubo y homogeneidad entre registros grave, medio y agudo.`;
      }
      if (harmonic) {
        return `Vientos (monofónico): traducí «${title}» a un arpegio desplegado (1–3–5–7–9) y a líneas de tonos guía (3ª → 7ª) que delineen el cambio armónico sin acompañamiento.`;
      }
      if (sub.includes("bebop") || sub.includes("patrones") || sub.includes("encierros")) {
        return `Vientos: fraseá «${title}» con articulación jazz (doo-bah / lengua en contratiempo), acentuando corcheas débiles y respirando en bloques de 2 compases.`;
      }
      if (node.areaId === "orquestacion" || id === "soli" || id === "bigband" || id === "spreadvientos") {
        return `Vientos: estudiá tu línea dentro de «${title}» observando balance de sección, afinación en unísonos/quintas y cortes exactos de fraseo con la sección de cañas/metales.`;
      }
      return `Vientos: practicá «${title}» en tu transposición escrita real (Do / Si♭ / Mi♭ / Fa) con columna de aire continua y metrónomo en tiempos 2 y 4.`;
    }

    case "percussion": {
      if (id === "patronesbateria" || id === "compperc" || sub.includes("rudimentos")) {
        return `Batería y Baqueta: estudiá «${title}» primero en pad con stickings simétricos (RLRL / RLRR LRLL) y luego orquestá los acentos entre caja, toms y platos sobre ostinato de pie.`;
      }
      if (id === "clave" || id === "salsapiano") {
        return `Percusión y Congas: internalizá «${title}» en clave 3-2 y 2-3 diferenciando tonos abiertos, slap seco, palma-dedo y bajo en tumbadora/timbal.`;
      }
      if (id === "folkloreargentino" || id === "rearmonizarfolklore" || id === "candombe") {
        return `Percusión Popular: articulá «${title}» diferenciando aro y parche en bombo legüero (6/8 vs 3/4) o diálogo chico-repique-piano en cuerda de tambores.`;
      }
      if (id === "bateriatango" || id === "ritmotango" || id === "pianobrasileno" || id === "flamenco") {
        return `Batería y Percusión: fraseá los acentos de «${title}» (3-3-2 porteño, síncopa de samba/partido alto o compás de 12) cuidando la dinámica y el aire entre golpes.`;
      }
      if (id === "konnakol" || sub.includes("polimetrías") || id === "desplazamiento" || id === "agrupairreg") {
        return `Ritmo y Percusión: recitá «${title}» en voz alta con sílabas Konnakkol (Ta-Ka-Di-Mi / Ta-Ki-Ta) marcando el ciclo con las palmas antes de pasarlo a baquetas o kit.`;
      }
      return `Batería / Vibráfono: traducí el contorno de «${title}» a acentos + ghost notes en el set (o ejecutalo melódicamente a 2/4 baquetas en vibráfono/marimba).`;
    }

    case "voice": {
      if (id === "konnakol" || node.areaId === "ritmo") {
        return `Voz: recitá «${title}» con sílabas rítmicas (Konnakkol / scat: doo-ba-da-ba) sosteniendo el pulso corporal con el pie antes de fijar alturas melódicas.`;
      }
      if (harmonic) {
        return `Voz (arpegio vocal): cantá «${title}» desplegado en arpegio (1–3–5–7–9) y luego enlazá solo sus tonos guía (3ª–7ª) sobre un pedal en Do, cuidando afinación justa.`;
      }
      if (node.areaId === "oido" || id === "analisismel" || id === "funcionmelodica") {
        return `Voz y Oído: entoná cada grado de «${title}» nombrando su función (1, b3, 3, #4, 7) sobre tónica fija para fijar la memoria auditiva sin instrumento guía.`;
      }
      return `Voz: vocalizá «${title}» en tu tesitura cómoda cuidando apoyo diafragmático, passaggio ligado y afinación exacta en saltos y aproximaciones cromáticas.`;
    }

    case "theory":
    default: {
      if (harmonic) {
        return `Teoría General: analizá «${title}» por grados funcionales, tensiones disponibles y conducción de voces en las 12 tonalidades (clave libre: Sol, Fa, Do 3ª/4ª o Sol+Fa).`;
      }
      if (node.areaId === "orquestacion" || node.areaId === "acustica" || node.areaId === "lutheria" || node.areaId === "produccion") {
        return `Teoría General: estudiá «${title}» desde la partitura general, evaluando tesituras, serie armónica, balance de planos y proyección acústica real${firstAuthor}.`;
      }
      return `Teoría General: desglosá la fórmula interválica, centros tonales y aplicaciones compositivas de «${title}» comparando los tratados de la biblioteca.`;
    }
  }
}

/**
 * Master instrument specialization & relevance filter (Rule 1):
 * - "applicable": Exclusives + Shared concepts adapted to the instrument (hides other-instrument mechanics).
 * - "exclusive": Strictly exclusive techniques, voicings, and books of the active instrument.
 * - "all": Complete 177-concept catalog (never hiding Orchestration, Direction, Lutherie, Production, etc.).
 */
export function filterAndAdaptConceptsForInstrument(
  concepts: ConceptNode[],
  instrumentId: InstrumentProfile,
  filterMode: InstrumentFilterMode = "applicable",
  opts?: { percussionMelodic?: boolean }
): AdaptedConceptResult[] {
  const results: AdaptedConceptResult[] = [];
  for (const node of concepts) {
    const relevance = classifyConceptForInstrument(node, instrumentId, opts);
    if (filterMode === "exclusive" && relevance !== "exclusive") continue;
    if (filterMode === "applicable" && relevance === "general") continue;

    const { badge, isMonophonicTranslated } = getTranslationBadge(node, instrumentId);
    results.push({
      node,
      relevance,
      adaptationText: getInstrumentHintForConcept(node, instrumentId),
      translationBadge: badge,
      isMonophonicTranslated,
    });
  }
  return results;
}

/**
 * Unfolds harmonic/polyphonic score events into a playable monophonic arpeggio + guide-tone (3rd-7th)
 * line in the exact comfortable register & clef for Winds (melodic), Bass (bass), or Voice (voice).
 */
export function adaptEventsForMonophonicInstrument(
  events: AdaptiveScoreEvent[],
  concept: ConceptNode | null,
  profile: InstrumentProfile
): { events: AdaptiveScoreEvent[]; wasTranslated: boolean; badgeLabel?: string } {
  if (!concept || events.length === 0) {
    return { events, wasTranslated: false };
  }
  const isMonophonicProfile =
    profile === "melodic" || profile === "bass" || profile === "voice";
  if (!isMonophonicProfile) {
    return { events, wasTranslated: false };
  }

  const hasChords = events.some((ev) => ev.midis.length > 1);
  const harmonic = isHarmonicConcept(concept);
  if (!hasChords && !harmonic) {
    return { events, wasTranslated: false };
  }

  // Comfortable register bounds per monophonic profile (concert MIDI)
  const [minMidi, maxMidi] =
    profile === "bass"
      ? [40, 58] // E2..Bb3 (Clave de Fa cómodo)
      : profile === "voice"
      ? [57, 74] // A3..D5 (tesitura vocal cómoda)
      : [58, 81]; // Bb3..A5 (vientos maderas/metales)

  const clampOctave = (m: number): number => {
    let v = m;
    while (v < minMidi) v += 12;
    while (v > maxMidi) v -= 12;
    return v;
  };

  const out: AdaptiveScoreEvent[] = [];

  if (hasChords) {
    // Unfold each simultaneous voicing into ascending arpeggio + guide-tone highlight
    for (const ev of events) {
      const sorted = [...ev.midis].sort((a, b) => a - b);
      const degLabels = ["1", "3ª", "5ª", "7ª", "9ª", "11ª", "13ª"];
      sorted.forEach((m, idx) => {
        out.push({
          midis: [clampOctave(m)],
          duration: "8",
          label: idx === 0 ? ev.label ?? degLabels[0] : degLabels[idx] ?? undefined,
        });
      });
    }
  } else {
    // Already single-note harmonic line: clamp into instrument range & label guide-tone contour
    for (let i = 0; i < events.length; i++) {
      const ev = events[i];
      out.push({
        ...ev,
        midis: [clampOctave(ev.midis[0] ?? 60)],
        label: ev.label ?? (i === 1 ? "3ª" : i === 3 ? "7ª" : undefined),
      });
    }
  }

  const badgeLabel =
    profile === "bass"
      ? "Traducción Bajo (Clave de Fa): Arpegio desde fundamental + tonos guía (3ª–7ª)"
      : profile === "voice"
      ? "Traducción Voz: Arpegio vocal desplegado + tonos guía (3ª–7ª) en tesitura cómoda"
      : "Traducción Vientos (monofónico): Arpegio desplegado + línea de tonos guía (3ª–7ª)";

  return {
    events: out.slice(0, 16),
    wasTranslated: true,
    badgeLabel,
  };
}


