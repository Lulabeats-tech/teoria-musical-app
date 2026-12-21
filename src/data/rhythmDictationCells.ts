export type RhythmBeatToken =
  | "q"     // negra
  | "qr"    // silencio de negra
  | "8_8"   // 2 corcheas
  | "8r_8"  // silencio de corchea + corchea (contratiempo)
  | "8_8r"  // corchea + silencio de corchea
  | "16x4"  // 4 semicorcheas
  | "8_16_16" // galopa (corchea + 2 semicorcheas)
  | "16_16_8" // contragalopa (2 semicorcheas + corchea)
  | "16r_16_8" // síncopa breve
  | "trip3" // tresillo de corchea
  | "tie_in"; // ataque en 'y' anterior ligado (visualizado como corchea ligada/acento)

export interface RhythmCell {
  id: string;
  level: 1 | 2 | 3 | 4;
  label: string;
  beats: [RhythmBeatToken, RhythmBeatToken, RhythmBeatToken, RhythmBeatToken];
  /** Onset positions inside a 16-subdivision grid (0..15) */
  onsets16: number[];
  /** Optional triplet onsets expressed in fractional beats (0..4) */
  tripletBeats?: number[];
  accents16: number[];
}

export const RHYTHM_DICTATION_CELLS: RhythmCell[] = [
  // NIVEL 1 — Negras y silencios
  {
    id: "l1_all_q",
    level: 1,
    label: "4 negras",
    beats: ["q", "q", "q", "q"],
    onsets16: [0, 4, 8, 12],
    accents16: [0, 8]
  },
  {
    id: "l1_rest2",
    level: 1,
    label: "Negra · silencio · negra · negra",
    beats: ["q", "qr", "q", "q"],
    onsets16: [0, 8, 12],
    accents16: [0]
  },
  {
    id: "l1_rest3",
    level: 1,
    label: "Negra · negra · silencio · negra",
    beats: ["q", "q", "qr", "q"],
    onsets16: [0, 4, 12],
    accents16: [0]
  },
  {
    id: "l1_rest4",
    level: 1,
    label: "Negra · negra · negra · silencio",
    beats: ["q", "q", "q", "qr"],
    onsets16: [0, 4, 8],
    accents16: [0, 8]
  },
  {
    id: "l1_rest24",
    level: 1,
    label: "Tiempos 1 y 3 (negras + silencios)",
    beats: ["q", "qr", "q", "qr"],
    onsets16: [0, 8],
    accents16: [0]
  },
  {
    id: "l1_rest13",
    level: 1,
    label: "Backbeat (tiempos 2 y 4)",
    beats: ["qr", "q", "qr", "q"],
    onsets16: [4, 12],
    accents16: [4, 12]
  },

  // NIVEL 2 — Corcheas y contratiempos
  {
    id: "l2_88_q_q_q",
    level: 2,
    label: "2 corcheas · negra · negra · negra",
    beats: ["8_8", "q", "q", "q"],
    onsets16: [0, 2, 4, 8, 12],
    accents16: [0, 8]
  },
  {
    id: "l2_q_88_q_q",
    level: 2,
    label: "Negra · 2 corcheas · negra · negra",
    beats: ["q", "8_8", "q", "q"],
    onsets16: [0, 4, 6, 8, 12],
    accents16: [0, 8]
  },
  {
    id: "l2_q_q_88_q",
    level: 2,
    label: "Negra · negra · 2 corcheas · negra",
    beats: ["q", "q", "8_8", "q"],
    onsets16: [0, 4, 8, 10, 12],
    accents16: [0, 8]
  },
  {
    id: "l2_88_q_88_q",
    level: 2,
    label: "2 corcheas · negra · 2 corcheas · negra",
    beats: ["8_8", "q", "8_8", "q"],
    onsets16: [0, 2, 4, 8, 10, 12],
    accents16: [0, 8]
  },
  {
    id: "l2_q_off_q_q",
    level: 2,
    label: "Negra · contratiempo · negra · negra",
    beats: ["q", "8r_8", "q", "q"],
    onsets16: [0, 6, 8, 12],
    accents16: [0, 6]
  },
  {
    id: "l2_q_off_q_off",
    level: 2,
    label: "Negra · contratiempo · negra · contratiempo",
    beats: ["q", "8r_8", "q", "8r_8"],
    onsets16: [0, 6, 8, 14],
    accents16: [0, 8]
  },

  // NIVEL 3 — Galopas y síncopas
  {
    id: "l3_gal_q_gal_q",
    level: 3,
    label: "Galopa · negra · galopa · negra",
    beats: ["8_16_16", "q", "8_16_16", "q"],
    onsets16: [0, 2, 3, 4, 8, 10, 11, 12],
    accents16: [0, 8]
  },
  {
    id: "l3_cgal_q_q_88",
    level: 3,
    label: "Contragalopa · negra · negra · 2 corcheas",
    beats: ["16_16_8", "q", "q", "8_8"],
    onsets16: [0, 1, 2, 4, 8, 12, 14],
    accents16: [0, 2]
  },
  {
    id: "l3_q_gal_q_88",
    level: 3,
    label: "Negra · galopa · negra · 2 corcheas",
    beats: ["q", "8_16_16", "q", "8_8"],
    onsets16: [0, 4, 6, 7, 8, 12, 14],
    accents16: [0, 8]
  },
  {
    id: "l3_sync_mid",
    level: 3,
    label: "Corcheas · ligada al 2 · negra · 2 corcheas",
    beats: ["8_8", "tie_in", "q", "8_8"],
    onsets16: [0, 2, 6, 8, 12, 14],
    accents16: [0, 6]
  },
  {
    id: "l3_q_cgal_8r8_q",
    level: 3,
    label: "Negra · contragalopa · contratiempo · negra",
    beats: ["q", "16_16_8", "8r_8", "q"],
    onsets16: [0, 4, 5, 6, 10, 12],
    accents16: [0, 6, 10]
  },
  {
    id: "l3_gal_cgal_q_q",
    level: 3,
    label: "Galopa · contragalopa · negra · negra",
    beats: ["8_16_16", "16_16_8", "q", "q"],
    onsets16: [0, 2, 3, 4, 5, 6, 8, 12],
    accents16: [0, 6]
  },

  // NIVEL 4 — Semicorcheas y tresillos
  {
    id: "l4_16_q_88_q",
    level: 4,
    label: "4 semicorcheas · negra · 2 corcheas · negra",
    beats: ["16x4", "q", "8_8", "q"],
    onsets16: [0, 1, 2, 3, 4, 8, 10, 12],
    accents16: [0, 8]
  },
  {
    id: "l4_q_16_q_88",
    level: 4,
    label: "Negra · 4 semicorcheas · negra · 2 corcheas",
    beats: ["q", "16x4", "q", "8_8"],
    onsets16: [0, 4, 5, 6, 7, 8, 12, 14],
    accents16: [0, 4, 8]
  },
  {
    id: "l4_trip_q_88_q",
    level: 4,
    label: "Tresillo · negra · 2 corcheas · negra",
    beats: ["trip3", "q", "8_8", "q"],
    onsets16: [0, 4, 8, 10, 12],
    tripletBeats: [0, 1 / 3, 2 / 3, 1, 2, 2.5, 3],
    accents16: [0, 8]
  },
  {
    id: "l4_q_trip_q_q",
    level: 4,
    label: "Negra · tresillo · negra · negra",
    beats: ["q", "trip3", "q", "q"],
    onsets16: [0, 4, 8, 12],
    tripletBeats: [0, 1, 4 / 3, 5 / 3, 2, 3],
    accents16: [0, 4, 8]
  },
  {
    id: "l4_88_16_8r8_q",
    level: 4,
    label: "2 corcheas · 4 semicorcheas · contratiempo · negra",
    beats: ["8_8", "16x4", "8r_8", "q"],
    onsets16: [0, 2, 4, 5, 6, 7, 10, 12],
    accents16: [0, 4, 10]
  },
  {
    id: "l4_16r_q_gal_q",
    level: 4,
    label: "Síncopa 16ª · negra · galopa · negra",
    beats: ["16r_16_8", "q", "8_16_16", "q"],
    onsets16: [1, 2, 4, 8, 10, 11, 12],
    accents16: [2, 8]
  }
];

