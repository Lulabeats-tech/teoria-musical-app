// src/lib/pianoFingeringHelper.ts
// Parncutt-inspired Dynamic Programming Piano Fingering Engine (5 systems + Dual Hands)

export type Finger = 1 | 2 | 3 | 4 | 5;
export type HandSide = "RH" | "LH";
export type PianoFingeringSystem =
  | "academic"
  | "jazz_biomech"
  | "natural_groups_3_4"
  | "bebop_sym_8"
  | "two_hands_parallel"
  | "two_hands_contrary";

export interface PianoFingeringSystemMeta {
  id: PianoFingeringSystem;
  label: string;
  shortLabel: string;
  desc: string;
  dualHand: boolean;
}

export const PIANO_FINGERING_SYSTEMS: PianoFingeringSystemMeta[] = [
  {
    id: "academic",
    label: "1. Académica Tradicional",
    shortLabel: "Académica",
    desc: "Paso clásico de pulgar (1-2-3 / 1-2-3-4) en 1 y 2 octavas.",
    dualHand: false,
  },
  {
    id: "jazz_biomech",
    label: "2. Biomecánica / Jazz (Parncutt)",
    shortLabel: "Jazz / Parncutt",
    desc: "Penaliza fuerte el pulgar (1) en teclas negras y prioriza 2, 3 y 4.",
    dualHand: false,
  },
  {
    id: "natural_groups_3_4",
    label: "3. Grupos Naturales (3+4 / 4+3)",
    shortLabel: "3+4 / 4+3",
    desc: "Moldes ergonómicos de la mano en bloques de 3 y 4 dedos.",
    dualHand: false,
  },
  {
    id: "bebop_sym_8",
    label: "4. Simétrica / Bebop (8 notas)",
    shortLabel: "Bebop 8",
    desc: "Agrupación simétrica 1-2-3-4-1-2-3-4 para escalas bebop y octatónicas.",
    dualHand: false,
  },
  {
    id: "two_hands_parallel",
    label: "5A. Dos Manos (Paralelo 8ª)",
    shortLabel: "2 Manos ∥",
    desc: "Ambas manos suben y bajan a la octava: MD arriba, MI abajo.",
    dualHand: true,
  },
  {
    id: "two_hands_contrary",
    label: "5B. Dos Manos (Mov. Contrario)",
    shortLabel: "2 Manos ↔",
    desc: "Parten del centro en espejo simétrico (MD sube, MI baja).",
    dualHand: true,
  },
];

export interface FingerLock {
  stepIndex: number;
  finger: Finger;
}

export interface ExoticScaleDef {
  id: string;
  name: string;
  origin: string;
  intervals: number[];
  description: string;
}

