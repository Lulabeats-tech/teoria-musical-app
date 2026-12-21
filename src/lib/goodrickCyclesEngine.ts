import { NOTE_NAMES } from "./audio";

export type GoodrickScaleId =
  | "major"
  | "melodic_minor"
  | "harmonic_minor"
  | "harmonic_major";

export type GoodrickStructureId =
  | "triad_closed"
  | "triad_spread"
  | "tetrad_drop2"
  | "tetrad_drop3";

export type GoodrickCycleNumber = 2 | 3 | 4 | 5 | 6 | 7;

export type GoodrickGuitarSet =
  | "piano"
  | "set_123"
  | "set_234"
  | "set_345"
  | "set_1234"
  | "set_2345"
  | "set_3456"
  | "set_1235"
  | "set_2346";

export interface GoodrickStep {
  stepIndex: number;
  degree: number; // 0..6
  chordSymbol: string;
  midis: number[]; // sorted low -> high
  noteNames: string[];
  commonTonesCount: number;
  voiceDeltas: number[]; // semitones moved from previous step
  frets: Array<{ stringNum: number; fret: number } | null>;
}

export interface GoodrickCycleResult {
  rootPc: number;
  scaleId: GoodrickScaleId;
  scaleName: string;
  structureId: GoodrickStructureId;
  structureName: string;
  cycleNumber: GoodrickCycleNumber;
  cycleDescription: string;
  steps: GoodrickStep[];
}

const SCALE_INTERVALS: Record<
  GoodrickScaleId,
  { name: string; intervals: number[] }
> = {
  major: { name: "Mayor (Jónica)", intervals: [0, 2, 4, 5, 7, 9, 11] },
  melodic_minor: { name: "Menor Melódica", intervals: [0, 2, 3, 5, 7, 9, 11] },
  harmonic_minor: { name: "Menor Armónica", intervals: [0, 2, 3, 5, 7, 8, 11] },
  harmonic_major: { name: "Mayor Armónica", intervals: [0, 2, 4, 5, 7, 8, 11] },
};

const STRUCTURE_NAMES: Record<GoodrickStructureId, string> = {
  triad_closed: "Tríada Cerrada",
  triad_spread: "Tríada Abierta (Spread)",
  tetrad_drop2: "Tétrada Drop 2",
  tetrad_drop3: "Tétrada Drop 3",
};

const CYCLE_DESCRIPTIONS: Record<GoodrickCycleNumber, string> = {
  2: "Cycle 2 · Movimiento por 2ªs ascendentes (grados conjuntos)",
  3: "Cycle 3 · Movimiento por 3ªs ascendentes (I → iii → V → vii…)",
  4: "Cycle 4 · Movimiento por 4ªs ascendentes (ciclo armónico clásico)",
  5: "Cycle 5 · Movimiento por 5ªs ascendentes / 4ªs descendentes",
  6: "Cycle 6 · Movimiento por 6ªs ascendentes / 3ªs descendentes",
  7: "Cycle 7 · Movimiento por 7ªs ascendentes / 2ªs descendentes",
};

const GUITAR_OPEN_MIDIS = [40, 45, 50, 55, 59, 64]; // E2 A2 D3 G3 B3 E4 (idx 0 = 6th string)

const SET_TO_STRING_INDICES: Record<Exclude<GoodrickGuitarSet, "piano">, number[]> = {
  set_123: [3, 4, 5],
  set_234: [2, 3, 4],
  set_345: [1, 2, 3],
  set_1234: [2, 3, 4, 5],
  set_2345: [1, 2, 3, 4],
  set_3456: [0, 1, 2, 3],
  set_1235: [1, 3, 4, 5], // Drop 3 set 5-3-2-1
  set_2346: [0, 2, 3, 4], // Drop 3 set 6-4-3-2
};

function fmt(midi: number): string {
  const pc = ((midi % 12) + 12) % 12;
  const oct = Math.floor(midi / 12) - 1;
  return `${NOTE_NAMES[pc]}${oct}`;
}

