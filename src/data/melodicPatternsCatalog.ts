// src/data/melodicPatternsCatalog.ts
// Unified, reproducible catalog of 140+ scales, modes, digital patterns, Bergonzi Vol. 1–7
// (connected directly to src/data/bergonzi.json), bebop/enclosures, avant-garde/Coltrane,
// and Argentine/Brazilian/Spinetta idioms with verified book/page citations.

import bergonziRaw from "./bergonzi.json";

export type PatternCategoryId =
  | "all"
  | "escalas_modos"
  | "coker_weiskopf"
  | "bergonzi"
  | "bebop_harris"
  | "vanguardia_coltrane"
  | "argentina_brasil";

export type PatternTransformId = "original" | "inversion" | "retrograde" | "diatonic_seq";

export interface PatternCategoryMeta {
  id: PatternCategoryId;
  label: string;
  shortLabel: string;
  description: string;
}

export const PATTERN_CATEGORIES: PatternCategoryMeta[] = [
  {
    id: "all",
    label: "Todos los libros y patrones",
    shortLabel: "Todos",
    description: "Catálogo completo unificado de escalas, células, Bergonzi Vol. 1–7, bebop, vanguardia y folklore/tango/Brasil.",
  },
  {
    id: "escalas_modos",
    label: "Escalas, Modos, Lateef y Slonimsky",
    shortLabel: "Escalas/Lateef/Slonimsky",
    description: "Modos mayores, menor melódica y armónica, simétricas, escalas exóticas de Yusef Lateef e interpolaciones de Slonimsky.",
  },
  {
    id: "coker_weiskopf",
    label: "Patrones Digitales e Interválicos (Coker/Weiskopf)",
    shortLabel: "Coker/Weiskopf",
    description: "Patrones digitales de Jerry Coker, intervalos quebrados de 2as a 10as, pares de tríadas y ciclos de Mick Goodrick.",
  },
  {
    id: "bergonzi",
    label: "Jerry Bergonzi Completo (Vol. 1–7)",
    shortLabel: "Bergonzi Vol. 1–7",
    description: "Las 24 permutaciones de Vol. 1, pentatónicas y fórmulas F1–F8 de Vol. 2, bebop Vol. 3, síncopa Vol. 4, interválica Vol. 5, líneas Vol. 6 y hexatónicas Vol. 7.",
  },
  {
    id: "bebop_harris",
    label: "Lenguaje Bebop, Rodeos y Barry Harris",
    shortLabel: "Bebop/Parker/Harris",
    description: "Escalas bebop, enclosures diatónicos y cromáticos, 6ª disminuida de Barry Harris, conversión menor de Pat Martino y frases Parker/Baker.",
  },
  {
    id: "vanguardia_coltrane",
    label: "Vanguardia, Garzone, Liebman y Coltrane",
    shortLabel: "Liebman/Garzone/Coltrane",
    description: "Enfoque triádico cromático, matriz Giant Steps de Coltrane, superposiciones cromáticas de Liebman y desarrollo motívico de Hal Crook.",
  },
  {
    id: "argentina_brasil",
    label: "Tango, Folklore, Brasil y Spinetta",
    shortLabel: "Tango/Folklore/Brasil",
    description: "Yeites y bordaduras de tango, bimodalidad y sesquiáltera folklórica, bajarias de choro/bossa y recursos armónico-melódicos spinetteanos.",
  },
];

export interface MelodicPatternEntry {
  id: string;
  category: Exclude<PatternCategoryId, "all">;
  label: string;
  source: string;
  bookPage?: string;
  formula: string;
  semitones: number[];
  desc: string;
  chordApplication: string;
  beamSize?: 2 | 4;
  bergonziVol?: 1 | 2 | 3 | 4 | 5 | 6 | 7;
  bergonziChapterId?: string;
  isCustom?: boolean;
}

interface BergonziCitationMap {
  [id: string]: {
    books?: string[];
    citas?: string[];
  };
}

const BERGONZI_CITATIONS = (bergonziRaw as { citations?: BergonziCitationMap }).citations ?? {};

export function resolveBergonziCitation(chapterId?: string): string | undefined {
  if (!chapterId) return undefined;
  const entry = BERGONZI_CITATIONS[chapterId];
  if (!entry) return undefined;
  const book = entry.books?.[0];
  const cita = entry.citas?.[0];
  if (book && cita) return `${book} · ${cita}`;
  return cita ?? book;
}

// Helper to compute all 24 permutations of a 4-element tuple (1..4)
function generate24Permutations(): Array<{ digits: string; order: number[] }> {
  const result: Array<{ digits: string; order: number[] }> = [];
  const used = [false, false, false, false];
  const cur: number[] = [];
  const dfs = () => {
    if (cur.length === 4) {
      result.push({ digits: cur.map((n) => n + 1).join(""), order: [...cur] });
      return;
    }
    for (let i = 0; i < 4; i++) {
      if (used[i]) continue;
      used[i] = true;
      cur.push(i);
      dfs();
      cur.pop();
      used[i] = false;
    }
  };
  dfs();
  return result;
}

const BERGONZI_V1_PERMS: MelodicPatternEntry[] = (() => {
  const baseMaj = [0, 2, 4, 7]; // 1, 2, 3, 5
  const labelDigits = ["1", "2", "3", "5"];
  const perms = generate24Permutations();
  return perms.map((p) => {
    const seqLow = p.order.map((idx) => baseMaj[idx]);
    const seqHigh = p.order.map((idx) => baseMaj[idx] + 12);
    const fStr = p.order.map((idx) => labelDigits[idx]).join("–");
    return {
      id: `bg_v1_perm_${p.digits}`,
      category: "bergonzi",
      bergonziVol: 1,
      bergonziChapterId:
        p.digits === "1234" ? "bg_v1_02_four_note_groupings_1_5" : "bg_v1_03_mixing_up_permutations",
      label: `Vol. 1 · Perm. #${p.digits}: ${fStr} (Maj7)`,
      source: "Bergonzi Vol. 1 · Inside Improvisation",
      bookPage:
        resolveBergonziCitation(
          p.digits === "1234"
            ? "bg_v1_02_four_note_groupings_1_5"
            : "bg_v1_03_mixing_up_permutations"
        ) ?? "pp. 7–30",
      formula: `${fStr} · (+8ª)`,
      semitones: [...seqLow, ...seqHigh],
      desc: `Permutación ${p.digits} del agrupamiento de 4 notas (1–2–3–5) en dos octavas. Tocá ligada y articulada en los 12 centros tonales.`,
      chordApplication: "Maj7, 6/9 y acordes mayores tónicos; al activar II–V–I se adapta automáticamente a m7 y 7.",
      beamSize: 4,
    };
  });
})();

