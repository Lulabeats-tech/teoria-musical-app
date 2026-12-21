import { NOTE_NAMES } from "./audio";

export type DropType = "closed" | "drop2" | "drop3" | "drop24";
export type GuitarStringSet = "4-3-2-1" | "5-4-3-2" | "6-5-4-3" | "6-4-3-2" | "5-3-2-1";

export interface GuitarFretNote {
  stringIdx: number; // 0 = 6th (low E) .. 5 = 1st (high E)
  stringNum: number; // 6 .. 1
  fret: number;
  midi: number;
  noteName: string;
  degree: string;
}

export interface GuitarVoicingShape {
  stringSet: GuitarStringSet;
  frets: GuitarFretNote[];
  minFret: number;
  maxFret: number;
  span: number;
}

export interface DropVoicingInversion {
  inversion: number; // 0..3
  inversionLabel: string;
  dropType: DropType;
  closedMidis: number[];
  midis: number[];
  noteNames: string[];
  degreeOrder: string[];
  guitarShapes: GuitarVoicingShape[];
}

export interface SeventhChordQuality {
  id: string;
  label: string;
  suffix: string;
  intervals: [number, number, number, number];
  degreeLabels: [string, string, string, string];
}

export const SEVENTH_QUALITIES: SeventhChordQuality[] = [
  { id: "maj7", label: "Mayor 7", suffix: "maj7", intervals: [0, 4, 7, 11], degreeLabels: ["1", "3", "5", "7"] },
  { id: "dom7", label: "Dominante 7", suffix: "7", intervals: [0, 4, 7, 10], degreeLabels: ["1", "3", "5", "♭7"] },
  { id: "min7", label: "Menor 7", suffix: "m7", intervals: [0, 3, 7, 10], degreeLabels: ["1", "♭3", "5", "♭7"] },
  { id: "hdim7", label: "Semidisminuido (ø7)", suffix: "m7♭5", intervals: [0, 3, 6, 10], degreeLabels: ["1", "♭3", "♭5", "♭7"] },
  { id: "dim7", label: "Disminuido 7 (°7)", suffix: "°7", intervals: [0, 3, 6, 9], degreeLabels: ["1", "♭3", "♭5", "𝄫7"] },
  { id: "minmaj7", label: "Menor Maj7", suffix: "m(maj7)", intervals: [0, 3, 7, 11], degreeLabels: ["1", "♭3", "5", "7"] }
];

const GUITAR_OPEN_MIDIS = [40, 45, 50, 55, 59, 64]; // E2 A2 D3 G3 B3 E4

const SET_TO_INDICES: Record<GuitarStringSet, number[]> = {
  "4-3-2-1": [2, 3, 4, 5],
  "5-4-3-2": [1, 2, 3, 4],
  "6-5-4-3": [0, 1, 2, 3],
  "6-4-3-2": [0, 2, 3, 4], // ideal for Drop 3
  "5-3-2-1": [1, 3, 4, 5]  // ideal for Drop 3 & Drop 2&4
};

export const RECOMMENDED_SETS_BY_DROP: Record<DropType, GuitarStringSet[]> = {
  closed: ["4-3-2-1", "5-4-3-2", "6-5-4-3"],
  drop2: ["4-3-2-1", "5-4-3-2", "6-5-4-3"],
  drop3: ["6-4-3-2", "5-3-2-1"],
  drop24: ["6-4-3-2", "5-3-2-1", "5-4-3-2"]
};

export function applyDropOperator(closedAsc: number[], dropType: DropType): number[] {
  const out = [...closedAsc].sort((a, b) => a - b); // [v0(low), v1, v2, v3(top)]
  if (out.length !== 4 || dropType === "closed") return out;

  if (dropType === "drop2") {
    out[2] -= 12; // 2nd voice from top
  } else if (dropType === "drop3") {
    out[1] -= 12; // 3rd voice from top
  } else if (dropType === "drop24") {
    out[2] -= 12; // 2nd from top
    out[0] -= 12; // 4th from top (bass)
  }
  return out.sort((a, b) => a - b);
}

export function buildAllDropInversions(
  rootPc: number,
  quality: SeventhChordQuality,
  dropType: DropType,
  stringSets?: GuitarStringSet[]
): DropVoicingInversion[] {
  const baseMidis = quality.intervals.map((iv) => 60 + rootPc + iv);
  const pcToDeg = new Map<number, string>();
  quality.intervals.forEach((iv, i) => {
    pcToDeg.set((rootPc + iv) % 12, quality.degreeLabels[i]);
  });

  const labels = ["Fundamental", "1ª inv. (3ª abajo)", "2ª inv. (5ª abajo)", "3ª inv. (7ª abajo)"];
  const sets = stringSets ?? RECOMMENDED_SETS_BY_DROP[dropType];

  return [0, 1, 2, 3].map((inv) => {
    const closed = baseMidis
      .map((m, i) => (i < inv ? m + 12 : m))
      .sort((a, b) => a - b);
    const dropped = applyDropOperator(closed, dropType);

    const guitarShapes: GuitarVoicingShape[] = [];
    for (const setKey of sets) {
      const idxs = SET_TO_INDICES[setKey];
      for (const octShift of [-24, -12, 0]) {
        const target = dropped.map((m) => m + octShift);
        const frets: GuitarFretNote[] = idxs.map((sIdx, k) => {
          const midi = target[k];
          const pc = ((midi % 12) + 12) % 12;
          return {
            stringIdx: sIdx,
            stringNum: 6 - sIdx,
            fret: midi - GUITAR_OPEN_MIDIS[sIdx],
            midi,
            noteName: `${NOTE_NAMES[pc]}${Math.floor(midi / 12) - 1}`,
            degree: pcToDeg.get(pc) ?? "?"
          };
        });
        if (frets.every((f) => f.fret >= 0 && f.fret <= 15)) {
          const fretted = frets.map((f) => f.fret).filter((x) => x > 0);
          const minFret = fretted.length > 0 ? Math.min(...fretted) : 0;
          const maxFret = fretted.length > 0 ? Math.max(...fretted) : 0;
          const span = fretted.length > 0 ? maxFret - minFret : 0;
          if (span <= 5) {
            guitarShapes.push({ stringSet: setKey, frets, minFret, maxFret, span });
          }
        }
      }
    }

    // Sort most comfortable shapes first
    guitarShapes.sort((a, b) => a.span - b.span || a.minFret - b.minFret);

    return {
      inversion: inv,
      inversionLabel: labels[inv],
      dropType,
      closedMidis: closed,
      midis: dropped,
      noteNames: dropped.map((m) => `${NOTE_NAMES[((m % 12) + 12) % 12]}${Math.floor(m / 12) - 1}`),
      degreeOrder: dropped.map((m) => pcToDeg.get(((m % 12) + 12) % 12) ?? "?"),
      guitarShapes: guitarShapes.slice(0, 3)
    };
  });
}
