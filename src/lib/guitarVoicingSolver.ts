import type { ChordSize, UniversalDropType, UniversalVoicing } from "./voicingEngine";

export interface GuitarVoicingShape {
  stringSetLabel: string;
  frets: Array<{
    stringIdx: number; // 0 = 6th (low E) .. 5 = 1st (high E)
    stringNum: number; // 6 .. 1
    fret: number;
    midi: number;
    degree: string;
  }>;
  minFret: number;
  maxFret: number;
  span: number;
  comfortScore: number;
}

const GUITAR_OPEN = [40, 45, 50, 55, 59, 64]; // E2 A2 D3 G3 B3 E4

export const GUITAR_STRING_SETS: Record<string, number[]> = {
  // Triads (3 strings)
  "3-2-1": [3, 4, 5],
  "4-3-2": [2, 3, 4],
  "5-4-3": [1, 2, 3],
  "6-5-4": [0, 1, 2],
  "6-4-3": [0, 2, 3],
  "5-4-2": [1, 2, 4],
  "4-3-1": [2, 3, 5],
  "6-4-2": [0, 2, 4],
  "5-3-1": [1, 3, 5],
  // Tetrads (4 strings)
  "4-3-2-1": [2, 3, 4, 5],
  "5-4-3-2": [1, 2, 3, 4],
  "6-5-4-3": [0, 1, 2, 3],
  "6-4-3-2": [0, 2, 3, 4],
  "5-3-2-1": [1, 3, 4, 5],
  "6-5-3-2": [0, 1, 3, 4]
};

export function recommendedGuitarSets(size: ChordSize, dropType: UniversalDropType): string[] {
  if (size === 3) {
    if (dropType === "closed") return ["3-2-1", "4-3-2", "5-4-3", "6-5-4"];
    if (dropType === "spread" || dropType === "drop2") return ["6-4-3", "5-4-2", "4-3-1", "6-4-2", "5-3-1"];
    return ["6-4-2", "5-3-1", "6-4-3", "5-4-2"];
  }
  if (dropType === "drop2" || dropType === "closed") return ["4-3-2-1", "5-4-3-2", "6-5-4-3"];
  if (dropType === "drop3") return ["6-4-3-2", "5-3-2-1"];
  if (dropType === "drop24") return ["6-4-3-2", "5-3-2-1", "6-5-3-2"];
  return ["6-5-3-2", "6-4-3-2", "5-3-2-1"];
}

export function solveGuitarShapesForVoicing(
  voicing: UniversalVoicing,
  size: ChordSize,
  customSets?: string[]
): GuitarVoicingShape[] {
  const sets = customSets ?? recommendedGuitarSets(size, voicing.dropType);
  const shapes: GuitarVoicingShape[] = [];

  for (const label of sets) {
    const idxs = GUITAR_STRING_SETS[label];
    if (!idxs || idxs.length !== voicing.midis.length) continue;

    for (const octShift of [-24, -12, 0]) {
      const target = voicing.midis.map((m) => m + octShift);
      const frets = idxs.map((sIdx, k) => ({
        stringIdx: sIdx,
        stringNum: 6 - sIdx,
        fret: target[k] - GUITAR_OPEN[sIdx],
        midi: target[k],
        degree: voicing.degreeOrder[k]
      }));

      if (!frets.every((f) => f.fret >= 0 && f.fret <= 17)) continue;

      const pressed = frets.map((f) => f.fret).filter((x) => x > 0);
      const minFret = pressed.length > 0 ? Math.min(...pressed) : 0;
      const maxFret = pressed.length > 0 ? Math.max(...pressed) : 0;
      const span = pressed.length > 0 ? maxFret - minFret : 0;
      const maxAllowed = minFret >= 9 ? 5 : 4;
      if (span > maxAllowed) continue;

      const comfortScore = span * 10 + (minFret > 12 ? (minFret - 12) * 2 : 0);
      shapes.push({ stringSetLabel: label, frets, minFret, maxFret, span, comfortScore });
    }
  }

  return shapes.sort((a, b) => a.comfortScore - b.comfortScore || a.minFret - b.minFret).slice(0, 4);
}
