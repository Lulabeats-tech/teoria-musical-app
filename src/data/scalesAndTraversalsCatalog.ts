// src/data/scalesAndTraversalsCatalog.ts
// Complete catalog of scales by cardinality (5, 6, 7, 8, 9), fixed base chord drones,
// Colli / ILMT UNLP melodic energy analyzer, starting-note rotation, continuous cyclic chains
// (including C D E F G A B -> E D G F B A D C F E A G C), chord traversals,
// and 7 Arpegio + Escala variants (with Enclosure close & off-beat entry).

import { NOTE_NAMES } from "../lib/audio";

export type ScaleCardinality = 5 | 6 | 7 | 8 | 9;
export type ScaleCardinalityFilter = "all" | ScaleCardinality;

export type BaseChordQuality = "Maj7" | "m7" | "7" | "7alt" | "m7b5" | "dim7";

export interface BaseChordDef {
  id: BaseChordQuality;
  label: string;
  symbol: string;
  intervals: number[]; // pitch classes relative to root
  droneVoicing: number[]; // MIDI offsets relative to C3 (48)
  description: string;
}

export const BASE_CHORD_OPTIONS: BaseChordDef[] = [
  {
    id: "Maj7",
    label: "Maj7",
    symbol: "Δ7",
    intervals: [0, 4, 7, 11],
    droneVoicing: [0, 7, 11, 16, 19],
    description: "Tónica mayor estable (1 · 3 · 5 · 7). Ideal para Jónico, Lidio, Pentatónicas y Bebop Mayor.",
  },
  {
    id: "m7",
    label: "m7",
    symbol: "m7",
    intervals: [0, 3, 7, 10],
    droneVoicing: [0, 7, 10, 15, 19],
    description: "Acorde menor estable/dóricos (1 · ♭3 · 5 · ♭7). Ideal para Dórico, Eólico, Frigio y Menor Melódica.",
  },
  {
    id: "7",
    label: "7",
    symbol: "7",
    intervals: [0, 4, 7, 10],
    droneVoicing: [0, 7, 10, 16, 19],
    description: "Dominante funcional (1 · 3 · 5 · ♭7). Ideal para Mixolidio, Lidio ♭7, Bebop Dom, Blues y Flamenca.",
  },
  {
    id: "7alt",
    label: "7alt",
    symbol: "7alt",
    intervals: [0, 4, 6, 8, 10],
    droneVoicing: [0, 10, 13, 16, 20],
    description: "Dominante alterado (1 · 3 · ♭7 · ♭9 · ♯5). Ideal para Superlocria, Disminuida S–T y Tonos Enteros.",
  },
  {
    id: "m7b5",
    label: "m7♭5",
    symbol: "ø7",
    intervals: [0, 3, 6, 10],
    droneVoicing: [0, 6, 10, 15, 18],
    description: "Semidisminuido (1 · ♭3 · ♭5 · ♭7). Ideal para Locrio, Locrio ♮2 y iiø7 en menor.",
  },
  {
    id: "dim7",
    label: "dim7",
    symbol: "°7",
    intervals: [0, 3, 6, 9],
    droneVoicing: [0, 6, 9, 15, 18],
    description: "Disminuido simétrico (1 · ♭3 · ♭5 · ♭♭7). Ideal para Disminuida T–S y resoluciones por semitono.",
  },
];

export type MelodicEnergyKind =
  | "estable"
  | "dinamizante_up"
  | "dinamizante_down"
  | "tensionante";

export interface MelodicEnergyInfo {
  kind: MelodicEnergyKind;
  symbol: string;
  shortLabel: string;
  label: string;
  badgeClass: string;
  dotColor: string;
  resolutionHint: string;
}

/**
 * Classifies any pitch class offset (0..11 relative to chord root) using
 * Alejandro Colli / ILMT (UNLP) melodic energy categories:
 * - Estables (●): notas del acorde (1, 3, 5, 7)
 * - Dinamizantes (↑ / ↓): sensibles/apoyos que gravitan por semitono hacia una nota estable
 * - Tensionantes (◆): tensiones de color (9, 11, 13, #11, b13, #9)
 */
export function classifyMelodicEnergy(
  semiFromRoot: number,
  chordQuality: BaseChordQuality
): MelodicEnergyInfo {
  const pc = ((Math.round(semiFromRoot) % 12) + 12) % 12;
  const chordDef =
    BASE_CHORD_OPTIONS.find((c) => c.id === chordQuality) ?? BASE_CHORD_OPTIONS[0];
  const chordPcs = new Set(chordDef.intervals.map((n) => ((n % 12) + 12) % 12));

  if (chordPcs.has(pc)) {
    return {
      kind: "estable",
      symbol: "●",
      shortLabel: "Est",
      label: "Estable (nota del acorde)",
      badgeClass: "bg-emerald-500/15 text-emerald-700 border-emerald-500/30",
      dotColor: "#059669",
      resolutionHint: "Reposo armónico directo.",
    };
  }

  // Semitone gravity towards nearest chord tone (Colli / ILMT dynamizing tones)
  const upTarget = (pc + 1) % 12;
  const downTarget = (pc + 11) % 12;
  const pullsUp = chordPcs.has(upTarget);
  const pullsDown = chordPcs.has(downTarget);

  if (pullsUp && !pullsDown) {
    return {
      kind: "dinamizante_up",
      symbol: "↑",
      shortLabel: "Din↑",
      label: "Dinamizante ascendente",
      badgeClass: "bg-amber-500/15 text-amber-800 border-amber-500/35",
      dotColor: "#d97706",
      resolutionHint: `Resuelve ½ tono arriba hacia ${NOTE_NAMES[upTarget]}.`,
    };
  }

  if (pullsDown && !pullsUp) {
    return {
      kind: "dinamizante_down",
      symbol: "↓",
      shortLabel: "Din↓",
      label: "Dinamizante descendente",
      badgeClass: "bg-orange-500/15 text-orange-800 border-orange-500/35",
      dotColor: "#ea580c",
      resolutionHint: `Resuelve ½ tono abajo hacia ${NOTE_NAMES[downTarget]}.`,
    };
  }

  // Avoid/tension tones pulling both ways or whole-step color tensions
  if (pullsUp && pullsDown) {
    return {
      kind: "dinamizante_down",
      symbol: "↕",
      shortLabel: "Din",
      label: "Dinamizante cromática",
      badgeClass: "bg-amber-500/15 text-amber-800 border-amber-500/35",
      dotColor: "#d97706",
      resolutionHint: "Nota de paso/rodeo por semitono hacia ambas direcciones.",
    };
  }

  return {
    kind: "tensionante",
    symbol: "◆",
    shortLabel: "Ten",
    label: "Tensionante (color)",
    badgeClass: "bg-rose-500/15 text-rose-700 border-rose-500/30",
    dotColor: "#e11d48",
    resolutionHint: "Color expresivo (9ª/11ª/13ª); sostiene tensión sobre el acorde.",
  };
}