function identifyDiatonicChordSymbol(
  scalePcs: number[],
  degree: number,
  isTetrad: boolean
): string {
  const r = scalePcs[degree % 7];
  const t3 = scalePcs[(degree + 2) % 7];
  const t5 = scalePcs[(degree + 4) % 7];
  const t7 = scalePcs[(degree + 6) % 7];

  const i3 = (t3 - r + 12) % 12;
  const i5 = (t5 - r + 12) % 12;
  const i7 = (t7 - r + 12) % 12;

  if (!isTetrad) {
    if (i3 === 4 && i5 === 7) return NOTE_NAMES[r];
    if (i3 === 3 && i5 === 7) return `${NOTE_NAMES[r]}m`;
    if (i3 === 3 && i5 === 6) return `${NOTE_NAMES[r]}dim`;
    if (i3 === 4 && i5 === 8) return `${NOTE_NAMES[r]}+`;
    return `${NOTE_NAMES[r]}`;
  }

  if (i3 === 4 && i5 === 7 && i7 === 11) return `${NOTE_NAMES[r]}maj7`;
  if (i3 === 4 && i5 === 8 && i7 === 11) return `${NOTE_NAMES[r]}maj7#5`;
  if (i3 === 4 && i5 === 7 && i7 === 10) return `${NOTE_NAMES[r]}7`;
  if (i3 === 3 && i5 === 7 && i7 === 10) return `${NOTE_NAMES[r]}m7`;
  if (i3 === 3 && i5 === 7 && i7 === 11) return `${NOTE_NAMES[r]}m(maj7)`;
  if (i3 === 3 && i5 === 6 && i7 === 10) return `${NOTE_NAMES[r]}m7b5`;
  if (i3 === 3 && i5 === 6 && i7 === 9) return `${NOTE_NAMES[r]}°7`;
  return `${NOTE_NAMES[r]}7`;
}

function getInitialVoicing(
  scalePcs: number[],
  degree: number,
  structure: GoodrickStructureId,
  baseOctaveMidi: number
): number[] {
  const getDegreeMidi = (degOffset: number, minMidi: number): number => {
    const pc = scalePcs[(degree + degOffset) % 7];
    let m = baseOctaveMidi + pc;
    while (m < minMidi) m += 12;
    return m;
  };

  const vRoot = getDegreeMidi(0, baseOctaveMidi);
  const v3 = getDegreeMidi(2, vRoot + 1);
  const v5 = getDegreeMidi(4, v3 + 1);
  const v7 = getDegreeMidi(6, v5 + 1);

  if (structure === "triad_closed") return [vRoot, v3, v5];
  if (structure === "triad_spread") {
    return [vRoot, v5, v3 + 12].sort((a, b) => a - b);
  }
  if (structure === "tetrad_drop2") {
    return [v5 - 12, vRoot, v3, v7].sort((a, b) => a - b);
  }
  // tetrad_drop3
  return [v3 - 12, vRoot, v5, v7].sort((a, b) => a - b);
}

function solveNextVoicingStrict(
  prevMidis: number[],
  targetPcs: number[],
  structure: GoodrickStructureId,
  minRange: number,
  maxRange: number
): number[] {
  const voiceCount = prevMidis.length;
  const maxSpan =
    structure === "triad_closed"
      ? 14
      : structure === "triad_spread"
      ? 22
      : structure === "tetrad_drop2"
      ? 21
      : 24;

  // Generate candidate MIDI values for each voice slot near its previous pitch
  const candidatesPerVoice: number[][] = prevMidis.map((prevM) => {
    const list: number[] = [];
    for (let m = prevM - 7; m <= prevM + 7; m++) {
      if (m < minRange || m > maxRange) continue;
      const pc = ((m % 12) + 12) % 12;
      if (targetPcs.includes(pc)) list.push(m);
    }
    return list;
  });

  let bestVoicing: number[] | null = null;
  let bestScore = Infinity;

  const current = new Array<number>(voiceCount);
  const usedPcs = new Set<number>();

  const search = (idx: number, movementSum: number) => {
    if (movementSum >= bestScore) return;
    if (idx === voiceCount) {
      if (usedPcs.size !== targetPcs.length) return;
      const span = current[voiceCount - 1] - current[0];
      if (span > maxSpan) return;
      // Encourage keeping common tones stationary (delta === 0 bonus)
      let stationaryBonus = 0;
      for (let i = 0; i < voiceCount; i++) {
        if (current[i] === prevMidis[i]) stationaryBonus += 0.25;
      }
      const totalCost = movementSum - stationaryBonus;
      if (totalCost < bestScore) {
        bestScore = totalCost;
        bestVoicing = [...current];
      }
      return;
    }

    const cands = candidatesPerVoice[idx];
    for (let i = 0; i < cands.length; i++) {
      const m = cands[i];
      if (idx > 0 && m <= current[idx - 1]) continue; // strict ascending voice order
      const pc = ((m % 12) + 12) % 12;
      if (usedPcs.has(pc)) continue;
      usedPcs.add(pc);
      current[idx] = m;
      search(idx + 1, movementSum + Math.abs(m - prevMidis[idx]));
      usedPcs.delete(pc);
    }
  };

  search(0, 0);

  if (bestVoicing) return bestVoicing;
  return prevMidis;
}

