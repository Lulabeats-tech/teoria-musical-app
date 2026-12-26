// src/data/arriazuHarmonyCatalog.ts
// Catálogo estructurado y reproducible de las DOS obras de Matías Arriazu:
//   Obra 1 ("armonia-1"): Libro "Matías Arriazu — Armonía I" (Capítulos 1 a 5)
//   Obra 2 ("curso-rearmonizacion-2026"): "Curso de Rearmonización 2026" (Clases 1 a 4)

import type { AdaptiveScoreEvent } from "../components/AdaptiveInstrumentScore";
import { NOTE_NAMES } from "../lib/audio";

export type ArriazuWorkId = "armonia-1" | "curso-rearmonizacion-2026";

export interface ArriazuChordStep {
  /** Semitone offset of chord root relative to active concert root (0..11) */
  rootOffset: number;
  /** Suffix appended to transposed root name (e.g. "maj7#5", "m7(add11)", "7sus4(9)") */
  suffix: string;
  /** Optional slash bass offset relative to active concert root */
  bassOffset?: number;
  /** Intervals in semitones relative to concert root (for exact voicing / piano / guitar TAB) */
  intervals: number[];
  /** VexFlow duration token */
  duration: "w" | "h" | "q" | "8";
  /** Functional label or pedagogical tag */
  tag?: string;
  /** Optional explicit Roman degree / note */
  degree?: string;
}

export interface ArriazuExercise {
  id: string;
  book: ArriazuWorkId;
  unitNumber: number; // 1..5 for Armonía I, 1..4 for Curso 2026
  unitTitle: string;
  title: string;
  subtitle: string;
  referenceWork?: string;
  timeSignature: "4/4" | "6/8" | "7/8" | "3/4";
  bpmDefault: number;
  explanation: string;
  keyTakeaways: string[];
  /** Interactive widget specialization if applicable */
  interactiveKind?:
    | "density_modes"
    | "pivot_12_chords"
    | "constant_structures"
    | "false_relation_and_modal_table"
    | "melodic_minor_v7_subs"
    | "standard";
  /** Default chord/arpeggio sequence relative to rootPc */
  steps: ArriazuChordStep[];
  /** If true, render as broken arpeggio single notes instead of block chords */
  arpeggiate?: boolean;
}

export interface ArriazuWorkMeta {
  id: ArriazuWorkId;
  shortLabel: string;
  title: string;
  subtitle: string;
  unitKind: "Capítulo" | "Clase";
  unitCount: number;
  description: string;
}

export const ARRIAZU_WORKS: Record<ArriazuWorkId, ArriazuWorkMeta> = {
  "armonia-1": {
    id: "armonia-1",
    shortLabel: "Obra 1 · Libro Armonía I (Caps. 1–5)",
    title: "Matías Arriazu — Libro: Armonía I",
    subtitle: "5 Capítulos sistemáticos: densidad armónica, fundamentales, estructuras constantes, menor melódica/armónica e intercambio modal",
    unitKind: "Capítulo",
    unitCount: 5,
    description:
      "Tratado progresivo de armonía contemporánea y guitarra/piano moderno con arpegios extendidos de 3 a 7 voces, búsqueda estadística de fundamentales, parallel harmony, menor melódica por cuartas, pares de tríadas, Lidio #2 e intercambio modal sistemático.",
  },
  "curso-rearmonizacion-2026": {
    id: "curso-rearmonizacion-2026",
    shortLabel: "Obra 2 · Curso Rearmonización 2026 (Clases 1–4)",
    title: "Matías Arriazu — Curso de Rearmonización 2026",
    subtitle: "4 Clases aplicadas a repertorio real: La Pomeña, My Foolish Heart, All The Things You Are, Indian Summer, Plateado y Zamba de mi Esperanza",
    unitKind: "Clase",
    unitCount: 4,
    description:
      "Aplicación práctica sobre temas del folklore argentino y estándares de jazz: sustitutos de V7 desde la menor melódica (6 grados excluyendo el VI), III Lidio Aumentado, Db7sus4(9), I menor melódico como dominante, estructuras constantes y rearmonización modal.",
  },
};

// ============================================================================
// CAP. 1 INTERACTIVE DATA: DENSIDAD ARMÓNICA (3 a 7 VOCES) & MODOS PARALELOS
// ============================================================================

export type DensityVoiceCount = 3 | 4 | 5 | 6 | 7;
export type ArriazuDisposition = "disp1_13" | "disp2_9";

export interface DensityLevelDef {
  voices: DensityVoiceCount;
  formula: string;
  label: string;
  description: string;
}

export const ARRIAZU_DENSITY_LEVELS: DensityLevelDef[] = [
  {
    voices: 3,
    formula: "F – 5 – 3",
    label: "3 voces (Tríada abierta)",
    description: "Estructura base en disposición abierta (fundamental, quinta y décima/tercera) para claridad acústica en guitarra y piano.",
  },
  {
    voices: 4,
    formula: "F – 5 – 3 – 9",
    label: "4 voces (add9)",
    description: "Incorpora la 9ª sin séptima para lograr apertura moderna y sonoridad cristalina.",
  },
  {
    voices: 5,
    formula: "F – 5 – 3 – 9 – 7",
    label: "5 voces (Maj9 / m9 / 9)",
    description: "Tétrada completa con 9ª en disposición amplia: equilibrio ideal de conducción armónica.",
  },
  {
    voices: 6,
    formula: "F – 5 – 3 – 9 – 7 – 11",
    label: "6 voces (+11 / #11)",
    description: "Suma la oncena característica del modo (11 justa o #11 lidia) expandiendo la densidad orquestal.",
  },
  {
    voices: 7,
    formula: "F – 5 – 3 – 9 – 7 – 11 – 13",
    label: "7 voces (Acorde modal completo)",
    description: "Las 7 notas del modo apiladas en registro abierto como arpegio extendido ejecutable en guitarra 6/7 cuerdas y piano.",
  },
];

export interface ParallelModeDef {
  id: string;
  name: string;
  symbol: string;
  /** Full 7-voice stack in F-5-3-9-7-11-13 order (semitones from root) */
  stack7: [number, number, number, number, number, number, number];
  /** Disposición 1 (con 13ª) — 6 eighth notes for 6/8 */
  disp1Pattern: number[];
  /** Disposición 2 (con 9ª) — 6 eighth notes for 6/8 */
  disp2Pattern: number[];
  characteristicNote: string;
}