export interface ScaleCatalogEntry {
  id: string;
  label: string;
  cardinality: ScaleCardinality;
  intervals: number[]; // ascending including octave 12
  formula: string;
  author: string;
  book: string;
  family: string;
  suggestedChord: BaseChordQuality;
  desc: string;
}

export const SCALES_CATALOG: ScaleCatalogEntry[] = [
  // ── 5 NOTAS (PENTATÓNICAS Y ANDINAS) ────────────────────────────────────
  {
    id: "pentmaj",
    label: "Pentatónica Mayor",
    cardinality: 5,
    intervals: [0, 2, 4, 7, 9, 12],
    formula: "1 · 2 · 3 · 5 · 6",
    author: "Ramon Ricker / Walt Weiskopf",
    book: "Pentatonic Scales for Jazz Improvisation",
    family: "Pentatónicas",
    suggestedChord: "Maj7",
    desc: "5 rotaciones diatónicas sobre acordes Maj7 y 6/9 sin notas a evitar.",
  },
  {
    id: "pentmin",
    label: "Pentatónica Menor",
    cardinality: 5,
    intervals: [0, 3, 5, 7, 10, 12],
    formula: "1 · ♭3 · 4 · 5 · ♭7",
    author: "Jerry Bergonzi / Ramon Ricker",
    book: "Vol. 2 Pentatonics / Ricker",
    family: "Pentatónicas",
    suggestedChord: "m7",
    desc: "Base modal y blues; permite desplazamiento cromático +1/-1 (estilo Brecker).",
  },
  {
    id: "pent_dom",
    label: "Pentatónica Dominante (Sus4/Mixolidia)",
    cardinality: 5,
    intervals: [0, 2, 4, 7, 10, 12],
    formula: "1 · 2 · 3 · 5 · ♭7",
    author: "Jerry Bergonzi",
    book: "Inside Improvisation Vol. 2",
    family: "Pentatónicas",
    suggestedChord: "7",
    desc: "Expresa tríada mayor + ♭7 sin la 4ª justa conflictiva.",
  },
  {
    id: "pent_lydian",
    label: "Pentatónica Lidia",
    cardinality: 5,
    intervals: [0, 2, 4, 6, 7, 12],
    formula: "1 · 2 · 3 · ♯4 · 5",
    author: "Walt Weiskopf / George Russell",
    book: "Intervallic Improvisation",
    family: "Pentatónicas",
    suggestedChord: "Maj7",
    desc: "Brillo Lidio inmediato con salto característico hacia ♯4.",
  },
  {
    id: "pent_m6",
    label: "Pentatónica Menor 6ª (m6)",
    cardinality: 5,
    intervals: [0, 3, 5, 7, 9, 12],
    formula: "1 · ♭3 · 4 · 5 · 6",
    author: "Jerry Bergonzi",
    book: "Inside Improvisation Vol. 2 Cap. 6",
    family: "Pentatónicas",
    suggestedChord: "m7",
    desc: "Sonoridad dórica y m6; ideal desde la 5ª de acordes dominantes.",
  },
  {
    id: "pent_m7b5",
    label: "Pentatónica m7♭5 (Locria)",
    cardinality: 5,
    intervals: [0, 3, 5, 6, 10, 12],
    formula: "1 · ♭3 · 4 · ♭5 · ♭7",
    author: "Jerry Bergonzi / Ramon Ricker",
    book: "Inside Improvisation Vol. 2",
    family: "Pentatónicas",
    suggestedChord: "m7b5",
    desc: "Cubre íntegramente las notas guía de ø7 y funciona sobre 7alt desde ♭2.",
  },
  {
    id: "pent_b2",
    label: "Pentatónica Mayor ♭2 (Alterada)",
    cardinality: 5,
    intervals: [0, 1, 4, 7, 9, 12],
    formula: "1 · ♭2 · 3 · 5 · 6",
    author: "Jerry Bergonzi / Yusef Lateef",
    book: "Repository of Scales and Melodic Patterns",
    family: "Pentatónicas",
    suggestedChord: "7alt",
    desc: "Introduce ♭9 con elegancia sobre dominantes alterados y colores flamencos.",
  },
  {
    id: "hirajoshi",
    label: "Hirajoshi (Japonesa)",
    cardinality: 5,
    intervals: [0, 2, 3, 7, 8, 12],
    formula: "1 · 2 · ♭3 · 5 · ♭6",
    author: "Yusef Lateef / Nicolas Slonimsky",
    book: "Repository of Scales / Thesaurus",
    family: "Exóticas & Lateef",
    suggestedChord: "m7",
    desc: "Pentatónica japonesa con dos semitonos internos muy lírica sobre menores.",
  },
  {
    id: "kumoi",
    label: "Kumoi / Baguala Andina",
    cardinality: 5,
    intervals: [0, 2, 3, 7, 9, 12],
    formula: "1 · 2 · ♭3 · 5 · 6",
    author: "Folklore Argentino / Yusef Lateef",
    book: "Folklore Argentino & Repository",
    family: "Folklore & Regional",
    suggestedChord: "m7",
    desc: "Color dórico abierto de 5 notas con afinidad andina y baguala.",
  },

  // ── 6 NOTAS (SIMÉTRICAS, BLUES Y HEXATÓNICAS) ───────────────────────────
  {
    id: "wholetone",
    label: "Tonos Enteros (Messiaen Modo 1)",
    cardinality: 6,
    intervals: [0, 2, 4, 6, 8, 10, 12],
    formula: "T · T · T · T · T · T",
    author: "Olivier Messiaen / Nicolas Slonimsky",
    book: "Technique de mon langage musical · Modo 1",
    family: "Simétricas",
    suggestedChord: "7alt",
    desc: "Transposición limitada (2 formas). Flotación pura sobre 7♯5 y 7♯11.",
  },
  {
    id: "augmented",
    label: "Aumentada Simétrica (3 entradas)",
    cardinality: 6,
    intervals: [0, 3, 4, 7, 8, 11, 12],
    formula: "1 · ♭3 · 3 · 5 · ♯5 · 7",
    author: "Walt Weiskopf & Ramon Ricker / Olivier Messiaen",
    book: "Augmented Scale / Coltrane",
    family: "Simétricas",
    suggestedChord: "Maj7",
    desc: "Alterna 3ªm y semitono; posee 3 entradas simétricas (I, III, ♯V).",
  },
  {
    id: "blues",
    label: "Blues (6 notas)",
    cardinality: 6,
    intervals: [0, 3, 5, 6, 7, 10, 12],
    formula: "1 · ♭3 · 4 · ♭5 · 5 · ♭7",
    author: "Jamey Aebersold / Oscar Peterson",
    book: "Vol. 1 & Jazz Piano Exercises",
    family: "Blues & Bebop",
    suggestedChord: "7",
    desc: "Pentatónica menor + blue note (♭5/♯4); núcleo del phrasing jazz y blues.",
  },
  {
    id: "hex_d_over_c",
    label: "Hexatónica D/C (Triad Pair Lidio)",
    cardinality: 6,
    intervals: [0, 2, 4, 6, 7, 9, 12],
    formula: "C (1·3·5) + D (2·♯4·6)",
    author: "Jerry Bergonzi / Walt Weiskopf",
    book: "Vol. 7 Hexatonics · Triad Pairs",
    family: "Triad Pairs",
    suggestedChord: "Maj7",
    desc: "Dos tríadas mayores a un tono (C + D) que eliminan la 7ª dando fluidez moderna.",
  },
  {
    id: "hex_bm_over_c",
    label: "Hexatónica Bm/C (Triad Pair Maj7)",
    cardinality: 6,
    intervals: [0, 2, 4, 6, 7, 11, 12],
    formula: "C (1·3·5) + Bm (7·9·♯11)",
    author: "Jerry Bergonzi / Gary Campbell",
    book: "Vol. 7 Hexatonics / Expansions",
    family: "Triad Pairs",
    suggestedChord: "Maj7",
    desc: "Superposición angular de tríada menor un semitono debajo de la fundamental.",
  },
  {
    id: "hex_tritone_pair",
    label: "Hexatónica F♯/C (Tritono)",
    cardinality: 6,
    intervals: [0, 1, 4, 6, 7, 10, 12],
    formula: "C (1·3·5) + F♯ (♯4·♭7·♭9)",
    author: "Olivier Messiaen / Jerry Bergonzi",
    book: "Vol. 7 Hexatonics / Modo 7",
    family: "Triad Pairs",
    suggestedChord: "7alt",
    desc: "Choque máximo bitonal (C + F♯) sobre dominantes alterados y Pedales.",
  },
  {
    id: "prometheus",
    label: "Prometeo (Mística Scriabin)",
    cardinality: 6,
    intervals: [0, 2, 4, 6, 9, 10, 12],
    formula: "1 · 2 · 3 · ♯4 · 6 · ♭7",
    author: "Yusef Lateef / Paul Hindemith",
    book: "Repository of Scales / Craft of Composition",
    family: "Exóticas & Lateef",
    suggestedChord: "7",
    desc: "Hexatónica lidia dominante sin 5ª justa; muy expresiva en jazz modal.",
  },
  {
    id: "folklore_hex_bimodal",
    label: "Hexatónica Bimodal Criolla (6n)",
    cardinality: 6,
    intervals: [0, 2, 3, 5, 7, 10, 12],
    formula: "1 · 2 · ♭3 · 4 · 5 · ♭7",
    author: "Folklore Argentino / Matías Arriazu",
    book: "Estructuras del Folklore y Chacarera",
    family: "Folklore & Regional",
    suggestedChord: "m7",
    desc: "Núcleo bimodal que convive con cadencias menores y relativas mayores.",
  },

  // ── 7 NOTAS (DIATÓNICAS, RUSSELL, BRENT, HERRERA, GABIS, REGIONAL) ─────
  {
    id: "ionian",
    label: "Jónico (Mayor)",
    cardinality: 7,
    intervals: [0, 2, 4, 5, 7, 9, 11, 12],
    formula: "1 · 2 · 3 · 4 · 5 · 6 · 7",
    author: "Alejandro Colli / ILMT UNLP · Hanon",
    book: "Apuntes UNLP / Virtuoso Pianist",
    family: "Diatónicas & Modos",
    suggestedChord: "Maj7",
    desc: "Referente tonal diatónico mayor; cuidado con el apoyo prolongado en la 4ª justa.",
  },
  {
    id: "dorian",
    label: "Dórico",
    cardinality: 7,
    intervals: [0, 2, 3, 5, 7, 9, 10, 12],
    formula: "1 · 2 · ♭3 · 4 · 5 · 6 · ♭7",
    author: "Jeff Brent · Modalogy / John Mehegan",
    book: "Modalogy / Jazz Improvisation Vol. 1",
    family: "Diatónicas & Modos",
    suggestedChord: "m7",
    desc: "Modo menor simétrico radialmente con 6ª mayor característica (nota color).",
  },
  {
    id: "phrygian",
    label: "Frigio",
    cardinality: 7,
    intervals: [0, 1, 3, 5, 7, 8, 10, 12],
    formula: "1 · ♭2 · ♭3 · 4 · 5 · ♭6 · ♭7",
    author: "Jeff Brent · Modalogy",
    book: "Modalogy (Simetría Radial)",
    family: "Diatónicas & Modos",
    suggestedChord: "m7",
    desc: "Tetracordo frigio inferior con ♭2 oscura; base de cadencias andaluzas y modales.",
  },
  {
    id: "lydian",
    label: "Lidio (Gravedad Tonal I)",
    cardinality: 7,
    intervals: [0, 2, 4, 6, 7, 9, 11, 12],
    formula: "1 · 2 · 3 · ♯4 · 5 · 6 · 7",
    author: "George Russell",
    book: "Lydian Chromatic Concept · Escala 1",
    family: "George Russell",
    suggestedChord: "Maj7",
    desc: "Primera escala de gravedad tonal de Russell; sin nota a evitar sobre Maj7.",
  },
  {
    id: "mixolydian",
    label: "Mixolidio",
    cardinality: 7,
    intervals: [0, 2, 4, 5, 7, 9, 10, 12],
    formula: "1 · 2 · 3 · 4 · 5 · 6 · ♭7",
    author: "Emile De Cosmo / Claudio Gabis",
    book: "POOK / Armonía Funcional (Momento Dominante)",
    family: "Diatónicas & Modos",
    suggestedChord: "7",
    desc: "Escala básica del acorde dominante funcional con tritono 3ª–♭7.",
  },
  {
    id: "aeolian",
    label: "Eólico (Menor Natural)",
    cardinality: 7,
    intervals: [0, 2, 3, 5, 7, 8, 10, 12],
    formula: "1 · 2 · ♭3 · 4 · 5 · ♭6 · ♭7",
    author: "Paul Hindemith / Alejandro Colli",
    book: "Craft of Musical Composition / ILMT UNLP",
    family: "Diatónicas & Modos",
    suggestedChord: "m7",
    desc: "Modo menor natural con ♭6 de fuerte carga melancólica.",
  },
  {
    id: "locrian",
    label: "Locrio",
    cardinality: 7,
    intervals: [0, 1, 3, 5, 6, 8, 10, 12],
    formula: "1 · ♭2 · ♭3 · 4 · ♭5 · ♭6 · ♭7",
    author: "Jeff Brent · Modalogy / Enrique Herrera",
    book: "Modalogy / Teoría Musical y Armonía Moderna",
    family: "Diatónicas & Modos",
    suggestedChord: "m7b5",
    desc: "Modo natural sobre el VII grado; contiene el esqueleto semidisminuido.",
  },
  {
    id: "melmin",
    label: "Menor Melódica (Jazz Minor)",
    cardinality: 7,
    intervals: [0, 2, 3, 5, 7, 9, 11, 12],
    formula: "1 · 2 · ♭3 · 4 · 5 · 6 · 7",
    author: "Matías Arriazu / Enrique Herrera",
    book: "Menor Melódica & Acordes Híbridos (2,4)",
    family: "Menor Melódica",
    suggestedChord: "m7",
    desc: "Fuente de Lidio Aumentado, Lidio ♭7, Locrio ♮2 y Superlocria.",
  },
  {
    id: "lyd_aug",
    label: "Lidia Aumentada (Russell II)",
    cardinality: 7,
    intervals: [0, 2, 4, 6, 8, 9, 11, 12],
    formula: "1 · 2 · 3 · ♯4 · ♯5 · 6 · 7",
    author: "George Russell",
    book: "Lydian Chromatic Concept · Escala 2",
    family: "George Russell",
    suggestedChord: "Maj7",
    desc: "Segunda escala de gravedad tonal; eleva ♯4 y ♯5 para máxima luminosidad.",
  },
  {
    id: "lyd_dim",
    label: "Lidia Disminuida (Russell III)",
    cardinality: 7,
    intervals: [0, 2, 3, 6, 7, 9, 11, 12],
    formula: "1 · 2 · ♭3 · ♯4 · 5 · 6 · 7",
    author: "George Russell",
    book: "Lydian Chromatic Concept · Escala 3",
    family: "George Russell",
    suggestedChord: "m7",
    desc: "Combina color menor (♭3) con gravedad Lidia (♯4) sobre m(Δ7).",
  },
  {
    id: "lyddom",
    label: "Lidia Dominante / ♭7 (Russell IV)",
    cardinality: 7,
    intervals: [0, 2, 4, 6, 7, 9, 10, 12],
    formula: "1 · 2 · 3 · ♯4 · 5 · 6 · ♭7",
    author: "George Russell / Claudio Gabis",
    book: "Lydian Chromatic Concept · Escala 4",
    family: "George Russell",
    suggestedChord: "7",
    desc: "Escala preferida para dominantes secundarios y sustitutos tritonales.",
  },
  {
    id: "altered",
    label: "Alterada (Superlocria)",
    cardinality: 7,
    intervals: [0, 1, 3, 4, 6, 8, 10, 12],
    formula: "1 · ♭2 · ♯2 · 3 · ♭5 · ♯5 · ♭7",
    author: "Enrique Herrera / Claudio Gabis",
    book: "Armonía Moderna / Momento Dominante",
    family: "Menor Melódica",
    suggestedChord: "7alt",
    desc: "Reúne todas las tensiones alteradas (♭9, ♯9, ♯11, ♭13) sobre V7alt.",
  },
  {
    id: "locrian_nat2",
    label: "Locrio ♮2",
    cardinality: 7,
    intervals: [0, 2, 3, 5, 6, 8, 10, 12],
    formula: "1 · 2 · ♭3 · 4 · ♭5 · ♭6 · ♭7",
    author: "Enrique Herrera / Carl Christiansen",
    book: "Armonía Moderna · IIø7",
    family: "Menor Melódica",
    suggestedChord: "m7b5",
    desc: "6° modo de la menor melódica; elimina la disonancia áspera de la ♭2.",
  },
  {
    id: "harmmin",
    label: "Menor Armónica (Tango)",
    cardinality: 7,
    intervals: [0, 2, 3, 5, 7, 8, 11, 12],
    formula: "1 · 2 · ♭3 · 4 · 5 · ♭6 · 7",
    author: "Carlos García & Paulina Fain / Yuri Markin",
    book: "El Tango / Técnicas de Jazz",
    family: "Tango & Armónica",
    suggestedChord: "m7",
    desc: "Fundamento del tango tradicional con sensible fuerte (7) y ♭6 dramática.",
  },
  {
    id: "phrygdom",
    label: "Frigia Dominante (Mixolidia ♭9♭13)",
    cardinality: 7,
    intervals: [0, 1, 4, 5, 7, 8, 10, 12],
    formula: "1 · ♭2 · 3 · 4 · 5 · ♭6 · ♭7",
    author: "Carlos García & Paulina Fain",
    book: "El Tango / Cadencia Dominante Menor",
    family: "Tango & Armónica",
    suggestedChord: "7alt",
    desc: "5° modo de la menor armónica; esencial en V7→i y sonoridades españolas.",
  },
  {
    id: "harmmaj",
    label: "Mayor Armónica",
    cardinality: 7,
    intervals: [0, 2, 4, 5, 7, 8, 11, 12],
    formula: "1 · 2 · 3 · 4 · 5 · ♭6 · 7",
    author: "Ian Guest / Hermeto Pascoal",
    book: "Harmonia e Improvisação (Brasil)",
    family: "Brasil & Armónica",
    suggestedChord: "Maj7",
    desc: "Escala mayor con ♭6 prestada; da el giro nostálgico de MPB y bossa moderna.",
  },
  {
    id: "mixo_sharp4_nordestino",
    label: "Nordestino (Lidio ♭7 / Brasil)",
    cardinality: 7,
    intervals: [0, 2, 4, 6, 7, 9, 10, 12],
    formula: "1 · 2 · 3 · ♯4 · 5 · 6 · ♭7",
    author: "Ian Guest / Hermeto Pascoal",
    book: "Modos Nordestinos & Baião",
    family: "Folklore & Regional",
    suggestedChord: "7",
    desc: "Escala característica del baião, frevo y música nordestina brasileña.",
  },
  {
    id: "dblharm",
    label: "Doble Armónica (Bizantina)",
    cardinality: 7,
    intervals: [0, 1, 4, 5, 7, 8, 11, 12],
    formula: "1 · ♭2 · 3 · 4 · 5 · ♭6 · 7",
    author: "Yusef Lateef / Nicolas Slonimsky",
    book: "Repository of Scales / Thesaurus",
    family: "Exóticas & Lateef",
    suggestedChord: "7alt",
    desc: "Dos tetracordos armónicos simétricos con 2 segundas aumentadas.",
  },
  {
    id: "neapmin",
    label: "Napolitana Menor (Herrera)",
    cardinality: 7,
    intervals: [0, 1, 3, 5, 7, 8, 11, 12],
    formula: "1 · ♭2 · ♭3 · 4 · 5 · ♭6 · 7",
    author: "Enrique Herrera / Nicolas Slonimsky",
    book: "Teoría Musical / Thesaurus",
    family: "Exóticas & Lateef",
    suggestedChord: "m7",
    desc: "Combina tetracordo frigio inferior con sensible ascendente superior.",
  },
  {
    id: "hungmin",
    label: "Húngara Menor",
    cardinality: 7,
    intervals: [0, 2, 3, 6, 7, 8, 11, 12],
    formula: "1 · 2 · ♭3 · ♯4 · 5 · ♭6 · 7",
    author: "Nicolas Slonimsky / Yusef Lateef",
    book: "Thesaurus of Scales and Melodic Patterns",
    family: "Exóticas & Lateef",
    suggestedChord: "m7",
    desc: "Menor armónica con ♯4; gran tensión melódica y simetría de 2as aumentadas.",
  },
  {
    id: "modalogy_radial_1",
    label: "Modalogy · Tetracordos (Lidio ♯2)",
    cardinality: 7,
    intervals: [0, 3, 4, 6, 7, 9, 11, 12],
    formula: "1 · ♯2 · 3 · ♯4 · 5 · 6 · 7",
    author: "Jeff Brent",
    book: "Modalogy · 12 modos cromáticos",
    family: "Modalogy & Tetracordos",
    suggestedChord: "Maj7",
    desc: "Combinación de tetracordos de la menor armónica para explorar color cromático.",
  },
  {
    id: "slonimsky_interp",
    label: "Slonimsky · Interpolación (Tritono)",
    cardinality: 7,
    intervals: [0, 1, 5, 6, 7, 11, 12],
    formula: "1 · ♭2 · 4 · ♭5 · 5 · 7",
    author: "Nicolas Slonimsky",
    book: "Thesaurus · Ditone/Tritone Interpolation",
    family: "Slonimsky & Avant-Garde",
    suggestedChord: "7alt",
    desc: "Interpolación simétrica con saltos de 3ª/4ª ideal para líneas modernas.",
  },
  {
    id: "russell_aux_aug",
    label: "Russell VII · Auxiliar Aumentada",
    cardinality: 7,
    intervals: [0, 2, 4, 6, 8, 10, 11, 12],
    formula: "1 · 2 · 3 · ♯4 · ♯5 · ♭7 · 7",
    author: "George Russell",
    book: "Lydian Chromatic Concept · Escala 7",
    family: "George Russell",
    suggestedChord: "7alt",
    desc: "Puente cromático entre tonos enteros y Lidia Aumentada.",
  },

  // ── 8 NOTAS (DISMINUIDAS, BEBOP, BARRY HARRIS, FLAMENCA, MESSIAEN) ─────
  {
    id: "dimhw",
    label: "Disminuida S–T (Dominante)",
    cardinality: 8,
    intervals: [0, 1, 3, 4, 6, 7, 9, 10, 12],
    formula: "S · T · S · T · S · T · S · T",
    author: "Olivier Messiaen / George Russell",
    book: "Modo 2 (Octatónica) / Auxiliar Disminuida",
    family: "Simétricas & 8 notas",
    suggestedChord: "7alt",
    desc: "Contiene 1, ♭9, ♯9, 3, ♯11, 5, 13, ♭7. Clave en dominantes 7♭9 y 7♯9.",
  },
  {
    id: "dimwh",
    label: "Disminuida T–S (Acorde °7)",
    cardinality: 8,
    intervals: [0, 2, 3, 5, 6, 8, 9, 11, 12],
    formula: "T · S · T · S · T · S · T · S",
    author: "Olivier Messiaen / Carl Christiansen",
    book: "Modo 2 (Inversa) · Acordes °7",
    family: "Simétricas & 8 notas",
    suggestedChord: "dim7",
    desc: "Aporta tensiones a 1 tono sobre cada nota del acorde disminuido.",
  },
  {
    id: "flamenca_8",
    label: "Flamenca (8 notas)",
    cardinality: 8,
    intervals: [0, 1, 3, 4, 5, 7, 8, 10, 12],
    formula: "1 · ♭2 · ♭3 · 3 · 4 · 5 · ♭6 · ♭7",
    author: "Matías Arriazu / Tradición Flamenca",
    book: "Escalas Híbridas y Cadencia Andaluza",
    family: "Folklore & Regional",
    suggestedChord: "7alt",
    desc: "Funde simultáneamente Frigia (♭3) y Frigia Dominante (3) con ♭2 característica.",
  },
  {
    id: "bebopdom",
    label: "Bebop Dominante (8 notas)",
    cardinality: 8,
    intervals: [0, 2, 4, 5, 7, 9, 10, 11, 12],
    formula: "1 · 2 · 3 · 4 · 5 · 6 · ♭7 · 7",
    author: "Barry Harris / David Baker / Jerry Bergonzi",
    book: "Vol. 3 Jazz Line / How to Play Bebop",
    family: "Blues & Bebop",
    suggestedChord: "7",
    desc: "Agrega 7ª mayor entre ♭7 y tónica para alinear notas del acorde en tiempos fuertes.",
  },
  {
    id: "bebopmaj",
    label: "Bebop Mayor (8 notas)",
    cardinality: 8,
    intervals: [0, 2, 4, 5, 7, 8, 9, 11, 12],
    formula: "1 · 2 · 3 · 4 · 5 · ♯5 · 6 · 7",
    author: "Barry Harris / Jerry Coker",
    book: "6th Diminished Scale / Patterns for Jazz",
    family: "Blues & Bebop",
    suggestedChord: "Maj7",
    desc: "Base de la escala 6ª Disminuida de Barry Harris (I6 + vii°7).",
  },
  {
    id: "bebopmin",
    label: "Bebop Menor / Dórica (8 notas)",
    cardinality: 8,
    intervals: [0, 2, 3, 4, 5, 7, 9, 10, 12],
    formula: "1 · 2 · ♭3 · 3 · 4 · 5 · 6 · ♭7",
    author: "David Baker / Chris Alexander",
    book: "How to Play Bebop · Vol. 1",
    family: "Blues & Bebop",
    suggestedChord: "m7",
    desc: "Añade 3ª mayor de paso entre ♭3 y 4; ideal sobre ii7 en progresiones II–V.",
  },
  {
    id: "bh_min6dim",
    label: "Barry Harris m6 Disminuida (8 notas)",
    cardinality: 8,
    intervals: [0, 2, 3, 5, 7, 8, 9, 11, 12],
    formula: "1 · 2 · ♭3 · 4 · 5 · ♭6 · 6 · 7",
    author: "Barry Harris",
    book: "Barry Harris Method · Minor 6th Diminished",
    family: "Blues & Bebop",
    suggestedChord: "m7",
    desc: "Alterna acordes m6 y °7 por grados; permite voicings de bloques y *Monk Moves*.",
  },
  {
    id: "messiaen_4",
    label: "Messiaen Modo 4 (8 notas)",
    cardinality: 8,
    intervals: [0, 1, 2, 5, 6, 7, 8, 11, 12],
    formula: "S · S · 3m · S · S · S · 3m · S",
    author: "Olivier Messiaen",
    book: "Technique de mon langage musical · Modo 4",
    family: "Simétricas & 8 notas",
    suggestedChord: "7alt",
    desc: "Transposición limitada (6 formas); sonoridad contemporánea de 8 sonidos.",
  },

  // ── 9 NOTAS (BLUES HÍBRIDA, MESSIAEN MODO 3, NONATÓNICA) ────────────────
  {
    id: "blues_hibrida_9",
    label: "Blues Híbrida (9 notas)",
    cardinality: 9,
    intervals: [0, 2, 3, 4, 5, 6, 7, 9, 10, 12],
    formula: "1 · 2 · ♭3 · 3 · 4 · ♭5 · 5 · 6 · ♭7",
    author: "Oscar Peterson / Scott Henderson / Larry Dunlap",
    book: "Jazz Blues Vocabulary (Mayor + Menor)",
    family: "Blues & 9 notas",
    suggestedChord: "7",
    desc: "Une pentatónica mayor, menor y blue note (♭5) en una sola paleta fluida de 9 sonidos.",
  },
  {
    id: "messiaen_3",
    label: "Messiaen Modo 3 (9 notas)",
    cardinality: 9,
    intervals: [0, 2, 3, 4, 6, 7, 8, 10, 11, 12],
    formula: "T · S · S · T · S · S · T · S · S",
    author: "Olivier Messiaen / John Coltrane",
    book: "Technique de mon langage musical · Modo 3",
    family: "Simétricas & 9 notas",
    suggestedChord: "Maj7",
    desc: "Transposición limitada (4 formas); contiene 3 tríadas aumentadas y riqueza de Coltrane.",
  },
  {
    id: "nonatonic_jazz",
    label: "Nonatónica Bebop / Mayor-Blues (9 notas)",
    cardinality: 9,
    intervals: [0, 2, 3, 4, 5, 7, 8, 9, 11, 12],
    formula: "1 · 2 · ♭3 · 3 · 4 · 5 · ♯5 · 6 · 7",
    author: "Barry Harris / George Russell",
    book: "Auxiliar Disminuida Blues / Bebop Avanzado",
    family: "Blues & 9 notas",
    suggestedChord: "Maj7",
    desc: "Bebop mayor enriquecida con la ♭3 blues para resoluciones cromáticas a la 3ª mayor.",
  },
];