export const WORLD_SCALES: ExoticScaleDef[] = [
  { id: "ionian", name: "Mayor (Jónica)", origin: "Occidental", intervals: [0, 2, 4, 5, 7, 9, 11], description: "Escala mayor diatónica estándar." },
  { id: "harmonic_minor", name: "Menor Armónica", origin: "Occidental", intervals: [0, 2, 3, 5, 7, 8, 11], description: "2ª aumentada entre ♭6 y 7ª mayor." },
  { id: "melodic_minor", name: "Menor Melódica", origin: "Jazz / Clásica", intervals: [0, 2, 3, 5, 7, 9, 11], description: "Base de los modos Lidio ♭7 y Alterado." },
  { id: "whole_tone", name: "Tonos Enteros", origin: "Simétrica", intervals: [0, 2, 4, 6, 8, 10], description: "Hexáfona simétrica (2 ejes). Sonoridad Debussy / V7♯5." },
  { id: "dim_hw", name: "Disminuida (ST–T)", origin: "Simétrica", intervals: [0, 1, 3, 4, 6, 7, 9, 10], description: "Octatónica sobre dominantes 7♭9♯9♯11." },
  { id: "bebop_dom", name: "Bebop Dominante (8 notas)", origin: "Jazz", intervals: [0, 2, 4, 5, 7, 9, 10, 11], description: "Mixolidia + 7ª mayor; alinea tiempos fuertes con 1-2-3-4." },
  { id: "augmented", name: "Aumentada (3m–ST)", origin: "Simétrica", intervals: [0, 3, 4, 7, 8, 11], description: "Hexáfona simétrica (3 ejes) sobre Maj7♯5." },
  { id: "hirajoshi", name: "Hirajoshi", origin: "Japón", intervals: [0, 2, 3, 7, 8], description: "Pentatónica tradicional japonesa de koto." },
  { id: "insen", name: "Insen", origin: "Japón", intervals: [0, 1, 5, 7, 10], description: "Pentatónica oscura usada sobre acordes sus4(♭9)." },
  { id: "pelog", name: "Pelog (aprox. 12-TET)", origin: "Indonesia", intervals: [0, 1, 3, 7, 8], description: "Aproximación temperada del modo gamelán." },
  { id: "bhairav", name: "Raga Bhairav (Doble Armónica)", origin: "India / Árabe", intervals: [0, 1, 4, 5, 7, 8, 11], description: "Dos tetracordios árabes (♭2, 3, ♭6, 7)." },
  { id: "purvi", name: "Raga Purvi / Lidio ♭2 ♭6", origin: "India", intervals: [0, 1, 4, 6, 7, 8, 11], description: "Mística con cuarta aumentada y sensible." },
  { id: "hungarian_minor", name: "Húngara Menor", origin: "Europa del Este", intervals: [0, 2, 3, 6, 7, 8, 11], description: "Menor armónica con ♯4; gran tensión dramática." },
  { id: "enigmatic", name: "Enigmática (Verdi)", origin: "Italia", intervals: [0, 1, 4, 6, 8, 10, 11], description: "Escala cromática ambigua de Giuseppe Verdi." }
];

// Normalized finger horizontal span offsets (Parncutt anatomical spacing)
const FINGER_X_OFFSET = [0, 1.0, 2.0, 2.9, 3.8];
const BLACK_PCS = new Set([1, 3, 6, 8, 10]);

function isBlackKey(midi: number): boolean {
  return BLACK_PCS.has(((midi % 12) + 12) % 12);
}

function transitionBiomechCost(
  m1: number,
  f1: Finger,
  m2: number,
  f2: Finger,
  hand: HandSide,
  system: PianoFingeringSystem
): number {
  const semi = m2 - m1;
  if (semi === 0) return f1 === f2 ? 0 : 1.5;

  const isBlack1 = isBlackKey(m1);
  const isBlack2 = isBlackKey(m2);
  let cost = 0;

  // Parncutt/Jazz black-key thumb & pinky penalties
  const thumbBlackPenalty = system === "jazz_biomech" ? 18.0 : system === "academic" ? 7.5 : 10.5;
  const pinkyBlackPenalty = system === "jazz_biomech" ? 11.0 : 6.0;

  if (isBlack2 && f2 === 1) cost += thumbBlackPenalty;
  if (isBlack2 && f2 === 5) cost += pinkyBlackPenalty;
  if (system === "jazz_biomech" && isBlack2 && (f2 === 2 || f2 === 3 || f2 === 4)) {
    cost -= 0.4; // Encourage middle long fingers on black keys
  }

  // Discourage awkward thumb-to-black or black-to-thumb crossings
  if (isBlack1 && f1 === 1 && !isBlack2 && f2 >= 2 && f2 <= 4) {
    cost += system === "jazz_biomech" ? 6.0 : 2.5;
  }

  // Discourage 4-5 weak stretches in fast passages
  if ((f1 === 4 && f2 === 5) || (f1 === 5 && f2 === 4)) {
    if (Math.abs(semi) >= 3) cost += 5.5;
  }

  const fingerDir = hand === "RH" ? f2 - f1 : f1 - f2;
  const isThumbPass =
    (f1 >= 3 && f1 <= 4 && f2 === 1 && ((hand === "RH" && semi > 0) || (hand === "LH" && semi < 0))) ||
    (f1 === 1 && f2 >= 3 && f2 <= 4 && ((hand === "RH" && semi < 0) || (hand === "LH" && semi > 0)));

  if (isThumbPass) {
    cost += Math.abs(semi) <= 3 ? 1.6 : 7.5;
    // Strong thumb pass under 3rd/4th when landing on a white key right after a black key
    if (isBlack1 && !isBlack2 && f2 === 1) cost -= 1.2;
  } else if (Math.sign(semi) !== Math.sign(fingerDir) && fingerDir !== 0) {
    cost += 14.0;
  } else {
    const expectedSpan = Math.abs(FINGER_X_OFFSET[f2 - 1] - FINGER_X_OFFSET[f1 - 1]) * 1.85;
    const stretch = Math.abs(Math.abs(semi) - expectedSpan);
    cost += stretch * 0.9;
  }

  return cost;
}

