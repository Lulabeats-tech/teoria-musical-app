import { NOTE_NAMES } from "./audio";

export interface LILWarning {
  lowerMidi: number;
  upperMidi: number;
  lowerNote: string;
  upperNote: string;
  intervalSemitones: number;
  intervalName: string;
  message: string;
}

export interface PianoSplitResult {
  leftHand: number[];
  rightHand: number[];
  lhSpan: number;
  rhSpan: number;
  warnings: LILWarning[];
  suggestedOctaveShift: 0 | 12;
}

// Low Interval Limits (Berklee / arranging acoustic clarity minimums)
const LOW_INTERVAL_LIMITS: Record<number, { minMidi: number; name: string }> = {
  1: { minMidi: 60, name: "2ª menor" },  // C4
  2: { minMidi: 57, name: "2ª mayor" },  // A3
  3: { minMidi: 52, name: "3ª menor" },  // E3
  4: { minMidi: 51, name: "3ª mayor" },  // Eb3
  5: { minMidi: 48, name: "4ª justa" },  // C3
  6: { minMidi: 48, name: "tritono" },   // C3
  7: { minMidi: 43, name: "5ª justa" },  // G2
  8: { minMidi: 46, name: "6ª menor" },  // Bb2
  9: { minMidi: 45, name: "6ª mayor" },  // A2
  10: { minMidi: 43, name: "7ª menor" }, // G2
  11: { minMidi: 47, name: "7ª mayor" }  // B2
};

function fmtMidi(m: number): string {
  return `${NOTE_NAMES[((m % 12) + 12) % 12]}${Math.floor(m / 12) - 1}`;
}

export function splitVoicingForPiano(midisAsc: number[], octaveShift = 0): PianoSplitResult {
  const sorted = [...midisAsc].map((m) => m + octaveShift).sort((a, b) => a - b);
  const n = sorted.length;

  let bestK = Math.max(1, Math.floor(n / 2));
  let bestCost = Infinity;

  for (let k = 1; k < n; k++) {
    const lh = sorted.slice(0, k);
    const rh = sorted.slice(k);
    const lhSpan = lh[lh.length - 1] - lh[0];
    const rhSpan = rh[rh.length - 1] - rh[0];
    const balancePenalty = Math.abs(lh.length - rh.length) * 1.4;
    const cost = Math.max(lhSpan, rhSpan) * 2 + balancePenalty;
    if (cost < bestCost) {
      bestCost = cost;
      bestK = k;
    }
  }

  const leftHand = sorted.slice(0, bestK);
  const rightHand = sorted.slice(bestK);

  const warnings: LILWarning[] = [];
  for (let i = 0; i < sorted.length - 1; i++) {
    const iv = sorted[i + 1] - sorted[i];
    const rule = LOW_INTERVAL_LIMITS[iv];
    if (rule && sorted[i] < rule.minMidi) {
      warnings.push({
        lowerMidi: sorted[i],
        upperMidi: sorted[i + 1],
        lowerNote: fmtMidi(sorted[i]),
        upperNote: fmtMidi(sorted[i + 1]),
        intervalSemitones: iv,
        intervalName: rule.name,
        message: `${rule.name} (${fmtMidi(sorted[i])}–${fmtMidi(sorted[i + 1])}) por debajo de ${fmtMidi(rule.minMidi)}: puede sonar turbio en graves.`
      });
    }
  }

  return {
    leftHand,
    rightHand,
    lhSpan: leftHand.length > 1 ? leftHand[leftHand.length - 1] - leftHand[0] : 0,
    rhSpan: rightHand.length > 1 ? rightHand[rightHand.length - 1] - rightHand[0] : 0,
    warnings,
    suggestedOctaveShift: warnings.length > 0 ? 12 : 0
  };
}