export const CARDINALITY_FILTERS: Array<{ id: ScaleCardinalityFilter; label: string }> = [
  { id: "all", label: "Todas" },
  { id: 5, label: "5 notas" },
  { id: 6, label: "6 notas" },
  { id: 7, label: "7 notas" },
  { id: 8, label: "8 notas" },
  { id: 9, label: "9 notas" },
];

export function filterScalesCatalog(
  cardinality: ScaleCardinalityFilter,
  query: string
): ScaleCatalogEntry[] {
  const q = query.trim().toLowerCase();
  return SCALES_CATALOG.filter((s) => {
    if (cardinality !== "all" && s.cardinality !== cardinality) return false;
    if (!q) return true;
    const hay = [s.label, s.author, s.book, s.family, s.formula, s.desc].join(" ").toLowerCase();
    return hay.includes(q);
  });
}

/**
 * Rotates a scale's unique pitch-class intervals so it starts on `startDegreeIdx`
 * while keeping the EXACT same scale pitch-class set (fixed scale + fixed chord drone).
 */
export function rotateScaleIntervals(
  intervals: number[],
  startDegreeIdx: number
): { rotatedIntervals: number[]; startOffset: number; uniqueCount: number } {
  const unique = Array.from(
    new Set(intervals.map((iv) => ((iv % 12) + 12) % 12))
  ).sort((a, b) => a - b);
  if (unique.length === 0) return { rotatedIntervals: [0, 12], startOffset: 0, uniqueCount: 1 };
  const idx = ((Math.round(startDegreeIdx) % unique.length) + unique.length) % unique.length;
  const startOffset = unique[idx];
  const shifted = unique.map((iv) => (iv - startOffset + 12) % 12).sort((a, b) => a - b);
  return {
    rotatedIntervals: [...shifted, 12],
    startOffset,
    uniqueCount: unique.length,
  };
}

