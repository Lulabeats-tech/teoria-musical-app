import { NOTE_NAMES } from "../lib/audio";
import type { AdaptiveScoreEvent } from "../components/AdaptiveInstrumentScore";

export interface BergonziVolumeMeta {
  vol: number;
  title: string;
  shortTitle: string;
  focus: string;
  formulaSummary: string;
}

export const BERGONZI_VOLUMES: BergonziVolumeMeta[] = [
  {
    vol: 1,
    title: "Vol. 1 · Melodic Structures",
    shortTitle: "Vol. 1 · Estructuras",
    focus: "Agrupaciones de 4 notas (1-2-3-5, 5-6-7-9, 9-#11-13) y sus 24 permutaciones sobre cualquier acorde y centro tonal.",
    formulaSummary: "24 permutaciones · 1-2-3-5 / 5-6-7-9 / 9-#11-13",
  },
  {
    vol: 2,
    title: "Vol. 2 · Pentatonics",
    shortTitle: "Vol. 2 · Pentatónicas",
    focus: "Todas las formas pentatónicas (mayor, menor, m6, b6, m7b5, b2, tonos enteros y poli-pentatónicas) con 24 fórmulas reales.",
    formulaSummary: "24 fórmulas F1–F24 · 9 pentatónicas + Poli-pentatónicas",
  },
  {
    vol: 3,
    title: "Vol. 3 · Jazz Line",
    shortTitle: "Vol. 3 · Jazz Line",
    focus: "Escalas bebop de 8 y 10 notas, inicio desde 9ª/11ª/13ª, cruce de barra, tag notes y Scale on Scale.",
    formulaSummary: "Bebop 8/10 notas · 9ª/11ª/13ª · Tag Notes · Scale on Scale",
  },
  {
    vol: 4,
    title: "Vol. 4 · Melodic Rhythms",
    shortTitle: "Vol. 4 · Ritmos",
    focus: "33 capítulos con figuras rítmicas reales: corcheas consecutivas, tresillos, semicorcheas, hemiolas, 5/4, 7/4, síncopas y downbeat/upbeat.",
    formulaSummary: "33 capítulos · 22 ritmos · Tresillos · Hemiolas · 5/4 & 7/4",
  },
  {
    vol: 5,
    title: "Vol. 5 · Thesaurus of Intervallic Melodies",
    shortTitle: "Vol. 5 · Intervalos",
    focus: "Melodías de 3, 4 y 5 intervalos, calentamientos interválicos, transposición a semitono y retrógrado (Krebs).",
    formulaSummary: "3, 4 y 5 intervalos · +1 semitono · Retrógrado (Krebs)",
  },
  {
    vol: 6,
    title: "Vol. 6 · Developing a Jazz Language",
    shortTitle: "Vol. 6 · Lenguaje",
    focus: "Notas objetivo (target notes), aproximaciones, motivos modales y dispositivos armónicos, melódicos, rítmicos y sonoros.",
    formulaSummary: "Target Notes · Approach · Motivos · Dispositivos Parte II",
  },
  {
    vol: 7,
    title: "Vol. 7 · Hexatonics (Triad Pairs)",
    shortTitle: "Vol. 7 · Hexatónicas",
    focus: "Los 11 capítulos de pares de tríadas (D/C, Bm/C, B/C, B+/C+, F#/C, Dm/Cm, Bb/Cm, Bm/Cm, D/Cm, F#m/Cm y Mixtas).",
    formulaSummary: "11 pares de tríadas · D/C · Bm/C · B+/C+ · F#/C · F#m/Cm",
  },
];

export interface PentatonicForm {
  id: string;
  name: string;
  intervals: number[];
  degrees: string;
  description: string;
}

export const PENTATONIC_FORMS: PentatonicForm[] = [
  {
    id: "major",
    name: "Pentatónica Mayor",
    intervals: [0, 2, 4, 7, 9],
    degrees: "1 · 2 · 3 · 5 · 6",
    description: "Sonoridad abierta y brillante sin semitonos ni tritono. Ideal para Maj7, 6/9 y II–V luminosos.",
  },
  {
    id: "minor",
    name: "Pentatónica Menor",
    intervals: [0, 3, 5, 7, 10],
    degrees: "1 · ♭3 · 4 · 5 · ♭7",
    description: "Eje central de Bergonzi Vol. 2: nombra las pentatónicas por su raíz menor (p. ej. C-7 = C-E♭-F-G-B♭).",
  },
  {
    id: "dominant",
    name: "Pentatónica Dominante (Sus4 / Mixolidia)",
    intervals: [0, 2, 4, 7, 10],
    degrees: "1 · 2 · 3 · 5 · ♭7",
    description: "Define la tríada mayor + ♭7 sin la 4ª evitable; perfecta para acordes 7 y blues jazz moderno.",
  },
  {
    id: "lydian",
    name: "Pentatónica Lidia",
    intervals: [0, 2, 4, 6, 7],
    degrees: "1 · 2 · 3 · ♯4 · 5",
    description: "Colorea acordes Maj7♯11 con la cuarta aumentada desde el primer giro melódico.",
  },
  {
    id: "minor6",
    name: "Pentatónica Menor 6ª (m6)",
    intervals: [0, 3, 5, 7, 9],
    degrees: "1 · ♭3 · 4 · 5 · 6",
    description: "Vol. 2 Cap. 6–7: excelente sobre m6, m7 dórico y dominantes 7 desde su 5ª.",
  },
  {
    id: "major_b6",
    name: "Pentatónica Mayor ♭6",
    intervals: [0, 2, 4, 7, 8],
    degrees: "1 · 2 · 3 · 5 · ♭6",
    description: "Vol. 2 Cap. 8: aporta color melancólico/armónico mayor sobre Maj7 o dominante con ♭13.",
  },
  {
    id: "m7b5",
    name: "Pentatónica m7♭5 (Locria)",
    intervals: [0, 3, 5, 6, 10],
    degrees: "1 · ♭3 · 4 · ♭5 · ♭7",
    description: "Vol. 2 Cap. 9: contiene las notas guía exactas de un acorde semidisminuido y suena superalterada en 7alt.",
  },
  {
    id: "major_b2",
    name: "Pentatónica Mayor ♭2 (Alterada/Frigia)",
    intervals: [0, 1, 4, 7, 9],
    degrees: "1 · ♭2 · 3 · 5 · 6",
    description: "Vol. 2 Cap. 10: tensión ♭9 directa con gran riqueza expresiva sobre dominantes V7♭9 y giros frigios.",
  },
  {
    id: "whole_tone",
    name: "Pentatónica de Tonos Enteros",
    intervals: [0, 2, 4, 6, 8],
    degrees: "1 · 2 · 3 · ♯4 · ♯5",
    description: "Vol. 2 Cap. 11: color flotante y simétrico sobre acordes 7♯11 y 7♯5.",
  },
];

export interface PentatonicFormula {
  id: string;
  label: string;
  category: "Lineal" | "Grupos 3/4" | "Step–Skip" | "Contorno Invertido" | "Cuartas" | "Cromática";
  pattern: number[]; // indices into 3-octave pentatonic pool
  chromaticOffsets?: number[]; // optional semitone approach offset per step (0 = scale tone, -1 = half-step below, +1 = above)
  desc: string;
}

export const PENTATONIC_FORMULAS_24: PentatonicFormula[] = [
  { id: "F1", label: "F1 · Ascendente lineal", category: "Lineal", pattern: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 9, 8, 7, 6, 5], desc: "1-2-3-4-5 continuo ascendente y regreso suave." },
  { id: "F2", label: "F2 · Descendente lineal", category: "Lineal", pattern: [10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0, 1, 2, 3, 4, 5], desc: "Descenso continuo de dos octavas en corcheas." },
  { id: "F3", label: "F3 · Grupos de 3 asc. (1-2-3)", category: "Grupos 3/4", pattern: [0, 1, 2, 1, 2, 3, 2, 3, 4, 3, 4, 5, 4, 5, 6, 5], desc: "Secuencia escalonada de tres notas ascendentes." },
  { id: "F4", label: "F4 · Grupos de 4 asc. (1-2-3-4)", category: "Grupos 3/4", pattern: [0, 1, 2, 3, 1, 2, 3, 4, 2, 3, 4, 5, 3, 4, 5, 6], desc: "Agrupación clásica de Bergonzi de 4 notas ascendentes." },
  { id: "F5", label: "F5 · Inverted Contour (1-3-2-4)", category: "Contorno Invertido", pattern: [0, 2, 1, 3, 2, 4, 3, 5, 4, 6, 5, 7, 6, 8, 7, 9], desc: "Contorno invertido F5: alternancia interválica ascendente." },
  { id: "F6", label: "F6 · Inverted Contour (1-2-4)", category: "Contorno Invertido", pattern: [0, 1, 3, 1, 2, 4, 2, 3, 5, 3, 4, 6, 4, 5, 7, 5], desc: "Contorno invertido F6: célula angular de 3 notas." },
  { id: "F7", label: "F7 · Inverted Contour (1-4-3-2)", category: "Contorno Invertido", pattern: [0, 3, 2, 1, 1, 4, 3, 2, 2, 5, 4, 3, 3, 6, 5, 4], desc: "Contorno invertido F7: sube por salto amplio y baja por grado." },
  { id: "F8", label: "F8 · Inverted Contour (4-2-3-1)", category: "Contorno Invertido", pattern: [3, 1, 2, 0, 4, 2, 3, 1, 5, 3, 4, 2, 6, 4, 5, 3], desc: "Contorno invertido F8: figura quebrada descendente/ascendente." },
  { id: "F9", label: "F9 · Grupos de 3 desc. (3-2-1)", category: "Grupos 3/4", pattern: [7, 6, 5, 6, 5, 4, 5, 4, 3, 4, 3, 2, 3, 2, 1, 0], desc: "Secuencia escalonada de tres notas descendentes." },
  { id: "F10", label: "F10 · Grupos de 4 desc. (4-3-2-1)", category: "Grupos 3/4", pattern: [8, 7, 6, 5, 7, 6, 5, 4, 6, 5, 4, 3, 5, 4, 3, 2], desc: "Agrupación de 4 notas descendiendo en bloques." },
  { id: "F11", label: "F11 · Step–Skip asc. (1-2-4-3)", category: "Step–Skip", pattern: [0, 1, 3, 2, 1, 2, 4, 3, 2, 3, 5, 4, 3, 4, 6, 5], desc: "Paso conjunto seguido de salto y resolución interior." },
  { id: "F12", label: "F12 · Step–Skip desc. (4-3-1-2)", category: "Step–Skip", pattern: [7, 6, 4, 5, 6, 5, 3, 4, 5, 4, 2, 3, 4, 3, 1, 2], desc: "Step–Skip descendente ideal para frases tipo Coltrane." },
  { id: "F13", label: "F13 · Saltos de 3ªs pentatónicas", category: "Step–Skip", pattern: [0, 2, 1, 3, 2, 4, 3, 5, 5, 3, 4, 2, 3, 1, 2, 0], desc: "Ida y vuelta en terceras diatónicas dentro de la pentatónica." },
  { id: "F14", label: "F14 · Cuartas apiladas asc.", category: "Cuartas", pattern: [0, 3, 1, 4, 2, 5, 3, 6, 4, 7, 5, 8, 6, 9, 7, 10], desc: "Salto constante de 4ªs (3 pasos pentatónicos) ascendiendo." },
  { id: "F15", label: "F15 · Cuartas apiladas desc.", category: "Cuartas", pattern: [10, 7, 9, 6, 8, 5, 7, 4, 6, 3, 5, 2, 4, 1, 3, 0], desc: "Cascada cuartal descendente al estilo McCoy Tyner." },
  { id: "F16", label: "F16 · Tríadas cuartales (1-4-7)", category: "Cuartas", pattern: [0, 3, 6, 1, 4, 7, 2, 5, 8, 3, 6, 9, 8, 5, 2, 0], desc: "Bloques modernos de tres notas apiladas por cuartas." },
  { id: "F17", label: "F17 · Grupos de 5 notas", category: "Grupos 3/4", pattern: [0, 1, 2, 3, 4, 1, 2, 3, 4, 5, 2, 3, 4, 5, 6, 7], desc: "Fraseo polimétrico de 5 notas desplazado sobre corcheas de 4/4." },
  { id: "F18", label: "F18 · Permutación 2-1-3-4", category: "Grupos 3/4", pattern: [1, 0, 2, 3, 2, 1, 3, 4, 3, 2, 4, 5, 4, 3, 5, 6], desc: "Bordadura inferior antes de subir hacia la 4ª nota del grupo." },
  { id: "F19", label: "F19 · Permutación 3-2-1-4", category: "Contorno Invertido", pattern: [2, 1, 0, 3, 3, 2, 1, 4, 4, 3, 2, 5, 5, 4, 3, 6], desc: "Desciende tres notas y salta súbitamente al techo del grupo." },
  { id: "F20", label: "F20 · Permutación 4-3-1-2", category: "Contorno Invertido", pattern: [3, 2, 0, 1, 4, 3, 1, 2, 5, 4, 2, 3, 6, 5, 3, 4], desc: "Contorno clásico de Bergonzi Vol. 2 con salto descendente interno." },
  { id: "F21", label: "F21 · Doble salto (1-4-2-5)", category: "Cuartas", pattern: [0, 3, 1, 4, 2, 5, 3, 6, 6, 3, 5, 2, 4, 1, 3, 0], desc: "Dos saltos abiertos entrelazados en espejo ascendente/descendente." },
  { id: "F22", label: "F22 · Zig-Zag octavado (1-5-2-6)", category: "Step–Skip", pattern: [0, 5, 1, 6, 2, 7, 3, 8, 7, 2, 6, 1, 5, 0, 4, 0], desc: "Salto amplio de octava/sexta alternando graves y agudos." },
  {
    id: "F23",
    label: "F23 · Cromatismo inferior (bN→N)",
    category: "Cromática",
    pattern: [0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 5, 5],
    chromaticOffsets: [-1, 0, -1, 0, -1, 0, -1, 0, -1, 0, -1, 0, -1, 0, 1, 0],
    desc: "Aproximación cromática por semitono inferior a cada grado pentatónico.",
  },
  {
    id: "F24",
    label: "F24 · Enclosures cromáticos",
    category: "Cromática",
    pattern: [0, 0, 0, 1, 2, 2, 2, 3, 4, 4, 4, 5, 6, 6, 6, 5],
    chromaticOffsets: [1, -1, 0, 0, 1, -1, 0, 0, 1, -1, 0, 0, 1, -1, 0, 0],
    desc: "Rodea cada eje pentatónico (semitono arriba + abajo → nota objetivo).",
  },
];

// Keep backwards-compatible export name pointing to the full 24-pattern catalog
export const PENTATONIC_FORMULAS_F1_F8: PentatonicFormula[] = PENTATONIC_FORMULAS_24;

