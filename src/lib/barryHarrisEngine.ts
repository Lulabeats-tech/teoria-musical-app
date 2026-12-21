import { NOTE_NAMES } from "./audio";

export type BarryHarrisScaleType = "major6" | "minor6" | "dom7" | "dom7b5";
export type BarryHarrisVoicingLayout = "closed" | "drop2";

export interface BarryHarrisStep {
  degreeIndex: number; // 0..8
  midiRoot: number;
  role: "chord_6" | "passing_dim7";
  chordLabel: string;
  closedMidis: number[];
  drop2Midis: number[];
  activeMidis: number[];
  activeNoteNames: string[];
}

export interface BorrowedDominantItem {
  symbol: string;
  dimSourceNote: string;
  loweredNote: string;
  midis: number[];
}

export interface BarryHarrisResult {
  rootPc: number;
  rootName: string;
  scaleType: BarryHarrisScaleType;
  scaleName: string;
  scaleMidis: number[];
  scaleNoteNames: string[];
  steps: BarryHarrisStep[];
  borrowedDominants: BorrowedDominantItem[];
}

const SCALE_INTERVALS: Record<
  BarryHarrisScaleType,
  { name: string; primarySuffix: string; intervals: number[] }
> = {
  major6: {
    name: "Mayor 6ª Disminuida (Maj6 + °7)",
    primarySuffix: "6",
    intervals: [0, 2, 4, 5, 7, 8, 9, 11],
  },
  minor6: {
    name: "Menor 6ª Disminuida (m6 + °7)",
    primarySuffix: "m6",
    intervals: [0, 2, 3, 5, 7, 8, 9, 11],
  },
  dom7: {
    name: "Dominante 7ª Disminuida (7 + °7)",
    primarySuffix: "7",
    intervals: [0, 2, 4, 5, 7, 8, 10, 11],
  },
  dom7b5: {
    name: "Dominante 7♭5 Disminuida (7♭5 + °7)",
    primarySuffix: "7b5",
    intervals: [0, 2, 4, 5, 6, 8, 10, 11],
  },
};

function fmt(midi: number): string {
  const pc = ((midi % 12) + 12) % 12;
  const oct = Math.floor(midi / 12) - 1;
  return `${NOTE_NAMES[pc]}${oct}`;
}

export function generateBarryHarrisScaleAndVoicings(
  rootPc: number,
  scaleType: BarryHarrisScaleType,
  layout: BarryHarrisVoicingLayout = "drop2",
  direction: "ascending" | "descending" = "ascending"
): BarryHarrisResult {
  const spec = SCALE_INTERVALS[scaleType];
  const baseMidi = 60 + ((rootPc % 12) + 12) % 12;

  // Build 2 octaves of scale pitches to index every alternating chord cleanly
  const twoOctaveMidis = [
    ...spec.intervals.map((iv) => baseMidi + iv),
    ...spec.intervals.map((iv) => baseMidi + 12 + iv),
    baseMidi + 24,
  ];

  const stepsAsc: BarryHarrisStep[] = [];
  for (let i = 0; i <= 8; i++) {
    // Take every 2nd note of the 8-note scale: 0, 2, 4, 6 from starting degree i
    const closedMidis = [
      twoOctaveMidis[i],
      twoOctaveMidis[i + 2],
      twoOctaveMidis[i + 4],
      twoOctaveMidis[i + 6],
    ];
    // Drop 2: take 2nd highest note (index 2) and drop it 12 semitones
    const drop2Midis = [
      closedMidis[2] - 12,
      closedMidis[0],
      closedMidis[1],
      closedMidis[3],
    ].sort((a, b) => a - b);

    const isPrimary = i % 2 === 0;
    const activeMidis = layout === "drop2" ? drop2Midis : closedMidis;
    const rootNotePc = ((twoOctaveMidis[i] % 12) + 12) % 12;

    stepsAsc.push({
      degreeIndex: i,
      midiRoot: twoOctaveMidis[i],
      role: isPrimary ? "chord_6" : "passing_dim7",
      chordLabel: isPrimary
        ? `${NOTE_NAMES[rootPc]}${spec.primarySuffix}`
        : `${NOTE_NAMES[rootNotePc]}°7`,
      closedMidis,
      drop2Midis,
      activeMidis,
      activeNoteNames: activeMidis.map(fmt),
    });
  }

  const steps = direction === "descending" ? [...stepsAsc].reverse() : stepsAsc;

  // Barry Harris "4 Dominants from 1 Diminished" rule:
  // Take the passing dim7 chord (step 1) and lower each of its 4 voices by 1 semitone
  const dimMidis = stepsAsc[1].closedMidis;
  const borrowedDominants: BorrowedDominantItem[] = dimMidis.map((sourceMidi, idx) => {
    const lowered = sourceMidi - 1;
    const domMidis = dimMidis
      .map((m, i) => (i === idx ? lowered : m))
      .sort((a, b) => a - b);
    const domRootPc = ((lowered % 12) + 12) % 12;
    return {
      symbol: `${NOTE_NAMES[domRootPc]}7`,
      dimSourceNote: fmt(sourceMidi),
      loweredNote: fmt(lowered),
      midis: domMidis,
    };
  });

  const scaleMidis = twoOctaveMidis.slice(0, 9);

  return {
    rootPc,
    rootName: NOTE_NAMES[((rootPc % 12) + 12) % 12],
    scaleType,
    scaleName: spec.name,
    scaleMidis,
    scaleNoteNames: scaleMidis.map(fmt),
    steps,
    borrowedDominants,
  };
}