function mapMidisToFrets(
  midis: number[],
  guitarSet: GoodrickGuitarSet
): Array<{ stringNum: number; fret: number } | null> {
  if (guitarSet === "piano") return midis.map(() => null);
  const strIndices = SET_TO_STRING_INDICES[guitarSet];
  return midis.map((midi, idx) => {
    const strIdx = strIndices[idx];
    if (strIdx === undefined) return null;
    const openMidi = GUITAR_OPEN_MIDIS[strIdx];
    const fret = midi - openMidi;
    if (fret < 0 || fret > 19) return null;
    return { stringNum: 6 - strIdx, fret };
  });
}

export function generateGoodrickCycle(
  rootPc: number,
  scaleId: GoodrickScaleId,
  structureId: GoodrickStructureId,
  cycleNumber: GoodrickCycleNumber,
  guitarSet: GoodrickGuitarSet = "piano"
): GoodrickCycleResult {
  const scaleSpec = SCALE_INTERVALS[scaleId];
  const scalePcs = scaleSpec.intervals.map((iv) => (rootPc + iv) % 12);
  const isTetrad =
    structureId === "tetrad_drop2" || structureId === "tetrad_drop3";

  const baseOctaveMidi = guitarSet === "piano" ? 48 : 48;
  const minRange = guitarSet === "piano" ? 43 : 40;
  const maxRange = guitarSet === "piano" ? 84 : 79;

  const cycleInterval = cycleNumber - 1;
  const steps: GoodrickStep[] = [];

  let currentDegree = 0;
  let prevMidis = getInitialVoicing(scalePcs, 0, structureId, baseOctaveMidi);

  // If guitar set chosen, nudge initial voicing up/down an octave to sit nicely on frets 2..12
  if (guitarSet !== "piano") {
    const strIndices = SET_TO_STRING_INDICES[guitarSet];
    const targetLowOpen = GUITAR_OPEN_MIDIS[strIndices[0]] + 3;
    while (prevMidis[0] < targetLowOpen) {
      prevMidis = prevMidis.map((m) => m + 12);
    }
    while (prevMidis[0] > targetLowOpen + 11) {
      prevMidis = prevMidis.map((m) => m - 12);
    }
  }

  // Generate 7 chords + return chord (8 total to show full closure)
  for (let i = 0; i <= 7; i++) {
    if (i > 0) {
      currentDegree = (currentDegree + cycleInterval) % 7;
      const targetPcs = isTetrad
        ? [
            scalePcs[currentDegree % 7],
            scalePcs[(currentDegree + 2) % 7],
            scalePcs[(currentDegree + 4) % 7],
            scalePcs[(currentDegree + 6) % 7],
          ]
        : [
            scalePcs[currentDegree % 7],
            scalePcs[(currentDegree + 2) % 7],
            scalePcs[(currentDegree + 4) % 7],
          ];

      const nextMidis = solveNextVoicingStrict(
        prevMidis,
        targetPcs,
        structureId,
        minRange,
        maxRange
      );
      const deltas = nextMidis.map((m, v) => m - prevMidis[v]);
      const commonTonesCount = deltas.filter((d) => d === 0).length;
      prevMidis = nextMidis;

      steps.push({
        stepIndex: i,
        degree: currentDegree,
        chordSymbol: identifyDiatonicChordSymbol(scalePcs, currentDegree, isTetrad),
        midis: nextMidis,
        noteNames: nextMidis.map(fmt),
        commonTonesCount,
        voiceDeltas: deltas,
        frets: mapMidisToFrets(nextMidis, guitarSet),
      });
    } else {
      steps.push({
        stepIndex: 0,
        degree: 0,
        chordSymbol: identifyDiatonicChordSymbol(scalePcs, 0, isTetrad),
        midis: prevMidis,
        noteNames: prevMidis.map(fmt),
        commonTonesCount: prevMidis.length,
        voiceDeltas: prevMidis.map(() => 0),
        frets: mapMidisToFrets(prevMidis, guitarSet),
      });
    }
  }

  return {
    rootPc,
    scaleId,
    scaleName: scaleSpec.name,
    structureId,
    structureName: STRUCTURE_NAMES[structureId],
    cycleNumber,
    cycleDescription: CYCLE_DESCRIPTIONS[cycleNumber],
    steps,
  };
}