export interface PentatonicSubstitutionRow {
  chordQuality: "Maj7" | "m7" | "7" | "m7b5" | "7alt";
  pentatonicRootOffset: number; // semitones above chord root
  pentatonicFormId: string;
  label: string;
  degreesProduced: string;
  color: string;
  theory: string;
}

export const PENTATONIC_SUBSTITUTIONS: PentatonicSubstitutionRow[] = [
  // Maj7
  { chordQuality: "Maj7", pentatonicRootOffset: 0, pentatonicFormId: "major", label: "Mayor desde la 1ª", degreesProduced: "1 · 9 · 3 · 5 · 13", color: "Consonante", theory: "Base diatónica limpia y luminosa; resalta 9 y 13 sin choque con la 4ª." },
  { chordQuality: "Maj7", pentatonicRootOffset: 7, pentatonicFormId: "major", label: "Mayor desde la 5ª", degreesProduced: "5 · 13 · 7 · 9 · 3", color: "Sofisticado", theory: "Evita la tónica y destaca 7ª mayor, 9ª y 13ª (sonido McCoy / Bill Evans)." },
  { chordQuality: "Maj7", pentatonicRootOffset: 11, pentatonicFormId: "minor", label: "Menor desde la 7ª", degreesProduced: "7 · 9 · 3 · ♯11 · 13", color: "Lidio ♯11", theory: "Aporta sonoridad Lidia brillante sin necesidad de alterar toda la escala." },
  { chordQuality: "Maj7", pentatonicRootOffset: 2, pentatonicFormId: "major", label: "Mayor desde la 9ª", degreesProduced: "9 · 3 · ♯11 · 13 · 7", color: "Lidio abierto", theory: "Súper-estructura Lidia moderna de 5 notas." },
  // m7
  { chordQuality: "m7", pentatonicRootOffset: 0, pentatonicFormId: "minor", label: "Menor desde la 1ª", degreesProduced: "1 · ♭3 · 11 · 5 · ♭7", color: "Blues / Modal", theory: "Identidad inmediata del acorde menor con 11ª natural." },
  { chordQuality: "m7", pentatonicRootOffset: 2, pentatonicFormId: "minor", label: "Menor desde la 9ª", degreesProduced: "9 · 11 · 5 · 13 · 1", color: "Dórico puro", theory: "Marca la 13ª mayor y la 9ª típicas del dórico contemporáneo." },
  { chordQuality: "m7", pentatonicRootOffset: 7, pentatonicFormId: "minor", label: "Menor desde la 5ª", degreesProduced: "5 · ♭7 · 1 · 9 · 11", color: "So What", theory: "Sonido cuartal flotante ideal para solos modales prolongados." },
  { chordQuality: "m7", pentatonicRootOffset: 0, pentatonicFormId: "minor6", label: "Menor 6ª desde la 1ª", degreesProduced: "1 · ♭3 · 11 · 5 · 13", color: "Dórico / m6", theory: "Sustitución estrella de Bergonzi Vol. 2 Cap. 6." },
  // 7
  { chordQuality: "7", pentatonicRootOffset: 0, pentatonicFormId: "dominant", label: "Dominante desde la 1ª", degreesProduced: "1 · 9 · 3 · 5 · ♭7", color: "Mixolidio", theory: "Establece con claridad la 3ª mayor y la ♭7 del acorde." },
  { chordQuality: "7", pentatonicRootOffset: 7, pentatonicFormId: "minor6", label: "Menor 6ª desde la 5ª", degreesProduced: "5 · ♭7 · 1 · 9 · 3", color: "Mixolidio elegante", theory: "Incluye notas guía 3 y ♭7 en un contorno melódico sin 4ª." },
  { chordQuality: "7", pentatonicRootOffset: 3, pentatonicFormId: "minor", label: "Menor desde la ♭3", degreesProduced: "♭3(♯9) · ♯11 · ♭13 · ♭7 · ♭9", color: "Tensión blues/alt", theory: "Superposición clásica de energía blues sobre dominante." },
  { chordQuality: "7", pentatonicRootOffset: 2, pentatonicFormId: "minor", label: "Menor desde la 9ª", degreesProduced: "9 · 11 · 5 · 13 · 1", color: "Sus4 / Mixolidio", theory: "Sonoridad suspendida moderna (estilo Herbie Hancock)." },
  // m7b5
  { chordQuality: "m7b5", pentatonicRootOffset: 0, pentatonicFormId: "m7b5", label: "m7♭5 desde la 1ª", degreesProduced: "1 · ♭3 · 11 · ♭5 · ♭7", color: "Semidisminuido exacto", theory: "Cubre las cuatro notas del acorde más la 11ª." },
  { chordQuality: "m7b5", pentatonicRootOffset: 3, pentatonicFormId: "minor", label: "Menor desde la ♭3", degreesProduced: "♭3 · ♭5 · ♭13 · ♭7 · 1", color: "Locrio natural", theory: "Sonido fluido para iiø dentro de II–V–i menores." },
  { chordQuality: "m7b5", pentatonicRootOffset: 10, pentatonicFormId: "minor", label: "Menor desde la ♭7", degreesProduced: "♭7 · 1 · ♭3 · 11 · ♭13", color: "Locrio ♮2", theory: "Aporta 9ª mayor (locrio ♮2) con gran lirismo." },
  // 7alt
  { chordQuality: "7alt", pentatonicRootOffset: 3, pentatonicFormId: "minor", label: "Menor desde la ♭3", degreesProduced: "♯9 · ♯11 · ♭13 · ♭7 · ♭9", color: "Superlocria", theory: "La sustitución #1 de Bergonzi sobre 7alt: ¡resuelve con máxima tensión!" },
  { chordQuality: "7alt", pentatonicRootOffset: 6, pentatonicFormId: "major", label: "Mayor desde el tritono (♯4/♭5)", degreesProduced: "♯11 · ♭13 · ♭7 · ♭9 · ♯9", color: "Alterada total", theory: "Coloca un color completamente fuera del acorde que pide resolver a I." },
  { chordQuality: "7alt", pentatonicRootOffset: 1, pentatonicFormId: "minor", label: "Menor desde la ♭2", degreesProduced: "♭9 · 3 · ♯11 · ♭13 · 7", color: "Súper-alterada", theory: "Usa la ♭9 como eje y resuelve por semitono hacia la 5ª o tónica." },
  { chordQuality: "7alt", pentatonicRootOffset: 1, pentatonicFormId: "m7b5", label: "m7♭5 desde la ♭2", degreesProduced: "♭9 · 3 · ♯11 · 5 · ♭7", color: "Alt con 3ª/♭7", theory: "Preserva 3ª y ♭7 mientras inyecta ♭9 y ♯11." },
];

export const VOL1_PERMUTATIONS_1235: Array<{ id: string; label: string; order: number[] }> = [
  { id: "p1", label: "1-2-3-5 (1234)", order: [0, 1, 2, 3] },
  { id: "p2", label: "1-2-5-3 (1243)", order: [0, 1, 3, 2] },
  { id: "p3", label: "1-3-2-5 (1324)", order: [0, 2, 1, 3] },
  { id: "p4", label: "1-3-5-2 (1342)", order: [0, 2, 3, 1] },
  { id: "p5", label: "1-5-2-3 (1423)", order: [0, 3, 1, 2] },
  { id: "p6", label: "1-5-3-2 (1432)", order: [0, 3, 2, 1] },
  { id: "p7", label: "2-1-3-5 (2134)", order: [1, 0, 2, 3] },
  { id: "p8", label: "2-1-5-3 (2143)", order: [1, 0, 3, 2] },
  { id: "p9", label: "2-3-1-5 (2314)", order: [1, 2, 0, 3] },
  { id: "p10", label: "2-3-5-1 (2341)", order: [1, 2, 3, 0] },
  { id: "p11", label: "2-5-1-3 (2413)", order: [1, 3, 0, 2] },
  { id: "p12", label: "2-5-3-1 (2431)", order: [1, 3, 2, 0] },
  { id: "p13", label: "3-1-2-5 (3124)", order: [2, 0, 1, 3] },
  { id: "p14", label: "3-1-5-2 (3142)", order: [2, 0, 3, 1] },
  { id: "p15", label: "3-2-1-5 (3214)", order: [2, 1, 0, 3] },
  { id: "p16", label: "3-2-5-1 (3241)", order: [2, 1, 3, 0] },
  { id: "p17", label: "3-5-1-2 (3412)", order: [2, 3, 0, 1] },
  { id: "p18", label: "3-5-2-1 (3421)", order: [2, 3, 1, 0] },
  { id: "p19", label: "5-1-2-3 (4123)", order: [3, 0, 1, 2] },
  { id: "p20", label: "5-1-3-2 (4132)", order: [3, 0, 2, 1] },
  { id: "p21", label: "5-2-1-3 (4213)", order: [3, 1, 0, 2] },
  { id: "p22", label: "5-2-3-1 (4231)", order: [3, 1, 2, 0] },
  { id: "p23", label: "5-3-1-2 (4312)", order: [3, 2, 0, 1] },
  { id: "p24", label: "5-3-2-1 (4321)", order: [3, 2, 1, 0] },
];

export type Vol7TriadPairId =
  | "D/C"
  | "Bm/C"
  | "B/C"
  | "B+/C+"
  | "F#/C"
  | "Dm/Cm"
  | "Bb/Cm"
  | "Bm/Cm"
  | "D/Cm"
  | "F#m/Cm"
  | "MIXED";

export interface Vol7TriadPairDef {
  id: Vol7TriadPairId;
  chapterId: string;
  label: string;
  triadAName: string;
  triadBName: string;
  triadA: number[]; // semitones from rootPc
  triadB: number[]; // semitones from rootPc
  scaleFormula: string;
  harmonicUse: string;
}

export const VOL7_TRIAD_PAIRS: Vol7TriadPairDef[] = [
  {
    id: "D/C",
    chapterId: "bg_v7_01_d_c",
    label: "Cap. 1 · D/C",
    triadAName: "I Mayor (C)",
    triadBName: "II Mayor (D)",
    triadA: [0, 4, 7],
    triadB: [2, 6, 9],
    scaleFormula: "1 · 2 · 3 · ♯4 · 5 · 6 (Lidia)",
    harmonicUse: "Maj7♯11, Dominante Lidio ♭7 (desde ♭7) y Dórico desde ♭3.",
  },
  {
    id: "Bm/C",
    chapterId: "bg_v7_02_b_c",
    label: "Cap. 2 · Bm/C",
    triadAName: "I Mayor (C)",
    triadBName: "VII Menor (Bm)",
    triadA: [0, 4, 7],
    triadB: [11, 2, 6],
    scaleFormula: "1 · 2 · 3 · ♯4 · 5 · 7 (Lidia sin 6ª)",
    harmonicUse: "Maj9♯11 etéreo y color moderno de conducción hacia la 7ª mayor.",
  },
  {
    id: "B/C",
    chapterId: "bg_v7_03_b_c",
    label: "Cap. 3 · B/C",
    triadAName: "I Mayor (C)",
    triadBName: "VII Mayor (B)",
    triadA: [0, 4, 7],
    triadB: [11, 3, 6],
    scaleFormula: "1 · ♯2(♭3) · 3 · ♯4 · 5 · 7 (Lidia ♯2)",
    harmonicUse: "Tensiones cromáticas tipo Bartók/Coltrane sobre Maj7 y 7alt.",
  },
  {
    id: "B+/C+",
    chapterId: "bg_v7_04_b_c",
    label: "Cap. 4 · B+/C+",
    triadAName: "I Aum. (C+)",
    triadBName: "VII Aum. (B+)",
    triadA: [0, 4, 8],
    triadB: [11, 3, 7],
    scaleFormula: "1 · ♯2 · 3 · 5 · ♯5 · 7 (Aumentada Simétrica)",
    harmonicUse: "Escala Aumentada pura: Maj7♯5, 7♯5♯9 y ciclos Coltrane.",
  },
  {
    id: "F#/C",
    chapterId: "bg_v7_05_f_c",
    label: "Cap. 5 · F#/C",
    triadAName: "I Mayor (C)",
    triadBName: "♯IV Mayor (F♯)",
    triadA: [0, 4, 7],
    triadB: [6, 10, 1],
    scaleFormula: "1 · ♭2 · 3 · ♯4 · 5 · ♭7 (Disminuida S-T)",
    harmonicUse: "Sonoridad Petrushka / dominante 13♭9♯11 con máximo contraste tritonal.",
  },
  {
    id: "Dm/Cm",
    chapterId: "bg_v7_06_d_c",
    label: "Cap. 6 · Dm/Cm",
    triadAName: "I Menor (Cm)",
    triadBName: "II Menor (Dm)",
    triadA: [0, 3, 7],
    triadB: [2, 5, 9],
    scaleFormula: "1 · 2 · ♭3 · 4 · 5 · 6 (Dórica pura)",
    harmonicUse: "m7 Dórico, m6 y acordes suspendidos 13sus4.",
  },
  {
    id: "Bb/Cm",
    chapterId: "bg_v7_07_bb_c",
    label: "Cap. 7 · Bb/Cm",
    triadAName: "I Menor (Cm)",
    triadBName: "♭VII Mayor (B♭)",
    triadA: [0, 3, 7],
    triadB: [10, 2, 5],
    scaleFormula: "1 · 2 · ♭3 · 4 · 5 · ♭7 (Eólica/Dórica)",
    harmonicUse: "Sonido modal abierto en m7 y m11 evitando la 6ª.",
  },
  {
    id: "Bm/Cm",
    chapterId: "bg_v7_08_b_c",
    label: "Cap. 8 · Bm/Cm",
    triadAName: "I Menor (Cm)",
    triadBName: "VII Menor (Bm)",
    triadA: [0, 3, 7],
    triadB: [11, 2, 6],
    scaleFormula: "1 · 2 · ♭3 · ♯4 · 5 · 7 (Menor Armónica/Lidia)",
    harmonicUse: "m(Maj7) con ♯11 de gran tensión cinematográfica.",
  },
  {
    id: "D/Cm",
    chapterId: "bg_v7_09_d_c",
    label: "Cap. 9 · D/Cm",
    triadAName: "I Menor (Cm)",
    triadBName: "II Mayor (D)",
    triadA: [0, 3, 7],
    triadB: [2, 6, 9],
    scaleFormula: "1 · 2 · ♭3 · ♯4 · 5 · 6 (Dórica ♯4)",
    harmonicUse: "4º modo de la menor armónica y 7alt resolviendo a menor.",
  },
  {
    id: "F#m/Cm",
    chapterId: "bg_v7_10_f_c",
    label: "Cap. 10 · F#m/Cm",
    triadAName: "I Menor (Cm)",
    triadBName: "♯IV Menor (F♯m)",
    triadA: [0, 3, 7],
    triadB: [6, 9, 1],
    scaleFormula: "1 · ♭2 · ♭3 · ♯4 · 5 · 6 (Disminuida T-S)",
    harmonicUse: "Color simétrico oscuro sobre m6, ø y dominantes alterados.",
  },
  {
    id: "MIXED",
    chapterId: "bg_v7_11_other_hexatonics",
    label: "Cap. 11 · Mixtas",
    triadAName: "I Mayor (C) / ♭II (D♭)",
    triadBName: "♭VI (A♭) / ♭III (E♭)",
    triadA: [0, 4, 7],
    triadB: [1, 5, 8],
    scaleFormula: "Hexatónicas mixtas (D♭/C Frigia + E♭/C Blues)",
    harmonicUse: "Alternancia libre de pares de tríadas en progresiones modales.",
  },
];

