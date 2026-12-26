// src/types/concepts.ts
// Core v2.0 domain types: Shared Concepts, SourceExercises, ConceptGraph, StudyPaths, and Book Coverage

import type { CanonicalKeyName } from "../lib/noteNames";

export type KeyName = CanonicalKeyName;

export type ConceptCategoryV2 =
  | "technique"
  | "jazz-language"
  | "voicing"
  | "harmony"
  | "reharm"
  | "rhythm"
  | "ear";

export const CONCEPT_CATEGORY_V2_META: Record<
  ConceptCategoryV2,
  { label: string; shortLabel: string; colorClass: string; hex: string }
> = {
  technique: {
    label: "Técnica e Instrumento",
    shortLabel: "Técnica",
    colorClass: "bg-slate-100 text-slate-800 border-slate-300",
    hex: "#475569",
  },
  "jazz-language": {
    label: "Lenguaje Jazz y Melodía",
    shortLabel: "Lenguaje Jazz",
    colorClass: "bg-blue-50 text-blue-800 border-blue-200",
    hex: "#1D4ED8",
  },
  voicing: {
    label: "Voicings y Disposición",
    shortLabel: "Voicings",
    colorClass: "bg-indigo-50 text-indigo-800 border-indigo-200",
    hex: "#4338CA",
  },
  harmony: {
    label: "Armonía Funcional y Modal",
    shortLabel: "Armonía",
    colorClass: "bg-emerald-50 text-emerald-800 border-emerald-200",
    hex: "#047857",
  },
  reharm: {
    label: "Rearmonización y Arreglo",
    shortLabel: "Rearmonización",
    colorClass: "bg-purple-50 text-purple-800 border-purple-200",
    hex: "#7E22CE",
  },
  rhythm: {
    label: "Ritmo, Clave y Métrica",
    shortLabel: "Ritmo",
    colorClass: "bg-amber-50 text-amber-800 border-amber-200",
    hex: "#B45309",
  },
  ear: {
    label: "Oído y Transcripción",
    shortLabel: "Oído",
    colorClass: "bg-rose-50 text-rose-800 border-rose-200",
    hex: "#BE123C",
  },
};

export type CurriculumLevel = "basico" | "intermedio" | "avanzado" | "generos";

export const CURRICULUM_LEVEL_META: Record<
  CurriculumLevel,
  {
    id: CurriculumLevel;
    order: number;
    label: string;
    shortLabel: string;
    rangeLabel: string;
    badgeClass: string;
    accentHex: string;
  }
> = {
  basico: {
    id: "basico",
    order: 1,
    label: "1. Básico",
    shortLabel: "Básico",
    rangeLabel: "Pasos 1–45",
    badgeClass: "bg-emerald-50 text-emerald-800 border-emerald-200",
    accentHex: "#059669",
  },
  intermedio: {
    id: "intermedio",
    order: 2,
    label: "2. Intermedio",
    shortLabel: "Intermedio",
    rangeLabel: "Pasos 46–105",
    badgeClass: "bg-blue-50 text-blue-800 border-blue-200",
    accentHex: "#2563EB",
  },
  avanzado: {
    id: "avanzado",
    order: 3,
    label: "3. Avanzado",
    shortLabel: "Avanzado",
    rangeLabel: "Pasos 106–150",
    badgeClass: "bg-purple-50 text-purple-800 border-purple-200",
    accentHex: "#7C3AED",
  },
  generos: {
    id: "generos",
    order: 4,
    label: "4. Géneros y Repertorio",
    shortLabel: "Géneros",
    rangeLabel: "Pasos 151–177",
    badgeClass: "bg-amber-50 text-amber-800 border-amber-200",
    accentHex: "#D97706",
  },
};

export type CurriculumAreaId =
  | "melodia"
  | "armonia"
  | "tecnica"
  | "ritmo"
  | "orquestacion"
  | "acustica"
  | "lutheria"
  | "produccion"
  | "oido"
  | "repertorio";

export interface CurriculumAreaDef {
  id: CurriculumAreaId;
  number: number;
  title: string;
  shortTitle: string;
  description: string;
  colorClass: string;
  subcategories: string[];
}