export type TraversalModeId =
  | "scale_mode"
  | "cyclic_chain_asc"
  | "cyclic_chain_desc"
  | "cycle_thirds"
  | "cycle_fifths"
  | "cycle_sevenths"
  | "chord_plaque"
  | "chord_arpegio_lineal"
  | "chord_alternado"
  | "chord_quebrado"
  | "arp_scale_1_asc"
  | "arp_scale_2_desc"
  | "arp_scale_3_arp_up_scale_down"
  | "arp_scale_4_scale_up_arp_down"
  | "arp_scale_5_enclosure"
  | "arp_scale_6_offbeat_up"
  | "arp_scale_7_offbeat_enclosure";

export interface TraversalModeMeta {
  id: TraversalModeId;
  group: "scale" | "cyclic" | "chord_traversal" | "arp_scale";
  label: string;
  shortLabel: string;
  tip: string;
}

export const TRAVERSAL_MODE_OPTIONS: TraversalModeMeta[] = [
  {
    id: "scale_mode",
    group: "scale",
    label: "Escala estándar (1/2 manos)",
    shortLabel: "Escala",
    tip: "Recorrido diatónico limpio según enfoque de 1 o 2 manos y grado inicial elegido.",
  },
  // Continuous Cyclic Chains
  {
    id: "cyclic_chain_asc",
    group: "cyclic",
    label: "Cadena Cíclica (C–B → E–D–G–F–B–A...)",
    shortLabel: "Cadena Cíclica ↑",
    tip: "Secuencia continua exacta: 1-2-3-4-5-6-7 → 3-2-5-4-7-6-9-8-11-10-13-12-15 (C D E F G A B → E D G F B A D C F E A G C).",
  },
  {
    id: "cyclic_chain_desc",
    group: "cyclic",
    label: "Cadena Cíclica Descendente",
    shortLabel: "Cadena Cíclica ↓",
    tip: "Espejo descendente de la cadena cíclica en pares de terceras cruzadas.",
  },
  {
    id: "cycle_thirds",
    group: "cyclic",
    label: "Ciclo continuo de 3ªs",
    shortLabel: "Ciclo 3ªs",
    tip: "Enlace diatónico por saltos de tercera (1-3-2-4-3-5...) en toda la escala.",
  },
  {
    id: "cycle_fifths",
    group: "cyclic",
    label: "Ciclo continuo de 5ªs",
    shortLabel: "Ciclo 5ªs",
    tip: "Enlace continuo por quintas diatónicas (1-5-2-6-3-7...) al estilo Hanon/Bergonzi.",
  },
  {
    id: "cycle_sevenths",
    group: "cyclic",
    label: "Ciclo continuo de 7ªs",
    shortLabel: "Ciclo 7ªs",
    tip: "Saltos amplios de 7ª diatónica (inspirado en Joe Diorio y David Baker).",
  },
  // Recorrido por Acordes
  {
    id: "chord_plaque",
    group: "chord_traversal",
    label: "Recorrido · Acordes Plaqué",
    shortLabel: "Plaqué",
    tip: "Tétradas diatónicas simultáneas (I–ii–iii–IV–V–vi–vii–I) en bloque.",
  },
  {
    id: "chord_arpegio_lineal",
    group: "chord_traversal",
    label: "Recorrido · Arpegio Lineal",
    shortLabel: "Arpegio Lineal",
    tip: "Arpegios diatónicos ascendentes (1-3-5-7) por cada grado de la escala.",
  },
  {
    id: "chord_alternado",
    group: "chord_traversal",
    label: "Recorrido · Alternado (↑ / ↓)",
    shortLabel: "Alternado",
    tip: "Alterna arpegio ascendente en un grado y descendente en el siguiente.",
  },
  {
    id: "chord_quebrado",
    group: "chord_traversal",
    label: "Recorrido · Quebrado (1-5-3-7)",
    shortLabel: "Quebrado",
    tip: "Inversión quebrada (1-5-3-7) por cada acorde diatónico.",
  },
  // 7 Arpegio + Escala variants
  {
    id: "arp_scale_1_asc",
    group: "arp_scale",
    label: "Arp+Escala 1 · Ascendente (1-3-5-7-9-8-7-6)",
    shortLabel: "A+E 1 Asc",
    tip: "Sube por arpegio de tétrada y desciende por escala diatónica.",
  },
  {
    id: "arp_scale_2_desc",
    group: "arp_scale",
    label: "Arp+Escala 2 · Descendente (8-6-4-2-3-4-5-7)",
    shortLabel: "A+E 2 Desc",
    tip: "Desciende por arpegio desde la octava y resuelve subiendo por escala.",
  },
  {
    id: "arp_scale_3_arp_up_scale_down",
    group: "arp_scale",
    label: "Arp+Escala 3 · Arpegio ↑ + Escala ↓",
    shortLabel: "A+E 3 ↑↓",
    tip: "Sube tríada+7ª y conecta hacia la fundamental bajando por grados conjuntos.",
  },
  {
    id: "arp_scale_4_scale_up_arp_down",
    group: "arp_scale",
    label: "Arp+Escala 4 · Escala ↑ + Arpegio ↓",
    shortLabel: "A+E 4 Esc↑Arp↓",
    tip: "Arranque escalar hasta la 9ª y caída ágil por arpegio (estilo Charlie Parker).",
  },
  {
    id: "arp_scale_5_enclosure",
    group: "arp_scale",
    label: "Arp+Escala 5 · Cierre Enclosure",
    shortLabel: "A+E 5 Encl",
    tip: "Arpegio + descenso escalar cerrando con rodeo cromático hacia la 3ª del acorde.",
  },
  {
    id: "arp_scale_6_offbeat_up",
    group: "arp_scale",
    label: "Arp+Escala 6 · Entrada Contratiempo (8r)",
    shortLabel: "A+E 6 Contratiempo",
    tip: "Inicia con silencio de corchea (8r) para acentuar el impulso Forward Motion (Galper).",
  },
  {
    id: "arp_scale_7_offbeat_enclosure",
    group: "arp_scale",
    label: "Arp+Escala 7 · Contratiempo + Enclosure",
    shortLabel: "A+E 7 Contra+Encl",
    tip: "Entrada en contratiempo + arpegio + escala + doble cromatismo de cierre.",
  },
];