export interface ChapterMusicalExercise {
  volumeId: number;
  chapterId: string;
  /** "🎯 Qué tenés que tocar en este capítulo" — 2–3 direct lines */
  instruction: string;
  /** Short chapter focus pill/badge */
  badge: string;
  /** Time signature for AdaptiveInstrumentScore */
  timeSignature: string;
  /** Optional custom beam grouping (e.g. 3 for 12/8 triplet chapters) */
  beamSize?: number;
  /** Auto-synced defaults when selecting this chapter */
  recommendedPermId?: string;
  recommendedPentFormId?: string;
  recommendedPentFormulaId?: string;
  recommendedVol3Mode?: "chapter" | "scale_on_scale" | "chromatic_approach";
  recommendedVol7PairId?: Vol7TriadPairId;
  /** Exact score events rendered by AdaptiveInstrumentScore */
  events: AdaptiveScoreEvent[];
}

export interface ResolveChapterOptions {
  permOrder?: number[];
  pentFormId?: string;
  pentFormulaId?: string;
  vol2Contour?: "standard" | "step_skip" | "inverted";
  vol3Mode?: "chapter" | "scale_on_scale" | "chromatic_approach";
  vol7PairId?: Vol7TriadPairId;
  /** If true, user explicitly overrode controls after switching chapter */
  useUserOverrides?: boolean;
}

function pcName(midi: number): string {
  return NOTE_NAMES[((midi % 12) + 12) % 12];
}

function nEv(
  midi: number,
  duration: "w" | "h" | "q" | "8" | "16" = "8",
  label?: string,
  articulation?: string
): AdaptiveScoreEvent {
  return {
    midis: [midi],
    duration,
    label: label ?? pcName(midi),
    articulation,
  };
}

function rEv(duration: "w" | "h" | "q" | "8" | "16" = "8"): AdaptiveScoreEvent {
  return { midis: [], duration, isRest: true, label: "" };
}

export function buildPentatonicEvents(
  rootPc: number,
  formId: string,
  formulaId: string,
  chordRootOffset = 0,
  contour: "standard" | "step_skip" | "inverted" = "standard"
): AdaptiveScoreEvent[] {
  const form = PENTATONIC_FORMS.find((f) => f.id === formId) ?? PENTATONIC_FORMS[1];
  const formula = PENTATONIC_FORMULAS_24.find((f) => f.id === formulaId) ?? PENTATONIC_FORMULAS_24[0];
  const baseMidi = 60 + (((rootPc + chordRootOffset) % 12 + 12) % 12);
  const pool: number[] = [];
  for (let oct = 0; oct < 3; oct++) {
    for (const semi of form.intervals) {
      pool.push(baseMidi + semi + oct * 12);
    }
  }

  let indices = formula.pattern.slice(0, 16);
  let chroms = formula.chromaticOffsets;

  if (contour === "step_skip") {
    indices = [0, 1, 3, 2, 4, 3, 5, 4, 6, 5, 7, 6, 4, 3, 1, 0];
    chroms = undefined;
  } else if (contour === "inverted") {
    indices = [7, 5, 6, 4, 5, 3, 4, 2, 3, 1, 2, 0, 2, 4, 5, 7];
    chroms = undefined;
  }

  return indices.map((idx, step) => {
    const safeIdx = Math.max(0, Math.min(pool.length - 1, idx));
    const offset = chroms?.[step] ?? 0;
    const m = pool[safeIdx] + offset;
    return nEv(m, "8");
  });
}

export function buildVol7TriadPairEvents(
  rootPc: number,
  pairId: Vol7TriadPairId
): AdaptiveScoreEvent[] {
  const base = 60 + rootPc;
  const def = VOL7_TRIAD_PAIRS.find((p) => p.id === pairId) ?? VOL7_TRIAD_PAIRS[0];

  if (pairId === "MIXED") {
    // Bar 1: Db/C Phrygian pair (ascending + inverted), Bar 2: Eb/C Blues hexatonic pair
    const bar1A = [0, 4, 7];
    const bar1B = [1, 5, 8];
    const bar2A = [0, 4, 7];
    const bar2B = [3, 7, 10];
    const seq = [
      base + bar1A[0], base + bar1A[1], base + bar1A[2],
      base + bar1B[2], base + bar1B[1], base + bar1B[0],
      base + bar1A[0] + 12, base + bar1B[0] + 12,
      base + bar2A[0], base + bar2A[1], base + bar2A[2],
      base + bar2B[2], base + bar2B[1], base + bar2B[0],
      base + bar2A[1] + 12, base + bar2A[0] + 12,
    ];
    return seq.map((m, i) => nEv(m, "8", i < 8 ? `${pcName(m)}` : `${pcName(m)}`));
  }

  // Authentic triad-pair deployment across 2 bars of 4/4 (16 eighths):
  // Bar 1: Triad A up → Triad B down → Triad A 1st inv (first 2 notes)
  // Bar 2: Triad B 1st inv up → Triad A 2nd inv down → resolution to root/triad B top
  const a0 = def.triadA[0];
  const a1 = def.triadA[1];
  const a2 = def.triadA[2];
  const b0 = def.triadB[0];
  const b1 = def.triadB[1];
  const b2 = def.triadB[2];

  // Keep triad B voices smoothly above or close to base register
  const liftB = (s: number) => (s < a0 ? s + 12 : s);
  const B0 = liftB(b0);
  const B1 = liftB(b1) < B0 ? liftB(b1) + 12 : liftB(b1);
  const B2 = liftB(b2) < B1 ? liftB(b2) + 12 : liftB(b2);

  const midis = [
    base + a0, base + a1, base + a2,
    base + B0, base + B1, base + B2,
    base + a0 + 12, base + a1 + 12,
    base + B2, base + B1, base + B0,
    base + a2, base + a1, base + a0,
    base + B0, base + a0,
  ];
  return midis.map((m) => nEv(m, "8"));
}

function resolveVol1Chapter(
  chapterId: string,
  rootPc: number,
  permOrder: number[],
  useUserOverrides = false
): ChapterMusicalExercise {
  const base = 60 + rootPc;
  const keyName = NOTE_NAMES[rootPc];
  const id = chapterId.toLowerCase();

  const applyPerm = (pool: number[], order: number[], transpose = 0) =>
    order.map((o) => base + transpose + pool[o % pool.length]);

  const maybePermuteQuads = (seq: number[]): number[] => {
    if (!useUserOverrides) return seq;
    const out: number[] = [];
    for (let i = 0; i < seq.length; i += 4) {
      const quad = seq.slice(i, i + 4);
      if (quad.length === 4) {
        for (const o of permOrder) out.push(quad[o % 4]);
      } else {
        out.push(...quad);
      }
    }
    return out;
  };

  const gMaj = [0, 2, 4, 7]; // 1-2-3-5
  const gMin = [0, 2, 3, 7]; // 1-2-b3-5
  const g59Maj = [7, 9, 11, 14]; // 5-6-7-9
  const g59Min = [7, 9, 10, 14]; // 5-6-b7-9
  const g913 = [2, 6, 9, 11]; // 9-#11-13-7

  if (id === "bg_v1_01_introduction") {
    const seq = [
      base + 0, base + 2, base + 4, base + 7,
      base + 12, base + 14, base + 16, base + 19,
      base + 19, base + 16, base + 14, base + 12,
      base + 7, base + 4, base + 2, base + 0,
    ];
    return {
      volumeId: 1,
      chapterId,
      badge: "Vol. 1 · Intro 1-2-3-5",
      timeSignature: "4/4",
      recommendedPermId: "p1",
      instruction: `Presentación de la célula digital base 1-2-3-5 en ${keyName} a dos octavas (ascenso y descenso). Memorizá la sonoridad de los 4 grados antes de permutarlos.`,
      events: maybePermuteQuads(seq).map((m) => nEv(m, "8")),
    };
  }

  if (id === "bg_v1_02_four_note_groupings_1_5") {
    // 24 permutations across diatonic scale degrees I -> II -> III -> IV
    const seq = [
      ...applyPerm(gMaj, permOrder, 0),  // Imaj7
      ...applyPerm(gMin, permOrder, 2),  // IIm7
      ...applyPerm(gMin, permOrder, 4),  // IIIm7
      ...applyPerm(gMaj, permOrder, 5),  // IVmaj7
    ];
    return {
      volumeId: 1,
      chapterId,
      badge: "Cap. I · 1–5 (24 Permutaciones)",
      timeSignature: "4/4",
      recommendedPermId: "p1",
      instruction: `Tocá la agrupación 1-2-3-5 con las 24 permutaciones (1234 a 4321) subiendo por los grados I (${keyName}maj7), II, III y IV de la escala. Probá cambiar la permutación arriba sin cortar el pulso.`,
      events: seq.map((m) => nEv(m, "8")),
    };
  }

  if (id === "bg_v1_03_mixing_up_permutations") {
    // Alternates distinct permutations every 4 notes: 1-2-3-5 -> 3-5-2-1 -> 5-3-2-1 -> 2-5-3-1
    const seq = [
      ...applyPerm(gMaj, [0, 1, 2, 3], 0), // 1-2-3-5
      ...applyPerm(gMaj, [2, 3, 1, 0], 0), // 3-5-2-1
      ...applyPerm(gMaj, [3, 2, 1, 0], 5), // 4-3-2-1 over IV
      ...applyPerm(gMaj, [1, 3, 2, 0], 7), // 2-5-3-1 over V
    ];
    return {
      volumeId: 1,
      chapterId,
      badge: "Cap. II · Mezcla de Permutaciones",
      timeSignature: "4/4",
      recommendedPermId: "p18",
      instruction: `Alterná una permutación distinta en cada tiempo fuerte (1-2-3-5 → 3-5-2-1 → 4-3-2-1 → 2-5-3-1) para evitar que tus frases suenen repetitivas al improvisar.`,
      events: maybePermuteQuads(seq).map((m) => nEv(m, "8")),
    };
  }

  if (id === "bg_v1_04_visualization") {
    // Minimum voice-leading connection between Cmaj7 -> Fmaj7 -> G7 -> Cmaj7
    const seq = [
      base + 0, base + 2, base + 4, base + 7,   // Cmaj7 ends on G
      base + 9, base + 7, base + 5, base + 12,  // Fmaj7 starts on closest note A (G->A)
      base + 11, base + 9, base + 7, base + 14, // G7 starts on B (C->B half-step!)
      base + 16, base + 14, base + 12, base + 7, // Cmaj7 starts on E (D->E)
    ];
    return {
      volumeId: 1,
      chapterId,
      badge: "Cap. III · Enlace Mínimo",
      timeSignature: "4/4",
      recommendedPermId: "p1",
      instruction: `Visualizá el acorde siguiente antes de terminar el compás: enlazá ${keyName}maj7 → ${NOTE_NAMES[(rootPc + 5) % 12]}maj7 → ${NOTE_NAMES[(rootPc + 7) % 12]}7 entrando siempre por la nota más cercana (tono o semitono).`,
      events: maybePermuteQuads(seq).map((m) => nEv(m, "8")),
    };
  }

  if (id === "bg_v1_05_the_creative_imagination") {
    const seq = [
      base + 0, base + 4, base + 7, base + 14,
      base + 16, base + 12, base + 9, base + 7,
      base + 5, base + 9, base + 12, base + 16,
      base + 19, base + 16, base + 14, base + 12,
    ];
    return {
      volumeId: 1,
      chapterId,
      badge: "Cap. IV · Expansión Creativa",
      timeSignature: "4/4",
      instruction: `Rompé el bloque rígido desplazando la cuarta nota una octava arriba y combinando arcos ascendentes y descendentes sobre ${keyName}maj7 y su subdominante.`,
      events: maybePermuteQuads(seq).map((m) => nEv(m, "8")),
    };
  }

  if (id === "bg_v1_06_editing") {
    // Real rhythm editing: rests + quarters breaking continuous 8ths
    const evs: AdaptiveScoreEvent[] = [
      nEv(base + 0, "8"), nEv(base + 2, "8"), nEv(base + 4, "8"), nEv(base + 7, "q"), rEv("8"), nEv(base + 9, "8"), nEv(base + 7, "8"),
      rEv("q"), nEv(base + 4, "8"), nEv(base + 5, "8"), nEv(base + 7, "8"), nEv(base + 11, "8"), nEv(base + 12, "q"),
    ];
    return {
      volumeId: 1,
      chapterId,
      badge: "Cap. V · Edición con Silencios",
      timeSignature: "4/4",
      instruction: `Editá tus células de 4 notas insertando silencios de corchea/negra y notas largas para que la línea respire como una frase real y no como un ejercicio mecánico.`,
      events: evs,
    };
  }

  if (id === "bg_v1_07_key_centers") {
    // Key center modulations by major 3rds / fourths: I -> bIII -> bVI -> V7
    const seq = [
      ...applyPerm(gMaj, permOrder, 0),  // I
      ...applyPerm(gMaj, permOrder, 3),  // bIII
      ...applyPerm(gMaj, permOrder, 8),  // bVI
      ...applyPerm(gMaj, permOrder, 7),  // V
    ];
    return {
      volumeId: 1,
      chapterId,
      badge: "Cap. VI · Centros Tonales",
      timeSignature: "4/4",
      recommendedPermId: "p1",
      instruction: `Transportá la misma permutación de 4 notas atravesando centros tonales remotos (${keyName} → ${NOTE_NAMES[(rootPc + 3) % 12]} → ${NOTE_NAMES[(rootPc + 8) % 12]} → ${NOTE_NAMES[(rootPc + 7) % 12]}) sin perder el pulso.`,
      events: seq.map((m) => nEv(m, "8")),
    };
  }

  if (id === "bg_v1_08_inversions") {
    // 4 inversions of the 1-2-3-5 cell starting from each chord member
    const seq = [
      base + 0, base + 2, base + 4, base + 7,    // Root pos
      base + 2, base + 4, base + 7, base + 12,   // 1st inv
      base + 4, base + 7, base + 12, base + 14,  // 2nd inv
      base + 7, base + 12, base + 14, base + 16, // 3rd inv
    ];
    return {
      volumeId: 1,
      chapterId,
      badge: "Cap. VII · Inversiones",
      timeSignature: "4/4",
      instruction: `Recorré las 4 inversiones de la agrupación 1-2-3-5 en ${keyName} (empezando desde 1ª, 2ª, 3ª y 5ª) para cubrir todo el registro de tu instrumento sin saltos bruscos.`,
      events: maybePermuteQuads(seq).map((m) => nEv(m, "8")),
    };
  }

  if (id === "bg_v1_09_practice_exercises_review_skills") {
    // II - V - I - VI turnaround with selected permutation
    const seq = [
      ...applyPerm(gMin, permOrder, 2),  // IIm7
      ...applyPerm(gMaj, permOrder, 7),  // V7
      ...applyPerm(gMaj, permOrder, 0),  // Imaj7
      ...applyPerm(gMin, permOrder, 9),  // VIm7
    ];
    return {
      volumeId: 1,
      chapterId,
      badge: "Cap. VIII · Repaso II–V–I–VI",
      timeSignature: "4/4",
      instruction: `Integrá los capítulos I–VII tocando tu permutación activa sobre un turnaround completo II–V–I–VI en ${keyName} manteniendo ligadura y articulación swing.`,
      events: seq.map((m) => nEv(m, "8")),
    };
  }

  if (id === "bg_v1_10_four_note_groupings_5_9") {
    // 5-6-7-9 groupings with all 24 permutations across I -> II -> V -> I
    const seq = [
      ...applyPerm(g59Maj, permOrder, 0),
      ...applyPerm(g59Min, permOrder, 2),
      ...applyPerm([7, 9, 10, 14], permOrder, 0),
      ...applyPerm(g59Maj, permOrder, 0),
    ];
    return {
      volumeId: 1,
      chapterId,
      badge: "Cap. IX · Agrupación 5–9 (24 Perm.)",
      timeSignature: "4/4",
      recommendedPermId: "p1",
      instruction: `Desplazá la célula al tramo superior 5-6-7-9 (${NOTE_NAMES[(rootPc + 7) % 12]}-${NOTE_NAMES[(rootPc + 9) % 12]}-${NOTE_NAMES[(rootPc + 11) % 12]}-${NOTE_NAMES[(rootPc + 2) % 12]} en ${keyName}maj7) y aplicá las 24 permutaciones para destacar 7ª y 9ª.`,
      events: seq.map((m) => nEv(m, "8")),
    };
  }

  if (id === "bg_v1_11_avoid_notes") {
    // Skipping avoid 4th on Maj7: 1-3-5-7 / 3-5-7-9 / #4-5-7-9 / 6-7-9-3
    const seq = [
      base + 0, base + 4, base + 7, base + 11,
      base + 4, base + 7, base + 11, base + 14,
      base + 6, base + 7, base + 11, base + 14,
      base + 9, base + 11, base + 14, base + 16,
    ];
    return {
      volumeId: 1,
      chapterId,
      badge: "Cap. X · Evitar Notas de Choque",
      timeSignature: "4/4",
      instruction: `Eliminá la 4ª justa como nota de apoyo sobre ${keyName}maj7 sustituyéndola por ♯11 o 6ª en células limpias (1-3-5-7 → 3-5-7-9 → ♯4-5-7-9 → 6-7-9-3).`,
      events: maybePermuteQuads(seq).map((m) => nEv(m, "8")),
    };
  }

  if (id === "bg_v1_12_upper_structure_groupings_9_13") {
    // Upper structure extensions 9, #11, 13, 7 across key centers
    const seq = [
      ...applyPerm(g913, permOrder, 0),  // I Maj9#11(13)
      ...applyPerm(g913, permOrder, 5),  // IV Maj9#11(13)
      ...applyPerm([2, 4, 6, 9], permOrder, 7), // V13#11
      ...applyPerm(g913, permOrder, 0),
    ];
    return {
      volumeId: 1,
      chapterId,
      badge: "Cap. XI · Extensiones 9–♯11–13",
      timeSignature: "4/4",
      instruction: `Tocá estructuras superiores puras sobre las tensiones 9, ♯11, 13 y 7 en ${keyName}maj7♯11 y sus cambios de centro tonal, omitiendo tónica y 5ª para un color moderno.`,
      events: seq.map((m) => nEv(m, "8")),
    };
  }

  if (id === "bg_v1_13_additional_groupings") {
    // Additional groupings: quartal 1-2-4-5 & diminished 1-b3-4-b5
    const seq = [
      base + 0, base + 2, base + 5, base + 7,   // 1-2-4-5 sus/quartal
      base + 2, base + 5, base + 7, base + 9,   // 2-4-5-6
      base + 0, base + 3, base + 5, base + 6,   // 1-b3-4-b5
      base + 4, base + 6, base + 9, base + 11,  // 3-#4-6-7
    ];
    return {
      volumeId: 1,
      chapterId,
      badge: "Cap. XII · Otras Agrupaciones",
      timeSignature: "4/4",
      instruction: `Incorporá agrupaciones alternativas fuera del 1-2-3-5: células cuartales (1-2-4-5) y semidisminuidas (1-♭3-4-♭5) para diversificar el color melódico.`,
      events: maybePermuteQuads(seq).map((m) => nEv(m, "8")),
    };
  }

  if (id === "bg_v1_14_mixing_groupings") {
    // Fusion of 1-2-3-5 + 5-6-7-9 + 9-#11-13-7 + 1-2-4-5 in one continuous line
    const seq = [
      ...applyPerm(gMaj, [0, 1, 2, 3], 0),   // 1-2-3-5
      ...applyPerm(g59Maj, [0, 2, 1, 3], 0), // 5-7-6-9
      ...applyPerm(g913, [3, 2, 1, 0], 0),   // 7-13-#11-9
      base + 7, base + 5, base + 2, base + 0,
    ];
    return {
      volumeId: 1,
      chapterId,
      badge: "Cap. XIII · Fusión de Agrupaciones",
      timeSignature: "4/4",
      instruction: `Combiná en una sola línea continua el bloque 1-2-3-5 (grave), 5-6-7-9 (medio) y 9-♯11-13-7 (agudo) sobre ${keyName}maj7, bajando luego en cuarta suspendida.`,
      events: maybePermuteQuads(seq).map((m) => nEv(m, "8")),
    };
  }

  // Conclusion & Scale/Chord Charts (bg_v1_15_conclusion_scale_and_chord_chart)
  const seq = [
    ...applyPerm([0, 2, 4, 7], permOrder, 0),  // Maj7
    ...applyPerm([0, 2, 3, 7], permOrder, 0),  // m7
    ...applyPerm([0, 2, 4, 10], permOrder, 0), // 7
    ...applyPerm([0, 3, 5, 6], permOrder, 0),  // m7b5
  ];
  return {
    volumeId: 1,
    chapterId,
    badge: "Conclusión · 4 Especies",
    timeSignature: "4/4",
    instruction: `Resumen final del Vol. 1: aplicá la misma permutación sobre las 4 especies fundamentales en ${keyName} (Maj7 → m7 → 7 → m7♭5) escuchando el cambio exacto de cada grado.`,
    events: seq.map((m) => nEv(m, "8")),
  };
}