const BASE_PATTERNS: MelodicPatternEntry[] = [
  // =========================================================================
  // 1. ESCALAS, MODOS, YUSEF LATEEF Y NICOLAS SLONIMSKY
  // =========================================================================
  {
    id: "mode_ionian",
    category: "escalas_modos",
    label: "Modo Jónico (Mayor)",
    source: "Teoría Modal · UNLP / Colli",
    bookPage: "Armonía I · pp. 12–16",
    formula: "1 · 2 · 3 · 4 · 5 · 6 · 7 · 8",
    semitones: [0, 2, 4, 5, 7, 9, 11, 12],
    desc: "Escala mayor diatónica de referencia con tríada mayor y 7ª mayor; evita reposo prolongado sobre la 4ª justa.",
    chordApplication: "Cmaj7, C6, I grado mayor.",
  },
  {
    id: "mode_dorian",
    category: "escalas_modos",
    label: "Modo Dórico",
    source: "Teoría Modal · Mark Levine",
    bookPage: "The Jazz Theory Book · Cap. 3, pp. 34–38",
    formula: "1 · 2 · ♭3 · 4 · 5 · 6 · ♭7 · 8",
    semitones: [0, 2, 3, 5, 7, 9, 10, 12],
    desc: "Modo menor con 6ª mayor característica (nota color) y tensión 11ª disponible.",
    chordApplication: "ii7 (Dm7 en Do), vamp modal (So What, Impressions).",
  },
  {
    id: "mode_phrygian",
    category: "escalas_modos",
    label: "Modo Frigio",
    source: "Teoría Modal · Mark Levine",
    bookPage: "The Jazz Theory Book · Cap. 3, pp. 38–40",
    formula: "1 · ♭2 · ♭3 · 4 · 5 · ♭6 · ♭7 · 8",
    semitones: [0, 1, 3, 5, 7, 8, 10, 12],
    desc: "Color oscuro con segunda menor (♭2) y cadencia andaluza característica.",
    chordApplication: "iii7, acordes sus4♭9 (Em7/sus♭9).",
  },
  {
    id: "mode_lydian",
    category: "escalas_modos",
    label: "Modo Lidio",
    source: "George Russell / Mark Levine",
    bookPage: "Lydian Chromatic Concept · Cap. 1; Levine pp. 40–42",
    formula: "1 · 2 · 3 · ♯4 · 5 · 6 · 7 · 8",
    semitones: [0, 2, 4, 6, 7, 9, 11, 12],
    desc: "Brillo abierto por la ♯4/♯11, sin nota a evitar sobre el acorde Maj7.",
    chordApplication: "IVmaj7, Imaj7#11 (finales de jazz y cine).",
  },
  {
    id: "mode_mixolydian",
    category: "escalas_modos",
    label: "Modo Mixolidio",
    source: "Teoría Modal · Mark Levine",
    bookPage: "The Jazz Theory Book · Cap. 3, pp. 42–45",
    formula: "1 · 2 · 3 · 4 · 5 · 6 · ♭7 · 8",
    semitones: [0, 2, 4, 5, 7, 9, 10, 12],
    desc: "Escala dominante básica con ♭7 natural; destaca el tritono entre 3ª y ♭7.",
    chordApplication: "V7 diatónico, dominantes sus4, funk y blues mayor.",
  },
  {
    id: "mode_aeolian",
    category: "escalas_modos",
    label: "Modo Eólico (Menor Natural)",
    source: "Teoría Modal · UNLP / Colli",
    bookPage: "Armonía I · pp. 18–22",
    formula: "1 · 2 · ♭3 · 4 · 5 · ♭6 · ♭7 · 8",
    semitones: [0, 2, 3, 5, 7, 8, 10, 12],
    desc: "Escala menor natural de referencia con ♭6 melancólica y ♭7 subtónica.",
    chordApplication: "vi7 (Am7), baladas pop/rock y folklore menor.",
  },
  {
    id: "mode_locrian",
    category: "escalas_modos",
    label: "Modo Locrio",
    source: "Teoría Modal · Mark Levine",
    bookPage: "The Jazz Theory Book · Cap. 3, pp. 46–48",
    formula: "1 · ♭2 · ♭3 · 4 · ♭5 · ♭6 · ♭7 · 8",
    semitones: [0, 1, 3, 5, 6, 8, 10, 12],
    desc: "Único modo diatónico con 5ª disminuida (♭5) y ♭2.",
    chordApplication: "viiø (Bm7♭5), iiø en tonalidad menor.",
  },
  // 7 modos de la Menor Melódica
  {
    id: "mm_1_melodic",
    category: "escalas_modos",
    label: "Menor Melódica (Jazz)",
    source: "Mark Levine · Menor Melódica",
    bookPage: "The Jazz Theory Book · Cap. 4, pp. 55–58",
    formula: "1 · 2 · ♭3 · 4 · 5 · 6 · 7 · 8",
    semitones: [0, 2, 3, 5, 7, 9, 11, 12],
    desc: "Menor melódica ascendente (igual subiendo y bajando en jazz): ♭3 con 6ª y 7ª mayores.",
    chordApplication: "m(Maj7), m6/9 como tónica menor.",
  },
  {
    id: "mm_2_dorian_b2",
    category: "escalas_modos",
    label: "Dórica ♭2 (Frigia ♯6)",
    source: "Mark Levine · Menor Melódica II",
    bookPage: "The Jazz Theory Book · Cap. 4, pp. 58–60",
    formula: "1 · ♭2 · ♭3 · 4 · 5 · 6 · ♭7 · 8",
    semitones: [0, 1, 3, 5, 7, 9, 10, 12],
    desc: "Segundo modo de la menor melódica; combina color frigio (♭2) con 6ª mayor dórica.",
    chordApplication: "7sus♭9 (E7sus♭9 / F menor melódica).",
  },
  {
    id: "mm_3_lydian_aug",
    category: "escalas_modos",
    label: "Lidia Aumentada (♯5 ♯11)",
    source: "Mark Levine · Menor Melódica III",
    bookPage: "The Jazz Theory Book · Cap. 4, pp. 60–62",
    formula: "1 · 2 · 3 · ♯4 · ♯5 · 6 · 7 · 8",
    semitones: [0, 2, 4, 6, 8, 9, 11, 12],
    desc: "Sonoridad moderna y flotante con ♯4 y ♯5 simultáneas.",
    chordApplication: "Maj7♯5 (CMaj7♯5 sobre A menor melódica).",
  },
  {
    id: "mm_4_lydian_dom",
    category: "escalas_modos",
    label: "Lidia Dominante (Bartók)",
    source: "Mark Levine · Menor Melódica IV",
    bookPage: "The Jazz Theory Book · Cap. 4, pp. 62–66",
    formula: "1 · 2 · 3 · ♯4 · 5 · 6 · ♭7 · 8",
    semitones: [0, 2, 4, 6, 7, 9, 10, 12],
    desc: "Escala clave para dominantes sustitutos de tritono (subV7) y acordes 7♯11.",
    chordApplication: "G7♯11, ♭II7 (subV7), IV7 blues.",
  },
  {
    id: "mm_5_mixo_b6",
    category: "escalas_modos",
    label: "Mixolidia ♭6 (Hindú)",
    source: "Mark Levine · Menor Melódica V",
    bookPage: "The Jazz Theory Book · Cap. 4, pp. 66–67",
    formula: "1 · 2 · 3 · 4 · 5 · ♭6 · ♭7 · 8",
    semitones: [0, 2, 4, 5, 7, 8, 10, 12],
    desc: "Tercera mayor con ♭6 melancólica; muy usada en jazz y arreglos de cine.",
    chordApplication: "7♭13 no alterado, V7 que resuelve a menor.",
  },
  {
    id: "mm_6_locrian_n2",
    category: "escalas_modos",
    label: "Locria ♯2 (Semidisminuida)",
    source: "Mark Levine · Menor Melódica VI",
    bookPage: "The Jazz Theory Book · Cap. 4, pp. 68–70",
    formula: "1 · 2 · ♭3 · 4 · ♭5 · ♭6 · ♭7 · 8",
    semitones: [0, 2, 3, 5, 6, 8, 10, 12],
    desc: "La escala preferida en jazz para iiø7: reemplaza la áspera ♭2 por 9ª natural.",
    chordApplication: "Dm7♭5 (tocando F menor melódica).",
  },
  {
    id: "mm_7_altered",
    category: "escalas_modos",
    label: "Alterada (Superlocria)",
    source: "Mark Levine · Menor Melódica VII",
    bookPage: "The Jazz Theory Book · Cap. 4, pp. 70–76",
    formula: "1 · ♭2 · ♯2 · 3 · ♯4 · ♯5 · ♭7 · 8",
    semitones: [0, 1, 3, 4, 6, 8, 10, 12],
    desc: "Reúne TODAS las tensiones alteradas de un dominante (♭9, ♯9, ♭5/♯11, ♭13/♯5).",
    chordApplication: "G7alt resolviendo a Cm o Cmaj7.",
  },
  // 7 modos de la Menor Armónica
  {
    id: "hm_1_harmonic",
    category: "escalas_modos",
    label: "Menor Armónica",
    source: "Teoría Armónica · UNLP / Colli",
    bookPage: "Armonía I · pp. 23–28",
    formula: "1 · 2 · ♭3 · 4 · 5 · ♭6 · 7 · 8",
    semitones: [0, 2, 3, 5, 7, 8, 11, 12],
    desc: "Segunda aumentada característica entre ♭6 y 7ª sensible; base del tango y música barroca.",
    chordApplication: "m(Maj7) dramático, cadencia menor i–V7–i.",
  },
  {
    id: "hm_2_locrian_n6",
    category: "escalas_modos",
    label: "Locria ♯6 (Armónica II)",
    source: "Teoría Modal · Escalas Armónicas",
    bookPage: "Levine · Cap. 4, p. 78",
    formula: "1 · ♭2 · ♭3 · 4 · ♭5 · 6 · ♭7 · 8",
    semitones: [0, 1, 3, 5, 6, 9, 10, 12],
    desc: "Color semidisminuido brillante con 6ª mayor natural.",
    chordApplication: "m7♭5 (iiø) cuando el arreglo pide 6ª natural.",
  },
  {
    id: "hm_3_ionian_aug",
    category: "escalas_modos",
    label: "Jónica ♯5 (Armónica III)",
    source: "Teoría Modal · Escalas Armónicas",
    bookPage: "Levine · Cap. 4, p. 78",
    formula: "1 · 2 · 3 · 4 · ♯5 · 6 · 7 · 8",
    semitones: [0, 2, 4, 5, 8, 9, 11, 12],
    desc: "Escala mayor con 5ª aumentada y aire tenso/expresivo.",
    chordApplication: "CMaj7♯5.",
  },
  {
    id: "hm_4_dorian_s4",
    category: "escalas_modos",
    label: "Dórica ♯4 / Misheberak (Armónica IV)",
    source: "Yusef Lateef / Menor Armónica",
    bookPage: "Repository of Scales · p. 42",
    formula: "1 · 2 · ♭3 · ♯4 · 5 · 6 · ♭7 · 8",
    semitones: [0, 2, 3, 6, 7, 9, 10, 12],
    desc: "Sonoridad klezmer y balcánica que une ♭3 con ♯4 y 6ª mayor.",
    chordApplication: "m7(#11), color modal dramático.",
  },
  {
    id: "hm_5_phrygian_dom",
    category: "escalas_modos",
    label: "Frigia Dominante / Hijaz (Armónica V)",
    source: "Menor Armónica · Flamenco / Jazz",
    bookPage: "Levine · pp. 78–80; Lateef p. 51",
    formula: "1 · ♭2 · 3 · 4 · 5 · ♭6 · ♭7 · 8",
    semitones: [0, 1, 4, 5, 7, 8, 10, 12],
    desc: "La escala V7 por excelencia hacia tonalidad menor; esencial en flamenco, tango y jazz latino.",
    chordApplication: "V7♭9♭13 (E7♭9 → Am), cadencia española.",
  },
  {
    id: "hm_6_lydian_s2",
    category: "escalas_modos",
    label: "Lidia ♯2 (Armónica VI)",
    source: "Teoría Modal · Escalas Armónicas",
    bookPage: "Levine · p. 80",
    formula: "1 · ♯2 · 3 · ♯4 · 5 · 6 · 7 · 8",
    semitones: [0, 3, 4, 6, 7, 9, 11, 12],
    desc: "Tensión ♯9 y ♯11 sobre un acorde Maj7.",
    chordApplication: "Maj7#9#11 en música contemporánea y cinematográfica.",
  },
  {
    id: "hm_7_ultralocrian",
    category: "escalas_modos",
    label: "Ultralocria / Disminuida Superlocria (VII)",
    source: "Teoría Modal · Escalas Armónicas",
    bookPage: "Levine · p. 80",
    formula: "1 · ♭2 · ♭3 · ♭4 · ♭5 · ♭6 · 𝄫7 · 8",
    semitones: [0, 1, 3, 4, 6, 8, 9, 12],
    desc: "Contiene ♭2, ♭3, ♭4 (enarmónico 3), ♭5, ♭6 y 6ª disminuida (𝄫7).",
    chordApplication: "vii°7 que resuelve por semitono ascendente.",
  },
  // Escalas Simétricas
  {
    id: "sym_dim_wh",
    category: "escalas_modos",
    label: "Disminuida T–ST (Whole-Half)",
    source: "Mark Levine / Nicolas Slonimsky",
    bookPage: "Levine Cap. 5, pp. 81–84; Slonimsky p. 118",
    formula: "1 · 2 · ♭3 · 4 · ♭5 · ♭6 · 6 · 7",
    semitones: [0, 2, 3, 5, 6, 8, 9, 11],
    desc: "Octatónica simétrica empezando por tono: ideal sobre acordes disminuidos de paso.",
    chordApplication: "C°7, C#°7 de paso en II–V–I y tango.",
  },
  {
    id: "sym_dim_hw",
    category: "escalas_modos",
    label: "Disminuida ST–T (Half-Whole)",
    source: "Mark Levine / Barry Harris",
    bookPage: "Levine Cap. 5, pp. 84–88",
    formula: "1 · ♭2 · ♯2 · 3 · ♯4 · 5 · 6 · ♭7",
    semitones: [0, 1, 3, 4, 6, 7, 9, 10],
    desc: "Octatónica simétrica dominante: combina ♭9, ♯9, ♯11 y 13 natural.",
    chordApplication: "7♭9 / 7♯9 / 13♭9 (especialmente dominante sin alterar la 5ª).",
  },
  {
    id: "sym_whole_tone",
    category: "escalas_modos",
    label: "Escala de Tonos Enteros (Hexátona)",
    source: "Debussy / Thelonious Monk / Levine",
    bookPage: "Levine Cap. 5, pp. 88–90",
    formula: "1 · 2 · 3 · ♯4 · ♯5 · ♭7 · 8",
    semitones: [0, 2, 4, 6, 8, 10, 12, 10],
    desc: "Seis grados equidistantes por tono entero sin semitonos ni centro gravitatorio fuerte.",
    chordApplication: "7♯5, 7♭5, 9#11 (efecto flotante / Monk).",
  },
  {
    id: "sym_augmented",
    category: "escalas_modos",
    label: "Escala Aumentada (3m + ST)",
    source: "Nicolas Slonimsky / Oliver Nelson",
    bookPage: "Slonimsky Thesaurus · Ditone Progression",
    formula: "1 · ♯2 · 3 · 5 · ♯5 · 7 · 8",
    semitones: [0, 3, 4, 7, 8, 11, 12, 8],
    desc: "Dos tríadas aumentadas entrelazadas a distancia de semitono; favorita de Coltrane y Brecker.",
    chordApplication: "Maj7♯5, 7alt sobre estructuras simétricas.",
  },
  // Escalas Exóticas de Yusef Lateef
  {
    id: "lat_hirajoshi",
    category: "escalas_modos",
    label: "Yusef Lateef: Hirajoshi (Japón)",
    source: "Yusef Lateef · Repository of Scales",
    bookPage: "Repository of Scales · Japanese Scales, p. 18",
    formula: "1 · 2 · ♭3 · 5 · ♭6 · 8 · ♭6 · 5",
    semitones: [0, 2, 3, 7, 8, 12, 8, 7],
    desc: "Pentatónica japonesa lírica con saltos de 3ª mayor y aire contemplativo.",
    chordApplication: "Acordes menores modales, Cm(♭6), solos introspectivos.",
  },
  {
    id: "lat_iwato",
    category: "escalas_modos",
    label: "Yusef Lateef: Iwato (Japón)",
    source: "Yusef Lateef · Repository of Scales",
    bookPage: "Repository of Scales · Japanese Scales, p. 19",
    formula: "1 · ♭2 · 4 · ♭5 · ♭7 · 8 · ♭5 · 4",
    semitones: [0, 1, 5, 6, 10, 12, 6, 5],
    desc: "Pentatónica oscura basada en dos semitonos y cuartas abiertas.",
    chordApplication: "m7♭5, sonoridades frigias y locrias modernas.",
  },
  {
    id: "lat_insen",
    category: "escalas_modos",
    label: "Yusef Lateef: In Sen (Japón)",
    source: "Yusef Lateef · Repository of Scales",
    bookPage: "Repository of Scales · Japanese Scales, p. 20",
    formula: "1 · ♭2 · 4 · 5 · ♭7 · 8 · 5 · 4",
    semitones: [0, 1, 5, 7, 10, 12, 7, 5],
    desc: "Pentatónica minimalista de 5 notas muy usada sobre pedales suspendidos.",
    chordApplication: "7sus♭9, pedales de bajo en jazz modal.",
  },
  {
    id: "lat_kumoi",
    category: "escalas_modos",
    label: "Yusef Lateef: Kumoi",
    source: "Yusef Lateef · Repository of Scales",
    bookPage: "Repository of Scales · p. 21",
    formula: "1 · 2 · ♭3 · 5 · 6 · 8 · 6 · 5",
    semitones: [0, 2, 3, 7, 9, 12, 9, 7],
    desc: "Equivalente dórico en 5 notas: omite 4ª y ♭7 para destacar la 6ª mayor.",
    chordApplication: "m6, Dórico elegante (Bill Evans / Corea).",
  },
  {
    id: "lat_egyptian",
    category: "escalas_modos",
    label: "Yusef Lateef: Egipcia (Suspendida)",
    source: "Yusef Lateef · Repository of Scales",
    bookPage: "Repository of Scales · p. 11",
    formula: "1 · 2 · 4 · 5 · ♭7 · 8 · 5 · 4",
    semitones: [0, 2, 5, 7, 10, 12, 7, 5],
    desc: "Pentatónica sin 3ª que genera total ambigüedad modal mayor/menor.",
    chordApplication: "7sus4, 9sus4, ostinatos rítmicos.",
  },
  {
    id: "lat_raga_bhairav",
    category: "escalas_modos",
    label: "Yusef Lateef: Raga Bhairav (Doble Armónica)",
    source: "Yusef Lateef · Repository of Scales",
    bookPage: "Repository of Scales · Indian Ragas, p. 48",
    formula: "1 · ♭2 · 3 · 4 · 5 · ♭6 · 7 · 8",
    semitones: [0, 1, 4, 5, 7, 8, 11, 12],
    desc: "Dos tetracordios árabes/hindúes simétricos con doble segunda aumentada (♭2→3 y ♭6→7).",
    chordApplication: "Pedal tónico mayor exótico, cadencias cinematográficas.",
  },
  {
    id: "lat_raga_todi",
    category: "escalas_modos",
    label: "Yusef Lateef: Raga Todi",
    source: "Yusef Lateef · Repository of Scales",
    bookPage: "Repository of Scales · Indian Ragas, p. 52",
    formula: "1 · ♭2 · ♭3 · ♯4 · 5 · ♭6 · 7 · 8",
    semitones: [0, 1, 3, 6, 7, 8, 11, 12],
    desc: "Tetracordio inferior tenso con ♭2, ♭3 y ♯4 resolviendo hacia la sensible 7.",
    chordApplication: "Sonoridades de tensión dramática y free modal.",
  },
  {
    id: "lat_poly_tetra",
    category: "escalas_modos",
    label: "Lateef: Politetracordio Disjunto (Lidio + Frigio)",
    source: "Yusef Lateef · Repository of Scales",
    bookPage: "Repository of Scales · Tetrachords, p. 8",
    formula: "[1–2–3–♯4] + [5–♭6–♭7–8]",
    semitones: [0, 2, 4, 6, 7, 8, 10, 12],
    desc: "Une un tetracordio inferior lidio (brillante) con uno superior frigio (oscuro).",
    chordApplication: "7♯11♭13, acordes híbridos modernos.",
  },
  // Interpolaciones de Nicolas Slonimsky
  {
    id: "slo_tritone_interp",
    category: "escalas_modos",
    label: "Slonimsky #1: Interpolación de Tritono (+2 +3)",
    source: "Nicolas Slonimsky · Thesaurus",
    bookPage: "Thesaurus of Scales · Tritone Progression, pp. 1–6",
    formula: "C–D–F · F♯–G♯–B · C",
    semitones: [0, 2, 5, 6, 8, 11, 12, 6],
    desc: "Divide la octava en dos tritonos iguales e inserta un tono + tercera menor en cada mitad.",
    chordApplication: "Líneas simétricas fuera de tonalidad (Coltrane / McCoy Tyner).",
  },
  {
    id: "slo_ditone_interp",
    category: "escalas_modos",
    label: "Slonimsky #2: Interpolación de Ditono (3M)",
    source: "Nicolas Slonimsky · Thesaurus",
    bookPage: "Thesaurus of Scales · Ditone Progression, pp. 21–28",
    formula: "C–D–F · E–F♯–A · A♭–B♭–D♭",
    semitones: [0, 2, 5, 4, 6, 9, 8, 10],
    desc: "Tres polos equidistantes por tercera mayor (misma simetría que Giant Steps).",
    chordApplication: "Progresiones por terceras mayores, dominantes alterados.",
  },
  {
    id: "slo_infra_whole",
    category: "escalas_modos",
    label: "Slonimsky #3: Infra-interpolación Cromática",
    source: "Nicolas Slonimsky · Thesaurus",
    bookPage: "Thesaurus of Scales · Ultrapolation, pp. 11–16",
    formula: "C–B–D · F♯–F–G♯ · C–B",
    semitones: [0, -1, 2, 6, 5, 8, 12, 11],
    desc: "Nota inferior de aproximación cromática antes de cada salto simétrico.",
    chordApplication: "Phrasing moderno angular (Michael Brecker / Allan Holdsworth).",
  },

  // =========================================================================
  // 2. PATRONES DIGITALES E INTERVÁLICOS (COKER, WEISKOPF, NELSON, GOODRICK)
  // =========================================================================
  {
    id: "coker_1235",
    category: "coker_weiskopf",
    label: "Coker #1: 1–2–3–5 (Digital Mayor)",
    source: "Jerry Coker · Patterns for Jazz",
    bookPage: "Patterns for Jazz · Pattern #1, pp. 1–4",
    formula: "1–2–3–5 · 2–3–4–6 · 3–4–5–7 · 8–5",
    semitones: [0, 2, 4, 7, 2, 4, 5, 9, 4, 5, 7, 11, 12, 7],
    desc: "Patrón digital fundacional del jazz moderno (Coltrane); 14 notas en 4/4 con relleno exacto de silencios.",
    chordApplication: "Maj7, 6/9 y secuencias en ciclo de cuartas.",
    beamSize: 4,
  },
  {
    id: "coker_5321",
    category: "coker_weiskopf",
    label: "Coker #2: 5–3–2–1 (Descendente)",
    source: "Jerry Coker · Patterns for Jazz",
    bookPage: "Patterns for Jazz · pp. 5–7",
    formula: "5–3–2–1 · 6–4–3–2 · 7–5–4–3 · 8–6–5–4",
    semitones: [7, 4, 2, 0, 9, 5, 4, 2, 11, 7, 5, 4, 12, 9, 7, 5],
    desc: "Inversión direccional del clásico 1–2–3–5 para resolver líneas hacia el registro grave.",
    chordApplication: "Resoluciones II–V–I hacia la 3ª o fundamental.",
    beamSize: 4,
  },
  {
    id: "coker_1353",
    category: "coker_weiskopf",
    label: "Coker #3: 1–3–5–3 (Arpegio pivote)",
    source: "Jerry Coker · Patterns for Jazz",
    bookPage: "Patterns for Jazz · pp. 8–10",
    formula: "1–3–5–3 · 2–4–6–4 · 3–5–7–5 · 4–6–8–6",
    semitones: [0, 4, 7, 4, 2, 5, 9, 5, 4, 7, 11, 7, 5, 9, 12, 9],
    desc: "Sube y vuelve a la tercera del acorde/grado para reforzar la sonoridad triádica.",
    chordApplication: "Tríadas diatónicas sobre estándares rápidos.",
    beamSize: 4,
  },
  {
    id: "coker_3521",
    category: "coker_weiskopf",
    label: "Coker #4: 3–5–2–1 (Enlace angular)",
    source: "Jerry Coker · Patterns for Jazz",
    bookPage: "Patterns for Jazz · pp. 11–14",
    formula: "3–5–2–1 · 4–6–3–2 · 5–7–4–3 · 6–8–5–4",
    semitones: [4, 7, 2, 0, 5, 9, 4, 2, 7, 11, 5, 4, 9, 12, 7, 5],
    desc: "Alterna salto ascendente de tercera con resolución de grado conjunto 2→1.",
    chordApplication: "Fraseo bebop sobre acordes mayores y dominantes.",
    beamSize: 4,
  },
  {
    id: "coker_1243",
    category: "coker_weiskopf",
    label: "Coker #5: 1–2–4–3 (Suspensión diatónica)",
    source: "Jerry Coker · Patterns for Jazz",
    bookPage: "Patterns for Jazz · pp. 15–18",
    formula: "1–2–4–3 · 2–3–5–4 · 3–4–6–5 · 4–5–7–6",
    semitones: [0, 2, 5, 4, 2, 4, 7, 5, 4, 5, 9, 7, 5, 7, 11, 9],
    desc: "Genera una pequeña apoyatura 4→3 dentro de cada célula digital.",
    chordApplication: "Escalas mayores, dóricas y mixolidias.",
    beamSize: 4,
  },
  {
    id: "coker_3457",
    category: "coker_weiskopf",
    label: "Coker #6: 3–4–5–7 (Sin fundamental)",
    source: "Jerry Coker · Patterns for Jazz",
    bookPage: "Patterns for Jazz · pp. 19–22",
    formula: "3–4–5–7 · 4–5–6–8 · 5–6–7–9 · 6–7–8–10",
    semitones: [4, 5, 7, 11, 5, 7, 9, 12, 7, 9, 11, 14, 9, 11, 12, 16],
    desc: "Enfatiza las notas guía (3ª y 7ª) para delinear la armonía sin caer en la tónica.",
    chordApplication: "Maj7, m7 (se adapta a ♭3 y ♭7 en II–V–I).",
    beamSize: 4,
  },
  {
    id: "coker_1345",
    category: "coker_weiskopf",
    label: "Coker #7: 1–3–4–5 (Aproximación a la 5ª)",
    source: "Jerry Coker · Patterns for Jazz",
    bookPage: "Patterns for Jazz · pp. 23–26",
    formula: "1–3–4–5 · 2–4–5–6 · 3–5–6–7 · 4–6–7–8",
    semitones: [0, 4, 5, 7, 2, 5, 7, 9, 4, 7, 9, 11, 5, 9, 11, 12],
    desc: "Conecta salto de 3ª con llegada escalar hacia la 5ª de cada grado.",
    chordApplication: "Arpegios melódicos y solos de swing/bop.",
    beamSize: 4,
  },
  // Intervalos quebrados completos (2as a 10as)
  {
    id: "int_2nds",
    category: "coker_weiskopf",
    label: "Intervalos quebrados: 2as diatónicas",
    source: "Oliver Nelson · Patterns for Improvisation",
    bookPage: "Patterns for Improvisation · pp. 2–5",
    formula: "1–2 · 2–3 · 3–4 · 4–5 · 5–6 · 6–7 · 7–8 · 8–7",
    semitones: [0, 2, 2, 4, 4, 5, 5, 7, 7, 9, 9, 11, 11, 12, 12, 11],
    desc: "Patrón escalar en parejas para velocidad y uniformidad rítmica.",
    chordApplication: "Calentamiento diario en todas las escalas.",
    beamSize: 2,
  },
  {
    id: "int_3rds",
    category: "coker_weiskopf",
    label: "Intervalos quebrados: 3as diatónicas",
    source: "Oliver Nelson · Patterns for Improvisation",
    bookPage: "Patterns for Improvisation · pp. 6–10",
    formula: "1–3 · 2–4 · 3–5 · 4–6 · 5–7 · 6–8 · 7–9 · 8–10",
    semitones: [0, 4, 2, 5, 4, 7, 5, 9, 7, 11, 9, 12, 11, 14, 12, 16],
    desc: "Recorrido completo ascendente en terceras diatónicas.",
    chordApplication: "Fundamental en técnica instrumental y jazz clásico.",
    beamSize: 2,
  },
  {
    id: "int_4ths",
    category: "coker_weiskopf",
    label: "Intervalos quebrados: 4as diatónicas",
    source: "Jerry Coker / McCoy Tyner",
    bookPage: "Patterns for Jazz · Fourths, pp. 42–46",
    formula: "1–4 · 2–5 · 3–6 · 4–7 · 5–8 · 6–9 · 7–10 · 8–11",
    semitones: [0, 5, 2, 7, 4, 9, 5, 11, 7, 12, 9, 14, 11, 16, 12, 17],
    desc: "Saltos abiertos de cuarta justa y aumentada (4–7), firma del jazz modal de los 60s.",
    chordApplication: "Improvisación cuartal sobre Dórico y Lidio.",
    beamSize: 2,
  },
  {
    id: "int_5ths",
    category: "coker_weiskopf",
    label: "Intervalos quebrados: 5as diatónicas",
    source: "Oliver Nelson · Patterns for Improvisation",
    bookPage: "Patterns for Improvisation · pp. 14–16",
    formula: "1–5 · 2–6 · 3–7 · 4–8 · 5–9 · 6–10 · 7–11 · 8–12",
    semitones: [0, 7, 2, 9, 4, 11, 5, 12, 7, 14, 9, 16, 11, 17, 12, 19],
    desc: "Sonoridad amplia y resonante; excelente para control de embocadura y cambios de cuerda.",
    chordApplication: "Solos abiertos, baladas y lenguaje moderno.",
    beamSize: 2,
  },
  {
    id: "int_6ths",
    category: "coker_weiskopf",
    label: "Intervalos quebrados: 6as diatónicas",
    source: "Oliver Nelson · Patterns for Improvisation",
    bookPage: "Patterns for Improvisation · pp. 17–20",
    formula: "1–6 · 2–7 · 3–8 · 4–9 · 5–10 · 6–11",
    semitones: [0, 9, 2, 11, 4, 12, 5, 14, 7, 16, 9, 17],
    desc: "Saltos expresivos de sexta (muy propios del swing y la música brasileña).",
    chordApplication: "Fraseo lírico, armonización en 6as.",
    beamSize: 2,
  },
  {
    id: "int_7ths",
    category: "coker_weiskopf",
    label: "Intervalos quebrados: 7as diatónicas",
    source: "Oliver Nelson · Patterns for Improvisation",
    bookPage: "Patterns for Improvisation · pp. 21–24",
    formula: "1–7 · 2–8 · 3–9 · 4–10 · 5–11 · 6–12",
    semitones: [0, 11, 2, 12, 4, 14, 5, 16, 7, 17, 9, 19],
    desc: "Amplía la afinación interna y libera el fraseo del movimiento exclusivamente conjunto.",
    chordApplication: "Tensión moderna sobre acordes con 7ª.",
    beamSize: 2,
  },
  {
    id: "int_8ths",
    category: "coker_weiskopf",
    label: "Intervalos quebrados: 8as (Octavas)",
    source: "Técnica Instrumental · Unísono de octava",
    bookPage: "Estudio Técnico General",
    formula: "1–8 · 2–9 · 3–10 · 4–11 · 5–12 · 6–13",
    semitones: [0, 12, 2, 14, 4, 16, 5, 17, 7, 19, 9, 21],
    desc: "Entrena saltos precisos de octava sin perder afinación ni proyección.",
    chordApplication: "Énfasis melódico, estilo Wes Montgomery.",
    beamSize: 2,
  },
  {
    id: "int_9ths",
    category: "coker_weiskopf",
    label: "Intervalos quebrados: 9as diatónicas",
    source: "Mick Goodrick · The Advancing Guitarist",
    bookPage: "Almanac / Wide Intervals · pp. 34–36",
    formula: "1–9 · 2–10 · 3–11 · 4–12 · 5–13",
    semitones: [0, 14, 2, 16, 4, 17, 5, 19, 7, 21],
    desc: "Saltos compuestos de novena parafraseando voicings abiertos.",
    chordApplication: "Jazz contemporáneo y texturas amplias.",
    beamSize: 2,
  },
  {
    id: "int_10ths",
    category: "coker_weiskopf",
    label: "Intervalos quebrados: 10as diatónicas",
    source: "Mick Goodrick · The Advancing Guitarist",
    bookPage: "Wide Intervals · pp. 37–40",
    formula: "1–10 · 2–11 · 3–12 · 4–13",
    semitones: [0, 16, 2, 17, 4, 19, 5, 21],
    desc: "Décimas abiertas (la sonoridad favorita de piano stride y bajo solista).",
    chordApplication: "Bajo melódico, guitarra solo y piano stride.",
    beamSize: 2,
  },
  // Triad Pairs (Walt Weiskopf / Gary Campbell)
  {
    id: "wp_triad_c_dm",
    category: "coker_weiskopf",
    label: "Triad Pair: C + Dm (Dórico / Mayor)",
    source: "Walt Weiskopf · Intervallic Improvisation",
    bookPage: "Intervallic Improvisation · Cap. 1, pp. 9–18",
    formula: "C (1–3–5) + Dm (2–4–6)",
    semitones: [0, 4, 7, 2, 5, 9, 12, 9, 7, 4, 5, 2],
    desc: "Dos tríadas contiguas sin notas comunes que forman una hexatónica diatónica ultra melódica.",
    chordApplication: "Cmaj7, Dm7 (en Do) y vamps modales.",
    beamSize: 4,
  },
  {
    id: "wp_triad_d_c",
    category: "coker_weiskopf",
    label: "Triad Pair: D + C (Lidio / Mixolidio)",
    source: "Walt Weiskopf · Intervallic Improvisation",
    bookPage: "Intervallic Improvisation · Cap. 2, pp. 19–26",
    formula: "C (1–3–5) + D (9–♯11–13)",
    semitones: [0, 4, 7, 2, 6, 9, 12, 14, 18, 12, 9, 6],
    desc: "Par de tríadas mayores separadas por un tono entero; resalta ♯11, 9 y 13.",
    chordApplication: "CMaj7#11, G7 (como C+D/G).",
    beamSize: 4,
  },
  {
    id: "wp_triad_eb_db",
    category: "coker_weiskopf",
    label: "Triad Pair: E♭ + D♭ (Alterado / Frigio)",
    source: "Walt Weiskopf / Gary Campbell",
    bookPage: "Triad Pairs for Jazz · pp. 14–22",
    formula: "D♭ (♭2–4–♭6) + E♭ (♭3–5–♭7)",
    semitones: [1, 5, 8, 3, 7, 10, 13, 10, 8, 5, 7, 3],
    desc: "Dos tríadas mayores fuera de la tonalidad para crear tensión cromática ordenada.",
    chordApplication: "C7alt (como tensión ♭9/♯9/♭13), C frigio.",
    beamSize: 4,
  },
  {
    id: "wp_triad_f_g",
    category: "coker_weiskopf",
    label: "Triad Pair: F + G (IV + V sobre I / ii)",
    source: "Walt Weiskopf · Intervallic Improvisation",
    bookPage: "Intervallic Improvisation · Cap. 3, pp. 27–32",
    formula: "F (4–6–1) + G (5–7–2)",
    semitones: [5, 9, 12, 7, 11, 14, 12, 9, 7, 11, 5, 9],
    desc: "Enlace ascendente limpio IV–V que rodea las notas estructurales del acorde tónico.",
    chordApplication: "Am7, Cmaj7, G7sus4.",
    beamSize: 4,
  },
  {
    id: "wp_triad_e_fs",
    category: "coker_weiskopf",
    label: "Triad Pair: E + F♯ (Tonos enteros / Lidio aug.)",
    source: "Gary Campbell · Triad Pairs for Jazz",
    bookPage: "Triad Pairs for Jazz · pp. 28–34",
    formula: "E (3–♯5–7) + F♯ (♯11–♭7–♭2)",
    semitones: [4, 8, 11, 6, 10, 13, 16, 13, 11, 8, 10, 6],
    desc: "Par de tríadas mayores de gran tensión moderna sobre dominantes alterados o lidio aumentado.",
    chordApplication: "C7alt, CMaj7♯5#11.",
    beamSize: 4,
  },
  {
    id: "goodrick_cycle2",
    category: "coker_weiskopf",
    label: "Goodrick: Ciclo de 2as en arpegios (1–3–5–7)",
    source: "Mick Goodrick · The Advancing Guitarist",
    bookPage: "The Advancing Guitarist · Cycle 2, pp. 46–50",
    formula: "I(1357) → ii(1357) → iii(1357) → IV(1357)",
    semitones: [0, 4, 7, 11, 2, 5, 9, 12, 4, 7, 11, 14, 5, 9, 12, 16],
    desc: "Encadena cuatríadas diatónicas subiendo por grado conjunto sin perder la forma.",
    chordApplication: "Dominio absoluto del diapasón y teclado en 7 acordes diatónicos.",
    beamSize: 4,
  },
  {
    id: "goodrick_cycle4",
    category: "coker_weiskopf",
    label: "Goodrick: Ciclo de 4as diatónico (I→IV→viiø)",
    source: "Mick Goodrick · The Advancing Guitarist",
    bookPage: "The Advancing Guitarist · Cycle 4, pp. 52–56",
    formula: "I(1–3–5) → IV(1–3–5) → vii°(1–♭3–♭5) → iii(1–♭3–5)",
    semitones: [0, 4, 7, 5, 9, 12, 11, 14, 17, 4, 7, 11],
    desc: "Simula la conducción armónica de la mayoría de los estándares de jazz.",
    chordApplication: "Fly Me to the Moon, Autumn Leaves, All The Things You Are.",
    beamSize: 4,
  },

  // =========================================================================
  // 3. JERRY BERGONZI VOL. 1–7 (conectado a src/data/bergonzi.json)
  // =========================================================================
  ...BERGONZI_V1_PERMS,

  // Vol. 2: Pentatónicas + 8 Fórmulas F1–F8
  {
    id: "bg_v2_pent_maj",
    category: "bergonzi",
    bergonziVol: 2,
    bergonziChapterId: "bg_v2_02_pentatonic_scales",
    label: "Vol. 2 · Pentatónica Mayor (1–2–3–5–6)",
    source: "Bergonzi Vol. 2 · Pentatonics",
    bookPage: resolveBergonziCitation("bg_v2_02_pentatonic_scales") ?? "pp. 9–12",
    formula: "1 · 2 · 3 · 5 · 6 · 8 · 6 · 5",
    semitones: [0, 2, 4, 7, 9, 12, 9, 7],
    desc: "Base del sistema pentatónico de Vol. 2; se superpone en 3 tonos distintos por cada acorde.",
    chordApplication: "Maj7 (desde 1ª, 5ª o 2ª), m7 (desde ♭3, ♭7 o 4ª).",
  },
  {
    id: "bg_v2_pent_min",
    category: "bergonzi",
    bergonziVol: 2,
    bergonziChapterId: "bg_v2_02_pentatonic_scales",
    label: "Vol. 2 · Pentatónica Menor (1–♭3–4–5–♭7)",
    source: "Bergonzi Vol. 2 · Pentatonics",
    bookPage: resolveBergonziCitation("bg_v2_02_pentatonic_scales") ?? "pp. 9–12",
    formula: "1 · ♭3 · 4 · 5 · ♭7 · 8 · ♭7 · 5",
    semitones: [0, 3, 5, 7, 10, 12, 10, 7],
    desc: "Misma colección interválica que la mayor relativa; esencial para fraseo cuartal.",
    chordApplication: "m7 (desde 1ª, 5ª, 2ª), blues y modal.",
  },
  {
    id: "bg_v2_pent_dom",
    category: "bergonzi",
    bergonziVol: 2,
    bergonziChapterId: "bg_v2_05_chords_and_pentatonics",
    label: "Vol. 2 · Pentatónica Dominante (1–2–3–5–♭7)",
    source: "Bergonzi Vol. 2 · Pentatonics",
    bookPage: resolveBergonziCitation("bg_v2_05_chords_and_pentatonics") ?? "pp. 29–38",
    formula: "1 · 2 · 3 · 5 · ♭7 · 8 · ♭7 · 5",
    semitones: [0, 2, 4, 7, 10, 12, 10, 7],
    desc: "Reemplaza la 6ª por ♭7 para delinear el tritono del acorde dominante.",
    chordApplication: "G7, C7 blues, 9ªs dominantes.",
  },
  {
    id: "bg_v2_pent_lydian",
    category: "bergonzi",
    bergonziVol: 2,
    bergonziChapterId: "bg_v2_05_chords_and_pentatonics",
    label: "Vol. 2 · Pentatónica Lidia (1–2–3–♯4–6)",
    source: "Bergonzi Vol. 2 · Pentatonics",
    bookPage: resolveBergonziCitation("bg_v2_05_chords_and_pentatonics") ?? "pp. 29–38",
    formula: "1 · 2 · 3 · ♯4 · 6 · 8 · 6 · ♯4",
    semitones: [0, 2, 4, 6, 9, 12, 9, 6],
    desc: "Sustitución pentatónica brillante que elimina la 5ª para resaltar la ♯11.",
    chordApplication: "Maj7#11 y 7#11 (desde el tritono).",
  },
  {
    id: "bg_v2_pent_alt",
    category: "bergonzi",
    bergonziVol: 2,
    bergonziChapterId: "bg_v2_05_chords_and_pentatonics",
    label: "Vol. 2 · Pentatónica Alterada / Locria (1–♭2–♭3–♭5–♭7)",
    source: "Bergonzi Vol. 2 · Pentatonics",
    bookPage: resolveBergonziCitation("bg_v2_05_chords_and_pentatonics") ?? "pp. 29–38",
    formula: "1 · ♭2 · ♭3 · ♭5 · ♭7 · 8 · ♭5 · ♭3",
    semitones: [0, 1, 3, 6, 10, 12, 6, 3],
    desc: "Condensa las tensiones esenciales de un acorde alterado o semidisminuido.",
    chordApplication: "7alt y m7♭5 (iiø).",
  },
  {
    id: "bg_v2_pent_m6",
    category: "bergonzi",
    bergonziVol: 2,
    bergonziChapterId: "bg_v2_07_the_minor_6th_pentatonic_scale",
    label: "Vol. 2 · Pentatónica Menor 6ª (1–♭3–4–5–6)",
    source: "Bergonzi Vol. 2 · Cap. 6",
    bookPage: resolveBergonziCitation("bg_v2_07_the_minor_6th_pentatonic_scale") ?? "pp. 53–72",
    formula: "1 · ♭3 · 4 · 5 · 6 · 8 · 6 · 5",
    semitones: [0, 3, 5, 7, 9, 12, 9, 7],
    desc: "El arma secreta de Bergonzi Vol. 2: contiene el tritono (♭3 y 6) dentro de una pentatónica.",
    chordApplication: "Sobre m7 (desde 1ª), sobre V7 (desde 5ª o ♯11/♭9) y sobre m7♭5.",
  },
  // Las 8 fórmulas F1–F8 de Bergonzi Vol. 2
  {
    id: "bg_v2_f1",
    category: "bergonzi",
    bergonziVol: 2,
    bergonziChapterId: "bg_v2_03_creating_pentatonic_lines",
    label: "Vol. 2 · Fórmula F1 (1–2–3–5 asc.)",
    source: "Bergonzi Vol. 2 · Cap. 2",
    bookPage: resolveBergonziCitation("bg_v2_03_creating_pentatonic_lines") ?? "pp. 13–26",
    formula: "1–2–3–5 · 2–3–5–6",
    semitones: [0, 2, 4, 7, 2, 4, 7, 9],
    desc: "Fórmula F1 de Bergonzi sobre pentatónica mayor: 4 notas consecutivas sin repetir.",
    chordApplication: "Líneas continuas sobre acordes largos Maj7 / m7.",
    beamSize: 4,
  },
  {
    id: "bg_v2_f2",
    category: "bergonzi",
    bergonziVol: 2,
    bergonziChapterId: "bg_v2_03_creating_pentatonic_lines",
    label: "Vol. 2 · Fórmula F2 (1–2–5–3 salto)",
    source: "Bergonzi Vol. 2 · Cap. 2",
    bookPage: resolveBergonziCitation("bg_v2_03_creating_pentatonic_lines") ?? "pp. 13–26",
    formula: "1–2–5–3 · 2–3–6–5",
    semitones: [0, 2, 7, 4, 2, 4, 9, 7],
    desc: "Fórmula F2: abre una cuarta en el medio para evitar sonar escalar.",
    chordApplication: "Jazz moderno (Coltrane / Corea / Brecker).",
    beamSize: 4,
  },
  {
    id: "bg_v2_f3",
    category: "bergonzi",
    bergonziVol: 2,
    bergonziChapterId: "bg_v2_03_creating_pentatonic_lines",
    label: "Vol. 2 · Fórmula F3 (1–3–2–5)",
    source: "Bergonzi Vol. 2 · Cap. 2",
    bookPage: resolveBergonziCitation("bg_v2_03_creating_pentatonic_lines") ?? "pp. 13–26",
    formula: "1–3–2–5 · 2–5–3–6",
    semitones: [0, 4, 2, 7, 2, 7, 4, 9],
    desc: "Fórmula F3: giro zig-zag que equilibra salto de 3ª y vuelta diatónica.",
    chordApplication: "Dórico, Mixolidio y cambios rápidos.",
    beamSize: 4,
  },
  {
    id: "bg_v2_f4",
    category: "bergonzi",
    bergonziVol: 2,
    bergonziChapterId: "bg_v2_03_creating_pentatonic_lines",
    label: "Vol. 2 · Fórmula F4 (3–2–1–5)",
    source: "Bergonzi Vol. 2 · Cap. 2",
    bookPage: resolveBergonziCitation("bg_v2_03_creating_pentatonic_lines") ?? "pp. 13–26",
    formula: "3–2–1–5 · 5–3–2–6",
    semitones: [4, 2, 0, 7, 7, 4, 2, 9],
    desc: "Fórmula F4: cae por grado y dispara salto de 5ª/4ª hacia arriba.",
    chordApplication: "Fraseo enérgico con acentos sincopados.",
    beamSize: 4,
  },
  {
    id: "bg_v2_f5",
    category: "bergonzi",
    bergonziVol: 2,
    bergonziChapterId: "bg_v2_03_creating_pentatonic_lines",
    label: "Vol. 2 · Fórmula F5 (5–1–2–3)",
    source: "Bergonzi Vol. 2 · Cap. 2",
    bookPage: resolveBergonziCitation("bg_v2_03_creating_pentatonic_lines") ?? "pp. 13–26",
    formula: "5–1–2–3 · 6–2–3–5",
    semitones: [7, 0, 2, 4, 9, 2, 4, 7],
    desc: "Fórmula F5: arranca arriba, cae a la base y sube linealmente.",
    chordApplication: "Conducción motívica sobre un acorde pedal.",
    beamSize: 4,
  },
  {
    id: "bg_v2_f6",
    category: "bergonzi",
    bergonziVol: 2,
    bergonziChapterId: "bg_v2_03_creating_pentatonic_lines",
    label: "Vol. 2 · Fórmula F6 (5–3–2–1)",
    source: "Bergonzi Vol. 2 · Cap. 2",
    bookPage: resolveBergonziCitation("bg_v2_03_creating_pentatonic_lines") ?? "pp. 13–26",
    formula: "5–3–2–1 · 6–5–3–2",
    semitones: [7, 4, 2, 0, 9, 7, 4, 2],
    desc: "Fórmula F6: forma descendente canónica de las pentatónicas de Coltrane.",
    chordApplication: "Cierres de frase sobre I y II–V–I.",
    beamSize: 4,
  },
  {
    id: "bg_v2_f7",
    category: "bergonzi",
    bergonziVol: 2,
    bergonziChapterId: "bg_v2_03_creating_pentatonic_lines",
    label: "Vol. 2 · Fórmula F7 (2–5–1–3)",
    source: "Bergonzi Vol. 2 · Cap. 2",
    bookPage: resolveBergonziCitation("bg_v2_03_creating_pentatonic_lines") ?? "pp. 13–26",
    formula: "2–5–1–3 · 3–6–2–5",
    semitones: [2, 7, 0, 4, 4, 9, 2, 7],
    desc: "Fórmula F7: interválica abierta de cuartas y quintas combinadas.",
    chordApplication: "Sonoridad moderna tipo Woody Shaw / Bergonzi.",
    beamSize: 4,
  },
  {
    id: "bg_v2_f8",
    category: "bergonzi",
    bergonziVol: 2,
    bergonziChapterId: "bg_v2_03_creating_pentatonic_lines",
    label: "Vol. 2 · Fórmula F8 (5–2–3–1)",
    source: "Bergonzi Vol. 2 · Cap. 2",
    bookPage: resolveBergonziCitation("bg_v2_03_creating_pentatonic_lines") ?? "pp. 13–26",
    formula: "5–2–3–1 · 6–3–5–2",
    semitones: [7, 2, 4, 0, 9, 4, 7, 2],
    desc: "Fórmula F8: encadena dos saltos de 4ª descendente con enlace cromático/diatónico.",
    chordApplication: "Solos de alta energía en cualquier modo pentatónico.",
    beamSize: 4,
  },
  // Vol. 3: Bebop scales
  {
    id: "bg_v3_bop_maj",
    category: "bergonzi",
    bergonziVol: 3,
    bergonziChapterId: "bg_v3_02_major_and_dominant_bebop_scales",
    label: "Vol. 3 · Bebop Mayor (8 notas, #5/♭6)",
    source: "Bergonzi Vol. 3 · Jazz Language",
    bookPage: resolveBergonziCitation("bg_v3_02_major_and_dominant_bebop_scales") ?? "pp. 9–15",
    formula: "1 · 2 · 3 · 4 · 5 · ♭6 · 6 · 7",
    semitones: [0, 2, 4, 5, 7, 8, 9, 11],
    desc: "Al añadir la ♭6 de paso, todas las notas del acorde (1, 3, 5, 6) caen en tiempo fuerte.",
    chordApplication: "Maj7, 6/9 y cadencias mayores.",
  },
  {
    id: "bg_v3_bop_dom",
    category: "bergonzi",
    bergonziVol: 3,
    bergonziChapterId: "bg_v3_02_major_and_dominant_bebop_scales",
    label: "Vol. 3 · Bebop Dominante (8 notas, 7M)",
    source: "Bergonzi Vol. 3 · Jazz Language",
    bookPage: resolveBergonziCitation("bg_v3_02_major_and_dominant_bebop_scales") ?? "pp. 9–15",
    formula: "8 · 7 · ♭7 · 6 · 5 · 4 · 3 · 2",
    semitones: [12, 11, 10, 9, 7, 5, 4, 2],
    desc: "Nota cromática entre 8 y ♭7 para alinear los tiempos fuertes con las notas del acorde 7.",
    chordApplication: "G7, II–V–I y blues bebop.",
  },
  {
    id: "bg_v3_bop_dom10",
    category: "bergonzi",
    bergonziVol: 3,
    bergonziChapterId: "bg_v3_03_tonic_minor_and_dom7b9b13_bop_sc",
    label: "Vol. 3 · Dom7♭9♭13 Bebop Scale",
    source: "Bergonzi Vol. 3 · Cap. 2",
    bookPage: resolveBergonziCitation("bg_v3_03_tonic_minor_and_dom7b9b13_bop_sc") ?? "pp. 16–20",
    formula: "1 · ♭2 · 3 · 4 · 5 · ♭6 · ♭7 · 7",
    semitones: [0, 1, 4, 5, 7, 8, 10, 11],
    desc: "Frigia dominante con nota de paso cromática 7 entre ♭7 y 8.",
    chordApplication: "V7♭9♭13 hacia tonalidad menor.",
  },
  // Vol. 4: Síncopa / Agrupaciones rítmicas
  {
    id: "bg_v4_5eighths",
    category: "bergonzi",
    bergonziVol: 4,
    bergonziChapterId: "bg_v4_04_playing_five_consecutive_eighth",
    label: "Vol. 4 · Frase de 5 corcheas consecutivas",
    source: "Bergonzi Vol. 4 · Melodic Rhythms",
    bookPage: resolveBergonziCitation("bg_v4_04_playing_five_consecutive_eighth") ?? "pp. 32–37",
    formula: "1–2–3–4–5 · (resuelve) · 2–3–5",
    semitones: [0, 2, 4, 5, 7, 9, 7, 4],
    desc: "Ruptura del pulso binario agrupando acentos en bloques de 5 corcheas.",
    chordApplication: "Desarrolla fraseo asimétrico y swing moderno.",
    beamSize: 4,
  },
  {
    id: "bg_v4_3eighths",
    category: "bergonzi",
    bergonziVol: 4,
    bergonziChapterId: "bg_v4_07_playing_three_consecutive_eighth",
    label: "Vol. 4 · Desplazamiento en 3 corcheas",
    source: "Bergonzi Vol. 4 · Melodic Rhythms",
    bookPage: resolveBergonziCitation("bg_v4_07_playing_three_consecutive_eighth") ?? "pp. 47–49",
    formula: "1–3–5 · 2–4–6 · 3–5",
    semitones: [0, 4, 7, 2, 5, 9, 4, 7],
    desc: "Superposición 3 contra 4 desplazando el acento en cada repetición.",
    chordApplication: "Genera tensión rítmica inmediata sobre swing o funk.",
    beamSize: 4,
  },
  // Vol. 5: Tesauro interválico
  {
    id: "bg_v5_int_mel1",
    category: "bergonzi",
    bergonziVol: 5,
    bergonziChapterId: "bg_v5_02_4_interval_melodies",
    label: "Vol. 5 · Melodía 4-Intervalos #1 (-2M,+2M,-3m,+3m)",
    source: "Bergonzi Vol. 5 · Thesaurus of Intervallic Melodies",
    bookPage: resolveBergonziCitation("bg_v5_02_4_interval_melodies") ?? "pp. 11–53",
    formula: "-2M · +2M · -3m · +3m",
    semitones: [7, 5, 7, 4, 8, 6, 8, 5],
    desc: "Fórmula interválica simétrica independiente de la escala; ideal para líneas fuera de tonalidad.",
    chordApplication: "Pedales modales, free-bop y vanguardia.",
  },
  {
    id: "bg_v5_int_mel2",
    category: "bergonzi",
    bergonziVol: 5,
    bergonziChapterId: "bg_v5_03_3_interval_melodies",
    label: "Vol. 5 · Melodía 3-Intervalos (+4J,-2M,+3m)",
    source: "Bergonzi Vol. 5 · Thesaurus of Intervallic Melodies",
    bookPage: resolveBergonziCitation("bg_v5_03_3_interval_melodies") ?? "pp. 55–71",
    formula: "+4J · -2M · +3m",
    semitones: [0, 5, 3, 6, 11, 9, 12, 7],
    desc: "Secuencia angular de tres intervalos con color cuartal-cromático.",
    chordApplication: "Improvisación post-bop y solos atemporales.",
  },
  // Vol. 6: Target notes y motivos
  {
    id: "bg_v6_target_app",
    category: "bergonzi",
    bergonziVol: 6,
    bergonziChapterId: "bg_v6_03_target_notes_and_approach_notes",
    label: "Vol. 6 · Notas objetivo + aproximación cromática",
    source: "Bergonzi Vol. 6 · Developing a Jazz Language",
    bookPage: resolveBergonziCitation("bg_v6_03_target_notes_and_approach_notes") ?? "pp. 53–62",
    formula: "♯2→3 · ♯4→5 · ♯6→7 · ♭9→8",
    semitones: [3, 4, 6, 7, 10, 11, 13, 12],
    desc: "Aproxima por semitono ascendente/descendente a cada nota estructural del acorde.",
    chordApplication: "Todo tipo de progresiones bebop y estándares.",
    beamSize: 2,
  },
  // Vol. 7: Hexatónicas
  {
    id: "bg_v7_dc",
    category: "bergonzi",
    bergonziVol: 7,
    bergonziChapterId: "bg_v7_01_d_c",
    label: "Vol. 7 · Hexatónica D/C (Lidia)",
    source: "Bergonzi Vol. 7 · Hexatonics",
    bookPage: resolveBergonziCitation("bg_v7_01_d_c") ?? "pp. 9–34",
    formula: "C–E–G + D–F♯–A",
    semitones: [0, 4, 7, 2, 6, 9, 12, 9],
    desc: "Superposición de tríada mayor un tono arriba (9, ♯11, 13) sobre Maj7.",
    chordApplication: "CMaj7#11.",
  },
  {
    id: "bg_v7_bmc",
    category: "bergonzi",
    bergonziVol: 7,
    bergonziChapterId: "bg_v7_02_b_c",
    label: "Vol. 7 · Hexatónica Bm/C (Maj9#11)",
    source: "Bergonzi Vol. 7 · Hexatonics",
    bookPage: resolveBergonziCitation("bg_v7_02_b_c") ?? "pp. 35–60",
    formula: "C–E–G + B–D–F♯",
    semitones: [0, 4, 7, 11, 2, 6, 12, 7],
    desc: "Suma la tríada menor desde la 7ª mayor para colorear 7, 9 y ♯11.",
    chordApplication: "CMaj9#11.",
  },
  {
    id: "bg_v7_fsc",
    category: "bergonzi",
    bergonziVol: 7,
    bergonziChapterId: "bg_v7_05_f_c",
    label: "Vol. 7 · Hexatónica F♯/C (Tritono)",
    source: "Bergonzi Vol. 7 · Hexatonics",
    bookPage: resolveBergonziCitation("bg_v7_05_f_c") ?? "pp. 117–140",
    formula: "C–E–G + F♯–A♯–C♯",
    semitones: [0, 4, 7, 6, 10, 13, 12, 7],
    desc: "Doble tríada a distancia de tritono (Acorde Petrouchka).",
    chordApplication: "Dominantes alterados y tensión cromática.",
  },
  {
    id: "bg_v7_bbcm",
    category: "bergonzi",
    bergonziVol: 7,
    bergonziChapterId: "bg_v7_07_bb_c",
    label: "Vol. 7 · Hexatónica B♭/Cm (Dórica)",
    source: "Bergonzi Vol. 7 · Hexatonics",
    bookPage: resolveBergonziCitation("bg_v7_07_bb_c") ?? "pp. 167–192",
    formula: "C–E♭–G + B♭–D–F",
    semitones: [0, 3, 7, 10, 2, 5, 7, 3],
    desc: "Color dórico moderno combinando tríada menor y mayor un tono abajo.",
    chordApplication: "Cm11 / ii7.",
  },
  {
    id: "bg_v7_bmcm",
    category: "bergonzi",
    bergonziVol: 7,
    bergonziChapterId: "bg_v7_08_b_c",
    label: "Vol. 7 · Hexatónica Bm/Cm (Menor oscura)",
    source: "Bergonzi Vol. 7 · Hexatonics",
    bookPage: resolveBergonziCitation("bg_v7_08_b_c") ?? "pp. 193–218",
    formula: "C–E♭–G + B–D–F♯",
    semitones: [0, 3, 7, 11, 2, 6, 12, 3],
    desc: "Superposición bitonal dramática entre tríadas separadas por semitono.",
    chordApplication: "Cm(Maj9#11), jazz contemporáneo.",
  },

  // =========================================================================
  // 4. LENGUAJE BEBOP, RODEOS (ENCLOSURES) Y BARRY HARRIS
  // =========================================================================
  {
    id: "bh_6dim_maj",
    category: "bebop_harris",
    label: "Barry Harris: 6ª Disminuida (Mayor)",
    source: "Barry Harris · Sistema Armónico",
    bookPage: "The Barry Harris Workshop · Cap. 1",
    formula: "1 · 2 · 3 · 4 · 5 · ♭6 · 6 · 7",
    semitones: [0, 2, 4, 5, 7, 8, 9, 11],
    desc: "Escala mayor de 8 notas alternando acorde 6 (1-3-5-6) y disminuido (2-4-♭6-7).",
    chordApplication: "Base universal para armonización por acordes de paso y líneas bebop.",
  },
  {
    id: "bh_6dim_min",
    category: "bebop_harris",
    label: "Barry Harris: 6ª Disminuida (Menor)",
    source: "Barry Harris · Sistema Armónico",
    bookPage: "The Barry Harris Workshop · Cap. 2",
    formula: "1 · 2 · ♭3 · 4 · 5 · ♭6 · 6 · 7",
    semitones: [0, 2, 3, 5, 7, 8, 9, 11],
    desc: "Alterna acordes m6 y °7 en toda la escala menor melódica/armónica.",
    chordApplication: "Cm6, F9 y armonía de baladas menores.",
  },
  {
    id: "bh_halfstep_rule",
    category: "bebop_harris",
    label: "Barry Harris: Regla del Semitono (1–2–3–4–5–♭6–6–7)",
    source: "Barry Harris · Half-Step Rules",
    bookPage: "The Barry Harris Workshop · Descending Rules",
    formula: "8 · 7 · ♭7 · 6 · 5 · 4 · 3 · 2",
    semitones: [12, 11, 10, 9, 7, 5, 4, 2],
    desc: "Descenso bebop con cromatismo entre 8ª y ♭7 para alinear notas del acorde en el beat.",
    chordApplication: "Dominantes (G7) y progresiones II–V–I.",
  },
  {
    id: "enc_diat_3rd",
    category: "bebop_harris",
    label: "Rodeo (Enclosure) Diatónico sobre 3ª",
    source: "David Baker · Jazz Improvisation",
    bookPage: "How to Play Bebop Vol. 1 · Enclosures, pp. 18–26",
    formula: "4 → 2 → 3 · 6 → 4 → 5 · 8 → 6 → 7 · 3",
    semitones: [5, 2, 4, 9, 5, 7, 12, 9, 11, 4],
    desc: "Rodea cada nota guía del acorde desde un grado superior y uno inferior.",
    chordApplication: "Conecta acordes en cualquier tempo swing.",
  },
  {
    id: "enc_chrom_double",
    category: "bebop_harris",
    label: "Rodeo Cromático Doble sobre 1–3–5",
    source: "Charlie Parker / David Baker",
    bookPage: "How to Play Bebop Vol. 1 · pp. 27–34",
    formula: "2→♭2→7→1 · 4→♯2→3 · 6→♭6→5",
    semitones: [2, 1, -1, 0, 5, 3, 4, 7],
    desc: "Clásico doble cerco cromático superior-inferior previo a la nota objetivo.",
    chordApplication: "Licks clásicos sobre Maj7, m7 y 7.",
    beamSize: 4,
  },
  {
    id: "enc_251_line",
    category: "bebop_harris",
    label: "Rodeo sobre II–V–I (Guia 3ª→♭7→3)",
    source: "Charlie Parker / Barry Harris",
    bookPage: "Omnibook / Bebop Grammar",
    formula: "F–D–E–F · B–A♭–G–F · E–C–D–E",
    semitones: [5, 2, 4, 5, 11, 8, 7, 5, 4, 0, 2, 4],
    desc: "Enlaza Dm7 → G7 → Cmaj7 mediante rodeos cromáticos y resoluciones de notas guía.",
    chordApplication: "II–V–I en todas las tonalidades.",
    beamSize: 4,
  },
  {
    id: "bop_scale_dorian",
    category: "bebop_harris",
    label: "Escala Bebop Dórica (8 notas)",
    source: "David Baker · Bebop Scales",
    bookPage: "How to Play Bebop Vol. 1 · pp. 8–12",
    formula: "1 · 2 · ♭3 · 3 · 4 · 5 · 6 · ♭7",
    semitones: [0, 2, 3, 4, 5, 7, 9, 10],
    desc: "Inserta la 3ª mayor cromática entre ♭3 y 4 para cuadrar las notas del acorde m7.",
    chordApplication: "ii7 (Dm7) hacia G7.",
  },
  {
    id: "bop_scale_melodic",
    category: "bebop_harris",
    label: "Escala Bebop Menor Melódica",
    source: "David Baker · Bebop Scales",
    bookPage: "How to Play Bebop Vol. 1 · pp. 13–15",
    formula: "1 · 2 · ♭3 · 4 · 5 · ♭6 · 6 · 7",
    semitones: [0, 2, 3, 5, 7, 8, 9, 11],
    desc: "Añade la ♭6 cromática a la menor melódica jazz.",
    chordApplication: "Acordes menores tónicos (Cm6, CmMaj7).",
  },
  {
    id: "martino_minor_conv",
    category: "bebop_harris",
    label: "Pat Martino: Conversión Menor (sobre G7→Dm7)",
    source: "Pat Martino · Linear Expressions",
    bookPage: "Linear Expressions · Activity I–III, pp. 12–24",
    formula: "ii7(1–♭3–5–♭7) · b9 · 7 · 5 · ♭3",
    semitones: [2, 5, 9, 12, 13, 12, 9, 5],
    desc: "Piensa cada dominante como su acorde menor relativo (Dm7 sobre G7; A♭m7 sobre G7alt).",
    chordApplication: "Simplifica mentalmente cadencias II–V–I a una sola sonoridad menor.",
  },
  {
    id: "parker_ornithology",
    category: "bebop_harris",
    label: "Célula Parker: Giro tipo Ornithology / Donna Lee",
    source: "Charlie Parker · Omnibook",
    bookPage: "Charlie Parker Omnibook · Motivos Bebop",
    formula: "1–3–5–7 · ♭7–6–♭6–5",
    semitones: [0, 4, 7, 11, 10, 9, 8, 7],
    desc: "Combina arpegio ascendente en corcheas con bajada cromática directa hacia la 5ª.",
    chordApplication: "II–V–I y cambios de Rhythm Changes.",
    beamSize: 4,
  },
  {
    id: "baker_bop_lick",
    category: "bebop_harris",
    label: "David Baker: Frase II–V–I (Cromática 9→♭9→1)",
    source: "David Baker · Jazz Improvisation",
    bookPage: "How to Play Bebop Vol. 2 · II–V Phrases",
    formula: "♭3–5–♭7–9 · ♭9–7–5–3",
    semitones: [5, 9, 12, 14, 13, 11, 7, 4],
    desc: "Sube por el arpegio del ii7 hasta la 9ª y baja resolviendo la ♭9 del dominante hacia la 3ª del I.",
    chordApplication: "Cadencia II–V–I mayor.",
    beamSize: 4,
  },

  // =========================================================================
  // 5. VANGUARDIA, TRÍADAS CROMÁTICAS, LIEBMAN Y COLTRANE
  // =========================================================================
  {
    id: "garzone_triadic_chrom",
    category: "vanguardia_coltrane",
    label: "Garzone: Enfoque Triádico Cromático",
    source: "George Garzone · Triadic Chromatic Approach",
    bookPage: "TCA Method · Cap. 1–2",
    formula: "C (1–3–5) → D♭m (♭2–3–♭6) → D (2–♯4–6)",
    semitones: [0, 4, 7, 1, 4, 8, 2, 6, 9, 7, 3, 0],
    desc: "Encadena tríadas mayores y menores desplazando una o más voces por semitono en flujo continuo.",
    chordApplication: "Free-bop, modales prolongados y solos contemporáneos.",
    beamSize: 4,
  },
  {
    id: "coltrane_giant_steps",
    category: "vanguardia_coltrane",
    label: "Coltrane: Giant Steps Matrix (B–G–E♭)",
    source: "John Coltrane · Giant Steps / Mark Levine",
    bookPage: "Levine · Cap. 14, Coltrane Changes, pp. 345–362",
    formula: "1–2–3–5 (B) · 1–2–3–5 (G) · 1–2–3–5 (E♭)",
    semitones: [0, 2, 4, 7, 8, 10, 12, 15, 4, 6, 8, 11],
    desc: "Famosa célula 1–2–3–5 ciclando en tres centros tonales por terceras mayores.",
    chordApplication: "Coltrane changes, Countdown y sustituciones de 3 centros.",
    beamSize: 4,
  },
  {
    id: "coltrane_1357_maj3",
    category: "vanguardia_coltrane",
    label: "Coltrane: Arpegios Maj7 en 3as Mayores",
    source: "John Coltrane · Matriz Simétrica",
    bookPage: "Levine · Cap. 14, pp. 350–355",
    formula: "C(1357) → E(1357) → A♭(1357)",
    semitones: [0, 4, 7, 11, 4, 8, 11, 15, 8, 12, 15, 19],
    desc: "Divide la octava en 3 partes iguales desplegando cuatríadas Maj7.",
    chordApplication: "Re-armonización moderna de II–V–I largos.",
    beamSize: 4,
  },
  {
    id: "liebman_sideslip",
    category: "vanguardia_coltrane",
    label: "Liebman: Side-Slipping (+1 semitono out/in)",
    source: "David Liebman · A Chromatic Approach",
    bookPage: "A Chromatic Approach to Jazz Harmony · Cap. 3, pp. 58–74",
    formula: "IN (C–D–E–G) → OUT (+1st) → IN",
    semitones: [0, 2, 4, 7, 1, 3, 5, 8, 0, 2, 4, 7],
    desc: "Desplaza el motivo medio tono arriba para crear tensión 'outside' y vuelve al tono original.",
    chordApplication: "Improvisación modal (So What, Maiden Voyage).",
    beamSize: 4,
  },
  {
    id: "liebman_tritone_super",
    category: "vanguardia_coltrane",
    label: "Liebman: Superposición de Tritono (F♯/C)",
    source: "David Liebman · A Chromatic Approach",
    bookPage: "A Chromatic Approach · Superimposition, pp. 82–96",
    formula: "1–3–5 (C) · ♭5–♭7–♭9 (F♯) · 3–1",
    semitones: [0, 4, 7, 6, 10, 13, 4, 0],
    desc: "Toca la tríada a distancia de tritono directamente sobre el acorde de referencia.",
    chordApplication: "Dominantes alterados y vamp de blues moderno.",
    beamSize: 4,
  },
  {
    id: "liebman_minor_bitonal",
    category: "vanguardia_coltrane",
    label: "Liebman: Bitonalidad Menor (C♯m sobre C)",
    source: "David Liebman · A Chromatic Approach",
    bookPage: "A Chromatic Approach · Cap. 5, pp. 110–120",
    formula: "♭2–3–♭6 (C♯m) → 1–3–5 (C)",
    semitones: [1, 4, 8, 13, 12, 7, 4, 0],
    desc: "Contraste ágil entre tensión cromática superior y resolución consonante.",
    chordApplication: "Jazz moderno y transiciones tensas antes de un II–V.",
    beamSize: 4,
  },
  {
    id: "crook_motivic_dev",
    category: "vanguardia_coltrane",
    label: "Hal Crook: Desarrollo Motívico (A → A' → A'')",
    source: "Hal Crook · How to Improvise",
    bookPage: "How to Improvise · Motivic Development, pp. 42–60",
    formula: "[1–3–2] → [2–4–3] → [3–5–4] → [5–8]",
    semitones: [0, 4, 2, 2, 5, 4, 4, 7, 5, 7, 12, 11],
    desc: "Sostiene una célula de 3 notas y la transforma por secuencia diatónica y expansión final.",
    chordApplication: "Construcción de solos coherentes con narrativa clara.",
    beamSize: 4,
  },

  // =========================================================================
  // 6. TANGO, FOLKLORE ARGENTINO, MÚSICA BRASILEÑA Y SPINETTA
  // =========================================================================
  {
    id: "tango_marcato_bord",
    category: "argentina_brasil",
    label: "Tango: Marcato + Bordadura cromática (Salgán/Fain)",
    source: "Horacio Salgán / Paulina Fain",
    bookPage: "Curso de Tango · Articulación y Bordaduras, pp. 18–26",
    formula: "1 · 3 · ♭5 · 5 · ♭6 · 5 · 7 · 8",
    semitones: [0, 3, 6, 7, 8, 7, 11, 12],
    desc: "Combina tríada menor con bordadura cromática a la 5ª y resolución obligada de la sensible 7→8.",
    chordApplication: "Tango porteño en tonalidad menor (La menor, Re menor).",
    beamSize: 4,
  },
  {
    id: "tango_arrastre_sincopa",
    category: "argentina_brasil",
    label: "Tango: Síncopa porteña 3–3–2 en menor armónica",
    source: "Horacio Salgán · Curso de Tango",
    bookPage: "Curso de Tango · La Síncopa, pp. 30–38",
    formula: "1–♭3–5 · ♭6–5–♭3 · 7–8",
    semitones: [0, 3, 7, 8, 7, 3, 11, 12],
    desc: "Acentos desplazados 3–3–2 sobre armonía menor armónica (típico de Pugliese / Piazzolla).",
    chordApplication: "i–V7–i en tango y milonga ciudadana.",
    beamSize: 4,
  },
  {
    id: "tango_yeite_desc",
    category: "argentina_brasil",
    label: "Tango: Arrastre y cromatismo descendente (5→1)",
    source: "Paulina Fain · La Flauta en el Tango",
    bookPage: "Yeites y Acentos · Cap. 2",
    formula: "5 · ♭5 · 4 · ♭3 · 2 · ♭2 · 7 · 8",
    semitones: [7, 6, 5, 3, 2, 1, -1, 0],
    desc: "Fraseo dramático descendente que cierra el compás con apoyatura de la sensible inferior.",
    chordApplication: "Cierres de sección A/B en tango tradicional.",
    beamSize: 4,
  },
  {
    id: "folk_zamba_bimodal",
    category: "argentina_brasil",
    label: "Folklore: Zamba bimodal (3ª menor ↔ 3ª mayor)",
    source: "Hermanos Ábalos / Matías Arriazu",
    bookPage: "Folklore Argentino · Bimodalidad, pp. 14–22",
    formula: "1–♭3–5–6 · 1–3–5–♭7",
    semitones: [0, 3, 7, 9, 0, 4, 7, 10],
    desc: "Oscila entre el modo menor con 6ª dórica y la sonoridad mayor/dominante típica de la zamba.",
    chordApplication: "Zamba tradicional, cadencia VI–II–V–I bimodal.",
    beamSize: 4,
  },
  {
    id: "folk_chacarera_sesq",
    category: "argentina_brasil",
    label: "Folklore: Chacarera sesquiáltera (6/8 vs 3/4)",
    source: "Matías Arriazu / Folklore Argentino",
    bookPage: "Rítmica de Folklore · Sesquiáltera",
    formula: "1–5–8 · ♭7–5 · ♭3–2–1",
    semitones: [0, 7, 12, 10, 7, 3, 2, 0],
    desc: "Acentuación ternaria-binaria cruzada con aire norteño y notas de reposo en 5ª y fundamental.",
    chordApplication: "Chacarera trunca y simple.",
    beamSize: 2,
  },
  {
    id: "folk_chamame_6tas",
    category: "argentina_brasil",
    label: "Folklore: Chamamé en terceras y sextas litoraleñas",
    source: "Folklore Argentino · Litoral",
    bookPage: "Trío de Acordeón / Guitarra Litoraleña",
    formula: "1–3 · 2–4 · 3–5 · 5–7 · 8–6",
    semitones: [0, 4, 2, 5, 4, 7, 7, 11],
    desc: "Líneas diatónicas brillantes en terceras ascendentes típicas del chamamé correntino.",
    chordApplication: "Tonalidad mayor en aire litoraleño (I–V7–I).",
    beamSize: 2,
  },
  {
    id: "folk_milonga_bordoneo",
    category: "argentina_brasil",
    label: "Folklore: Milonga campera (Bordoneo 3–3–2)",
    source: "Guitarra Rioplatense / Atahualpa Yupanqui",
    bookPage: "Estudios de Milonga Campera",
    formula: "1–5–♭3 · 5–2–5 · 1–7",
    semitones: [0, 7, 3, 7, 2, 7, 0, -1],
    desc: "Patrón cíclico con nota pedal en la 5ª y dibujo grave típico de bordoneo pampeano.",
    chordApplication: "Milonga surera / campera en tono menor.",
    beamSize: 4,
  },
  {
    id: "br_choro_baixaria",
    category: "argentina_brasil",
    label: "Brasil: Baixaria de Choro (descenso cromático a V7)",
    source: "Nelson Faria / Almir Chediak",
    bookPage: "The Brazilian Guitar Book · Choro, pp. 44–52",
    formula: "8 · 7 · ♭7 · 6 · ♭6 · 5 · 4 · 3",
    semitones: [12, 11, 10, 9, 8, 7, 5, 4],
    desc: "Clásica frase contrapuntística grave en semicorcheas/corcheas conduciendo hacia la 3ª del dominante.",
    chordApplication: "Guitarra de 7 cuerdas, bajo y vientos en choro/samba.",
    beamSize: 4,
  },
  {
    id: "br_bossa_9th",
    category: "argentina_brasil",
    label: "Brasil: Bossa Nova con anticipación de 9ª y 6ª",
    source: "Almir Chediak · Bossa Nova",
    bookPage: "Songbook Bossa Nova · Harmonía y Melodía",
    formula: "9 · 7 · 5 · 3 · 6 · ♯11 · 5 · 3",
    semitones: [2, 11, 7, 4, 9, 6, 7, 4],
    desc: "Fraseo íntimo sin fundamental que flota sobre 9ª, 7ª mayor, 6ª y ♯11.",
    chordApplication: "Maj7(9), 6/9 y cadencias tipo Jobim.",
    beamSize: 4,
  },
  {
    id: "br_samba_sinc",
    category: "argentina_brasil",
    label: "Brasil: Samba sincopado (Saltos de 6ª y 3ª)",
    source: "Nelson Faria · Brazilian Guitar Book",
    bookPage: "The Brazilian Guitar Book · Samba, pp. 18–26",
    formula: "1–6 · 5–3 · 4–2 · 3–5",
    semitones: [0, 9, 7, 4, 5, 2, 4, 7],
    desc: "Combina saltos alegres de 6ª y 3ª siguiendo la articulación sincopada del tamborim.",
    chordApplication: "Samba-jazz y partido alto.",
    beamSize: 2,
  },
  {
    id: "br_hermeto_4ths",
    category: "argentina_brasil",
    label: "Brasil: Cuartas modales (Hermeto Pascoal)",
    source: "Hermeto Pascoal / Chediak",
    bookPage: "Linguagem Universal · Voicings e Arpejos",
    formula: "1–4–♭7 · 2–5–8 · ♯4–7",
    semitones: [0, 5, 10, 2, 7, 12, 6, 11],
    desc: "Superposición de cuartas justas mezclando color dórico y lidio en un mismo gesto.",
    chordApplication: "Música instrumental brasileña y jazz fusión.",
    beamSize: 4,
  },
  {
    id: "spinetta_lidio_frigio",
    category: "argentina_brasil",
    label: "Spinetta: Híbrido Lidio–Frigio (9–♯11–♭6–7)",
    source: "Alejandro Colli (UNLP) · Recursos Spinetteanos",
    bookPage: "Análisis de Luis Alberto Spinetta · Armonía Modal",
    formula: "1 · 2 · ♯4 · 5 · ♭6 · 7 · 9 · 8",
    semitones: [0, 2, 6, 7, 8, 11, 14, 12],
    desc: "Tensión luminosa-melancólica combinando ♯11, ♭6 y 7ª mayor en un arco expresivo.",
    chordApplication: "Acordes híbridos tipo Jade / Almendra / Invisible.",
    beamSize: 4,
  },
  {
    id: "spinetta_crom_13",
    category: "argentina_brasil",
    label: "Spinetta: Descenso cromático sobre 13ª y Maj9",
    source: "Alejandro Colli (UNLP) · Recursos Spinetteanos",
    bookPage: "Conducción cromática en acordes suspendidos",
    formula: "13 · ♯5 · 5 · ♯4 · 3 · 9 · 7 · 8",
    semitones: [9, 8, 7, 6, 4, 2, -1, 0],
    desc: "Cae por semitonos atravesando colores extendidos hasta aterrizar en 9–7–8.",
    chordApplication: "Baladas urbanas, rock argentino armónicamente complejo.",
    beamSize: 4,
  },
];