/**
 * Generates deterministic natural 3+4 / 4+3 grouping fingerings respecting manual locks.
 */
function solveNaturalGroups34(midis: number[], hand: HandSide, locks: FingerLock[]): Finger[] {
  const n = midis.length;
  const lockMap = new Map(locks.map((l) => [l.stepIndex, l.finger]));
  // Classic 3+4 mold for RH ascending, mirrored for LH
  const rhUp: Finger[] = [1, 2, 3, 1, 2, 3, 4];
  const lhUp: Finger[] = [5, 4, 3, 2, 1, 3, 2];

  const out: Finger[] = new Array(n);
  for (let i = 0; i < n; i++) {
    const locked = lockMap.get(i);
    if (locked) {
      out[i] = locked;
      continue;
    }
    const isPeak = i > 0 && i < n - 1 && midis[i] > midis[i - 1] && midis[i] > midis[i + 1];
    const isAscending = i === 0 || midis[i] >= midis[i - 1];
    if (hand === "RH") {
      if (isPeak) {
        out[i] = isBlackKey(midis[i]) ? 4 : 5;
      } else if (isAscending) {
        out[i] = rhUp[i % 7];
      } else {
        const revIdx = (n - 1 - i) % 7;
        out[i] = rhUp[revIdx];
      }
    } else {
      if (i === 0) out[i] = isBlackKey(midis[0]) ? 3 : 5;
      else if (isPeak) out[i] = 1;
      else if (isAscending) out[i] = lhUp[i % 7];
      else {
        const revIdx = (n - 1 - i) % 7;
        out[i] = lhUp[revIdx];
      }
    }
  }
  return out;
}

/**
 * Generates symmetrical 8-note Bebop grouping (1-2-3-4-1-2-3-4) respecting manual locks.
 */
function solveBebopSym8(midis: number[], hand: HandSide, locks: FingerLock[]): Finger[] {
  const n = midis.length;
  const lockMap = new Map(locks.map((l) => [l.stepIndex, l.finger]));
  const rhPattern: Finger[] = [1, 2, 3, 4];
  const lhPattern: Finger[] = [4, 3, 2, 1];
  const out: Finger[] = new Array(n);

  for (let i = 0; i < n; i++) {
    const locked = lockMap.get(i);
    if (locked) {
      out[i] = locked;
      continue;
    }
    const isAscending = i === 0 || midis[i] >= midis[i - 1];
    const pos = i % 4;
    if (hand === "RH") {
      out[i] = isAscending ? rhPattern[pos] : rhPattern[3 - pos];
    } else {
      out[i] = isAscending ? lhPattern[pos] : lhPattern[3 - pos];
    }
  }
  return out;
}

/**
 * Dynamic Programming biomechanical piano fingering solver supporting 5 systems and manual locks (1-5).
 */