/** Exact 10 Areas x 48 Subcategories Master Curriculum Architecture */
export const CURRICULUM_AREAS: CurriculumAreaDef[] = [
  {
    id: "melodia",
    number: 1,
    title: "Melodía, Escalas e Improvisación",
    shortTitle: "Melodía e Impro",
    description:
      "Escalas modales, simétricas, pentatónicas, pares de tríadas, intervalos quebrados, patrones digitales, bebop, Barry Harris y energía melódica.",
    colorClass: "bg-blue-50 text-blue-800 border-blue-200",
    subcategories: [
      "1. Escalas Modales, Menor Melódica/Armónica y Tetracordios",
      "2. Escalas Simétricas, Messiaen (Modos 1–7) y Slonimsky",
      "3. Pentatónicas, Sustituciones y Saltos Angulares",
      "4. Hexatónicas y Pares de Tríadas (Triad Pairs)",
      "5. Intervalos Quebrados y Designs Siglo XXI (Diorio)",
      "6. Patrones Digitales, Agrupaciones y 24 Permutaciones",
      "7. Outlines Melódicos, Notas Meta y Forward Motion",
      "8. Escalas Bebop, Encierros (Enclosures) y Barry Harris",
      "9. Energía Melódica (Colli/UNLP), Adornos Clásicos y Motivos",
    ],
  },
  {
    id: "armonia",
    number: 2,
    title: "Armonía y Disposiciones de Acordes",
    shortTitle: "Armonía y Voicings",
    description:
      "Tríadas cerradas/abiertas, shells, Drops 2/3/2&4, Rootless A/B, cuartales, block chords, UST, spread, ciclos de Goodrick y rearmonización.",
    colorClass: "bg-indigo-50 text-indigo-800 border-indigo-200",
    subcategories: [
      "1. Tríadas Cerradas, Inversiones y Tríadas en Área",
      "2. Tríadas Abiertas (Spread Triads) y Tríadas sobre Bajo",
      "3. Shell Voicings y Tonos Guía (3ª–7ª / 1–7–3)",
      "4. Drop 2 (y variaciones / tweaks)",
      "5. Drop 3 y Drop 2&4",
      "6. Rootless Voicings (Posiciones A y B + Tensiones)",
      "7. Acordes Cuartales, So What y Planing",
      "8. Block Chords, Estilo Shearing y Monk Moves",
      "9. Estructuras Superiores (UST), Policordios e Híbridos",
      "10. Spread Voicings (5+ voces) y Soli a 4 Voces",
      "11. Conducción de Voces, Ciclos de Goodrick y Voces Internas",
      "12. Rearmonización, Matrix Key, Estructuras Constantes y Nota Pivote (Arriazu/Felts)",
    ],
  },
  {
    id: "tecnica",
    number: 3,
    title: "Técnica Instrumental Específica",
    shortTitle: "Técnica Instrumental",
    description:
      "6 perfiles instrumentales completos: Piano, Guitarra 6/7, Bajo 4/5 y Contrabajo, Vientos, Batería/Percusión/Congas y Voz.",
    colorClass: "bg-slate-100 text-slate-800 border-slate-300",
    subcategories: [
      "1. Piano y Teclados (Digitación Biomecánica, Pulgar e Independencia)",
      "2. Guitarra 6/7 Cuerdas y Drop D (Posiciones Leavitt, Púa/Sweep y Dobles Notas)",
      "3. Bajo Eléctrico 4/5 Cuerdas y Contrabajo (Sistema 1-2-4, Slap y Tapping)",
      "4. Vientos: Maderas y Metales (Embocadura, Lengua Doble/Triple y Respiración)",
      "5. Batería, Baqueta, Percusiones y Congas (Stickings, Tumbao, Slap y Bombo Legüero)",
      "6. Voz (Tesitura, Passaggio Ligado, Afinación y Fraseo Vocal)",
    ],
  },
  {
    id: "ritmo",
    number: 4,
    title: "Ritmo y Percusión",
    shortTitle: "Ritmo y Percusión",
    description:
      "Pulso interno, rudimentos, amalgamas, ritmo negativo, polimetrías, modulación métrica, Konnakkol, claves afro-cubanas, folklore y tango.",
    colorClass: "bg-amber-50 text-amber-800 border-amber-200",
    subcategories: [
      "1. Pulso Interno, Escala Rítmica y Subdivisión Elástica",
      "2. Rudimentos, Stickings Simétricos y Fraseo Lineal",
      "3. Amalgamas, Desplazamiento Métrico y Ritmo Negativo",
      "4. Polimetrías, Modulación Métrica e Independencia 4 Vías",
      "5. Konnakkol / Solkattu, Percusión Corporal y Ritmo con Señas",
      "6. Claves Afro-Cubanas, Folklore AR (Bombómetro), Tango (3-3-2), Brasil y Flamenco",
    ],
  },
  {
    id: "orquestacion",
    number: 5,
    title: "Orquestación y Arreglo",
    shortTitle: "Orquestación",
    description:
      "Idiomatismo de familias instrumentales, escritura a 2–3 vientos, soli a 4 voces, spread, límites graves y balance orquestal.",
    colorClass: "bg-purple-50 text-purple-800 border-purple-200",
    subcategories: [
      "1. Idiomatismo de Familias Instrumentales (Cuerdas, Maderas, Metales)",
      "2. Escritura a 2 y 3 Vientos, Cuartales, Clusters y Sección Rítmica",
      "3. Soli a 4 Voces (4-Way Close, Drop 2), Spread y Límites Graves",
      "4. Textura Funcional, Balance Orquestal, Piano-Cuerdas y Dirección",
    ],
  },
  {
    id: "acustica",
    number: 6,
    title: "Acústica Física",
    shortTitle: "Acústica Física",
    description:
      "Serie armónica natural, consonancias, volumen vs. intensidad, física de tubos en vientos y sistemas de afinación.",
    colorClass: "bg-cyan-50 text-cyan-800 border-cyan-200",
    subcategories: [
      "1. Serie Armónica Natural, Consonancias y Volumen vs. Intensidad",
      "2. Física de Tubos en Vientos, Registros y Afinación Justa vs. Temperada",
    ],
  },
  {
    id: "lutheria",
    number: 7,
    title: "Luthería",
    shortTitle: "Luthería",
    description:
      "Anatomía y maderas de cuerdas, lengüetas y mecánica de pistones en vientos, calibración y mantenimiento preventivo.",
    colorClass: "bg-orange-50 text-orange-800 border-orange-200",
    subcategories: [
      "1. Anatomía y Maderas de Cuerdas Frotadas y Pulsadas (Puente, Alma, Arco)",
      "2. Vientos, Lengüetas Simples/Dobles y Mecánica de Pistones/Válvulas",
      "3. Calibración, Ajuste Técnico y Mantenimiento Preventivo",
    ],
  },
  {
    id: "produccion",
    number: 8,
    title: "Producción y Mezcla de Audio",
    shortTitle: "Producción y Mezcla",
    description:
      "Grabación crítica, monitoreo, mezcla por planos funcionales, stems, ecualización y exportación MIDI / MusicXML.",
    colorClass: "bg-teal-50 text-teal-800 border-teal-200",
    subcategories: [
      "1. Grabación Crítica y Monitoreo de Estudio",
      "2. Mezcla por Planos Funcionales, Stems y Ecualización",
      "3. Producción Digital y Exportación MIDI / MusicXML",
    ],
  },
  {
    id: "oido",
    number: 9,
    title: "Oído",
    shortTitle: "Oído",
    description:
      "Reconocimiento interválico, armónico y funcional, dictado rítmico-melódico y transcripción de oído.",
    colorClass: "bg-rose-50 text-rose-800 border-rose-200",
    subcategories: [
      "1. Reconocimiento Interválico, Armónico y Funcional",
      "2. Dictado Rítmico-Melódico y Percepción Temporal",
      "3. Transcripción de Oído y Análisis Auditivo",
    ],
  },
  {
    id: "repertorio",
    number: 10,
    title: "Cancionero y Repertorio Real",
    shortTitle: "Cancionero Real",
    description:
      "Estándares de Jazz (II–V–I, Blues, Rhythm Changes, Modales, Coltrane) y repertorio popular (Tango, Folklore AR, Brasil) con Modo Atril.",
    colorClass: "bg-emerald-50 text-emerald-800 border-emerald-200",
    subcategories: [
      "1. Estándares de Jazz (II–V–I, Blues, Rhythm Changes, Modales, Coltrane)",
      "2. Repertorio Popular (Tango, Folklore AR, Brasil) y Modo Atril en Vivo",
    ],
  },
];