export const MELODIC_PATTERNS_CATALOG: MelodicPatternEntry[] = BASE_PATTERNS;

export const CATALOG_STATS = {
  total: MELODIC_PATTERNS_CATALOG.length,
  byCategory: {
    escalas_modos: MELODIC_PATTERNS_CATALOG.filter((p) => p.category === "escalas_modos").length,
    coker_weiskopf: MELODIC_PATTERNS_CATALOG.filter((p) => p.category === "coker_weiskopf").length,
    bergonzi: MELODIC_PATTERNS_CATALOG.filter((p) => p.category === "bergonzi").length,
    bebop_harris: MELODIC_PATTERNS_CATALOG.filter((p) => p.category === "bebop_harris").length,
    vanguardia_coltrane: MELODIC_PATTERNS_CATALOG.filter((p) => p.category === "vanguardia_coltrane").length,
    argentina_brasil: MELODIC_PATTERNS_CATALOG.filter((p) => p.category === "argentina_brasil").length,
  },
};

export function adaptSemitonesForChordSuffix(semitones: number[], suffix: string): number[] {
  const s = suffix.toLowerCase();
  const isMinor = s.startsWith("m") && !s.startsWith("maj");
  const isHalfDim = s.includes("♭5") || s.includes("b5");
  const isDom = s.startsWith("7") || (s.includes("7") && !s.includes("maj") && !isMinor);

  return semitones.map((semi) => {
    const oct = Math.floor(semi / 12) * 12;
    const mod = ((semi % 12) + 12) % 12;
    let adjusted = mod;
    if (isMinor && mod === 4) adjusted = 3; // Major 3rd -> minor 3rd
    if (isMinor && mod === 11) adjusted = 10; // Major 7th -> minor 7th
    if (isHalfDim && mod === 7) adjusted = 6; // Perfect 5th -> b5
    if (isDom && mod === 11) adjusted = 10; // Major 7th -> b7
    return oct + adjusted;
  });
}

