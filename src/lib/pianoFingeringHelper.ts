export type Finger = 1 | 2 | 3 | 4 | 5;
export type HandSide = "RH" | "LH";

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
  { id: "augmented", name: "Aumentada (3m–ST)", origin: "Simétrica", intervals: [0, 3, 4, 7, 8, 11], description: "Hexáfona simétrica (3 ejes) sobre Maj7♯5." },
  { id: "hirajoshi", name: "Hirajoshi", origin: "Japón", intervals: [0, 2, 3, 7, 8], description: "Pentatónica tradicional japonesa de koto." },
  { id: "insen", name: "Insen", origin: "Japón", intervals: [0, 1, 5, 7, 10], description: "Pentatónica oscura usada sobre acordes sus4(♭9)." },
  { id: "pelog", name: "Pelog (aprox. 12-TET)", origin: "Indonesia", intervals: [0, 1, 3, 7, 8], description: "Aproximación temperada del modo gamelán." },
  { id: "bhairav", name: "Raga Bhairav (Doble Armónica)", origin: "India / Árabe", intervals: [0, 1, 4, 5, 7, 8, 11], description: "Dos tetracordios árabes (♭2, 3, ♭6, 7)." },
  { id: "purvi", name: "Raga Purvi / Lidio ♭2 ♭6", origin: "India", intervals: [0, 1, 4, 6, 7, 8, 11], description: "Mística con cuarta aumentada y sensible." },
  { id: "hungarian_minor", name: "Húngara Menor", origin: "Europa del Este", intervals: [0, 2, 3, 6, 7, 8, 11], description: "Menor armónica con ♯4; gran tensión dramática." },
  { id: "enigmatic", name: "Enigmática (Verdi)", origin: "Italia", intervals: [0, 1, 4, 6, 8, 10, 11], description: "Escala cromática ambigua de Giuseppe Verdi." }
];

const FINGER_X_OFFSET = [0, 1.0, 2.0, 2.9, 3.8];
const BLACK_PCS = new Set([1, 3, 6, 8, 10]);

function transitionBiomechCost(
  m1: number,
  f1: Finger,
  m2: number,
  f2: Finger,
  hand: HandSide
): number {
  const semi = m2 - m1;
  if (semi === 0) return f1 === f2 ? 0 : 1.5;

  const isBlack2 = BLACK_PCS.has(((m2 % 12) + 12) % 12);
  let cost = 0;

  if (isBlack2 && (f2 === 1 || f2 === 5)) cost += 6.5;

  const fingerDir = hand === "RH" ? f2 - f1 : f1 - f2;
  const isThumbPass =
    (f1 >= 3 && f1 <= 4 && f2 === 1 && ((hand === "RH" && semi > 0) || (hand === "LH" && semi < 0))) ||
    (f1 === 1 && f2 >= 3 && f2 <= 4 && ((hand === "RH" && semi < 0) || (hand === "LH" && semi > 0)));

  if (isThumbPass) {
    cost += Math.abs(semi) <= 3 ? 1.8 : 7.0;
  } else if (Math.sign(semi) !== Math.sign(fingerDir) && fingerDir !== 0) {
    cost += 14.0;
  } else {
    const expectedSpan = Math.abs(FINGER_X_OFFSET[f2 - 1] - FINGER_X_OFFSET[f1 - 1]) * 1.8;
    const stretch = Math.abs(Math.abs(semi) - expectedSpan);
    cost += stretch * 0.9;
  }

  return cost;
}

/**
 * Dynamic Programming biomechanical piano fingering solver supporting manual locks (1-5).
 */
export function solveOptimalFingering(
  midis: number[],
  hand: HandSide,
  locks: FingerLock[] = []
): Finger[] {
  const n = midis.length;
  if (n === 0) return [];
  const lockMap = new Map(locks.map((l) => [l.stepIndex, l.finger]));
  const fingers: Finger[] = [1, 2, 3, 4, 5];

  const dp: Array<Record<Finger, { cost: number; prev: Finger }>> = [];
  dp[0] = {} as Record<Finger, { cost: number; prev: Finger }>;

  for (const f of fingers) {
    const locked = lockMap.get(0);
    const lockPen = locked && locked !== f ? 1e6 : 0;
    const blackPen = BLACK_PCS.has(((midis[0] % 12) + 12) % 12) && (f === 1 || f === 5) ? 4.5 : 0;
    dp[0][f] = { cost: lockPen + blackPen, prev: f };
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
          transitionBiomechCost(midis[i - 1], prevF, midis[i], currF, hand) +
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

export function buildScalePassageMidis(rootPc: number, intervals: number[], baseOctave = 4): number[] {
  const rootMidi = (baseOctave + 1) * 12 + rootPc;
  const up = intervals.map((iv) => rootMidi + iv);
  up.push(rootMidi + 12);
  const down = [...up].slice(0, -1).reverse();
  return [...up, ...down];
}
