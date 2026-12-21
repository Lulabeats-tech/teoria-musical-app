import { NOTE_NAMES } from "./audio";
import { parseProgressionText } from "./voiceLeadingEngine";

export interface NegativeChordComparison {
  index: number;
  originalSymbol: string;
  originalMidis: number[];
  originalNames: string[];
  negativeSymbol: string;
  negativeMidis: number[];
  negativeNames: string[];
  functionMirror: string;
}

export interface NegativeHarmonyResult {
  keyPc: number;
  keyName: string;
  axisLabel: string;
  axisMidi: number;
  chords: NegativeChordComparison[];
}

interface ChordShapeMatch {
  suffix: string;
  offsets: number[];
  scoreBonus: number;
}

const CHORD_SHAPES: ChordShapeMatch[] = [
  { suffix: "m6", offsets: [0, 3, 7, 9], scoreBonus: 4 },
  { suffix: "m7b5", offsets: [0, 3, 6, 10], scoreBonus: 3 },
  { suffix: "m7", offsets: [0, 3, 7, 10], scoreBonus: 4 },
  { suffix: "maj7", offsets: [0, 4, 7, 11], scoreBonus: 4 },
  { suffix: "6", offsets: [0, 4, 7, 9], scoreBonus: 3 },
  { suffix: "7", offsets: [0, 4, 7, 10], scoreBonus: 3 },
  { suffix: "dim7", offsets: [0, 3, 6, 9], scoreBonus: 2 },
  { suffix: "m", offsets: [0, 3, 7], scoreBonus: 2 },
  { suffix: "", offsets: [0, 4, 7], scoreBonus: 2 },
];

function fmt(midi: number): string {
  const pc = ((midi % 12) + 12) % 12;
  const oct = Math.floor(midi / 12) - 1;
  return `${NOTE_NAMES[pc]}${oct}`;
}

export function reflectPitchClass(pc: number, keyPc: number): number {
  return (2 * keyPc + 7 - pc + 120) % 12;
}

function identifyReflectedChordSymbol(
  pcs: number[],
  preferredRootPc: number
): string {
  const pcSet = new Set(pcs.map((p) => ((p % 12) + 12) % 12));
  let bestSymbol = `${NOTE_NAMES[preferredRootPc]}m6`;
  let bestScore = -1;

  for (let root = 0; root < 12; root++) {
    for (const shape of CHORD_SHAPES) {
      const shapePcs = shape.offsets.map((o) => (root + o) % 12);
      const hits = shapePcs.filter((p) => pcSet.has(p)).length;
      if (hits === shapePcs.length && shapePcs.length <= pcSet.size + 1) {
        const score =
          hits * 10 + shape.scoreBonus + (root === preferredRootPc ? 2 : 0);
        if (score > bestScore) {
          bestScore = score;
          bestSymbol = `${NOTE_NAMES[root]}${shape.suffix}`;
        }
      }
    }
  }
  return bestSymbol;
}

function normalizeMidiRegister(midis: number[], minMidi = 48, maxMidi = 76): number[] {
  const sorted = [...midis].sort((a, b) => a - b);
  while (sorted.length > 0 && sorted[0] < minMidi) {
    for (let i = 0; i < sorted.length; i++) sorted[i] += 12;
  }
  while (sorted.length > 0 && sorted[sorted.length - 1] > maxMidi) {
    for (let i = 0; i < sorted.length; i++) sorted[i] -= 12;
  }
  return sorted;
}

export function solveNegativeHarmony(
  keyPc: number,
  progressionText: string
): NegativeHarmonyResult {
  const normalizedKey = ((keyPc % 12) + 12) % 12;
  const thirdMinorPc = (normalizedKey + 3) % 12;
  const thirdMajorPc = (normalizedKey + 4) % 12;
  const axisLabel = `${NOTE_NAMES[thirdMajorPc]} ↔ ${NOTE_NAMES[thirdMinorPc]}`;
  const axisMidi = 60 + normalizedKey + 3.5;

  const parsedChords = parseProgressionText(
    progressionText.trim() || "Dm7 | G7 | Cmaj7"
  );

  const chords: NegativeChordComparison[] = parsedChords.map((parsed, index) => {
    // Build compact original 4-note voicing around C4..E5
    const baseRootMidi = 48 + parsed.rootPc;
    const pcPool = Array.from(
      new Set([
        parsed.rootPc,
        ...parsed.essentialPcs,
        ...parsed.optionalPcs.filter((p) => p !== parsed.rootPc),
      ])
    ).slice(0, 4);

    const originalMidis: number[] = [baseRootMidi];
    pcPool.forEach((pc) => {
      if (pc === parsed.rootPc) return;
      let m = 60 + pc;
      while (m <= baseRootMidi + 2) m += 12;
      while (m > baseRootMidi + 19) m -= 12;
      originalMidis.push(m);
    });
    originalMidis.sort((a, b) => a - b);

    // Reflect every MIDI note symmetrically around the Tonic-Dominant axis (axisMidi)
    const rawReflected = originalMidis.map((m) => Math.round(2 * axisMidi - m));
    const negativeMidis = normalizeMidiRegister(rawReflected, 48, 76);

    const reflectedPcs = Array.from(
      new Set(negativeMidis.map((m) => ((m % 12) + 12) % 12))
    );
    // Under Levy's generator inversion, the negative chord root sits a P5th below neg(root)
    const negGeneratorTop = reflectPitchClass(parsed.rootPc, normalizedKey);
    const preferredNegRoot = (negGeneratorTop + 5) % 12;
    const negativeSymbol = identifyReflectedChordSymbol(
      reflectedPcs,
      preferredNegRoot
    );

    const degreeInterval = (parsed.rootPc - normalizedKey + 12) % 12;
    const functionMirror =
      degreeInterval === 7
        ? "V7 → iv6 (Cadencia Plagal Menor)"
        : degreeInterval === 2
        ? "ii7 → v7 / ♭VII6"
        : degreeInterval === 0
        ? "I → i / ♭VImaj7"
        : `Eje ${NOTE_NAMES[normalizedKey]}–${NOTE_NAMES[(normalizedKey + 7) % 12]}`;

    return {
      index,
      originalSymbol: parsed.symbol,
      originalMidis,
      originalNames: originalMidis.map(fmt),
      negativeSymbol,
      negativeMidis,
      negativeNames: negativeMidis.map(fmt),
      functionMirror,
    };
  });

  return {
    keyPc: normalizedKey,
    keyName: NOTE_NAMES[normalizedKey],
    axisLabel,
    axisMidi,
    chords,
  };
}