export interface GeneratedTraversalEvent {
  midis: number[];
  duration: "w" | "h" | "q" | "8" | "16";
  isRest?: boolean;
  label?: string;
}

function diatonicMidi(baseMidi: number, uniqueIv: number[], degreeIdx: number): number {
  const n = uniqueIv.length;
  const oct = Math.floor(degreeIdx / n);
  const idx = ((degreeIdx % n) + n) % n;
  return baseMidi + oct * 12 + uniqueIv[idx];
}

function pcLabel(midi: number): string {
  return NOTE_NAMES[((midi % 12) + 12) % 12];
}

/**
 * Generates exact 4/4 score events for any cyclic chain, chord traversal, or Arp+Scale variant.
 * Respects active root, active scale intervals, and start-degree rotation!
 */
export function buildTraversalEvents(
  mode: TraversalModeId,
  rootPc: number,
  intervals: number[],
  startDegreeIdx = 0,
  octave = 4
): { events: GeneratedTraversalEvent[]; noteSequenceSummary: string } {
  const baseUnique = Array.from(
    new Set(intervals.map((iv) => ((iv % 12) + 12) % 12))
  ).sort((a, b) => a - b);
  const n = Math.max(1, baseUnique.length);
  const safeRoot = ((Math.round(rootPc) % 12) + 12) % 12;
  const rootMidi = octave * 12 + 12 + safeRoot; // C4 = 60 when octave=4

  // Exact degree sequence requested: C D E F G A B -> E D G F B A D C F E A G C
  if (mode === "cyclic_chain_asc") {
    const chainDegrees = [0, 1, 2, 3, 4, 5, 6, 2, 1, 4, 3, 6, 5, 8, 7, 10, 9, 12, 11, 14].map(
      (d) => d + startDegreeIdx
    );
    const events: GeneratedTraversalEvent[] = chainDegrees.map((d, i) => {
      const m = diatonicMidi(rootMidi, baseUnique, d);
      return {
        midis: [m],
        duration: i === chainDegrees.length - 1 ? "q" : "8",
        label: pcLabel(m),
      };
    });
    const summary = chainDegrees.map((d) => pcLabel(diatonicMidi(rootMidi, baseUnique, d))).join(" ");
    return { events, noteSequenceSummary: summary };
  }

  if (mode === "cyclic_chain_desc") {
    const chainDegrees = [14, 13, 12, 11, 10, 9, 8, 12, 13, 10, 11, 8, 9, 6, 7, 4, 5, 2, 3, 0].map(
      (d) => d + startDegreeIdx
    );
    const events: GeneratedTraversalEvent[] = chainDegrees.map((d, i) => {
      const m = diatonicMidi(rootMidi, baseUnique, d);
      return {
        midis: [m],
        duration: i === chainDegrees.length - 1 ? "q" : "8",
        label: pcLabel(m),
      };
    });
    const summary = chainDegrees.map((d) => pcLabel(diatonicMidi(rootMidi, baseUnique, d))).join(" ");
    return { events, noteSequenceSummary: summary };
  }

  if (mode === "cycle_thirds" || mode === "cycle_fifths" || mode === "cycle_sevenths") {
    const leap = mode === "cycle_thirds" ? 2 : mode === "cycle_fifths" ? 4 : 6;
    const degs: number[] = [];
    for (let i = 0; i < n; i++) {
      degs.push(startDegreeIdx + i, startDegreeIdx + i + leap);
    }
    degs.push(startDegreeIdx + n);
    const events: GeneratedTraversalEvent[] = degs.map((d, i) => {
      const m = diatonicMidi(rootMidi, baseUnique, d);
      return {
        midis: [m],
        duration: i === degs.length - 1 ? "q" : "8",
        label: pcLabel(m),
      };
    });
    return {
      events,
      noteSequenceSummary: events.map((e) => e.label ?? "").join(" "),
    };
  }

  if (mode === "chord_plaque") {
    const count = Math.min(8, n + 1);
    const events: GeneratedTraversalEvent[] = [];
    for (let i = 0; i < count; i++) {
      const d = startDegreeIdx + i;
      const midis = [
        diatonicMidi(rootMidi, baseUnique, d),
        diatonicMidi(rootMidi, baseUnique, d + 2),
        diatonicMidi(rootMidi, baseUnique, d + 4),
        diatonicMidi(rootMidi, baseUnique, d + 6),
      ];
      events.push({
        midis,
        duration: "h",
        label: `${pcLabel(midis[0])}7`,
      });
    }
    return {
      events,
      noteSequenceSummary: events.map((e) => e.label ?? "").join(" · "),
    };
  }

  if (mode === "chord_arpegio_lineal" || mode === "chord_alternado" || mode === "chord_quebrado") {
    const chordCount = Math.min(4, n);
    const events: GeneratedTraversalEvent[] = [];
    for (let c = 0; c < chordCount; c++) {
      const d = startDegreeIdx + c;
      let offsets = [0, 2, 4, 6];
      if (mode === "chord_alternado" && c % 2 === 1) offsets = [6, 4, 2, 0];
      if (mode === "chord_quebrado") offsets = [0, 4, 2, 6];
      for (const off of offsets) {
        const m = diatonicMidi(rootMidi, baseUnique, d + off);
        events.push({ midis: [m], duration: "8", label: pcLabel(m) });
      }
    }
    return {
      events,
      noteSequenceSummary: events.map((e) => e.label ?? "").join(" "),
    };
  }

  // 7 Arpegio + Escala variants
  const d0 = startDegreeIdx;
  const dm = (off: number) => diatonicMidi(rootMidi, baseUnique, d0 + off);
  const target3rd = dm(2); // 3rd of chord
  const targetRoot = dm(0);

  let raw: Array<{ midi: number; rest?: boolean; dur?: "8" | "q" }> = [];
  switch (mode) {
    case "arp_scale_1_asc":
      raw = [0, 2, 4, 6, 8, 7, 6, 5, 4, 3, 2, 1, 0, 2, 4, 0].map((off) => ({ midi: dm(off) }));
      break;
    case "arp_scale_2_desc":
      raw = [7, 5, 3, 1, 2, 3, 4, 6, 7, 6, 5, 4, 3, 2, 1, 0].map((off) => ({ midi: dm(off) }));
      break;
    case "arp_scale_3_arp_up_scale_down":
      raw = [0, 2, 4, 6, 7, 6, 5, 4, 2, 4, 6, 8, 7, 5, 3, 0].map((off) => ({ midi: dm(off) }));
      break;
    case "arp_scale_4_scale_up_arp_down":
      raw = [0, 1, 2, 3, 4, 5, 6, 8, 6, 4, 2, 0, 1, 2, 4, 7].map((off) => ({ midi: dm(off) }));
      break;
    case "arp_scale_5_enclosure":
      raw = [
        { midi: dm(0) },
        { midi: dm(2) },
        { midi: dm(4) },
        { midi: dm(6) },
        { midi: dm(8) },
        { midi: dm(7) },
        { midi: dm(6) },
        { midi: dm(5) },
        { midi: dm(4) },
        { midi: dm(3) },
        { midi: target3rd + 2 }, // diatonic above
        { midi: target3rd - 1 }, // chromatic below
        { midi: target3rd }, // resolved 3rd
        { midi: dm(1) },
        { midi: targetRoot - 1 },
        { midi: targetRoot, dur: "8" },
      ];
      break;
    case "arp_scale_6_offbeat_up":
      raw = [
        { midi: 0, rest: true },
        { midi: dm(0) },
        { midi: dm(2) },
        { midi: dm(4) },
        { midi: dm(6) },
        { midi: dm(7) },
        { midi: dm(6) },
        { midi: dm(5) },
        { midi: dm(4) },
        { midi: dm(3) },
        { midi: dm(2) },
        { midi: dm(1) },
        { midi: dm(0) },
        { midi: dm(2) },
        { midi: dm(4) },
        { midi: dm(0) },
      ];
      break;
    case "arp_scale_7_offbeat_enclosure":
      raw = [
        { midi: 0, rest: true },
        { midi: dm(0) },
        { midi: dm(2) },
        { midi: dm(4) },
        { midi: dm(6) },
        { midi: dm(8) },
        { midi: dm(7) },
        { midi: dm(5) },
        { midi: dm(4) },
        { midi: dm(3) },
        { midi: target3rd + 2 },
        { midi: target3rd + 1 },
        { midi: target3rd - 1 },
        { midi: target3rd },
        { midi: targetRoot - 1 },
        { midi: targetRoot },
      ];
      break;
    default:
      raw = [0, 1, 2, 3, 4, 5, 6, 7].map((off) => ({ midi: dm(off) }));
  }

  const events: GeneratedTraversalEvent[] = raw.map((item) =>
    item.rest
      ? { midis: [], duration: "8", isRest: true }
      : { midis: [item.midi], duration: item.dur ?? "8", label: pcLabel(item.midi) }
  );

  return {
    events,
    noteSequenceSummary: events
      .filter((e) => !e.isRest)
      .map((e) => e.label ?? "")
      .join(" "),
  };
}