function resolveVol2Chapter(
  chapterId: string,
  rootPc: number,
  options: ResolveChapterOptions
): ChapterMusicalExercise {
  const base = 60 + rootPc;
  const keyName = NOTE_NAMES[rootPc];
  const id = chapterId.toLowerCase();

  let recForm = "minor";
  let recFormula = "F4";
  let badge = "Vol. 2 · Pentatónicas";
  let instruction = `Practicá la pentatónica de ${keyName} con las 24 fórmulas del libro manteniendo articulación pareja en corcheas.`;

  if (id === "bg_v2_01_introduction") {
    recForm = "minor";
    recFormula = "F1";
    badge = "Intro · 5 Notas Base";
    instruction = `Introducción a la nomenclatura de Bergonzi: memorizá la Pentatónica Menor de ${keyName} (1-♭3-4-5-♭7) subiendo y bajando sin saltos.`;
  } else if (id === "bg_v2_02_pentatonic_scales") {
    recForm = "major";
    recFormula = "F4";
    badge = "Cap. 1 · Escalas Pentatónicas";
    instruction = `Construí la Pentatónica Mayor de ${keyName} (1-2-3-5-6) en grupos de 4 notas (F4) comparando su brillo abierto frente a su relativa menor.`;
  } else if (id === "bg_v2_03_creating_pentatonic_lines") {
    recForm = "minor";
    recFormula = "F5";
    badge = "Cap. 2 · Líneas Pentatónicas";
    instruction = `Creá líneas melódicas fluidas usando el Contorno Invertido F5 (1-3-2-4) para que la pentatónica suene como lenguaje de jazz y no como una escala rígida.`;
  } else if (id === "bg_v2_04_rhythmic_variation") {
    recForm = "minor";
    recFormula = "F6";
    badge = "Cap. 3 · Variación Rítmica";
    instruction = `Variá el ritmo de la pentatónica menor de ${keyName} alternando negras, corcheas y silencios de corchea para dar peso y síncopa a cada motivo.`;
    if (!options.useUserOverrides) {
      const form = PENTATONIC_FORMS.find((f) => f.id === recForm)!;
      const p = (i: number) => base + form.intervals[i % 5] + Math.floor(i / 5) * 12;
      return {
        volumeId: 2,
        chapterId,
        badge,
        instruction,
        timeSignature: "4/4",
        recommendedPentFormId: recForm,
        recommendedPentFormulaId: recFormula,
        events: [
          nEv(p(0), "q"), nEv(p(1), "8"), nEv(p(3), "8"), rEv("8"), nEv(p(4), "8"), nEv(p(3), "q"),
          nEv(p(2), "8"), nEv(p(4), "8"), nEv(p(5), "q"), rEv("8"), nEv(p(3), "8"), nEv(p(2), "8"), nEv(p(0), "8"),
        ],
      };
    }
  } else if (id === "bg_v2_05_chords_and_pentatonics") {
    recForm = "dominant";
    recFormula = "F14";
    badge = "Cap. 4 · Acordes y Pentatónicas";
    instruction = `Conectá la Pentatónica Dominante de ${keyName} (1-2-3-5-♭7) con el acorde ${keyName}7 mediante saltos de cuartas apiladas (F14) que destacan 3ª y ♭7.`;
  } else if (id === "bg_v2_06_improvising_developing_flexibili") {
    recForm = "minor";
    recFormula = "F11";
    badge = "Cap. 5 · Flexibilidad Step–Skip";
    instruction = `Desarrollá flexibilidad improvisatoria con el patrón Step–Skip (F11: 1-2-4-3) cambiando de dirección sin perder la referencia del pulso.`;
  } else if (id === "bg_v2_07_the_minor_6th_pentatonic_scale") {
    recForm = "minor6";
    recFormula = "F4";
    badge = "Cap. 6 · Pentatónica m6 (1-♭3-4-5-6)";
    instruction = `Activá la Pentatónica Menor 6ª de ${keyName} (1-♭3-4-5-6): reemplazá la ♭7 por la 6ª mayor para lograr sonoridad dórica y de acorde m6 inmediato.`;
  } else if (id === "bg_v2_08_more_patterns_for_minor_6th_pent") {
    recForm = "minor6";
    recFormula = "F16";
    badge = "Cap. 7 · Patrones Avanzados m6";
    instruction = `Llevá la Pentatónica Menor 6ª de ${keyName} a tríadas cuartales (F16: 1-4-7) y permutaciones angulares para tocar sobre acordes m7 dóricos y V7 desde la 5ª.`;
  } else if (id === "bg_v2_09_the_major_b6_pentatonic_scale") {
    recForm = "major_b6";
    recFormula = "F3";
    badge = "Cap. 8 · Mayor ♭6 (1-2-3-5-♭6)";
    instruction = `Escuchá el color armónico-mayor de la Pentatónica Mayor ♭6 de ${keyName} (1-2-3-5-♭6) en grupos de 3 notas (F3), ideal sobre Maj7 y dominantes ♭13.`;
  } else if (id === "bg_v2_10_the_minor_7_b5_pentatonic_scale") {
    recForm = "m7b5";
    recFormula = "F7";
    badge = "Cap. 9 · Pentatónica m7♭5";
    instruction = `Tocá la Pentatónica m7♭5 de ${keyName} (1-♭3-4-♭5-♭7) con contorno invertido F7: define un acorde semidisminuido o una sonoridad súper-alterada en II–V menores.`;
  } else if (id === "bg_v2_11_the_major_b2_pentatonic_scale") {
    recForm = "major_b2";
    recFormula = "F8";
    badge = "Cap. 10 · Mayor ♭2 (1-♭2-3-5-6)";
    instruction = `Explorá la tensión exótica de la Pentatónica Mayor ♭2 de ${keyName} (1-♭2-3-5-6) con el contorno quebrado F8, perfecta para acordes V7♭9 y 13♭9.`;
  } else if (id === "bg_v2_12_whole_tone_pentatonic_scales") {
    recForm = "whole_tone";
    recFormula = "F13";
    badge = "Cap. 11 · Tonos Enteros Pent.";
    instruction = `Practicá la Pentatónica de Tonos Enteros de ${keyName} (1-2-3-♯4-♯5) con saltos de 3ªs (F13) para flotar sobre acordes dominantes 7♯11 y 7♯5.`;
  } else if (id === "bg_v2_13_other_pentatonic_scales") {
    recForm = "lydian";
    recFormula = "F23";
    badge = "Cap. 12 · Lidia + Cromatismo";
    instruction = `Combiná la Pentatónica Lidia de ${keyName} (1-2-3-♯4-5) con aproximaciones cromáticas inferiores (F23) para enlazar colores pentatónicos menos frecuentes.`;
  } else if (id === "bg_v2_14_poly_pentatonics_conclusion") {
    recForm = "minor";
    recFormula = "F5";
    badge = "Cap. 13 · Poli-Pentatónicas";
    const polyForm = options.useUserOverrides && options.pentFormId ? options.pentFormId : recForm;
    const polyFormulaA = options.useUserOverrides && options.pentFormulaId ? options.pentFormulaId : "F4";
    const polyFormulaB = options.useUserOverrides && options.pentFormulaId ? options.pentFormulaId : "F5";
    const polyContour = options.useUserOverrides && options.vol2Contour ? options.vol2Contour : "standard";
    const formName = PENTATONIC_FORMS.find((f) => f.id === polyForm)?.name ?? "Pentatónica Menor";
    instruction = `Alterná DOS pentatónicas distintas por compás: Compás 1 en ${keyName} (${formName}) → Compás 2 en ${NOTE_NAMES[(rootPc + 2) % 12]} (+1 tono, color dórico/outside).`;
    const bar1 = buildPentatonicEvents(rootPc, polyForm, polyFormulaA, 0, polyContour).slice(0, 8);
    const bar2 = buildPentatonicEvents(rootPc, polyForm, polyFormulaB, 2, polyContour).slice(0, 8);
    return {
      volumeId: 2,
      chapterId,
      badge,
      instruction,
      timeSignature: "4/4",
      recommendedPentFormId: recForm,
      recommendedPentFormulaId: recFormula,
      events: [...bar1, ...bar2],
    };
  }

  const activeForm = options.useUserOverrides && options.pentFormId ? options.pentFormId : recForm;
  const activeFormula = options.useUserOverrides && options.pentFormulaId ? options.pentFormulaId : recFormula;
  const contour = options.useUserOverrides && options.vol2Contour ? options.vol2Contour : "standard";

  return {
    volumeId: 2,
    chapterId,
    badge,
    instruction,
    timeSignature: "4/4",
    recommendedPentFormId: recForm,
    recommendedPentFormulaId: recFormula,
    events: buildPentatonicEvents(rootPc, activeForm, activeFormula, 0, contour),
  };
}

