import { NOTE_NAMES } from "./audio";

export type UpperTriadType = "maj" | "min" | "aug" | "quartal";
export type LowerStructureType = "maj7" | "m7" | "7" | "m7b5" | "maj" | "min";

export interface PolychordAnalysis {
  symbol: string;
  upperMidis: number[];
  lowerMidis: number[];
  upperNames: string[];
  lowerNames: string[];
  tensions: string[];
  minorSecondCount: number;
  compatibleScales: Array<{ name: string; coveragePct: number; notes: string[]; midis: number[] }>;
  hermetoComment: string;
}

const UPPER_OFFSETS: Record<UpperTriadType, { label: string; intervals: number[] }> = {
  maj: { label: "", intervals: [0, 4, 7] },
  min: { label: "m", intervals: [0, 3, 7] },
  aug: { label: "+", intervals: [0, 4, 8] },
  quartal: { label: "4as", intervals: [0, 5, 10] },
};

const LOWER_OFFSETS: Record<LowerStructureType, { label: string; intervals: number[] }> = {
  maj7: { label: "maj7", intervals: [0, 4, 7, 11] },
  m7: { label: "m7", intervals: [0, 3, 7, 10] },
  "7": { label: "7", intervals: [0, 4, 7, 10] },
  m7b5: { label: "m7b5", intervals: [0, 3, 6, 10] },
  maj: { label: "", intervals: [0, 4, 7] },
  min: { label: "m", intervals: [0, 3, 7] },
};

const TENSION_LABELS: Record<number, string> = {
  0: "1",
  1: "♭9",
  2: "9",
  3: "♯9 / ♭3",
  4: "3",
  5: "11",
  6: "♯11",
  7: "5",
  8: "♭13",
  9: "13",
  10: "♭7",
  11: "maj7",
};

const SYNTHETIC_SCALES: Array<{ name: string; intervals: number[] }> = [
  { name: "Lidia (1 2 3 ♯4 5 6 7)", intervals: [0, 2, 4, 6, 7, 9, 11] },
  { name: "Lidia Dominante (1 2 3 ♯4 5 6 ♭7)", intervals: [0, 2, 4, 6, 7, 9, 10] },
  { name: "Menor Melódica (1 2 ♭3 4 5 6 7)", intervals: [0, 2, 3, 5, 7, 9, 11] },
  { name: "Alterada / Superlocria", intervals: [0, 1, 3, 4, 6, 8, 10] },
  { name: "Disminuida Semitono–Tono", intervals: [0, 1, 3, 4, 6, 7, 9, 10] },
  { name: "Lidia Aumentada (1 2 3 ♯4 ♯5 6 7)", intervals: [0, 2, 4, 6, 8, 9, 11] },
  { name: "Mixolidia ♭9 ♭13 (Frigia Mayorizada)", intervals: [0, 1, 4, 5, 7, 8, 10] },
  { name: "Tonos Enteros (Hexatónica)", intervals: [0, 2, 4, 6, 8, 10] },
];

export const HERMETO_POLYCHORD_PRESETS: Array<{
  title: string;
  upperRoot: number;
  upperType: UpperTriadType;
  lowerRoot: number;
  lowerType: LowerStructureType;
}> = [
  { title: "D / Cmaj7 (Lidio #11)", upperRoot: 2, upperType: "maj", lowerRoot: 0, lowerType: "maj7" },
  { title: "F#m / G7 (Sonoridad 13#11 maj7)", upperRoot: 6, upperType: "min", lowerRoot: 7, lowerType: "7" },
  { title: "Eb / D7 (Fricción b9/#9)", upperRoot: 3, upperType: "maj", lowerRoot: 2, lowerType: "7" },
  { title: "B / Cmaj7 (Universal #9 #5)", upperRoot: 11, upperType: "maj", lowerRoot: 0, lowerType: "maj7" },
  { title: "C#4as / Fmaj7 (Cuartal flotante)", upperRoot: 1, upperType: "quartal", lowerRoot: 5, lowerType: "maj7" },
];

function fmt(midi: number): string {
  const pc = ((midi % 12) + 12) % 12;
  const oct = Math.floor(midi / 12) - 1;
  return `${NOTE_NAMES[pc]}${oct}`;
}

export function analyzeHermetoPolychord(
  upperRoot: number,
  upperType: UpperTriadType,
  lowerRoot: number,
  lowerType: LowerStructureType
): PolychordAnalysis {
  const uSpec = UPPER_OFFSETS[upperType];
  const lSpec = LOWER_OFFSETS[lowerType];

  const lowerMidis = lSpec.intervals.map((iv) => 48 + lowerRoot + iv);
  const upperMidis = uSpec.intervals.map((iv) => 60 + upperRoot + iv);

  const upperPcs = uSpec.intervals.map((iv) => (upperRoot + iv) % 12);
  const lowerPcs = lSpec.intervals.map((iv) => (lowerRoot + iv) % 12);
  const combinedPcs = Array.from(new Set([...lowerPcs, ...upperPcs]));

  // Relative intervals from lowerRoot
  const tensions = upperPcs.map((pc) => {
    const rel = (pc - lowerRoot + 12) % 12;
    return TENSION_LABELS[rel] ?? `${rel}`;
  });

  // Count semitone / minor 2nd clashes across layers
  let minorSecondCount = 0;
  upperPcs.forEach((u) => {
    lowerPcs.forEach((l) => {
      const diff = Math.abs(u - l) % 12;
      if (diff === 1 || diff === 11) minorSecondCount++;
    });
  });

  const compatibleScales = SYNTHETIC_SCALES.map((sc) => {
    const scPcs = sc.intervals.map((iv) => (lowerRoot + iv) % 12);
    const covered = combinedPcs.filter((p) => scPcs.includes(p)).length;
    const coveragePct = Math.round((covered / Math.max(1, combinedPcs.length)) * 100);
    return {
      name: `${NOTE_NAMES[lowerRoot]} ${sc.name}`,
      coveragePct,
      notes: scPcs.map((p) => NOTE_NAMES[p]),
      midis: sc.intervals.map((iv) => 60 + lowerRoot + iv),
    };
  })
    .sort((a, b) => b.coveragePct - a.coveragePct)
    .slice(0, 3);

  const symbol = `${NOTE_NAMES[upperRoot]}${uSpec.label} / ${NOTE_NAMES[lowerRoot]}${lSpec.label}`;
  const hermetoComment =
    minorSecondCount >= 2
      ? "Alta densidad cromática estilo 'Música Universal': dos colores chocando por semitono en registros separados."
      : minorSecondCount === 1
      ? "Tensión brillante con un roce de semitono bien balanceado por separación de octava."
      : "Superposición modal abierta sin disonancia dura; ideal para pasajes de resonancia cuartal o lidia.";

  return {
    symbol,
    upperMidis,
    lowerMidis,
    upperNames: upperMidis.map(fmt),
    lowerNames: lowerMidis.map(fmt),
    tensions,
    minorSecondCount,
    compatibleScales,
    hermetoComment,
  };
}
