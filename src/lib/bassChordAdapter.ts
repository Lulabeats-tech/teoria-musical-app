import { NOTE_NAMES } from "./audio";
import type { ChordTemplate } from "./voicingEngine";

export type BassConfigId = "bass4" | "bass5" | "bass6";

export interface BassChordShape {
  id: string;
  label: string;
  frets: Array<{
    stringIdx: number;
    stringNum: number;
    stringName: string;
    fret: number;
    midi: number;
    noteName: string;
    degree: string;
  }>;
  minFret: number;
  maxFret: number;
  span: number;
  clarityStatus: "optima" | "limite";
}

export const BASS_TUNINGS: Record<BassConfigId, { label: string; openMidis: number[]; names: string[] }> = {
  bass4: { label: "Bajo 4 cuerdas (E–A–D–G)", openMidis: [28, 33, 38, 43], names: ["E", "A", "D", "G"] },
  bass5: { label: "Bajo 5 cuerdas (B–E–A–D–G)", openMidis: [23, 28, 33, 38, 43], names: ["B", "E", "A", "D", "G"] },
  bass6: { label: "Bajo 6 cuerdas (B–E–A–D–G–C)", openMidis: [23, 28, 33, 38, 43, 48], names: ["B", "E", "A", "D", "G", "C"] }
};

export function solveBassChordShapes(
  rootPc: number,
  template: ChordTemplate,
  config: BassConfigId,
  minFretFilter = 7
): BassChordShape[] {
  const tuning = BASS_TUNINGS[config];
  const n = tuning.openMidis.length;
  const shapes: BassChordShape[] = [];

  const third = template.intervals[1] ?? 4;
  const fifth = template.intervals[2] ?? 7;
  const seventh = template.size === 4 ? template.intervals[3] : null;
  const thirdDeg = template.degreeLabels[1] ?? "3";
  const fifthDeg = template.degreeLabels[2] ?? "5";
  const seventhDeg = seventh !== null ? template.degreeLabels[3] : null;

  interface BassPattern {
    label: string;
    stringOffsetsFromTop: number[]; // 0 = highest string
    intervals: number[];
    degrees: string[];
  }

  const patterns: BassPattern[] = [
    {
      label: "Double Stop 10ª (R + 3ª)",
      stringOffsetsFromTop: [2, 0],
      intervals: [0, third + 12],
      degrees: ["1", `${thirdDeg} (10ª)`]
    },
    {
      label: "Double Stop 5ª/Tríada parcial (R + 5ª)",
      stringOffsetsFromTop: [2, 1],
      intervals: [0, fifth],
      degrees: ["1", fifthDeg]
    },
    {
      label: "Tríada abierta (R–5–3ª)",
      stringOffsetsFromTop: [2, 1, 0],
      intervals: [0, fifth, third + 12],
      degrees: ["1", fifthDeg, thirdDeg]
    }
  ];

  if (seventh !== null && seventhDeg !== null) {
    patterns.unshift(
      {
        label: "Shell R–7–3",
        stringOffsetsFromTop: [2, 1, 0],
        intervals: [0, seventh, third + 12],
        degrees: ["1", seventhDeg, thirdDeg]
      },
      {
        label: "Shell R–3–7",
        stringOffsetsFromTop: [2, 1, 0],
        intervals: [0, third, seventh],
        degrees: ["1", thirdDeg, seventhDeg]
      },
      {
        label: "Double Stop Guía (3 + 7)",
        stringOffsetsFromTop: [1, 0],
        intervals: [third, seventh],
        degrees: [thirdDeg, seventhDeg]
      }
    );
    if (n >= 5) {
      patterns.push({
        label: "Drop 2 (4 cuerdas agudas)",
        stringOffsetsFromTop: [3, 2, 1, 0],
        intervals: [0, fifth, seventh, third + 12],
        degrees: ["1", fifthDeg, seventhDeg, thirdDeg]
      });
    }
  }

  for (const pat of patterns) {
    const sIdxs = pat.stringOffsetsFromTop.map((off) => n - 1 - off);
    if (sIdxs.some((i) => i < 0 || i >= n)) continue;

    for (let rootFret = minFretFilter; rootFret <= 18; rootFret++) {
      const rootMidi = tuning.openMidis[sIdxs[0]] + rootFret;
      if (((rootMidi % 12) + 12) % 12 !== rootPc) continue;

      const frets = pat.intervals.map((iv, k) => {
        const sIdx = sIdxs[k];
        const midi = rootMidi + iv;
        return {
          stringIdx: sIdx,
          stringNum: n - sIdx,
          stringName: tuning.names[sIdx],
          fret: midi - tuning.openMidis[sIdx],
          midi,
          noteName: `${NOTE_NAMES[((midi % 12) + 12) % 12]}${Math.floor(midi / 12) - 1}`,
          degree: pat.degrees[k]
        };
      });

      if (!frets.every((f) => f.fret >= minFretFilter && f.fret <= 22)) continue;
      const used = frets.map((f) => f.fret);
      const minFret = Math.min(...used);
      const maxFret = Math.max(...used);
      const span = maxFret - minFret;
      if (span > 4) continue;

      shapes.push({
        id: `${pat.label}_${minFret}_${config}`,
        label: pat.label,
        frets,
        minFret,
        maxFret,
        span,
        clarityStatus: frets[0].midi >= 43 ? "optima" : "limite"
      });
    }
  }

  return shapes.sort((a, b) => a.span - b.span || a.minFret - b.minFret).slice(0, 10);
}