export interface Note {
  pitch: string; // e.g. "C4", "Eb4", "F#4", "G4"
  duration: string; // "w" | "h" | "q" | "8" | "16"
  fingering?: number;
}

export interface SourceExercise {
  id: string; // e.g. "enclosure-barry-harris-47"
  sourceId: string; // e.g. "barry-harris-workshop"
  authorName?: string; // Display author (e.g. "Barry Harris")
  pageRef?: string; // e.g. "cap. 3, p. 47"
  sourceTitle?: string; // e.g. "Enclosure (4-note)"
  notes: Note[];
  defaultTempo?: number;
  key?: KeyName;
  difficulty?: 1 | 2 | 3 | 4 | 5;
  notesText?: string;
  instrumentHints?: {
    piano?: string;
    guitar?: string;
    bass?: string;
    sax?: string;
    percussion?: string;
    voice?: string;
  };
  isFeatured: boolean; // Editorial: exactly 1 per ConceptNode
  isPersonalFavorite?: boolean; // Independent personal favorite toggle
  isPlaceholder?: boolean; // true if auto-generated placeholder awaiting real source
}

export interface ConceptNode {
  id: string;
  title: string;
  description: string;
  category: ConceptCategoryV2;
  /** Exact 10-Area Master Curriculum assignment */
  area?: string;
  areaId?: CurriculumAreaId;
  /** Exact 48-Subcategory Master Curriculum assignment */
  subcategory?: string;
  /** Curriculum stage: 1. basico [1-45], 2. intermedio [46-105], 3. avanzado [106-150], 4. generos [151-177] */
  level?: CurriculumLevel;
  /** Global ordered step 1..177 */
  levelOrder?: number;
  aliases: string[];
  tags: string[];
  sourceExercises: SourceExercise[];
  totalSources: number;
  primarySourceId: string;
  sectionIds?: string[]; // Backwards compatibility with SectionReader
  needsReview?: boolean;
  createdAt: string;
  updatedAt: string;
}