function resolveVol3Chapter(
  chapterId: string,
  rootPc: number,
  options: ResolveChapterOptions
): ChapterMusicalExercise {
  const base = 60 + rootPc;
  const keyName = NOTE_NAMES[rootPc];
  const id = chapterId.toLowerCase();

  if (options.useUserOverrides && options.vol3Mode === "scale_on_scale") {
    const seq = [0, 2, 4, 5, 7, 9, 10, 11, 14, 12, 11, 9, 7, 6, 4, 2];
    return {
      volumeId: 3,
      chapterId,
      badge: "Vol. 3 · Scale on Scale",
      timeSignature: "4/4",
      recommendedVol3Mode: "scale_on_scale",
      instruction: `Superposición Scale on Scale en ${keyName}: Compás 1 recorre la escala bebop de ${keyName} y Compás 2 superpone la escala bebop desde la 5ª (${NOTE_NAMES[(rootPc + 7) % 12]}).`,
      events: seq.map((s) => nEv(base + s, "8")),
    };
  }
  if (options.useUserOverrides && options.vol3Mode === "chromatic_approach") {
    const seq = [1, 3, 4, 7, 6, 8, 7, 11, 10, 13, 12, 9, 6, 5, 4, 0];
    return {
      volumeId: 3,
      chapterId,
      badge: "Vol. 3 · Aprox. Cromáticas",
      timeSignature: "4/4",
      recommendedVol3Mode: "chromatic_approach",
      instruction: `Aproximaciones cromáticas y enclosures sobre notas del acorde de ${keyName}maj7: rodeá 3ª, 5ª, 7ª y 8ª entrando por semitono superior e inferior.`,
      events: seq.map((s) => nEv(base + s, "8")),
    };
  }

  const mk = (
    badge: string,
    instruction: string,
    events: AdaptiveScoreEvent[],
    recommendedVol3Mode: "chapter" | "scale_on_scale" | "chromatic_approach" = "chapter"
  ): ChapterMusicalExercise => ({
    volumeId: 3,
    chapterId,
    badge,
    instruction,
    timeSignature: "4/4",
    recommendedVol3Mode,
    events,
  });

  if (id === "bg_v3_01_introduction") {
    const seq = [12, 11, 10, 9, 7, 5, 4, 2, 0, 4, 7, 10, 9, 7, 5, 4];
    return mk(
      "Intro · Flujo Bebop",
      `Introducción a la línea de jazz en ${keyName}: bajá por la escala bebop de 8 notas para que las notas del acorde caigan siempre en tiempos fuertes (1, 2, 3, 4).`,
      seq.map((s) => nEv(base + s, "8"))
    );
  }
  if (id === "bg_v3_02_major_and_dominant_bebop_scales") {
    // Bar 1: Major Bebop (1-2-3-4-5-#5-6-7), Bar 2: Dominant Bebop descending (8-7-b7-6-5-4-3-2)
    const seq = [0, 2, 4, 5, 7, 8, 9, 11, 12, 11, 10, 9, 7, 5, 4, 2];
    return mk(
      "Cap. 1 · Bebop Mayor y Dominante",
      `Compás 1: Escala Bebop Mayor de ${keyName} (agrega ♯5/♭6 entre 5ª y 6ª). Compás 2: Escala Bebop Dominante descendente (agrega 7ª mayor entre 8ª y ♭7).`,
      seq.map((s) => nEv(base + s, "8"))
    );
  }
  if (id === "bg_v3_03_tonic_minor_and_dom7b9b13_bop_sc") {
    // Bar 1: Tonic Minor Bebop (1-2-b3-4-5-b6-6-7), Bar 2: 7b9b13 Bop descending (8-b7-b6-5-4-3-b2-1)
    const seq = [0, 2, 3, 5, 7, 8, 9, 11, 12, 10, 8, 7, 5, 4, 1, 0];
    return mk(
      "Cap. 2 · Menor Tónica y 7♭9♭13",
      `Compás 1: Escala Bebop Menor Tónica de ${keyName} (1-2-♭3-4-5-♭6-6-7). Compás 2: Escala Bebop 7♭9♭13 resolviendo la tensión ♭13 y ♭9 hacia la tónica.`,
      seq.map((s) => nEv(base + s, "8"))
    );
  }
  if (id === "bg_v3_04_scale_segments_using_5_or_7_note") {
    // 5-note segment + quarter rest/landing, then 7-note bebop segment + eighth rest
    const evs: AdaptiveScoreEvent[] = [
      nEv(base + 0, "8"), nEv(base + 2, "8"), nEv(base + 4, "8"), nEv(base + 5, "8"), nEv(base + 7, "q"), rEv("q"),
      nEv(base + 12, "8"), nEv(base + 11, "8"), nEv(base + 10, "8"), nEv(base + 9, "8"), nEv(base + 7, "8"), nEv(base + 5, "8"), nEv(base + 4, "8"), rEv("8"),
    ];
    return mk(
      "Cap. 3 · Segmentos de 5 y 7 Notas",
      `Recortá la escala bebop en segmentos musicales breves: Compás 1 usa un segmento ascendente de 5 notas con pausa; Compás 2 un segmento descendente de 7 notas.`,
      evs
    );
  }
  if (id === "bg_v3_05_harmonic_anticipation") {
    // Anticipate chord tone on beat 4& (8th note before barline!)
    const evs: AdaptiveScoreEvent[] = [
      nEv(base + 2, "8"), nEv(base + 5, "8"), nEv(base + 9, "8"), nEv(base + 12, "8"),
      nEv(base + 11, "8"), nEv(base + 9, "8"), nEv(base + 7, "8"), nEv(base + 11, "8", `${pcName(base + 11)}*`, ">"),
      nEv(base + 11, "q"), nEv(base + 9, "8"), nEv(base + 7, "8"),
      nEv(base + 5, "8"), nEv(base + 4, "8"), nEv(base + 2, "8"), nEv(base + 4, "8", `${pcName(base + 4)}*`, ">"),
    ];
    return mk(
      "Cap. 4 · Anticipación Armónica",
      `Adelantá la nota guía del acorde siguiente exactamente en el "y" del tiempo 4 (corchea marcada con >) antes de cruzar la barra de compás.`,
      evs
    );
  }
  if (id === "bg_v3_06_bop_scale_modes") {
    // Starting on 3rd (E) then 5th (G) of Bebop Major/Dom
    const seq = [4, 5, 7, 8, 9, 11, 12, 14, 16, 14, 12, 11, 10, 9, 7, 5];
    return mk(
      "Cap. 5 · Modos Bebop (3ª y 5ª)",
      `Iniciá la escala bebop de ${keyName} desde la 3ª (tiempo 1) y desde la 5ª manteniendo la nota cromática de paso para alinear el acorde en cada tiempo fuerte.`,
      seq.map((s) => nEv(base + s, "8"))
    );
  }
  if (id === "bg_v3_07_bop_scale_modes_for_tonic_minor") {
    const seq = [3, 5, 7, 8, 9, 11, 12, 14, 10, 8, 7, 5, 4, 1, 0, 3];
    return mk(
      "Cap. 6 · Modos Menor y 7♭9♭13",
      `Comenzá desde la ♭3 en ${keyName}m(Maj7) (Compás 1) y desde la ♭7 sobre el dominante 7♭9♭13 (Compás 2) para enlazar II–V–i menores con fluidez.`,
      seq.map((s) => nEv(base + s, "8"))
    );
  }
  if (id === "bg_v3_08_bop_scales_starting_on_the_9th") {
    // Starts explicitly on 9th (2) with chromatic alignment
    const seq = [2, 1, 0, 11, 9, 8, 7, 5, 4, 2, 4, 5, 7, 8, 9, 11];
    return mk(
      "Cap. 7 · Empezando en la 9ª",
      `Arrancá la escala bebop de ${keyName} exactamente en la 9ª (${NOTE_NAMES[(rootPc + 2) % 12]}): inserta el semitono de paso (♭9) al bajar para que la tónica caiga en el tiempo 2.`,
      seq.map((s) => nEv(base + s, "8"))
    );
  }
  if (id === "bg_v3_09_bop_scales_starting_on_the_11th") {
    // Starts explicitly on 11th (5) descending cleanly into 3rd & root
    const seq = [5, 4, 2, 1, 0, 11, 10, 9, 7, 5, 4, 2, 0, 4, 7, 11];
    return mk(
      "Cap. 8 · Empezando en la 11ª",
      `Iniciá la línea bebop de ${keyName} desde la 11ª (${NOTE_NAMES[(rootPc + 5) % 12]}), resolviendo de inmediato a la 3ª y ajustando con cromatismo para no perder los downbeats.`,
      seq.map((s) => nEv(base + s, "8"))
    );
  }
  if (id === "bg_v3_10_bop_scales_starting_on_the_13th") {
    // Starts explicitly on 13th (9)
    const seq = [9, 8, 7, 5, 4, 2, 1, 0, 9, 11, 12, 11, 10, 9, 7, 4];
    return mk(
      "Cap. 9 · Empezando en la 13ª",
      `Arrancá desde la 13ª (${NOTE_NAMES[(rootPc + 9) % 12]}) bajando por ♭6→5→4→3→2→♭2→1 para cuadrar las notas del acorde de ${keyName} en cada pulso fuerte.`,
      seq.map((s) => nEv(base + s, "8"))
    );
  }
  if (id === "bg_v3_11_across_the_bar_line") {
    // Continuous unbroken ascending/descending line across barline (Dm7 -> G7 -> Cmaj7)
    const seq = [2, 4, 5, 7, 9, 10, 11, 12, 14, 16, 17, 16, 14, 12, 11, 9];
    return mk(
      "Cap. 10 · Cruzar la Barra de Compás",
      `Cruzá la barra de compás SIN cortar la dirección melódica: seguí subiendo de ${NOTE_NAMES[(rootPc + 11) % 12]} (4&) hacia ${NOTE_NAMES[(rootPc + 2) % 12]} (tiempo 1 del Compás 2).`,
      seq.map((s) => nEv(base + s, "8"))
    );
  }
  if (id === "bg_v3_12_rhythmic_variations") {
    const evs: AdaptiveScoreEvent[] = [
      nEv(base + 12, "q"), nEv(base + 11, "8"), nEv(base + 10, "8"), rEv("8"), nEv(base + 9, "8"), nEv(base + 7, "q"),
      nEv(base + 5, "8"), nEv(base + 4, "8"), nEv(base + 2, "q"), nEv(base + 4, "8"), nEv(base + 7, "8"), nEv(base + 12, "q"),
    ];
    return mk(
      "Cap. 11 · Variaciones Rítmicas Bebop",
      `Rompé el flujo parejo de corcheas intercalando negras y contratiempos en la escala bebop de ${keyName} para acentuar el swing natural.`,
      evs
    );
  }
  if (id === "bg_v3_13_melodic_variations_approaching_a") {
    // Tag notes approaching and leaving the bop scale
    const seq = [3, 4, 5, 7, 9, 10, 11, 12, 15, 13, 14, 12, 11, 9, 6, 7];
    return mk(
      "Cap. 12 · Tag Notes (Adornos)",
      `Entrá y salí de la escala bebop con "Tag Notes" (bordaduras cromáticas inferiores/superiores como ♭3→3 y ♯9→♭9→9) para enriquecer la frase.`,
      seq.map((s) => nEv(base + s, "8"))
    );
  }
  if (id === "bg_v3_14_ten_note_bop_scales") {
    // Authentic Ten-Note Bop Scale (1-2-b3-3-4-5-#5-6-b7-7-8)
    const seq = [0, 2, 3, 4, 5, 7, 8, 9, 10, 11, 12, 11, 10, 9, 7, 4];
    return mk(
      "Cap. 13 · Escala Bebop de 10 Notas",
      `Tocá la Ten-Note Bop Scale de ${keyName} (agrega ♭3, ♯5 y ♭7 como pasos cromáticos: 1-2-♭3-3-4-5-♯5-6-♭7-7-8) manteniendo corcheas fluidas.`,
      seq.map((s) => nEv(base + s, "8"))
    );
  }
  if (id === "bg_v3_15_practice_grids") {
    // Practice Grid: Ascending arpeggio + Descending Bebop Scale
    const seq = [0, 4, 7, 11, 12, 11, 10, 9, 2, 5, 9, 12, 11, 10, 9, 7];
    return mk(
      "Cap. 14 · Practice Grids",
      `Grilla combinada en ${keyName}: subí por arpegio (1-3-5-7) en la primera mitad de cada compás y bajá por escala bebop en la segunda mitad.`,
      seq.map((s) => nEv(base + s, "8"))
    );
  }
  if (id === "bg_v3_16_crossing_the_bar_line_and_changi") {
    // Ascends to beat 4&, pivots on beat 1 of bar 2 and descends
    const seq = [0, 2, 4, 5, 7, 8, 9, 11, 12, 10, 9, 7, 5, 4, 2, 0];
    return mk(
      "Cap. 15 · Cruzar Barra y Girar",
      `Subí continuamente hasta el último octavo del Compás 1 (${NOTE_NAMES[(rootPc + 11) % 12]} en 4&), apoyá la cima en el tiempo 1 del Compás 2 y cambiá de dirección descendiendo.`,
      seq.map((s) => nEv(base + s, "8"))
    );
  }
  if (id === "bg_v3_17_scale_on_scale") {
    // Scale on Scale superposition: Bar 1 C bop, Bar 2 G bop (or F#m/D superimposition)
    const seq = [0, 2, 4, 5, 7, 8, 9, 11, 14, 12, 11, 9, 7, 6, 4, 2];
    return mk(
      "Cap. 16 · Scale on Scale",
      `Superponé dos escalas bebop en la misma progresión: Compás 1 en ${keyName} Bebop Mayor y Compás 2 cambiando a ${NOTE_NAMES[(rootPc + 7) % 12]} Bebop (destaca 9ª, ♯11 y 13ª).`,
      seq.map((s) => nEv(base + s, "8")),
      "scale_on_scale"
    );
  }

  // Cap. 17: Skipping Notes of the Bop Scale (bg_v3_18_skipping_notes_of_the_bop_scale)
  const seq = [0, 4, 2, 5, 7, 11, 8, 12, 11, 7, 10, 5, 9, 4, 7, 0];
  return mk(
    "Cap. 17 · Saltar Notas Bebop",
    `Salteá notas internas de la escala bebop de ${keyName} creando saltos de 3ªs y 4ªs sin perder los pasos cromáticos que definen el lenguaje bebop.`,
    seq.map((s) => nEv(base + s, "8"))
  );
}