export const ARRIAZU_PARALLEL_MODES: ParallelModeDef[] = [
  {
    id: "dorico",
    name: "Dórico",
    symbol: "m13",
    stack7: [0, 7, 15, 14, 10, 17, 21],
    disp1Pattern: [0, 7, 10, 15, 21, 17],
    disp2Pattern: [0, 7, 14, 15, 17, 10],
    characteristicNote: "6ª mayor (13ª natural) sobre acorde menor",
  },
  {
    id: "frigio",
    name: "Frigio",
    symbol: "m7(♭9, ♭13)",
    stack7: [0, 7, 15, 13, 10, 17, 20],
    disp1Pattern: [0, 7, 10, 15, 20, 17],
    disp2Pattern: [0, 7, 13, 15, 17, 10],
    characteristicNote: "♭2 (♭9) tensa y color oscuro español/folklórico",
  },
  {
    id: "lidio",
    name: "Lidio",
    symbol: "Maj13(#11)",
    stack7: [0, 7, 16, 14, 11, 18, 21],
    disp1Pattern: [0, 7, 11, 16, 21, 18],
    disp2Pattern: [0, 7, 14, 16, 18, 11],
    characteristicNote: "#4 (#11) brillante y suspendida",
  },
  {
    id: "mixolidio",
    name: "Mixolidio",
    symbol: "13",
    stack7: [0, 7, 16, 14, 10, 17, 21],
    disp1Pattern: [0, 7, 10, 16, 21, 17],
    disp2Pattern: [0, 7, 14, 16, 17, 10],
    characteristicNote: "♭7 dominante con 9ª y 13ª natural",
  },
  {
    id: "eolico",
    name: "Eólico",
    symbol: "m11(♭13)",
    stack7: [0, 7, 15, 14, 10, 17, 20],
    disp1Pattern: [0, 7, 10, 15, 20, 17],
    disp2Pattern: [0, 7, 14, 15, 17, 10],
    characteristicNote: "♭6 (♭13) melancólica con 9ª mayor",
  },
  {
    id: "menor_melodica",
    name: "Menor Melódica",
    symbol: "m(Maj13)",
    stack7: [0, 7, 15, 14, 11, 17, 21],
    disp1Pattern: [0, 7, 11, 15, 21, 17],
    disp2Pattern: [0, 7, 14, 15, 17, 11],
    characteristicNote: "♭3 + 7ª mayor + 13ª natural (color jazz contemporáneo)",
  },
];

export function formatRootName(pc: number): string {
  return NOTE_NAMES[((pc % 12) + 12) % 12];
}

export function formatArriazuChordLabel(step: ArriazuChordStep, concertRootPc: number): string {
  const rootName = formatRootName(concertRootPc + step.rootOffset);
  if (typeof step.bassOffset === "number") {
    const bassName = formatRootName(concertRootPc + step.bassOffset);
    return `${rootName}${step.suffix}/${bassName}`;
  }
  return `${rootName}${step.suffix}`;
}

export function buildDensityScoreEvents(
  concertRootPc: number,
  modeId: string,
  density: DensityVoiceCount,
  disposition: ArriazuDisposition,
  asArpeggio68: boolean
): AdaptiveScoreEvent[] {
  const mode = ARRIAZU_PARALLEL_MODES.find((m) => m.id === modeId) ?? ARRIAZU_PARALLEL_MODES[0];
  const base = 48 + concertRootPc; // C3..B3 comfortable guitar/piano range
  const rawStack = mode.stack7.slice(0, density);
  const sortedChord = [...rawStack].sort((a, b) => a - b).map((s) => base + s);

  if (asArpeggio68) {
    const pat = disposition === "disp1_13" ? mode.disp1Pattern : mode.disp2Pattern;
    // Two complete 6/8 bars = 12 eighth notes (ascending + descending contour)
    const notes12 = [
      ...pat,
      ...pat.slice().reverse(),
    ];
    return notes12.map((semi, idx) => {
      const m = base + semi;
      return {
        midis: [m],
        duration: "8",
        label: idx === 0 ? `${formatRootName(concertRootPc)}${mode.symbol}` : NOTE_NAMES[((m % 12) + 12) % 12],
      };
    });
  }

  // Block voicing + ascending arpeggio breakdown across 2 bars of 4/4
  const events: AdaptiveScoreEvent[] = [
    {
      midis: sortedChord,
      duration: "h",
      label: `${formatRootName(concertRootPc)}${mode.symbol} (${density}v)`,
    },
    {
      midis: sortedChord,
      duration: "h",
      label: ARRIAZU_DENSITY_LEVELS.find((d) => d.voices === density)?.formula ?? "",
    },
  ];
  const arpNotes = rawStack.slice(0, Math.min(8, rawStack.length));
  for (let i = 0; i < 8; i++) {
    const semi = arpNotes[i % arpNotes.length];
    const m = base + semi;
    events.push({
      midis: [m],
      duration: "8",
      label: NOTE_NAMES[((m % 12) + 12) % 12],
    });
  }
  return events;
}

// ============================================================================
// CAP. 2 & CLASE 2: "UNA NOTA, MÚLTIPLES POSIBILIDADES" (12 ACORDES CROMÁTICOS)
// ============================================================================

export interface PivotChordPossibility {
  chromaticIndex: number; // 0..11
  rootPc: number;
  chordSymbol: string;
  pivotRole: string;
  colorTag: string;
  midis: number[];
}

const PIVOT_TEMPLATES: Array<{
  /** semitones BELOW the pivot note for the chord root (0..11) */
  intervalFromRootToPivot: number;
  suffix: string;
  role: string;
  colorTag: string;
  /** chord intervals relative to chord root (excluding top pivot which is guaranteed on top) */
  supportIntervals: number[];
}> = [
  { intervalFromRootToPivot: 0, suffix: "maj9", role: "Fundamental (1)", colorTag: "Tónica estable", supportIntervals: [0, 4, 7, 11] },
  { intervalFromRootToPivot: 11, suffix: "maj7(#11)", role: "7ª Mayor (7)", colorTag: "Lidio luminoso", supportIntervals: [0, 4, 6, 11] },
  { intervalFromRootToPivot: 10, suffix: "m11", role: "7ª Menor (♭7)", colorTag: "Dórico abierto", supportIntervals: [0, 3, 5, 10] },
  { intervalFromRootToPivot: 9, suffix: "13", role: "13ª Mayor (13)", colorTag: "Dominante cálido", supportIntervals: [0, 4, 10, 14] },
  { intervalFromRootToPivot: 8, suffix: "7(♭13)", role: "♭13 / #5", colorTag: "Dominante alterado", supportIntervals: [0, 4, 10, 13] },
  { intervalFromRootToPivot: 7, suffix: "maj9", role: "5ª Justa (5)", colorTag: "Consonancia plena", supportIntervals: [0, 4, 11, 14] },
  { intervalFromRootToPivot: 6, suffix: "maj7(#11)", role: "#11 (Lidio)", colorTag: "Tensión flotante", supportIntervals: [0, 4, 7, 11] },
  { intervalFromRootToPivot: 5, suffix: "m11", role: "11ª Justa (11)", colorTag: "Modal contemporáneo", supportIntervals: [0, 3, 7, 10] },
  { intervalFromRootToPivot: 4, suffix: "maj7", role: "3ª Mayor (3)", colorTag: "Núcleo mayor", supportIntervals: [0, 7, 11, 14] },
  { intervalFromRootToPivot: 3, suffix: "m9", role: "3ª Menor (♭3)", colorTag: "Núcleo menor", supportIntervals: [0, 7, 10, 14] },
  { intervalFromRootToPivot: 2, suffix: "7sus4(9)", role: "9ª Mayor (9)", colorTag: "Sus4 aéreo", supportIntervals: [0, 5, 7, 10] },
  { intervalFromRootToPivot: 1, suffix: "7(♭9)", role: "♭9 (Disminuido sup.)", colorTag: "Tensión dramática", supportIntervals: [0, 4, 7, 10] },
];