export type ConceptRelationType =
  | "prerequisite"
  | "leads-to"
  | "variant-of"
  | "opposite"
  | "applied-in";

export const RELATION_TYPE_META: Record<
  ConceptRelationType,
  { label: string; badgeClass: string; stroke: string }
> = {
  prerequisite: {
    label: "Pre-requisito",
    badgeClass: "bg-amber-50 text-amber-800 border-amber-200",
    stroke: "#D97706",
  },
  "leads-to": {
    label: "Continúa hacia",
    badgeClass: "bg-emerald-50 text-emerald-800 border-emerald-200",
    stroke: "#059669",
  },
  "variant-of": {
    label: "Variante de",
    badgeClass: "bg-blue-50 text-blue-800 border-blue-200",
    stroke: "#2563EB",
  },
  opposite: {
    label: "Opuesto / Contraste",
    badgeClass: "bg-rose-50 text-rose-800 border-rose-200",
    stroke: "#E11D48",
  },
  "applied-in": {
    label: "Aplicado en",
    badgeClass: "bg-purple-50 text-purple-800 border-purple-200",
    stroke: "#7C3AED",
  },
};

export interface ConceptRelation {
  id: string;
  fromConceptId: string;
  toConceptId: string;
  relationType: ConceptRelationType;
  strength: 1 | 2 | 3; // 1=débil, 2=medio, 3=fuerte
  rationale?: string;
}

export interface ConceptGraph {
  nodes: ConceptNode[];
  edges: ConceptRelation[];
}

export interface StudyPathStep {
  id: string;
  conceptId: string;
  chosenSourceId: string; // SourceExercise.id or sourceId
  chosenKey: KeyName;
  chosenContext?: string;
  chosenRhythm?: string;
  startedAt: string;
  completedAt?: string;
  completed: boolean;
  notes?: string;
}

export interface StudyPath {
  id: string;
  title: string; // e.g. "Camino bebop 2026"
  steps: StudyPathStep[];
  currentStepId: string | null;
  branchesTaken: string[]; // ids of steps that bifurcated
  createdAt: string;
  updatedAt: string;
}

export type SourceStatusKind = "linked" | "theoretical-only" | "pending" | "orphan";

export interface SourceCatalogStatus {
  sourceId: string;
  title: string;
  author: string;
  status: SourceStatusKind;
  linkedConcepts: number;
  linkedConceptIds?: string[];
  pendingReason?: string;
}

export interface MergeCandidate {
  concept: ConceptNode;
  score: number; // 0..1
  reasons: string[];
  matchedBy: "alias" | "levenshtein" | "tags-category" | "combined";
}

export interface MergeAuditEntry {
  id: string;
  timestamp: string;
  action: "linked" | "created" | "ignored";
  incomingTitle: string;
  targetConceptId?: string;
  targetConceptTitle?: string;
  addedSourceTitle?: string;
  addedAlias?: string;
  decidedBy: string;
}
