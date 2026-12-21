import { NOTE_NAMES } from "./audio";

export type TriadQuality = "maj" | "min";
export type NeoRiemannOp = "P" | "L" | "R";

export interface TonnetzTriad {
  rootPc: number;
  quality: TriadQuality;
  label: string;
  midis: number[];
  noteNames: string[];
}

export interface NeoRiemannStep {
  op: NeoRiemannOp;
  opTitle: string;
  description: string;
  target: TonnetzTriad;
  movedNoteSummary: string;
}

export interface LydianGravityLevel {
  rank: number; // 1 = most ingoing/consonant, 8 = most outgoing/chromatic
  name: string;
  shortName: string;
  gravityLabel: string;
  intervals: number[];
  noteNames: string[];
  chordHint: string;
}

function fmt(midi: number): string {
  const pc = ((midi % 12) + 12) % 12;
  const oct = Math.floor(midi / 12) - 1;
  return `${NOTE_NAMES[pc]}${oct}`;
}

export function buildTonnetzTriad(
  rootPc: number,
  quality: TriadQuality
): TonnetzTriad {
  const pc = ((rootPc % 12) + 12) % 12;
  const rootMidi = 60 + pc;
  const thirdOffset = quality === "maj" ? 4 : 3;
  const midis = [rootMidi, rootMidi + thirdOffset, rootMidi + 7];
  return {
    rootPc: pc,
    quality,
    label: `${NOTE_NAMES[pc]}${quality === "min" ? "m" : ""}`,
    midis,
    noteNames: midis.map(fmt),
  };
}

export function applyNeoRiemannOp(
  triad: TonnetzTriad,
  op: NeoRiemannOp
): NeoRiemannStep {
  let nextRoot = triad.rootPc;
  let nextQual: TriadQuality = triad.quality;
  let opTitle = "";
  let description = "";
  let movedNoteSummary = "";

  if (op === "P") {
    nextRoot = triad.rootPc;
    nextQual = triad.quality === "maj" ? "min" : "maj";
    opTitle = "P (Paralelo)";
    description = "Mantiene 1ª y 5ª; desplaza la 3ª por un semitono.";
    const old3 = NOTE_NAMES[(triad.rootPc + (triad.quality === "maj" ? 4 : 3)) % 12];
    const new3 = NOTE_NAMES[(nextRoot + (nextQual === "maj" ? 4 : 3)) % 12];
    movedNoteSummary = `${old3} → ${new3}`;
  } else if (op === "L") {
    if (triad.quality === "maj") {
      nextRoot = (triad.rootPc + 4) % 12;
      nextQual = "min";
      movedNoteSummary = `${NOTE_NAMES[triad.rootPc]} → ${NOTE_NAMES[(triad.rootPc + 11) % 12]}`;
    } else {
      nextRoot = (triad.rootPc + 8) % 12;
      nextQual = "maj";
      movedNoteSummary = `${NOTE_NAMES[(triad.rootPc + 7) % 12]} → ${NOTE_NAMES[(triad.rootPc + 8) % 12]}`;
    }
    opTitle = "L (Intercambio de Sensible)";
    description = "Conserva la tercera menor/mayor común y mueve la otra voz 1 semitono.";
  } else {
    // R (Relative)
    if (triad.quality === "maj") {
      nextRoot = (triad.rootPc + 9) % 12;
      nextQual = "min";
      movedNoteSummary = `${NOTE_NAMES[(triad.rootPc + 7) % 12]} → ${NOTE_NAMES[(triad.rootPc + 9) % 12]}`;
    } else {
      nextRoot = (triad.rootPc + 3) % 12;
      nextQual = "maj";
      movedNoteSummary = `${NOTE_NAMES[triad.rootPc]} → ${NOTE_NAMES[(triad.rootPc + 10) % 12]}`;
    }
    opTitle = "R (Relativo)";
    description = "Conecta la tríada con su relativo mayor/menor moviendo una voz 1 tono.";
  }

  return {
    op,
    opTitle,
    description,
    target: buildTonnetzTriad(nextRoot, nextQual),
    movedNoteSummary,
  };
}

const LCC_SCALES: Array<{
  rank: number;
  name: string;
  shortName: string;
  gravityLabel: string;
  intervals: number[];
  chordHint: string;
}> = [
  {
    rank: 1,
    name: "Lidia (Escala Madre Primaria)",
    shortName: "Lidia",
    gravityLabel: "Gravedad 1 · Máxima consonancia (Ingoing)",
    intervals: [0, 2, 4, 6, 7, 9, 11],
    chordHint: "Imaj7(#11) / Imaj13",
  },
  {
    rank: 2,
    name: "Lidia Aumentada",
    shortName: "Lidia #5",
    gravityLabel: "Gravedad 2 · Color brillante expandido",
    intervals: [0, 2, 4, 6, 8, 9, 11],
    chordHint: "Imaj7(#5)",
  },
  {
    rank: 3,
    name: "Lidia Disminuida (Melódica sobre Lidia)",
    shortName: "Lidia ♭3",
    gravityLabel: "Gravedad 3 · Tensión menor-lidia",
    intervals: [0, 2, 3, 6, 7, 9, 11],
    chordHint: "Im(maj7)#11",
  },
  {
    rank: 4,
    name: "Lidia Dominante (Lidia ♭7)",
    shortName: "Lidia ♭7",
    gravityLabel: "Gravedad 4 · Equilibrio dominante moderno",
    intervals: [0, 2, 4, 6, 7, 9, 10],
    chordHint: "I7(#11)",
  },
  {
    rank: 5,
    name: "Auxiliar Aumentada (Tonos Enteros)",
    shortName: "Tonos Enteros",
    gravityLabel: "Gravedad 5 · Suspensión simétrica",
    intervals: [0, 2, 4, 6, 8, 10],
    chordHint: "I7(#5#11)",
  },
  {
    rank: 6,
    name: "Auxiliar Disminuida (Semitono–Tono)",
    shortName: "Disminuida ST",
    gravityLabel: "Gravedad 6 · Tensión simétrica activa",
    intervals: [0, 1, 3, 4, 6, 7, 9, 10],
    chordHint: "I13(♭9#9#11)",
  },
  {
    rank: 7,
    name: "Auxiliar Disminuida Blues (Tono–Semitono)",
    shortName: "Dism. TS",
    gravityLabel: "Gravedad 7 · Outgoing cromático dirigido",
    intervals: [0, 2, 3, 5, 6, 8, 9, 11],
    chordHint: "I°7 / V7alt sobre tónica",
  },
  {
    rank: 8,
    name: "Orden Cromático Total (12 Sonidos)",
    shortName: "Cromática LCC",
    gravityLabel: "Gravedad 8 · Máximo nivel Outgoing",
    intervals: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11],
    chordHint: "Politonal / Cromatismo libre",
  },
];

export function buildLydianGravityLadder(lydianTonicPc: number): LydianGravityLevel[] {
  const pc = ((lydianTonicPc % 12) + 12) % 12;
  return LCC_SCALES.map((item) => ({
    ...item,
    noteNames: item.intervals.map((iv) => NOTE_NAMES[(pc + iv) % 12]),
  }));
}