export function buildPivotNote12Chords(pivotPc: number): PivotChordPossibility[] {
  const safePivotPc = ((pivotPc % 12) + 12) % 12;
  const topMidi = 72 + safePivotPc; // C5..B5 clearly audible on top

  return PIVOT_TEMPLATES.map((tpl, idx) => {
    const rootPc = (((safePivotPc - tpl.intervalFromRootToPivot) % 12) + 12) % 12;
    const bassMidi = 48 + rootPc; // C3..B3
    const inner = tpl.supportIntervals
      .map((semi) => {
        let m = bassMidi + semi;
        while (m >= topMidi) m -= 12;
        return m;
      })
      .filter((m) => m !== topMidi);
    const uniqueMidis = Array.from(new Set([...inner, topMidi])).sort((a, b) => a - b);

    return {
      chromaticIndex: idx,
      rootPc,
      chordSymbol: `${formatRootName(rootPc)}${tpl.suffix}`,
      pivotRole: tpl.role,
      colorTag: tpl.colorTag,
      midis: uniqueMidis,
    };
  });
}

// ============================================================================
// CAP. 5: INTERCAMBIO MODAL — FALSA RELACIÓN & TABLA I° A VII°
// ============================================================================

export interface ModalInterchangeDegreeRow {
  degree: string;
  rootOffset: number;
  chordSuffix: string;
  functionType: "T" | "SD" | "D";
  modalOrigin: string;
  recommendedScale: string;
  intervals: number[];
}

export const ARRIAZU_MODAL_INTERCHANGE_TABLE: ModalInterchangeDegreeRow[] = [
  {
    degree: "I°",
    rootOffset: 0,
    chordSuffix: "m7 / m(Maj7)",
    functionType: "T",
    modalOrigin: "Eólico / Dórico / Menor Melódica",
    recommendedScale: "Dórica o Menor Melódica",
    intervals: [0, 3, 7, 10, 14],
  },
  {
    degree: "♭II°",
    rootOffset: 1,
    chordSuffix: "Maj7(#11)",
    functionType: "SD",
    modalOrigin: "Frigio (Napolitano)",
    recommendedScale: "Lidia",
    intervals: [1, 5, 8, 12, 19],
  },
  {
    degree: "II°",
    rootOffset: 2,
    chordSuffix: "m7♭5 / Maj7",
    functionType: "SD",
    modalOrigin: "Eólico (IIm7♭5) / Lidio (II7)",
    recommendedScale: "Locria #2 / Lidia Dominante",
    intervals: [2, 5, 8, 12, 16],
  },
  {
    degree: "♭III°",
    rootOffset: 3,
    chordSuffix: "Maj7",
    functionType: "T",
    modalOrigin: "Eólico / Dórico",
    recommendedScale: "Lidia o Jónica",
    intervals: [3, 7, 10, 14, 17],
  },
  {
    degree: "IV°",
    rootOffset: 5,
    chordSuffix: "m6 / m7 / 7(#11)",
    functionType: "SD",
    modalOrigin: "Eólico (IVm6) / Dórico (IV7)",
    recommendedScale: "Menor Melódica (IVm6) / Mixolidia (IV7)",
    intervals: [5, 8, 12, 14, 19],
  },
  {
    degree: "V°",
    rootOffset: 7,
    chordSuffix: "m7 / 7(♭9,♭13)",
    functionType: "D",
    modalOrigin: "Eólico / Mixolidio (Vm7) · Menor Armónica (V7♭9)",
    recommendedScale: "Dórica (Vm7) / Mixolidia ♭9♭13 (V7)",
    intervals: [7, 10, 14, 17, 21],
  },
  {
    degree: "♭VI°",
    rootOffset: 8,
    chordSuffix: "Maj7(#11)",
    functionType: "SD",
    modalOrigin: "Eólico / Frigio",
    recommendedScale: "Lidia",
    intervals: [8, 12, 15, 19, 22],
  },
  {
    degree: "♭VII°",
    rootOffset: 10,
    chordSuffix: "7(9,#11) / Maj7",
    functionType: "SD",
    modalOrigin: "Mixolidio / Eólico (Backdoor bVII7)",
    recommendedScale: "Lidia Dominante (bVII7) / Lidia (bVIIMaj7)",
    intervals: [10, 14, 17, 20, 24],
  },
  {
    degree: "VII°",
    rootOffset: 11,
    chordSuffix: "m7♭5 / dim7",
    functionType: "D",
    modalOrigin: "Menor Armónica / Menor Melódica",
    recommendedScale: "Locria #2 / Disminuida S–T",
    intervals: [11, 14, 17, 20, 23],
  },
];

export interface FalseRelationDemo {
  validLabel: string;
  validSummary: string;
  validSteps: ArriazuChordStep[];
  invalidLabel: string;
  invalidSummary: string;
  invalidSteps: ArriazuChordStep[];
}

export const ARRIAZU_FALSE_RELATION_DEMO: FalseRelationDemo = {
  validLabel: "Modo original → Intercambio ✓ (Fluye naturalmente)",
  validSummary:
    "Ir desde el acorde diatónico (IVMaj7 o IIm7 con 6ª mayor) hacia el intercambio modal (IVm6 con ♭6) crea un descenso cromático natural (6 → ♭6 → 5) sin choque de falsa relación.",
  validSteps: [
    { rootOffset: 0, suffix: "maj7", intervals: [0, 4, 7, 11], duration: "h", tag: "I (Original)", degree: "I" },
    { rootOffset: 5, suffix: "maj7", intervals: [5, 9, 12, 16], duration: "h", tag: "IV (Original · 6 nat.)", degree: "IV" },
    { rootOffset: 5, suffix: "m6", intervals: [5, 8, 12, 14], duration: "h", tag: "IVm6 (Intercambio ✓)", degree: "iv6" },
    { rootOffset: 0, suffix: "maj9", intervals: [0, 4, 7, 11, 14], duration: "h", tag: "I (Resolución suave)", degree: "I" },
  ],
  invalidLabel: "Intercambio → Original ✗ (Falsa relación cromática)",
  invalidSummary:
    "Volver inmediatamente desde el intercambio modal (IVm6 con ♭6) hacia el acorde original del mismo grado o función (IVMaj7 / IIm7 con 6ª natural) produce un choque brusco (♭6 → 6) conocido como falsa relación.",
  invalidSteps: [
    { rootOffset: 0, suffix: "maj7", intervals: [0, 4, 7, 11], duration: "h", tag: "I (Inicio)", degree: "I" },
    { rootOffset: 5, suffix: "m6", intervals: [5, 8, 12, 14], duration: "h", tag: "IVm6 (Intercambio)", degree: "iv6" },
    { rootOffset: 2, suffix: "m7", intervals: [2, 5, 9, 12], duration: "h", tag: "IIm7 (Choque ♭6→6 ✗)", degree: "IIm7" },
    { rootOffset: 7, suffix: "7", intervals: [7, 11, 14, 17], duration: "h", tag: "V7 (Tensión forzada)", degree: "V7" },
  ],
};