function resolveVol4Chapter(chapterId: string, rootPc: number): ChapterMusicalExercise {
  const base = 60 + rootPc;
  const keyName = NOTE_NAMES[rootPc];
  const id = chapterId.toLowerCase();
  // Diatonic major/dorian melody pitch pool for rhythm realizations
  const sc = [0, 2, 4, 5, 7, 9, 11, 12, 14, 16, 12, 9, 7, 5, 4, 2, 0];
  const p = (i: number) => base + sc[((i % sc.length) + sc.length) % sc.length];

  const mk = (
    badge: string,
    instruction: string,
    events: AdaptiveScoreEvent[],
    timeSignature = "4/4",
    beamSize?: number
  ): ChapterMusicalExercise => ({
    volumeId: 4,
    chapterId,
    badge,
    instruction,
    timeSignature,
    beamSize,
    events,
  });

  if (id === "bg_v4_01_notes_per_bar") {
    return mk(
      "Cap. 1 · Notas por Compás (2 vs 4)",
      `Controlá la densidad exacta por compás en ${keyName}: Compás 1 toca exactamente 2 notas (blancas); Compás 2 pasa a 4 notas (negras) con pulso interno firme.`,
      [nEv(p(0), "h"), nEv(p(4), "h"), nEv(p(2), "q"), nEv(p(4), "q"), nEv(p(5), "q"), nEv(p(7), "q")]
    );
  }
  if (id === "bg_v4_02_22_rhythms") {
    return mk(
      "Cap. 2 · Los 22 Ritmos Base",
      `Practicá la matriz de los 22 ritmos esenciales de Bergonzi combinando negra + par de corcheas + silencio + síncopa en ${keyName}.`,
      [
        nEv(p(0), "q"), nEv(p(2), "8"), nEv(p(4), "8"), rEv("q"), nEv(p(5), "8"), nEv(p(4), "8"),
        rEv("8"), nEv(p(2), "8", undefined, ">"), nEv(p(4), "q"), nEv(p(7), "8"), nEv(p(5), "8"), nEv(p(4), "q"),
      ]
    );
  }
  if (id === "bg_v4_03_eighth_note_rhythms") {
    return mk(
      "Cap. 3 · Ritmos de Corcheas",
      `Alterná bloques de corcheas con silencios de corchea en tiempos débiles y fuertes para interiorizar el grid de 8 subdivisiones por compás.`,
      [
        nEv(p(0), "8"), nEv(p(2), "8"), rEv("8"), nEv(p(4), "8"), nEv(p(5), "8"), rEv("8"), nEv(p(7), "8"), nEv(p(9), "8"),
        rEv("8"), nEv(p(7), "8"), nEv(p(5), "8"), nEv(p(4), "8"), rEv("8"), nEv(p(2), "8"), nEv(p(4), "8"), rEv("8"),
      ]
    );
  }
  if (id === "bg_v4_04_playing_five_consecutive_eighth") {
    return mk(
      "Cap. 4 · 5 Corcheas Consecutivas",
      `Tocá exactamente 5 corcheas seguidas y cortá limpio dejando 3 corcheas de silencio (1& + 1 negra) antes de atacar el siguiente grupo de 5.`,
      [
        nEv(p(0), "8"), nEv(p(2), "8"), nEv(p(4), "8"), nEv(p(5), "8"), nEv(p(7), "8"), rEv("8"), rEv("q"),
        rEv("8"), nEv(p(9), "8"), nEv(p(7), "8"), nEv(p(5), "8"), nEv(p(4), "8"), nEv(p(2), "8"), rEv("q"),
      ]
    );
  }
  if (id === "bg_v4_05_playing_six_consecutive_eighth_n") {
    return mk(
      "Cap. 5 · 6 Corcheas Consecutivas",
      `Encadená exactamente 6 corcheas seguidas seguidas de silencio de negra (Compás 1) y desplazá el inicio al tiempo 2 en Compás 2.`,
      [
        nEv(p(0), "8"), nEv(p(1), "8"), nEv(p(2), "8"), nEv(p(4), "8"), nEv(p(5), "8"), nEv(p(7), "8"), rEv("q"),
        rEv("q"), nEv(p(9), "8"), nEv(p(7), "8"), nEv(p(5), "8"), nEv(p(4), "8"), nEv(p(2), "8"), nEv(p(0), "8"),
      ]
    );
  }
  if (id === "bg_v4_06_playing_seven_consecutive_eighth") {
    return mk(
      "Cap. 6 · 7 Corcheas Consecutivas",
      `Ejecutá frases largas de 7 corcheas continuas dejando únicamente 1 silencio de corchea para respirar y desplazar la entrada siguiente.`,
      [
        nEv(p(0), "8"), nEv(p(2), "8"), nEv(p(4), "8"), nEv(p(5), "8"), nEv(p(7), "8"), nEv(p(9), "8"), nEv(p(11), "8"), rEv("8"),
        rEv("8"), nEv(p(7), "8"), nEv(p(5), "8"), nEv(p(4), "8"), nEv(p(2), "8"), nEv(p(1), "8"), nEv(p(2), "8"), nEv(p(0), "8"),
      ]
    );
  }
  if (id === "bg_v4_07_playing_three_consecutive_eighth") {
    return mk(
      "Cap. 7 · 3 Corcheas Consecutivas",
      `Agrupá células de 3 corcheas + silencio de corchea creando un motivo corto muy percusivo y desplazable a cualquier punto del compás.`,
      [
        nEv(p(0), "8"), nEv(p(2), "8"), nEv(p(4), "8"), rEv("8"), nEv(p(5), "8"), nEv(p(7), "8"), nEv(p(9), "8"), rEv("8"),
        rEv("8"), nEv(p(7), "8"), nEv(p(5), "8"), nEv(p(4), "8"), rEv("8"), nEv(p(2), "8"), nEv(p(4), "8"), nEv(p(0), "8"),
      ]
    );
  }
  if (id === "bg_v4_08_playing_two_consecutive_eighth_n") {
    return mk(
      "Cap. 8 · 2 Corcheas + Silencios",
      `Tocá pares de 2 corcheas consecutivas separados por silencios de negra y corchea para dominar el fraseo cortado ("short bursts") del jazz moderno.`,
      [
        nEv(p(0), "8"), nEv(p(4), "8"), rEv("q"), nEv(p(5), "8"), nEv(p(7), "8"), rEv("q"),
        rEv("8"), nEv(p(9), "8"), nEv(p(7), "8"), rEv("8"), rEv("8"), nEv(p(4), "8"), nEv(p(2), "8"), rEv("8"),
      ]
    );
  }
  if (id === "bg_v4_09_triplet_groupings") {
    return mk(
      "Cap. 9 · Agrupaciones de Tresillos (12/8)",
      `Sentí la subdivisión ternaria de 3 corcheas de tresillo por pulso (escrito en 12/8): tocá grupos completos de 3 con acento en la primera nota de cada pulso.`,
      [
        nEv(p(0), "8", undefined, ">"), nEv(p(2), "8"), nEv(p(4), "8"),
        nEv(p(5), "8", undefined, ">"), nEv(p(7), "8"), nEv(p(9), "8"),
        nEv(p(7), "8", undefined, ">"), nEv(p(5), "8"), nEv(p(4), "8"),
        nEv(p(2), "8", undefined, ">"), nEv(p(4), "8"), nEv(p(0), "8"),
      ],
      "12/8",
      3
    );
  }
  if (id === "bg_v4_10_five_consecutive_eighth_note_tri") {
    return mk(
      "Cap. 10 · 5 Tresillos Consecutivos",
      `En subdivisión ternaria (12/8), tocá exactamente 5 corcheas de tresillo seguidas + silencio de corchea para que el segundo grupo arranque desplazado.`,
      [
        nEv(p(0), "8", undefined, ">"), nEv(p(2), "8"), nEv(p(4), "8"), nEv(p(5), "8"), nEv(p(7), "8"), rEv("8"),
        nEv(p(9), "8", undefined, ">"), nEv(p(7), "8"), nEv(p(5), "8"), nEv(p(4), "8"), nEv(p(2), "8"), rEv("8"),
      ],
      "12/8",
      3
    );
  }
  if (id === "bg_v4_11_six_consecutive_eighth_note_trip") {
    return mk(
      "Cap. 11 · 6 Tresillos Consecutivos",
      `Ejecutá cadenas de 6 tresillos de corchea seguidos (2 pulsos completos) + 3 silencios + remate de 3 notas en compás compuesto de 12/8.`,
      [
        nEv(p(0), "8", undefined, ">"), nEv(p(1), "8"), nEv(p(2), "8"), nEv(p(4), "8"), nEv(p(5), "8"), nEv(p(7), "8"),
        rEv("q"), rEv("8"), nEv(p(9), "8"), nEv(p(7), "8"), nEv(p(4), "8"),
      ],
      "12/8",
      3
    );
  }
  if (id === "bg_v4_12_seven_consecutive_eighth_note_tr") {
    return mk(
      "Cap. 12 · 7 Tresillos Consecutivos",
      `Sostené 7 tresillos de corchea seguidos cruzando el centro del compás y dejá 5 corcheas ternarias de respiro y respuesta.`,
      [
        nEv(p(0), "8", undefined, ">"), nEv(p(2), "8"), nEv(p(4), "8"), nEv(p(5), "8"), nEv(p(7), "8"), nEv(p(9), "8"), nEv(p(11), "8"),
        rEv("8"), rEv("8"), nEv(p(7), "8"), nEv(p(4), "8"), nEv(p(0), "8"),
      ],
      "12/8",
      3
    );
  }
  if (id === "bg_v4_13_three_consecutive_eighth_note_tr") {
    return mk(
      "Cap. 13 · 3 Tresillos + Silencios",
      `Aislá ráfagas cortas de 3 tresillos de corchea alternadas con silencios de tresillo para controlar la precisión de cada entrada ternaria.`,
      [
        nEv(p(0), "8"), nEv(p(4), "8"), nEv(p(7), "8"), rEv("q"), rEv("8"),
        nEv(p(9), "8"), nEv(p(7), "8"), nEv(p(4), "8"), rEv("q"), rEv("8"),
      ],
      "12/8",
      3
    );
  }
  if (id === "bg_v4_14_mixing_up_different_groups_of_co") {
    return mk(
      "Cap. 14 · Mezclando Grupos (2 + 3 + 5)",
      `Combiná en el mismo ejercicio grupos de distinta longitud: 2 corcheas + silencio + 3 corcheas (Compás 1) y luego 5 corcheas seguidas (Compás 2).`,
      [
        nEv(p(0), "8"), nEv(p(4), "8"), rEv("8"), nEv(p(5), "8"), nEv(p(7), "8"), nEv(p(9), "8"), rEv("q"),
        rEv("8"), nEv(p(7), "8"), nEv(p(5), "8"), nEv(p(4), "8"), nEv(p(2), "8"), nEv(p(0), "8"), rEv("q"),
      ]
    );
  }
  if (id === "bg_v4_15_consecutive_16th_notes") {
    return mk(
      "Cap. 15 · Semicorcheas Consecutivas",
      `Subí al doble tiempo real tocando ráfagas de 4 semicorcheas (double-time bursts) alternadas con negras y silencios en 4/4.`,
      [
        nEv(p(0), "16"), nEv(p(2), "16"), nEv(p(4), "16"), nEv(p(5), "16"), nEv(p(7), "q"),
        nEv(p(9), "16"), nEv(p(7), "16"), nEv(p(5), "16"), nEv(p(4), "16"), rEv("q"),
        nEv(p(2), "16"), nEv(p(4), "16"), nEv(p(5), "16"), nEv(p(7), "16"),
        nEv(p(9), "16"), nEv(p(11), "16"), nEv(p(7), "16"), nEv(p(4), "16"), nEv(p(0), "h"),
      ]
    );
  }
  if (id === "bg_v4_16_hemiolas") {
    // 3-eighth hemiola cycle across 4/4 (groups of 3 eighths: 3+3+2 | 1+3+3+1)
    return mk(
      "Cap. 16 · Hemiolas (3 sobre 4/4)",
      `Superponé un ciclo de 3 corcheas (acento > cada 3 notas) sobre el compás de 4/4 para crear la ilusión polirrítmica de 3 contra 4.`,
      [
        nEv(p(0), "8", `${pcName(p(0))}>`, ">"), nEv(p(2), "8"), nEv(p(4), "8"),
        nEv(p(5), "8", `${pcName(p(5))}>`, ">"), nEv(p(7), "8"), nEv(p(9), "8"),
        nEv(p(7), "8", `${pcName(p(7))}>`, ">"), nEv(p(5), "8"),
        nEv(p(4), "8"), nEv(p(2), "8", `${pcName(p(2))}>`, ">"), nEv(p(4), "8"), nEv(p(7), "8"),
        nEv(p(9), "8", `${pcName(p(9))}>`, ">"), nEv(p(7), "8"), nEv(p(4), "8"), nEv(p(0), "8", `${pcName(p(0))}>`, ">"),
      ]
    );
  }
  if (id === "bg_v4_17_5_4_rhythms_over_4_4") {
    return mk(
      "Cap. 17 · Ritmos de 5/4 (3+2)",
      `Sentí el ciclo asimétrico de 5 negras por compás (agrupado 3+2) para luego superponer frases de 5 tiempos flotando sobre un 4/4 fijo.`,
      [
        nEv(p(0), "q", undefined, ">"), nEv(p(2), "8"), nEv(p(4), "8"), nEv(p(5), "q"),
        nEv(p(7), "8", undefined, ">"), nEv(p(9), "8"), nEv(p(7), "q"),
        nEv(p(5), "q", undefined, ">"), nEv(p(4), "8"), nEv(p(2), "8"), rEv("q"),
        nEv(p(4), "8", undefined, ">"), nEv(p(7), "8"), nEv(p(0), "q"),
      ],
      "5/4"
    );
  }
  if (id === "bg_v4_18_7_4_rhythms_over_4_4") {
    return mk(
      "Cap. 18 · Ritmos de 7/4 (4+3)",
      `Recorré una frase completa en 7/4 (subdividida 4+3) manteniendo los acentos internos para dominar ciclos de 7 tiempos sobre 4/4.`,
      [
        nEv(p(0), "q", undefined, ">"), nEv(p(2), "8"), nEv(p(4), "8"), nEv(p(5), "q"), nEv(p(7), "8"), nEv(p(9), "8"),
        nEv(p(7), "q", undefined, ">"), nEv(p(5), "8"), nEv(p(4), "8"), nEv(p(0), "q"),
      ],
      "7/4"
    );
  }
  if (id === "bg_v4_19_4_4_rhythms_over_3_4") {
    return mk(
      "Cap. 19 · 4/4 sobre 3/4 (Polimetría)",
      `Sobre compás de 3/4, acentuá un patrón de 4 corcheas/negras que cruza la barra (4 sobre 3) hasta resolver de vuelta al tiempo 1.`,
      [
        nEv(p(0), "q", `${pcName(p(0))}>`, ">"), nEv(p(2), "8"), nEv(p(4), "8"), nEv(p(5), "q"),
        nEv(p(7), "q"), nEv(p(9), "q", `${pcName(p(9))}>`, ">"), nEv(p(7), "8"), nEv(p(4), "8"),
        nEv(p(2), "q"), nEv(p(4), "q"), nEv(p(0), "q", `${pcName(p(0))}>`, ">"),
      ],
      "3/4"
    );
  }
  if (id === "bg_v4_20_in_the_pocket") {
    return mk(
      "Cap. 20 · Síncopas In the Pocket",
      `Atacá consistentemente los contratiempos ("y" de 1, 2, 3 y 4) precedidos por silencio de corchea para clavar el groove swing "in the pocket".`,
      [
        rEv("8"), nEv(p(0), "8", undefined, ">"), nEv(p(4), "q"), rEv("8"), nEv(p(7), "8", undefined, ">"), nEv(p(5), "q"),
        rEv("8"), nEv(p(4), "8", undefined, ">"), nEv(p(2), "8"), nEv(p(4), "8"), rEv("8"), nEv(p(7), "8", undefined, ">"), nEv(p(0), "q"),
      ]
    );
  }
  if (id === "bg_v4_21_half_time_quarter_note_triplet_f") {
    return mk(
      "Cap. 21 · Half-Time / Sensación 3:2",
      `Relajá el pulso a la mitad (blancas y negras amplias con respiración) preparando el fraseo de tresillos de negra sobre 4/4.`,
      [
        nEv(p(0), "h"), nEv(p(4), "q"), nEv(p(7), "q"),
        rEv("q"), nEv(p(9), "h"), nEv(p(7), "q"),
      ]
    );
  }
  if (id === "bg_v4_22_time_zones_polyrhythms") {
    return mk(
      "Cap. 22 · Time Zones (Polirritmias)",
      `Alterná zonas de subdivisión dentro de la misma frase: negras (Compás 1 tiempos 1–2) → corcheas (3–4) → semicorcheas (Compás 2).`,
      [
        nEv(p(0), "q"), nEv(p(4), "q"), nEv(p(5), "8"), nEv(p(7), "8"), nEv(p(9), "8"), nEv(p(7), "8"),
        nEv(p(5), "16"), nEv(p(4), "16"), nEv(p(2), "16"), nEv(p(4), "16"), nEv(p(7), "q"), nEv(p(9), "8"), nEv(p(7), "8"), nEv(p(0), "q"),
      ]
    );
  }
  if (id === "bg_v4_23_more_time_zones") {
    return mk(
      "Cap. 23 · Más Zonas de Tiempo",
      `Desplazá acentos de 5 corcheas frente a ráfagas de semicorcheas manteniendo invariable el pulso interno de negras.`,
      [
        nEv(p(0), "8", undefined, ">"), nEv(p(2), "8"), nEv(p(4), "8"), nEv(p(5), "8"), nEv(p(7), "8"),
        nEv(p(9), "8", undefined, ">"), nEv(p(7), "8"), nEv(p(5), "8"),
        nEv(p(4), "16"), nEv(p(5), "16"), nEv(p(7), "16"), nEv(p(9), "16"), rEv("q"), nEv(p(7), "8"), nEv(p(4), "8"), nEv(p(0), "q"),
      ]
    );
  }
  if (id === "bg_v4_24_broken_quintuplets_septuplets_an") {
    return mk(
      "Cap. 24 · Quintillos y Septillos Quebrados",
      `Practicá agrupaciones irregulares quebradas (células de 5 y 7 semicorcheas con silencios internos) para imitar la fluidez de quintillos/septillos rotos.`,
      [
        nEv(p(0), "16", undefined, ">"), nEv(p(2), "16"), nEv(p(4), "16"), nEv(p(5), "16"), nEv(p(7), "16"), rEv("16"), nEv(p(9), "8"),
        nEv(p(7), "16", undefined, ">"), nEv(p(5), "16"), nEv(p(4), "16"), rEv("16"), nEv(p(2), "q"),
        nEv(p(0), "16", undefined, ">"), nEv(p(2), "16"), nEv(p(4), "16"), nEv(p(5), "16"), nEv(p(7), "16"), nEv(p(9), "16"), nEv(p(11), "16"), rEv("16"),
        nEv(p(12), "q"), nEv(p(7), "q"),
      ]
    );
  }
  if (id === "bg_v4_25_switching_gears") {
    return mk(
      "Cap. 25 · Switching Gears (Cambio de Marcha)",
      `Cambiá instantáneamente de velocidad rítmica en cada pulso: blanca → negras → corcheas → semicorcheas sin acelerar el metrónomo.`,
      [
        nEv(p(0), "h"), nEv(p(4), "q"), nEv(p(7), "q"),
        nEv(p(9), "8"), nEv(p(7), "8"), nEv(p(5), "8"), nEv(p(4), "8"),
        nEv(p(2), "16"), nEv(p(4), "16"), nEv(p(5), "16"), nEv(p(7), "16"), nEv(p(12), "q"),
      ]
    );
  }
  if (id === "bg_v4_26_contraction_and_expansion") {
    return mk(
      "Cap. 26 · Contracción y Expansión",
      `Expandí un motivo de 3 notas desde semicorcheas hacia corcheas y luego negras (expansión), o comprimilo a la inversa (contracción).`,
      [
        nEv(p(0), "q"), nEv(p(4), "q"), nEv(p(7), "q"), rEv("q"),
        nEv(p(0), "8"), nEv(p(4), "8"), nEv(p(7), "8"), rEv("8"),
        nEv(p(0), "16"), nEv(p(4), "16"), nEv(p(7), "16"), rEv("16"), nEv(p(12), "q"),
      ]
    );
  }
  if (id === "bg_v4_27_downbeat_upbeat_quarter_note_pla") {
    return mk(
      "Cap. 27 · Negras Downbeat vs. Upbeat",
      `Compás 1: negras firmes a tierra (downbeats 1 y 3 con silencios de negra en 2 y 4). Compás 2: negras desplazadas en tiempos 2 y 4 (upbeats con silencios en 1 y 3).`,
      [
        nEv(p(0), "q", `${pcName(p(0))}↓`, ">"), rEv("q"), nEv(p(4), "q", `${pcName(p(4))}↓`, ">"), rEv("q"),
        rEv("q"), nEv(p(7), "q", `${pcName(p(7))}↑`, ">"), rEv("q"), nEv(p(9), "q", `${pcName(p(9))}↑`, ">"),
      ]
    );
  }
  if (id === "bg_v4_28_the_half_note_quarter_note_and_d") {
    return mk(
      "Cap. 28 · Blanca, Negra y Negra con Puntillo",
      `Esculpí líneas cantables combinando blanca, negra y efecto de negra con puntillo (negra + corchea ligada/resolución en contratiempo).`,
      [
        nEv(p(0), "h"), nEv(p(4), "q"), nEv(p(7), "q"),
        nEv(p(9), "q"), nEv(p(7), "8"), nEv(p(5), "8"), nEv(p(4), "h"),
      ]
    );
  }
  if (id === "bg_v4_29_accents") {
    return mk(
      "Cap. 29 · Acentos Dinámicos",
      `Tocá corcheas continuas en ${keyName} acentuando exclusivamente las notas marcadas con > (tiempos débiles 1&, 3&, 4&) para generar propulsión swing.`,
      [
        nEv(p(0), "8"), nEv(p(2), "8", `${pcName(p(2))}>`, ">"), nEv(p(4), "8"), nEv(p(5), "8"),
        nEv(p(7), "8"), nEv(p(9), "8", `${pcName(p(9))}>`, ">"), nEv(p(7), "8"), nEv(p(5), "8", `${pcName(p(5))}>`, ">"),
        nEv(p(4), "8"), nEv(p(2), "8", `${pcName(p(2))}>`, ">"), nEv(p(4), "8"), nEv(p(7), "8"),
        nEv(p(9), "8"), nEv(p(11), "8", `${pcName(p(11))}>`, ">"), nEv(p(7), "8"), nEv(p(0), "8"),
      ]
    );
  }
  if (id === "bg_v4_30_feeling_the_music_in_1_2_or_4") {
    return mk(
      "Cap. 30 · Sentir en 1, en 2 o en 4",
      `Experimentá el mismo compás sintiendo un solo apoyo por compás (redonda/en 1) y luego dos apoyos amplios (blancas/en 2) para ganar amplitud de frase.`,
      [nEv(p(0), "w", `${pcName(p(0))} (en 1)`), nEv(p(4), "h", `${pcName(p(4))} (en 2)`), nEv(p(7), "h")]
    );
  }
  if (id === "bg_v4_31_the_metronome") {
    return mk(
      "Cap. 31 · Metrónomo en 2 y 4",
      `Imaginá el clic del metrónomo únicamente en los tiempos 2 y 4 (silencios/acentos de backbeat) mientras fraseás corcheas en ${keyName}.`,
      [
        rEv("q"), nEv(p(4), "8", undefined, ">"), nEv(p(5), "8"), nEv(p(7), "q"), nEv(p(9), "8", undefined, ">"), nEv(p(7), "8"),
        rEv("q"), nEv(p(5), "8", undefined, ">"), nEv(p(4), "8"), nEv(p(2), "8"), nEv(p(4), "8"), nEv(p(0), "q", undefined, ">"),
      ]
    );
  }
  if (id === "bg_v4_32_rhythmizing_scale_sequences") {
    return mk(
      "Cap. 32 · Ritmizando Secuencias Escalares",
      `Aplicá un patrón rítmico fijo (corchea-corchea-negra + contratiempo) a una secuencia diatónica ascendente de ${keyName} para convertir escalas en solos.`,
      [
        nEv(p(0), "8"), nEv(p(2), "8"), nEv(p(4), "q"), rEv("8"), nEv(p(2), "8"), nEv(p(4), "8"), nEv(p(5), "8"),
        nEv(p(4), "8"), nEv(p(5), "8"), nEv(p(7), "q"), rEv("8"), nEv(p(5), "8"), nEv(p(7), "8"), nEv(p(9), "8"),
      ]
    );
  }

  // Cap. 33: Conceptual Practice & Rhythmic Grammar (bg_v4_33_conceptual_practice_and_rhythmic)
  return mk(
    "Cap. 33 · Gramática Rítmica Integral",
    `Integración final del Vol. 4: combiná llamada sincopada (Compás 1) con respuesta de semicorcheas y resolución larga en ${keyName} (Compás 2).`,
    [
      rEv("8"), nEv(p(0), "8"), nEv(p(4), "8"), nEv(p(7), "8"), nEv(p(9), "q"), rEv("q"),
      nEv(p(7), "16"), nEv(p(5), "16"), nEv(p(4), "16"), nEv(p(2), "16"), nEv(p(4), "8"), nEv(p(7), "8"), nEv(p(12), "h"),
    ]
  );
}