export function solveOptimalFingering(
  midis: number[],
  hand: HandSide,
  locks: FingerLock[] = [],
  system: PianoFingeringSystem = "academic"
): Finger[] {
  const n = midis.length;
  if (n === 0) return [];

  if (system === "natural_groups_3_4") {
    return solveNaturalGroups34(midis, hand, locks);
  }
  if (system === "bebop_sym_8") {
    return solveBebopSym8(midis, hand, locks);
  }

  const lockMap = new Map(locks.map((l) => [l.stepIndex, l.finger]));
  const fingers: Finger[] = [1, 2, 3, 4, 5];

  const dp: Array<Record<Finger, { cost: number; prev: Finger }>> = [];
  dp[0] = {} as Record<Finger, { cost: number; prev: Finger }>;

  const startBlackPen = system === "jazz_biomech" ? 18.0 : 6.0;
  for (const f of fingers) {
    const locked = lockMap.get(0);
    const lockPen = locked && locked !== f ? 1e6 : 0;
    const blackPen = isBlackKey(midis[0]) && (f === 1 || f === 5) ? startBlackPen : 0;
    const prefStart =
      system === "academic" && !isBlackKey(midis[0])
        ? hand === "RH"
          ? f === 1
            ? -1.2
            : 0
          : f === 5
          ? -1.2
          : 0
        : 0;
    dp[0][f] = { cost: lockPen + blackPen + prefStart, prev: f };
  }

  for (let i = 1; i < n; i++) {
    dp[i] = {} as Record<Finger, { cost: number; prev: Finger }>;
    const locked = lockMap.get(i);
    for (const currF of fingers) {
      const lockPen = locked && locked !== currF ? 1e6 : 0;
      let bestCost = Infinity;
      let bestPrev: Finger = 1;
      for (const prevF of fingers) {
        const c =
          dp[i - 1][prevF].cost +
          transitionBiomechCost(midis[i - 1], prevF, midis[i], currF, hand, system) +
          lockPen;
        if (c < bestCost) {
          bestCost = c;
          bestPrev = prevF;
        }
      }
      dp[i][currF] = { cost: bestCost, prev: bestPrev };
    }
  }

  const out: Finger[] = new Array(n);
  let cur: Finger = fingers.reduce((best, f) =>
    dp[n - 1][f].cost < dp[n - 1][best].cost ? f : best
  );
  for (let i = n - 1; i >= 0; i--) {
    out[i] = cur;
    cur = dp[i][cur].prev;
  }
  return out;
}

/**
 * Builds complete ascending + descending scale passage with ZERO duplicate pivot notes.
 * For 7-note diatonic scales:
 *   - octaves = 1 => 8 up + 7 down = 15 notes (resolves on tonic)
 *   - octaves = 2 => 15 up + 14 down = 29 notes (e.g. C4 -> C6 -> C4)
 */
export function buildScalePassageMidis(
  rootPc: number,
  intervals: number[],
  baseOctave = 4,
  octaves: 1 | 2 = 1
): number[] {
  const safeRoot = ((Math.round(rootPc) % 12) + 12) % 12;
  const uniqueIv = Array.from(new Set(intervals.map((iv) => ((iv % 12) + 12) % 12))).sort(
    (a, b) => a - b
  );
  const rootMidi = (baseOctave + 1) * 12 + safeRoot;

  const up: number[] = [];
  for (let oct = 0; oct < octaves; oct++) {
    for (const iv of uniqueIv) {
      up.push(rootMidi + oct * 12 + iv);
    }
  }
  // Top tonic pivot (once only)
  up.push(rootMidi + octaves * 12);

  // Descending return excluding peak pivot
  const down = [...up].slice(0, -1).reverse();
  return [...up, ...down];
}

export interface TwoHandsPassage {
  rhMidis: number[];
  lhMidis: number[];
  rhFingers: Finger[];
  lhFingers: Finger[];
}

/**
 * Builds synchronized Two-Hands passage (Parallel octave OR Contrary motion mirror).
 */
export function solveTwoHandsFingering(
  rootPc: number,
  intervals: number[],
  octaves: 1 | 2 = 1,
  mode: "parallel" | "contrary" = "parallel",
  system: PianoFingeringSystem = "jazz_biomech"
): TwoHandsPassage {
  const rhMidis = buildScalePassageMidis(rootPc, intervals, 4, octaves);
  let lhMidis: number[];

  if (mode === "parallel") {
    lhMidis = rhMidis.map((m) => m - 12);
  } else {
    // Contrary motion: RH ascends from root C4 while LH descends mirror intervals from C4 (or C3)
    const safeRoot = ((Math.round(rootPc) % 12) + 12) % 12;
    const startRh = 60 + safeRoot;
    const startLh = startRh; // Mirror outward from unison tonic pivot
    lhMidis = rhMidis.map((m) => startLh - (m - startRh));
  }

  const solverSystem: PianoFingeringSystem =
    system === "two_hands_parallel" || system === "two_hands_contrary"
      ? "jazz_biomech"
      : system;

  const rhFingers = solveOptimalFingering(rhMidis, "RH", [], solverSystem);
  const lhFingers = solveOptimalFingering(lhMidis, "LH", [], solverSystem);

  return { rhMidis, lhMidis, rhFingers, lhFingers };
}