// ============================================================================
// OBRA 1 + OBRA 2: TODOS LOS EJERCICIOS REPRODUCIBLES (9 UNIDADES COMPLETAS)
// ============================================================================

export const ARRIAZU_EXERCISES: ArriazuExercise[] = [
  // --------------------------------------------------------------------------
  // OBRA 1 · LIBRO "MATÍAS ARRIAZU — ARMONÍA I" (CAPS. 1 A 5)
  // --------------------------------------------------------------------------
  {
    id: "arr1-cap1-densidad",
    book: "armonia-1",
    unitNumber: 1,
    unitTitle: "Cap. 1 · Extensiones, Densidad Armónica y Arpegios Extendidos",
    title: "Densidad Armónica (3 a 7 voces) y Modos Paralelos en 6/8",
    subtitle: "F–5–3 → F–5–3–9 → F–5–3–9–7 → F–5–3–9–7–11 → F–5–3–9–7–11–13 · Disp. 1 (13ª) y Disp. 2 (9ª)",
    timeSignature: "6/8",
    bpmDefault: 86,
    interactiveKind: "density_modes",
    explanation:
      "Arriazu construye los acordes modernos desde la apertura acústica F–5–3 (tríada abierta) sumando progresivamente 9ª, 7ª, 11ª y 13ª hasta llegar a 7 voces. Al desplegarlos en 6/8 con Disposición 1 (enfatizando la 13ª) y Disposición 2 (enfatizando la 9ª) sobre los 6 modos paralelos, el oído internaliza el color exacto de cada tensión.",
    keyTakeaways: [
      "Densidad progresiva de 3 a 7 voces manteniendo siempre la arquitectura abierta F–5–3 en la base.",
      "Disposición 1 (con 13ª) vs. Disposición 2 (con 9ª) en compás de 6/8 sobre Dórico, Frigio, Lidio, Mixolidio, Eólico y Menor Melódica.",
      "Adaptable automáticamente a guitarra (6/7 cuerdas) y piano en las 12 tonalidades.",
    ],
    steps: [
      { rootOffset: 0, suffix: "m13", intervals: [0, 7, 10, 15, 21, 17], duration: "8", tag: "Dórico Disp.1" },
    ],
  },
  {
    id: "arr1-cap1-caracol-78",
    book: "armonia-1",
    unitNumber: 1,
    unitTitle: "Cap. 1 · Extensiones, Densidad Armónica y Arpegios Extendidos",
    title: "Arpegios Extendidos sobre Estructuras Constantes en 7/8",
    subtitle: "Estudio rítmico-armónico en 7/8 (2+2+3) con arpegios de densidad extendida",
    referenceWork: "Ref. «Caracol» (Matías Arriazu)",
    timeSignature: "7/8",
    bpmDefault: 108,
    arpeggiate: true,
    explanation:
      "Aplicando las disposiciones extendidas del Capítulo 1 sobre compás aditivo de 7/8 (2+2+3, referencia «Caracol»), la misma forma interválica se traslada como estructura constante sobre distintos centros tonales generando movimiento continuo y color moderno.",
    keyTakeaways: [
      "Compás de 7/8 agrupado en 2+2+3 corcheas (7 corcheas por compás).",
      "Misma geometría interválica F–5–9–3–7–11–5 desplazada en paralelo (C → E♭ → A♭ → D♭).",
      "Excelente estudio de mano derecha e independencia de pulgar en guitarra y piano.",
    ],
    steps: [
      // Bar 1 (7 eighths on Cmaj9#11)
      { rootOffset: 0, suffix: "maj9(#11)", intervals: [0], duration: "8", tag: "Cmaj9#11" },
      { rootOffset: 0, suffix: "maj9(#11)", intervals: [7], duration: "8" },
      { rootOffset: 0, suffix: "maj9(#11)", intervals: [14], duration: "8" },
      { rootOffset: 0, suffix: "maj9(#11)", intervals: [16], duration: "8" },
      { rootOffset: 0, suffix: "maj9(#11)", intervals: [11], duration: "8" },
      { rootOffset: 0, suffix: "maj9(#11)", intervals: [18], duration: "8" },
      { rootOffset: 0, suffix: "maj9(#11)", intervals: [14], duration: "8" },
      // Bar 2 (7 eighths on Ebmaj9#11)
      { rootOffset: 3, suffix: "maj9(#11)", intervals: [3], duration: "8", tag: "E♭maj9#11" },
      { rootOffset: 3, suffix: "maj9(#11)", intervals: [10], duration: "8" },
      { rootOffset: 3, suffix: "maj9(#11)", intervals: [17], duration: "8" },
      { rootOffset: 3, suffix: "maj9(#11)", intervals: [19], duration: "8" },
      { rootOffset: 3, suffix: "maj9(#11)", intervals: [14], duration: "8" },
      { rootOffset: 3, suffix: "maj9(#11)", intervals: [21], duration: "8" },
      { rootOffset: 3, suffix: "maj9(#11)", intervals: [17], duration: "8" },
    ],
  },
  {
    id: "arr1-cap2-pivote-12",
    book: "armonia-1",
    unitNumber: 2,
    unitTitle: "Cap. 2 · Búsqueda Estadística de las Fundamentales (Rearmonización Parte 1)",
    title: "Una Nota, Múltiples Posibilidades (12 Acordes Cromáticos)",
    subtitle: "Fijá 1 nota melódica pivote (Do, Mi o cualquiera de las 12) y explorá sus 12 armonizaciones cromáticas",
    timeSignature: "4/4",
    bpmDefault: 76,
    interactiveKind: "pivot_12_chords",
    explanation:
      "El método de búsqueda estadística de las fundamentales parte de una única nota melódica fija y evalúa sistemáticamente las 12 fundamentales posibles de la escala cromática. Así, una sola nota puede sonar como fundamental, 3ª, 5ª, 7ª, 9ª, #11 o ♭13 abriendo doce universos armónicos inmediatos.",
    keyTakeaways: [
      "Elegí cualquier nota melódica pivote (ej. Do o Mi) y escuchá al instante sus 12 acordes cromáticos.",
      "Compará cómo cambia el color emocional de la misma nota según su función (tónica, tensión lidia o dominante alterado).",
      "Base directa para rearmonizar notas largas y cierres de frase.",
    ],
    steps: [
      { rootOffset: 0, suffix: "maj9", intervals: [0, 4, 7, 11, 14], duration: "h", tag: "1 (Fund.)" },
      { rootOffset: 1, suffix: "maj7(#11)", intervals: [1, 5, 7, 12], duration: "h", tag: "7M sobre ♭II" },
      { rootOffset: 9, suffix: "m9", intervals: [-3, 0, 7, 11], duration: "h", tag: "♭3 sobre VI" },
      { rootOffset: 6, suffix: "maj7(#11)", intervals: [-6, -2, 1, 5, 12], duration: "h", tag: "#11 sobre #IV" },
    ],
  },
  {
    id: "arr1-cap2-especies-rotas",
    book: "armonia-1",
    unitNumber: 2,
    unitTitle: "Cap. 2 · Búsqueda Estadística de las Fundamentales (Rearmonización Parte 1)",
    title: "Diferentes Especies sobre un Mismo Centro Tonal y Cadencias Rotas II–V",
    subtitle: "Mutación de especie sobre pedal tónico + resoluciones deceptivas de II–V",
    timeSignature: "4/4",
    bpmDefault: 84,
    explanation:
      "Manteniendo el mismo centro tonal se recorren todas sus especies (Maj7, Maj7#11, 7, 7sus4, m7, mMaj7, m7♭5, dim7) para descubrir vínculos directos; luego se aplican cadencias rotas de II–V desviando la resolución esperada hacia ♭VI, III, ♭II o un nuevo II–V encadenado.",
    keyTakeaways: [
      "Cambio de especie sobre una misma fundamental: recurso cinematográfico y folklórico de gran economía.",
      "Cadencia rota de II–V: en lugar de resolver al I, el V7 cae en ♭VIMaj7, IIIm7 o ♭IIMaj7(#11).",
      "Permite prolongar la tensión formal antes del reposo definitivo.",
    ],
    steps: [
      { rootOffset: 2, suffix: "m9", intervals: [2, 5, 9, 12, 16], duration: "h", tag: "IIm9", degree: "II" },
      { rootOffset: 7, suffix: "13", intervals: [-5, -1, 4, 9], duration: "h", tag: "V13 (Prepara)", degree: "V" },
      { rootOffset: 8, suffix: "maj7(#11)", intervals: [-4, 0, 3, 7, 14], duration: "h", tag: "♭VIMaj7#11 (Rota)", degree: "♭VI" },
      { rootOffset: 1, suffix: "maj7(#11)", intervals: [1, 5, 8, 12, 19], duration: "h", tag: "♭IIMaj7#11 (Deceptiva)", degree: "♭II" },
    ],
  },
  {
    id: "arr1-cap3-constantes",
    book: "armonia-1",
    unitNumber: 3,
    unitTitle: "Cap. 3 · Estructuras Constantes (Parallel Harmony)",
    title: "Estructuras Constantes: Círculos, Relativas Menores y División Simétrica",
    subtitle: "Círculo de 4ªs · Círculo de 5ªs · Relativas Am7(add11) · Tritono (2), Tonos Enteros (6), 3ªm (4), 3ªM (3)",
    timeSignature: "4/4",
    bpmDefault: 92,
    interactiveKind: "constant_structures",
    explanation:
      "Las estructuras constantes (Parallel Harmony) trasladan exactamente la misma especie de acorde (por ejemplo Maj9#11 o m7(add11)) a lo largo de trayectorias geométricas: Círculo de Cuartas, Círculo de Quintas, relativas menores (Am7(add11)) y las 4 divisiones simétricas de la octava (Tritono, Tonos Enteros, Terceras Menores y Terceras Mayores).",
    keyTakeaways: [
      "Círculo de Cuartas (+5 st) y Círculo de Quintas (+7 st) con idéntica disposición de voces.",
      "Relativas menores con color modal abierto: Am7(add11) encadenado en paralelo.",
      "División simétrica exacta de la octava: 2 partes (tritono), 3 partes (3ªs mayores), 4 partes (3ªs menores) y 6 partes (tonos enteros).",
    ],
    steps: [
      { rootOffset: 9, suffix: "m7(add11)", intervals: [-3, 0, 4, 7, 14], duration: "h", tag: "Am7(add11)" },
      { rootOffset: 2, suffix: "m7(add11)", intervals: [2, 5, 9, 12, 19], duration: "h", tag: "Dm7(add11) · 4ª" },
      { rootOffset: 7, suffix: "m7(add11)", intervals: [-5, -2, 2, 5, 12], duration: "h", tag: "Gm7(add11) · 4ª" },
      { rootOffset: 0, suffix: "m7(add11)", intervals: [0, 3, 7, 10, 17], duration: "h", tag: "Cm7(add11) · 4ª" },
    ],
  },
  {
    id: "arr1-cap4-cuartas-triadas",
    book: "armonia-1",
    unitNumber: 4,
    unitTitle: "Cap. 4 · Rearmonización Parte 2",
    title: "Menor Melódica por Cuartas, Pares de Tríadas (E/D, D/C, E/B, D/A) y Locrio #2 a 5 Voces",
    subtitle: "Voicings cuartales · Pares de tríadas melódicos/armonizados · Acordes de 5 voces desde el 6º modo",
    timeSignature: "4/4",
    bpmDefault: 80,
    explanation:
      "El Capítulo 4 explora las sonoridades modernas derivadas de la escala menor melódica: armonización por cuartas justas/aumentadas, pares de tríadas mayores contiguas (en La menor melódica: D y E, armonizadas sobre el bajo descendente E/D, D/C, E/B, D/A), acordes a 5 voces construidos desde el 6º modo (Locrio #2) y tríadas en disposición abierta.",
    keyTakeaways: [
      "Pares de tríadas sobre bajo descendente: E/D → D/C → E/B → D/A (transportables a las 12 tonalidades).",
      "Armonización de la menor melódica por cuartas: sonoridad contemporánea sin fricción de terceras densas.",
      "Acordes a 5 voces desde el 6º modo (Locrio #2) y tríadas en disposición abierta (1–5–3).",
    ],
    steps: [
      { rootOffset: 4, suffix: "", bassOffset: 2, intervals: [-10, 4, 8, 11], duration: "h", tag: "E/D (Par tríadas)" },
      { rootOffset: 2, suffix: "", bassOffset: 0, intervals: [-12, 2, 6, 9], duration: "h", tag: "D/C (Par tríadas)" },
      { rootOffset: 4, suffix: "", bassOffset: 11, intervals: [-13, 4, 8, 11], duration: "h", tag: "E/B (Par tríadas)" },
      { rootOffset: 2, suffix: "", bassOffset: 9, intervals: [-15, 2, 6, 9], duration: "h", tag: "D/A (Resolución)" },
    ],
  },
  {
    id: "arr1-cap4-metheny-lidio2",
    book: "armonia-1",
    unitNumber: 4,
    unitTitle: "Cap. 4 · Rearmonización Parte 2",
    title: "Cadencia Eólica con Nota Pasiva (Pat Metheny) y Lidio #2 (6º Modo Menor Armónica)",
    subtitle: "Nota pasiva pivote · 4 funciones de Lidio #2: II°-, I°-, I° y Dominante",
    referenceWork: "Ref. estilo Pat Metheny · 6º modo Menor Armónica",
    timeSignature: "4/4",
    bpmDefault: 78,
    explanation:
      "Dos herramientas de enorme riqueza expresiva del Capítulo 4: (1) la cadencia eólica estilo Pat Metheny sosteniendo una nota pasiva común en la voz superior mientras el bajo avanza ♭VI → ♭VII → I, y (2) el 6º modo de la menor armónica (Lidio #2) desplegado en sus 4 funciones armónicas características: II°-, I°-, I° y Dominante.",
    keyTakeaways: [
      "Cadencia eólica con nota pasiva pivote (Pat Metheny): máxima cohesión melódica sobre movimiento armónico amplio.",
      "6º modo de la menor armónica (Lidio #2: 1–#2–3–#4–5–6–7) produce un color exótico y cinematográfico.",
      "4 funciones de Lidio #2: II°- (subdominante menor), I°- (tónica menor con #2/♭3), I° (tónica mayor lidia) y Dominante.",
    ],
    steps: [
      { rootOffset: 8, suffix: "maj7(#11)", intervals: [-4, 0, 7, 14, 19], duration: "h", tag: "♭VI (Nota pasiva · Metheny)", degree: "♭VI" },
      { rootOffset: 10, suffix: "add9", intervals: [-2, 2, 7, 14, 19], duration: "h", tag: "♭VII (Misma nota pasiva)", degree: "♭VII" },
      { rootOffset: 0, suffix: "maj9(#9/#11)", intervals: [0, 3, 4, 6, 11], duration: "h", tag: "Lidio #2 (I° / I°-)", degree: "I° Lidio#2" },
      { rootOffset: 7, suffix: "7(♭9,♭13)", intervals: [-5, -1, 5, 8, 13], duration: "h", tag: "Función Dominante (Arm.)", degree: "D" },
    ],
  },
  {
    id: "arr1-cap5-intercambio-modal",
    book: "armonia-1",
    unitNumber: 5,
    unitTitle: "Cap. 5 · Intercambio Modal Sistemático",
    title: "Intercambio Modal, Regla de Falsa Relación y Tabla Completa (I° a VII°)",
    subtitle: "Funciones T/SD/D · Cadencias plagales · Original → Intercambio ✓ vs. Intercambio → Original ✗",
    timeSignature: "4/4",
    bpmDefault: 80,
    interactiveKind: "false_relation_and_modal_table",
    explanation:
      "El Capítulo 5 organiza todo el intercambio modal en una matriz funcional clara (Tónica, Subdominante, Dominante), muestra la fuerza de las cadencias plagales (IVm6 → I, ♭VI → ♭VII → I), demuestra auditivamente la Regla de Falsa Relación (Original → Intercambio ✓ funciona; Intercambio → Original ✗ choca) y detalla todos los acordes utilizables por grado (I° a VII°) con su escala exacta.",
    keyTakeaways: [
      "Regla de Falsa Relación: ir de modo original a intercambio suaviza por descenso cromático; el regreso inmediato choca.",
      "Cadencias plagales de intercambio modal: IVm6 → I, ♭VIMaj7 → ♭VII7 → I y ♭IIMaj7 → I.",
      "Tabla interactiva de grados I° a VII° con función (T/SD/D), origen modal y escala recomendada.",
    ],
    steps: ARRIAZU_FALSE_RELATION_DEMO.validSteps,
  },

  // --------------------------------------------------------------------------
  // OBRA 2 · "MATÍAS ARRIAZU — CURSO DE REARMONIZACIÓN 2026" (CLASES 1 A 4)
  // --------------------------------------------------------------------------
  {
    id: "arr2-clase1-limites-tonalidad",
    book: "curso-rearmonizacion-2026",
    unitNumber: 1,
    unitTitle: "Clase 1 · Extendiendo los Límites de la Tonalidad",
    title: "6 Grados de la Menor Melódica como Sustitutos de V7, III Lidio Aumentado y Db7sus4(9)",
    subtitle: "Grados I, II, III, IV, V, VII (excluye VI) · Gmaj7#5 (La Pomeña) · Db7sus4(9) (My Foolish Heart / ATTYA)",
    referenceWork: "Ej. «La Pomeña» · «My Foolish Heart» · «All The Things You Are»",
    timeSignature: "4/4",
    bpmDefault: 82,
    interactiveKind: "melodic_minor_v7_subs",
    explanation:
      "En la Clase 1 del Curso 2026, Arriazu amplía el ritmo armónico y revela cómo 6 de los 7 grados de la menor melódica construida medio tono arriba del dominante (I, II, III, IV, V y VII — excluyendo el VI Locrio #2) funcionan como sustitutos directos del V7. Se aplican especialmente el III grado Lidio Aumentado (Gmaj7#5 según la melodía sea 3ªM o 9ª, ej. «La Pomeña») y el sustituto tritonal Db7sus4(9) (ej. «My Foolish Heart» y «All The Things You Are»).",
    keyTakeaways: [
      "Sobre V7 (ej. G7), usar los grados I, II, III, IV, V y VII de A♭ menor melódica (se excluye el VI grado Locrio #2).",
      "III grado Lidio Aumentado (ej. Gmaj7#5 sobre dominante): brillante cuando la melodía sostiene la 3ªM o la 9ª («La Pomeña»).",
      "Sustituto tritonal Db7sus4(9) en lugar de G7alt: resuelve suave hacia CMaj7 («My Foolish Heart» y «All The Things You Are»).",
    ],
    steps: [
      { rootOffset: 2, suffix: "m9", intervals: [2, 5, 9, 12, 16], duration: "h", tag: "IIm9 (Preparación)", degree: "II" },
      { rootOffset: 7, suffix: "maj7(#5)", intervals: [-5, -1, 3, 6, 9], duration: "h", tag: "III Lidio Aum. (La Pomeña)", degree: "III+" },
      { rootOffset: 1, suffix: "7sus4(9)", intervals: [1, 6, 8, 11, 15], duration: "h", tag: "♭II7sus4(9) (ATTYA / MFH)", degree: "subV7sus" },
      { rootOffset: 0, suffix: "maj9", intervals: [0, 4, 7, 11, 14], duration: "h", tag: "IMaj9 (Resolución)", degree: "I" },
    ],
  },
  {
    id: "arr2-clase2-fundamentales-dom",
    book: "curso-rearmonizacion-2026",
    unitNumber: 2,
    unitTitle: "Clase 2 · Búsqueda Estadística de las Fundamentales",
    title: "I Grado Menor Melódico como Dominante (Am6 → C#m/G#) y Cadencias Rotas II–V",
    subtitle: "Am6 como sustituto tritonal sin fundamental de D9 · Nota pivote cromática · Desvíos II–V",
    timeSignature: "4/4",
    bpmDefault: 84,
    interactiveKind: "pivot_12_chords",
    explanation:
      "La Clase 2 aplica la búsqueda estadística de fundamentales a cadencias reales: el I grado menor melódico (Am6) comparte las tensiones exactas del dominante a distancia de tritono sin fundamental (D9 / Ab7alt), generando el enlace emblemático Am6 → C#m/G# con movimiento cromático sutil, sumado a la nota pivote cromática y cadencias rotas de II–V.",
    keyTakeaways: [
      "Am6 contiene F#–C–E–A = notas guía y tensiones (3ª, ♭7ª, 9ª, 5ª) de D9 sin fundamental.",
      "Enlace característico Am6 → C#m/G# (o sobre cualquier tonalidad: VIm6 → #Im/bVI) con bajo cromático elegante.",
      "Combinación con la tabla de 12 acordes por nota pivote y cadencias rotas de II–V.",
    ],
    steps: [
      { rootOffset: 9, suffix: "m6", intervals: [-3, 0, 4, 6, 9], duration: "h", tag: "Am6 (Dom. sin fund. D9)", degree: "Im6 (mel.)" },
      { rootOffset: 1, suffix: "m", bassOffset: 8, intervals: [-4, 1, 4, 8], duration: "h", tag: "C#m/G# (Enlace cromático)", degree: "#Im/5" },
      { rootOffset: 2, suffix: "m9", intervals: [2, 5, 9, 12, 16], duration: "h", tag: "IIm9 (Cadencia rota)", degree: "II" },
      { rootOffset: 8, suffix: "maj7(#11)", intervals: [-4, 0, 3, 7, 14], duration: "h", tag: "♭VIMaj7#11 (Desvío)", degree: "♭VI" },
    ],
  },
  {
    id: "arr2-clase3-constantes-aplicadas",
    book: "curso-rearmonizacion-2026",
    unitNumber: 3,
    unitTitle: "Clase 3 · Estructuras Constantes Aplicadas",
    title: "Desplazamiento por Círculos y Divisiones Simétricas en Repertorio Real",
    subtitle: "Aplicación compositiva y de arreglo sobre «Indian Summer» y «Plateado»",
    referenceWork: "Ej. «Indian Summer» y «Plateado»",
    timeSignature: "4/4",
    bpmDefault: 96,
    interactiveKind: "constant_structures",
    explanation:
      "En la Clase 3, las estructuras constantes dejan de ser un ejercicio abstracto y se transforman en herramienta directa de arreglo: secciones puente, intros y rearmonizaciones sobre «Indian Summer» y «Plateado» mediante desplazamientos por terceras mayores/menores y círculos de cuartas preservando el color tímbrico de la estructura elegida.",
    keyTakeaways: [
      "Reemplaza cadenas funcionales previsibles por secuencias paralelas de Maj9(#11) o m7(add11).",
      "Aplicación sobre «Indian Summer» (encadenamiento por círculos) y «Plateado» (divisiones simétricas).",
      "Mantiene la melodía original intacta mientras el plano armónico respira en paralelo.",
    ],
    steps: [
      { rootOffset: 0, suffix: "maj9(#11)", intervals: [0, 7, 11, 14, 18], duration: "h", tag: "CMaj9#11 (Indian Summer)" },
      { rootOffset: 4, suffix: "maj9(#11)", intervals: [4, 11, 15, 18, 22], duration: "h", tag: "EMaj9#11 (+3ªM · Simétrico)" },
      { rootOffset: 8, suffix: "maj9(#11)", intervals: [-4, 3, 7, 10, 14], duration: "h", tag: "A♭Maj9#11 (+3ªM · Plateado)" },
      { rootOffset: 0, suffix: "maj9(#11)", intervals: [0, 7, 11, 14, 18], duration: "h", tag: "CMaj9#11 (Cierre ciclo)" },
    ],
  },
  {
    id: "arr2-clase4-zamba-cuartas",
    book: "curso-rearmonizacion-2026",
    unitNumber: 4,
    unitTitle: "Clase 4 · Menor Melódica por Cuartas y Pares de Tríadas",
    title: "Armonización por Cuartas e Intercambio Modal al IV Menor Melódico",
    subtitle: "Menor melódica por cuartas · Pares de tríadas · Aplicación sobre «Zamba de mi Esperanza»",
    referenceWork: "Ej. «Zamba de mi Esperanza» (Intercambio al IV menor melódico)",
    timeSignature: "6/8",
    bpmDefault: 76,
    explanation:
      "La Clase 4 cierra el curso aplicando la armonización por cuartas de la menor melódica y los pares de tríadas directamente al folklore argentino: en «Zamba de mi Esperanza», el paso subdominante se enriquece mediante intercambio modal hacia el IV menor melódico (IVm6 / IVmMaj7), desplegando voicings cuartales suaves sobre el balanceo de 6/8.",
    keyTakeaways: [
      "Armonización por cuartas de la menor melódica: conduce voces internas con transparencia guitarrística.",
      "Intercambio modal al IV menor melódico (Fm6 / FmMaj7 en Do mayor) sobre el punto climático de «Zamba de mi Esperanza».",
      "Fusión orgánica entre la raíz folklórica argentina (6/8) y el vocabulario armónico moderno.",
    ],
    steps: [
      { rootOffset: 0, suffix: "maj9", intervals: [0, 7, 11, 14, 16], duration: "h", tag: "I (Zamba · Inicio)", degree: "I" },
      { rootOffset: 5, suffix: "m(Maj9)", intervals: [-7, -4, 0, 4, 7], duration: "q", tag: "IVm mel. (Intercambio)", degree: "iv mel." },
      { rootOffset: 5, suffix: "m6/9", intervals: [-7, -2, 2, 7, 12], duration: "h", tag: "Cuartal IVm6/9 (Zamba)", degree: "iv6/9" },
      { rootOffset: 0, suffix: "6/9", intervals: [0, 4, 9, 14, 19], duration: "q", tag: "I6/9 (Reposo 6/8)", degree: "I" },
    ],
  },
];