function resolveVol5Chapter(chapterId: string, rootPc: number): ChapterMusicalExercise {
  const base = 60 + rootPc;
  const keyName = NOTE_NAMES[rootPc];
  const id = chapterId.toLowerCase();

  const mk = (
    badge: string,
    instruction: string,
    events: AdaptiveScoreEvent[]
  ): ChapterMusicalExercise => ({
    volumeId: 5,
    chapterId,
    badge,
    instruction,
    timeSignature: "4/4",
    events,
  });

  if (id === "bg_v5_01_introduction_suggested_uses_and") {
    const seq = [0, 5, 12, 7, 11, 4, 9, 2, 7, 14, 9, 16, 11, 6, 12, 7];
    return mk(
      "Cap. 1 · Panorama Interválico",
      `Introducción al Tesauro Interválico en ${keyName}: abandoná el movimiento por grados conjuntos alternando saltos de 4ª, 5ª y 6ª en direcciones opuestas.`,
      seq.map((s) => nEv(base + s, "8"))
    );
  }
  if (id === "bg_v5_02_4_interval_melodies") {
    // 4-interval melodies: (+5, -2, +7, -3) cycled cleanly
    const seq = [0, 5, 3, 10, 7, 12, 10, 17, 14, 19, 17, 12, 9, 14, 12, 7];
    return mk(
      "Cap. 2 · Melodías de 4 Intervalos",
      `Construí una célula de 4 intervalos fijos (+4ªJ, -2ªM, +5ªJ, -3ªm) desde ${keyName} y encadenala en ciclo ascendente y descendente.`,
      seq.map((s) => nEv(base + s, "8"))
    );
  }
  if (id === "bg_v5_03_3_interval_melodies") {
    // 3-interval melodies: (+4, +5, -2) repeated in 3-note cells across 4/4
    const seq = [0, 4, 9, 7, 11, 16, 14, 10, 5, 7, 3, 10, 12, 8, 3, 0];
    return mk(
      "Cap. 3 · Melodías de 3 Intervalos",
      `Tocá estructuras de 3 intervalos (+3ªM, +4ªJ, -2ªM) generando desplazamiento polimétrico natural sobre corcheas en 4/4.`,
      seq.map((s) => nEv(base + s, "8"))
    );
  }
  if (id === "bg_v5_04_5_interval_melodies") {
    // 5-interval melodies: (+7, -3, +9, -5, +10) wide modern skips
    const seq = [0, 7, 4, 13, 8, 18, 11, 14, 5, 10, 0, 7, 16, 11, 2, 0];
    return mk(
      "Cap. 4 · Melodías de 5 Intervalos",
      `Expandí la línea a 5 intervalos amplios (+5ªJ, -3ªm, +6ªM, -4ªJ, +7ªm) desde ${keyName} para lograr un sonido contemporáneo de amplio registro.`,
      seq.map((s) => nEv(base + s, "8"))
    );
  }
  if (id === "bg_v5_05_suggested_articulations") {
    return mk(
      "Cap. 5 · Articulaciones Interválicas",
      `Acentuá los picos agudos (>) y separá con silencios breves para que cada salto amplio conserve precisión de ataque y afinación.`,
      [
        nEv(base + 0, "8"), nEv(base + 7, "8", undefined, ">"), nEv(base + 4, "8"), rEv("8"),
        nEv(base + 2, "8"), nEv(base + 11, "8", undefined, ">"), nEv(base + 7, "q"),
        nEv(base + 5, "8"), nEv(base + 14, "8", undefined, ">"), nEv(base + 9, "8"), rEv("8"),
        nEv(base + 7, "8"), nEv(base + 16, "8", undefined, ">"), nEv(base + 12, "q"),
      ]
    );
  }
  if (id === "bg_v5_06_intervallic_warm_ups") {
    // Progressive fan warm-up: m2, M2, m3, M3, P4, #4, P5, M6, M7 from tonic
    const seq = [0, 2, 0, 4, 0, 5, 0, 7, 0, 9, 0, 11, 0, 12, 7, 0];
    return mk(
      "Cap. 6 · Calentamientos Interválicos",
      `Calentamiento en abanico desde ${keyName}: abrí gradualmente 2ª → 3ª → 4ª → 5ª → 6ª → 7ª → 8ª volviendo al pivote para afianzar oído y digitación.`,
      seq.map((s) => nEv(base + s, "8"))
    );
  }
  if (id === "bg_v5_07_suggested_rhythms") {
    return mk(
      "Cap. 7 · Ritmos sobre Intervalos",
      `Aplicá variación rítmica real (negras, síncopas y semicorcheas) a tus saltos de 4ª y 6ª para transformarlos en frases de improvisación.`,
      [
        nEv(base + 0, "q"), nEv(base + 7, "8"), nEv(base + 11, "8"), rEv("8"), nEv(base + 4, "8"), nEv(base + 9, "q"),
        nEv(base + 2, "16"), nEv(base + 9, "16"), nEv(base + 5, "16"), nEv(base + 12, "16"), nEv(base + 14, "q"), nEv(base + 7, "h"),
      ]
    );
  }
  if (id === "bg_v5_08_the_intervallic_system_transpose") {
    // Bar 1: Original 4-note intervallic cell + Transposed UP 1 half-step (+1)
    // Bar 2: Exact Retrograde (Krebs) of Bar 1!
    const cellA = [0, 5, 11, 4]; // C - F - B - E
    const cellB = cellA.map((s) => s + 1); // C# - F# - C - F (up 1 half-step!)
    const bar1 = [...cellA, ...cellB];
    const bar2Krebs = [...bar1].reverse();
    return mk(
      "Cap. 8 · +1 Semitono + Retrógrado (Krebs)",
      `Compás 1: célula interválica original en ${keyName} + transposición exacta medio tono arriba (${NOTE_NAMES[(rootPc + 1) % 12]}). Compás 2: Retrógrado (Krebs) exacto leído de atrás hacia adelante.`,
      [...bar1, ...bar2Krebs].map((s, idx) =>
        nEv(base + s, "8", idx === 4 ? `${pcName(base + s)}(+1)` : idx === 8 ? `${pcName(base + s)}(K)` : undefined)
      )
    );
  }

  // Cap. 9: Play-Along Tunes & Vamps (bg_v5_09_play_along_tunes_vamps)
  const seq = [0, 7, 10, 3, 5, 12, 14, 7, 1, 8, 12, 5, 6, 13, 12, 7];
  return mk(
    "Cap. 9 · Aplicación en Vamps Modales",
    `Aplicá líneas interválicas abiertas sobre un vamp modal de dos compases: ${keyName}m7 (Compás 1) → ${NOTE_NAMES[(rootPc + 1) % 12]}maj7♯11 (Compás 2).`,
    seq.map((s) => nEv(base + s, "8"))
  );
}

