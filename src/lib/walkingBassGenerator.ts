import {
  parseProgressionText,
  solveProgressionVoiceLeading,
  type ParsedChord
} from "./voiceLeadingEngine";

export interface TrioBarPlan {
  chord: ParsedChord;
  bassLine: number[]; // 4 quarter-note MIDI pitches (E1..G3)
  compingVoicing: number[]; // smooth Viterbi rootless A/B piano voicing
}

function nearestBassMidi(pc: number, refMidi: number): number {
  let best = 36 + pc;
  let bestDist = Infinity;
  for (let oct = 2; oct <= 3; oct++) {
    const candidate = oct * 12 + pc;
    const d = Math.abs(candidate - refMidi);
    if (d < bestDist) {
      bestDist = d;
      best = candidate;
    }
  }
  return Math.max(36, Math.min(55, best)); // E1–G3 warm upright register
}

/**
 * Generates an entire algorithmic Jazz Trio backing track plan:
 * - Upright Walking Bass (root, scale/3rd, guide/5th, chromatic approach to next chord)
 * - Smooth Viterbi Piano Comping (Rootless A/B)
 */
export function buildJazzTrioPlan(progressionInput: string): TrioBarPlan[] {
  const chords = parseProgressionText(progressionInput);
  if (chords.length === 0) return [];

  const solved = solveProgressionVoiceLeading(chords, "piano_rootless", "1-2-3-4", 60);
  let lastBass = 43; // G2 comfortable center

  return chords.map((chord, idx) => {
    const nextChord = chords[(idx + 1) % chords.length];
    const thirdSemi =
      chord.quality === "min" || chord.quality === "hdim" || chord.quality === "dim"
        ? 3
        : chord.quality === "sus"
        ? 5
        : 4;
    const fifthSemi = chord.quality === "hdim" || chord.quality === "dim" ? 6 : 7;

    const b1 = nearestBassMidi(chord.rootPc, lastBass);
    const b2 = nearestBassMidi((chord.rootPc + thirdSemi) % 12, b1);
    const b3 = nearestBassMidi((chord.rootPc + fifthSemi) % 12, b2);

    // Beat 4: half-step chromatic approach toward the next bar's root
    const targetNextRoot = nearestBassMidi(nextChord.rootPc, b3);
    let b4 = targetNextRoot > b3 ? targetNextRoot - 1 : targetNextRoot + 1;
    if (b4 === targetNextRoot) b4 = targetNextRoot - 1;
    b4 = Math.max(36, Math.min(55, b4));

    lastBass = b4;

    return {
      chord,
      bassLine: [b1, b2, b3, b4],
      compingVoicing: solved.steps[idx]?.voicing.midis ?? [60, 64, 67, 71]
    };
  });
}