// ============================================================================
// CAP. 3 & CLASE 3: GENERADOR DINÁMICO DE ESTRUCTURAS CONSTANTES
// ============================================================================

export type ConstantStructureTrajectoryId =
  | "cuartas"
  | "quintas"
  | "relativas_am11"
  | "sym_tritono"
  | "sym_tonos_enteros"
  | "sym_terceras_menores"
  | "sym_terceras_mayores";

export interface ConstantTrajectoryDef {
  id: ConstantStructureTrajectoryId;
  label: string;
  formula: string;
  offsets: number[];
  suffix: string;
  voicingIntervals: number[];
}

export const CONSTANT_TRAJECTORIES: ConstantTrajectoryDef[] = [
  {
    id: "cuartas",
    label: "Círculo de Cuartas",
    formula: "+5 st (I → IV → ♭VII → ♭III)",
    offsets: [0, 5, 10, 3],
    suffix: "maj9(#11)",
    voicingIntervals: [0, 7, 11, 14, 18],
  },
  {
    id: "quintas",
    label: "Círculo de Quintas",
    formula: "+7 st (I → V → II → VI)",
    offsets: [0, 7, 2, 9],
    suffix: "maj9",
    voicingIntervals: [0, 7, 11, 14, 16],
  },
  {
    id: "relativas_am11",
    label: "Relativas Menores Am7(add11)",
    formula: "Am7(add11) desplazado por relativas/cuartas",
    offsets: [9, 2, 7, 0],
    suffix: "m7(add11)",
    voicingIntervals: [0, 3, 5, 7, 10],
  },
  {
    id: "sym_tritono",
    label: "División Simétrica: Tritono (2 partes)",
    formula: "+6 st (Octava ÷ 2: I → ♯IV → I)",
    offsets: [0, 6, 0, 6],
    suffix: "maj7(#11)",
    voicingIntervals: [0, 4, 6, 11, 14],
  },
  {
    id: "sym_tonos_enteros",
    label: "División Simétrica: Tonos Enteros (6 partes)",
    formula: "+2 st (Octava ÷ 6: I → II → III → ♯IV → ♭VI → ♭VII)",
    offsets: [0, 2, 4, 6, 8, 10],
    suffix: "maj9(#11)",
    voicingIntervals: [0, 7, 11, 14, 18],
  },
  {
    id: "sym_terceras_menores",
    label: "División Simétrica: Terceras Menores (4 partes)",
    formula: "+3 st (Octava ÷ 4: I → ♭III → ♯IV → VI)",
    offsets: [0, 3, 6, 9],
    suffix: "m11",
    voicingIntervals: [0, 3, 5, 10, 14],
  },
  {
    id: "sym_terceras_mayores",
    label: "División Simétrica: Terceras Mayores (3 partes)",
    formula: "+4 st (Octava ÷ 3: I → III → ♭VI → I)",
    offsets: [0, 4, 8, 0],
    suffix: "maj9(#11)",
    voicingIntervals: [0, 4, 7, 11, 18],
  },
];