function resolveVol6Chapter(chapterId: string, rootPc: number): ChapterMusicalExercise {
  const base = 60 + rootPc;
  const keyName = NOTE_NAMES[rootPc];
  const id = chapterId.toLowerCase();

  const mk = (
    badge: string,
    instruction: string,
    events: AdaptiveScoreEvent[]
  ): ChapterMusicalExercise => ({
    volumeId: 6,
    chapterId,
    badge,
    instruction,
    timeSignature: "4/4",
    events,
  });

  if (id === "bg_v6_01_chord_scales") {
    // II (Dorian) -> V (Mixolydian) -> I (Ionian)
    const seq = [2, 4, 5, 7, 9, 11, 12, 14, 11, 9, 7, 5, 4, 2, 0, 4];
    return mk(
      "Cap. 1 · Escalas-Acorde (II–V–I)",
      `Recorré la escala-acorde exacta de cada función en ${keyName}: Dórico en II (${NOTE_NAMES[(rootPc + 2) % 12]}m7) enlazando hacia Mixolidio en V7 y Jónico en Imaj7.`,
      seq.map((s) => nEv(base + s, "8"))
    );
  }
  if (id === "bg_v6_02_chord_tones_and_target_notes") {
    return mk(
      "Cap. 2 · Chord Tones & Target Notes",
      `Destacá las notas del acorde (1-3-5-7) y aterrizá con negras firmes en las Target Notes (3ª y 7ª en tiempos 1 y 3) para definir la armonía sin acompañamiento.`,
      [
        nEv(base + 4, "q", `${pcName(base + 4)}(3ª)`, ">"), nEv(base + 7, "8"), nEv(base + 11, "8"),
        nEv(base + 12, "q", `${pcName(base + 12)}(1ª)`, ">"), nEv(base + 9, "8"), nEv(base + 7, "8"),
        nEv(base + 5, "q", `${pcName(base + 5)}(7ªV)`, ">"), nEv(base + 2, "8"), nEv(base + 11, "8"),
        nEv(base + 4, "h", `${pcName(base + 4)}(3ªI)`, ">"),
      ]
    );
  }
  if (id === "bg_v6_03_target_notes_and_approach_notes") {
    // Double chromatic/diatonic enclosures into 3rd (4), 5th (7), 7th (11), 8th (12)
    const seq = [5, 3, 4, 4, 8, 6, 7, 7, 12, 10, 11, 11, 14, 11, 12, 12];
    return mk(
      "Cap. 3 · Target Notes & Approach Notes",
      `Aproximá cada nota objetivo de ${keyName}maj7 (3ª, 5ª, 7ª y 8ª) con doble bordadura superior/inferior antes de resolver en el tiempo fuerte.`,
      seq.map((s, idx) => nEv(base + s, "8", idx % 4 === 2 ? `${pcName(base + s)}★` : undefined))
    );
  }
  if (id === "bg_v6_04_scale_motives_or_modal_sequences") {
    // Diatonic modal sequence 1-2-3-1 | 2-3-4-2 | 3-4-5-3 | 4-5-6-4
    const seq = [0, 2, 4, 0, 2, 4, 5, 2, 4, 5, 7, 4, 5, 7, 9, 5];
    return mk(
      "Cap. 4 · Secuencias Modales",
      `Secuenciá el motivo escalar 1-2-3-1 ascendiendo grado por grado sobre la escala de ${keyName} para crear coherencia lógica en el desarrollo del solo.`,
      seq.map((s) => nEv(base + s, "8"))
    );
  }
  if (id === "bg_v6_05_lines") {
    // Continuous 2-bar jazz line: arpeggio up + bebop chromatic descent
    const seq = [2, 5, 9, 12, 11, 10, 9, 7, 6, 5, 4, 2, 1, 0, 4, 7];
    return mk(
      "Cap. 5 · Construcción de Líneas",
      `Unificá arpegio ascendente (IIm7) y bajada cromática bebop (V7 → Imaj7) en una línea continua de 2 compases que respira sin cortes artificiales.`,
      seq.map((s) => nEv(base + s, "8"))
    );
  }
  if (id === "bg_v6_06_motivic_lines_and_shapes") {
    // Question (ascending motif + rest) -> Answer (inverted contour motif + resolution)
    return mk(
      "Cap. 6 · Formas Motívicas (Pregunta/Respuesta)",
      `Compás 1 plantea un motivo ascendente claro y deja un silencio; Compás 2 responde invirtiendo el contorno del mismo motivo para crear narrativa musical.`,
      [
        nEv(base + 0, "8"), nEv(base + 4, "8"), nEv(base + 7, "q"), nEv(base + 9, "8"), nEv(base + 7, "8"), rEv("q"),
        nEv(base + 11, "8"), nEv(base + 7, "8"), nEv(base + 4, "q"), nEv(base + 2, "8"), nEv(base + 4, "8"), nEv(base + 0, "q"),
      ]
    );
  }
  if (id === "bg_v6_07_harmonic_devices_dispositivos_1") {
    // Tritone sub (Db7) + Upper Structure II/I triad superimposition
    const seq = [1, 5, 8, 11, 10, 8, 6, 4, 2, 6, 9, 14, 11, 7, 4, 0];
    return mk(
      "Parte II · Dispositivos Armónicos (1–28)",
      `Aplicá sustitución tritonal (${NOTE_NAMES[(rootPc + 1) % 12]}7 en Compás 1) y superposición de tríada superior II/I en Compás 2 para colorear la cadencia en ${keyName}.`,
      seq.map((s) => nEv(base + s, "8"))
    );
  }
  if (id === "bg_v6_08_melodic_devices_dispositivos_1_4") {
    // Wide leap (6th) followed by contrary stepwise resolution + octave displacement
    const seq = [0, 9, 7, 5, 4, 12, 11, 9, 2, 11, 9, 7, 5, 16, 14, 12];
    return mk(
      "Parte II · Dispositivos Melódicos (1–43)",
      `Practicá el principio de "salto amplio + resolución contraria por grado conjunto" (sube una 6ª y baja escalarmente) con desplazamiento de octava.`,
      seq.map((s) => nEv(base + s, "8"))
    );
  }
  if (id === "bg_v6_09_rhythmic_devices") {
    return mk(
      "Parte II · Dispositivos Rítmicos",
      `Desarrollá el mismo núcleo de 3 notas mediante desplazamiento de corchea, aumentación rítmica y síncopas sobre la barra de compás.`,
      [
        nEv(base + 0, "8"), nEv(base + 4, "8"), nEv(base + 7, "q"), rEv("8"), nEv(base + 0, "8"), nEv(base + 4, "8"), nEv(base + 7, "8"),
        rEv("q"), nEv(base + 0, "q"), nEv(base + 4, "8"), nEv(base + 7, "8"), nEv(base + 12, "q"),
      ]
    );
  }
  if (id === "bg_v6_10_sonic_devices_or_nuances_disposi") {
    return mk(
      "Parte II · Matices y Sonoridad (1–36)",
      `Trabajá contrastes expresivos: alterná notas largas con vibrato/dinámica, notas fantasma suaves entre paréntesis y ataques acentuados (>) en contratiempo.`,
      [
        nEv(base + 4, "h", `${pcName(base + 4)}`), rEv("8"), nEv(base + 7, "8", `(${pcName(base + 7)})`), nEv(base + 9, "q", undefined, ">"),
        nEv(base + 7, "8", `(${pcName(base + 7)})`), nEv(base + 5, "8"), nEv(base + 4, "8", undefined, ">"), rEv("8"), nEv(base + 0, "h"),
      ]
    );
  }

  // Conclusion (bg_v6_11_conclusion)
  return mk(
    "Conclusión · Síntesis de Lenguaje",
    `Frase integradora del Vol. 6 en ${keyName}: combina nota de aproximación → Target Note (3ª) → motivo escalar → desplazamiento rítmico final.`,
    [
      nEv(base + 3, "8"), nEv(base + 4, "q", `${pcName(base + 4)}★`, ">"), nEv(base + 7, "8"),
      nEv(base + 9, "8"), nEv(base + 11, "8"), nEv(base + 12, "q"),
      rEv("8"), nEv(base + 10, "8"), nEv(base + 9, "8"), nEv(base + 7, "8"),
      nEv(base + 5, "8"), nEv(base + 4, "8"), nEv(base + 0, "q"),
    ]
  );
}

function resolveVol7Chapter(
  chapterId: string,
  rootPc: number,
  options: ResolveChapterOptions
): ChapterMusicalExercise {
  const keyName = NOTE_NAMES[rootPc];
  const matchedPair =
    VOL7_TRIAD_PAIRS.find((p) => p.chapterId === chapterId) ?? VOL7_TRIAD_PAIRS[0];
  const activePairId =
    options.useUserOverrides && options.vol7PairId ? options.vol7PairId : matchedPair.id;
  const activePair =
    VOL7_TRIAD_PAIRS.find((p) => p.id === activePairId) ?? matchedPair;

  return {
    volumeId: 7,
    chapterId,
    badge: `Vol. 7 · ${activePair.label}`,
    timeSignature: "4/4",
    recommendedVol7PairId: matchedPair.id,
    instruction: `Par de tríadas ${activePair.label} en ${keyName}: alterná ${activePair.triadAName} y ${activePair.triadBName} (${activePair.scaleFormula}). Uso armónico: ${activePair.harmonicUse}`,
    events: buildVol7TriadPairEvents(rootPc, activePair.id),
  };
}

/**
 * Deterministic 111-chapter musical resolver across ALL 7 Jerry Bergonzi volumes.
 * Guarantees every single chapter produces a unique, musically authentic score,
 * rhythm, scale/triad-pair preset, and clear technical instruction.
 */
export function resolveChapterMusicalExercise(
  volumeId: number,
  chapterId: string,
  rootPc: number,
  options: ResolveChapterOptions = {}
): ChapterMusicalExercise {
  const safeRoot = ((rootPc % 12) + 12) % 12;
  const permOrder = options.permOrder ?? [0, 1, 2, 3];

  switch (volumeId) {
    case 1:
      return resolveVol1Chapter(chapterId, safeRoot, permOrder, Boolean(options.useUserOverrides));
    case 2:
      return resolveVol2Chapter(chapterId, safeRoot, options);
    case 3:
      return resolveVol3Chapter(chapterId, safeRoot, options);
    case 4:
      return resolveVol4Chapter(chapterId, safeRoot);
    case 5:
      return resolveVol5Chapter(chapterId, safeRoot);
    case 6:
      return resolveVol6Chapter(chapterId, safeRoot);
    case 7:
    default:
      return resolveVol7Chapter(chapterId, safeRoot, options);
  }
}

/**
 * Backwards-compatible helper returning the exact AdaptiveScoreEvent[] for any chapter.
 */
export function buildChapterScoreEvents(
  chapterId: string,
  vol: number,
  rootPc: number,
  permOrder: number[] = [0, 1, 2, 3],
  pentFormId = "minor",
  pentFormulaId = "F4"
): AdaptiveScoreEvent[] {
  return resolveChapterMusicalExercise(vol, chapterId, rootPc, {
    permOrder,
    pentFormId,
    pentFormulaId,
    useUserOverrides: false,
  }).events;
}