function hammingDistance16(a: RhythmCell, b: RhythmCell): number {
  const sa = new Set(a.onsets16);
  const sb = new Set(b.onsets16);
  let diff = 0;
  for (let i = 0; i < 16; i++) {
    if (sa.has(i) !== sb.has(i)) diff++;
  }
  const hasTripletDiff = Boolean(a.tripletBeats) !== Boolean(b.tripletBeats) ? 2 : 0;
  return diff + hasTripletDiff;
}

export interface DictationRound {
  target: RhythmCell;
  options: RhythmCell[]; // 4 shuffled choices including target
}

export function buildDictationRound(
  level: 1 | 2 | 3 | 4,
  excludeId?: string
): DictationRound {
  const pool = RHYTHM_DICTATION_CELLS.filter((c) => c.level === level);
  const eligible = pool.filter((c) => c.id !== excludeId);
  const target = eligible[Math.floor(Math.random() * eligible.length)] ?? pool[0];

  // Pick 3 closest distractors by Hamming distance for authentic rhythmic discrimination
  const distractors = pool
    .filter((c) => c.id !== target.id)
    .sort((a, b) => hammingDistance16(target, a) - hammingDistance16(target, b))
    .slice(0, 3);

  const options = [target, ...distractors];
  for (let i = options.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [options[i], options[j]] = [options[j], options[i]];
  }

  return { target, options };
}