// ============================================================================
// CLASE 1: LOS 6 GRADOS DE LA MENOR MELÓDICA COMO SUSTITUTOS DE V7 (EXCLUYE VI)
// ============================================================================

export interface MelodicMinorV7SubDegree {
  degree: "I" | "II" | "III" | "IV" | "V" | "VI" | "VII";
  allowed: boolean;
  /** Offset relative to concert V7 (i.e. +1 = bII melodic minor root) */
  offsetFromDominant: number;
  chordSuffix: string;
  modeName: string;
  tensionsOverV7: string;
  exampleNote: string;
  voicingIntervals: number[];
}

export const MELODIC_MINOR_V7_SUBS: MelodicMinorV7SubDegree[] = [
  {
    degree: "I",
    allowed: true,
    offsetFromDominant: 1,
    chordSuffix: "m(Maj9)",
    modeName: "I · Menor Melódica (♭II sobre V7)",
    tensionsOverV7: "♭9, 3, #5/♭13, 1 sobre V7",
    exampleNote: "Sustituto directo de color alterado suave.",
    voicingIntervals: [0, 3, 7, 11, 14],
  },
  {
    degree: "II",
    allowed: true,
    offsetFromDominant: 3,
    chordSuffix: "m7(sus4)",
    modeName: "II · Dórico ♭2 (♭III sobre V7)",
    tensionsOverV7: "#9, ♭13, ♭7, ♭9 sobre V7",
    exampleNote: "Sonoridad suspendida frigia de alta tensión.",
    voicingIntervals: [0, 5, 7, 10, 13],
  },
  {
    degree: "III",
    allowed: true,
    offsetFromDominant: 4,
    chordSuffix: "maj7(#5)",
    modeName: "III · Lidio Aumentado (ej. La Pomeña)",
    tensionsOverV7: "3ªM o 9ª en melodía → color luminoso",
    exampleNote: "Gmaj7#5 sobre dominante cuando la melodía canta 3ªM o 9ª («La Pomeña»).",
    voicingIntervals: [0, 4, 8, 11, 14],
  },
  {
    degree: "IV",
    allowed: true,
    offsetFromDominant: 6,
    chordSuffix: "7(#11) / 7sus4(9)",
    modeName: "IV · Lidio Dominante (Sustituto Tritonal)",
    tensionsOverV7: "♭5/♯11, ♭7, ♭9, 3 (ej. Db7sus4(9))",
    exampleNote: "Clásico sustituto tritonal («My Foolish Heart» y «All The Things You Are»).",
    voicingIntervals: [0, 5, 7, 10, 14],
  },
  {
    degree: "V",
    allowed: true,
    offsetFromDominant: 8,
    chordSuffix: "7(♭13)",
    modeName: "V · Mixolidio ♭6 (♭VI sobre V7)",
    tensionsOverV7: "♭13, 1, ♯9, ♭5 sobre V7",
    exampleNote: "Puente expresivo con cadencia modal hacia la tónica.",
    voicingIntervals: [0, 4, 8, 10, 14],
  },
  {
    degree: "VI",
    allowed: false,
    offsetFromDominant: 10,
    chordSuffix: "m7♭5 (EXCLUIDO)",
    modeName: "VI · Locrio #2 (Excluido como sust. de V7)",
    tensionsOverV7: "Carece de resolución dominante estable",
    exampleNote: "Matías Arriazu excluye explícitamente el VI grado como sustituto funcional de V7.",
    voicingIntervals: [0, 3, 6, 10, 14],
  },
  {
    degree: "VII",
    allowed: true,
    offsetFromDominant: 0,
    chordSuffix: "7alt",
    modeName: "VII · Superlocrio / Alterado (V7alt)",
    tensionsOverV7: "1, 3, ♭7 + ♭9, #9, #11, ♭13",
    exampleNote: "Máxima tensión dominante antes de resolver al I.",
    voicingIntervals: [0, 4, 10, 13, 15],
  },
];

// ============================================================================
// HELPER: CONVERT ANY ARRIAZU EXERCISE INTO AdaptiveScoreEvent[] IN ANY KEY
// ============================================================================

export function buildArriazuScoreEvents(
  exercise: ArriazuExercise,
  concertRootPc: number
): AdaptiveScoreEvent[] {
  const base = 60 + concertRootPc; // C4..B4 center; AdaptiveInstrumentScore adapts automatically to guitar/piano/bass
  return exercise.steps.map((step) => {
    const midis = step.intervals
      .map((s) => base + s)
      .sort((a, b) => a - b);
    const label = step.tag ?? formatArriazuChordLabel(step, concertRootPc);
    return {
      midis,
      duration: step.duration,
      label,
    };
  });
}