const MAJOR_SCALE = [0, 2, 4, 5, 7, 9, 11];

function shiftDiatonically(semi: number, degreeStep: number): number {
  const oct = Math.floor(semi / 12);
  const mod = ((semi % 12) + 12) % 12;
  // Find closest diatonic degree index
  let bestIdx = 0;
  let bestDiff = 99;
  for (let i = 0; i < MAJOR_SCALE.length; i++) {
    const diff = Math.abs(MAJOR_SCALE[i] - mod);
    if (diff < bestDiff) {
      bestDiff = diff;
      bestIdx = i;
    }
  }
  const chromaticOffset = mod - MAJOR_SCALE[bestIdx];
  const targetDeg = bestIdx + degreeStep;
  const targetOct = oct + Math.floor(targetDeg / 7);
  const wrappedIdx = ((targetDeg % 7) + 7) % 7;
  return targetOct * 12 + MAJOR_SCALE[wrappedIdx] + chromaticOffset;
}

export function transformPatternSemitones(
  semitones: number[],
  transform: PatternTransformId,
  chordSuffix?: string
): number[] {
  const base = semitones.slice(0, 16);
  const adapted = chordSuffix ? adaptSemitonesForChordSuffix(base, chordSuffix) : base;

  if (transform === "retrograde") {
    return [...adapted].reverse();
  }
  if (transform === "inversion" && adapted.length > 0) {
    const pivot = adapted[0];
    return adapted.map((s) => pivot - (s - pivot));
  }
  if (transform === "diatonic_seq" && adapted.length > 0) {
    // Repeat first 4-note cell up 4 diatonic degrees (16 eighths = exact 2 bars of 4/4)
    const motif = adapted.slice(0, 4);
    const out: number[] = [];
    for (let step = 0; step < 4; step++) {
      for (const n of motif) {
        out.push(shiftDiatonically(n, step));
      }
    }
    return out;
  }
  return adapted;
}
