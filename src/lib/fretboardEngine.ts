// src/lib/fretboardEngine.ts
// Dynamic Tuning Vector Matrix & Geometry Engine (tonal-grade pure TS)

import { pcToCanonicalKey } from './noteNames';

export type InstrumentPreset = 'guitar_6' | 'guitar_7' | 'bass_4' | 'bass_5' | 'drop_d';

export type PositionZone = 'open' | '2' | '5' | '7' | '9' | '12';

export type ArticulationMode =
  | 'alt_pick'
  | 'economy_sweep'
  | 'fingerstyle_pima'
  | 'hybrid'
  | 'legato_slide';

export type DoubleStopInterval = '3rds' | '6ths' | '10ths';

export type PolyphonicMode = 'single' | 'double_stops' | 'campanella' | 'pedal_melody';

export type FingeringSystem =
  | 'all_neck'
  | 'pos_1'
  | 'pos_2'
  | 'pos_3'
  | 'pos_4'
  | 'pos_5'
  | 'pos_6'
  | 'pos_7'
  | 'diag_tl_br'
  | 'diag_tr_bl'
  | 'horiz_1'
  | 'horiz_2'
  | 'set_123'
  | 'set_234'
  | 'set_345'
  | 'set_456'
  | 'set_1234'
  | 'set_2345'
  | 'set_3456'
  | 'set_4567'
  | 'set_skip'
  | 'bass_low_pos'
  | 'bass_octaves';

export type BassFingeringStyle = 'electric_1fpf' | 'upright_simandl';
export type GuitarVoicingFamily = 'triads' | 'drop2' | 'drop3' | 'drop24' | 'system_v';
export type GuitarStringSet =
  | '1-2-3'
  | '2-3-4'
  | '3-4-5'
  | '4-5-6'
  | '1-2-3-4'
  | '2-3-4-5'
  | '3-4-5-6'
  | '4-5-6-7'
  | 'skip';
export type BassHarmonyPreset = 'tenths' | 'shell_high' | 'guide_tones' | 'walking';

export interface FretNote {
  stringIndex: number; // 0 = thickest string (6th in 6-str guitar, 7th in 7-str, 4th/5th in bass)
  fret: number;
  midi: number;
  noteName: string;
  degree: number;
  intervalLabel: string;
  finger: 0 | 1 | 2 | 3 | 4;
  isRoot: boolean;
  sequenceOrder: number;
  roleTag?: string;
  articulation?: string;
  pairedMidi?: number; // Secondary simultaneous pitch for double stops or pedal bass
  letRing?: boolean;   // True in Campanella mode
}

export interface FretboardPatternOptions {
  positionZone?: PositionZone;
  singleStringNum?: number; // 1 = thinnest (high E/G), N = thickest
  stringPair?: [number, number]; // e.g. [6, 5] .. [2, 1]
  diagonalPattern?: '3nps' | '2_1_2';
  upAndDown?: boolean;
  articulation?: ArticulationMode;
}

export interface TuningDef {
  name: string;
  shortLabel: string;
  openMidis: number[];
  isBass: boolean;
}

export const TUNINGS: Record<InstrumentPreset, TuningDef> = {
  guitar_6: {
    name: 'Guitarra 6 Cuerdas (E A D G B E)',
    shortLabel: 'E-A-D-G-B-E',
    openMidis: [40, 45, 50, 55, 59, 64],
    isBass: false,
  },
  guitar_7: {
    name: 'Guitarra 7 Cuerdas (B E A D G B E)',
    shortLabel: 'B-E-A-D-G-B-E',
    openMidis: [35, 40, 45, 50, 55, 59, 64],
    isBass: false,
  },
  drop_d: {
    name: 'Guitarra Drop D (D A D G B E)',
    shortLabel: 'D-A-D-G-B-E',
    openMidis: [38, 45, 50, 55, 59, 64],
    isBass: false,
  },
  bass_4: {
    name: 'Bajo 4 Cuerdas (E A D G)',
    shortLabel: 'E-A-D-G',
    openMidis: [28, 33, 38, 43],
    isBass: true,
  },
  bass_5: {
    name: 'Bajo 5 Cuerdas (B E A D G)',
    shortLabel: 'B-E-A-D-G',
    openMidis: [23, 28, 33, 38, 43],
    isBass: true,
  },
};

export const POSITION_ZONES: Array<{ id: PositionZone; label: string; minFret: number; maxFret: number }> = [
  { id: 'open', label: 'Abierta (0–4)', minFret: 0, maxFret: 4 },
  { id: '2', label: 'Pos. II (2–6)', minFret: 2, maxFret: 6 },
  { id: '5', label: 'Pos. V (5–9)', minFret: 5, maxFret: 9 },
  { id: '7', label: 'Pos. VII (7–11)', minFret: 7, maxFret: 11 },
  { id: '9', label: 'Pos. IX (9–13)', minFret: 9, maxFret: 13 },
  { id: '12', label: 'Pos. XII (12–16)', minFret: 12, maxFret: 16 },
];

export const ARTICULATION_MODES: Array<{ id: ArticulationMode; label: string; badge: string }> = [
  { id: 'alt_pick', label: 'Púa alternada', badge: 'Π / V' },
  { id: 'economy_sweep', label: 'Economy / Sweep', badge: 'ΠΠ / VV' },
  { id: 'fingerstyle_pima', label: 'Fingerstyle', badge: 'p-i-m-a' },
  { id: 'hybrid', label: 'Hybrid Picking', badge: 'Π + m/a' },
  { id: 'legato_slide', label: 'Legato / Slides', badge: 'H / P / s' },
];

export function getPositionZoneFretRange(zone: PositionZone): [number, number] {
  const found = POSITION_ZONES.find((z) => z.id === zone);
  return found ? [found.minFret, found.maxFret] : [0, 4];
}

const INTERVAL_NAMES = ['1', 'b2', '2', 'b3', '3', '4', 'b5', '5', 'b6', '6', 'b7', '7'];

function normPc(pc: number): number {
  return Number.isFinite(pc) ? ((Math.round(pc) % 12) + 12) % 12 : 0;
}

function getNoteNameFromMidi(midi: number): string {
  return pcToCanonicalKey(midi % 12);
}

/**
 * Converts 1-indexed musical string number (1 = thinnest/highest) to 0-indexed openMidis index (0 = thickest/lowest).
 */
export function stringNumberToIndex(numStrings: number, stringNum: number): number {
  return Math.max(0, Math.min(numStrings - 1, numStrings - stringNum));
}

export interface TabPosition {
  /** VexFlow 1-indexed string number (1 = thinnest/top line, N = thickest/bottom line). */
  str: number;
  /** Exact fret integer in [0, 22]. */
  fret: number;
  /** Exact sounding concert MIDI = openMidis[N - str] + fret. */
  midi: number;
}

/**
 * Computes ONE uniform multiple-of-12 octave shift for an entire phrase so
 * sounding pitches sit comfortably on the target fretboard instrument while
 * preserving exact melodic contour.
 * - Bass 4/5: targets sounding C2 (36) – C3 (48) so written Bass clef stays in C3–C4.
 * - Guitar 6/7/Drop D: targets sounding C3 (48) – G4 (67) so written Treble stays in C4–G5.
 */
export function getWholePhraseShiftForInstrument(
  midis: number[],
  preset: InstrumentPreset
): number {
  const valid = midis.filter((m) => Number.isFinite(m));
  if (valid.length === 0) return 0;
  const { openMidis, isBass } = TUNINGS[preset];
  const minOpen = openMidis[0];
  const maxPlayable = openMidis[openMidis.length - 1] + 22;

  const avg = valid.reduce((s, m) => s + m, 0) / valid.length;
  const targetCenter = isBass ? 42 : 57; // Bass ~F#2 (36..48 = C2..C3), Guitar ~A3 (48..67 = C3..G4)
  let shift = Math.round((targetCenter - avg) / 12) * 12;

  const minAfter = Math.min(...valid) + shift;
  const maxAfter = Math.max(...valid) + shift;
  if (minAfter < minOpen) {
    shift += Math.ceil((minOpen - minAfter) / 12) * 12;
  } else if (maxAfter > maxPlayable) {
    shift -= Math.ceil((maxAfter - maxPlayable) / 12) * 12;
  }
  return shift;
}

/**
 * Maps concert MIDI pitch(es) to mathematically exact VexFlow TAB positions
 * derived exclusively from `TUNINGS[preset].openMidis` (never hardcoded frets).
 * Guarantees: `openMidis[numStrings - pos.str] + pos.fret === pos.midi` and `0 <= pos.fret <= 22`.
 */
export function mapMidisToRealTabPositions(
  concertMidis: number[],
  preset: InstrumentPreset,
  preferredFretCenter = 4,
  maxFret = 22
): { positions: TabPosition[]; nextCenter: number; soundingMidis: number[] } {
  const { openMidis } = TUNINGS[preset];
  const numStrings = openMidis.length;
  const minOpen = openMidis[0];
  const maxPlayable = openMidis[numStrings - 1] + maxFret;

  const clampedMidis = concertMidis
    .filter((m) => Number.isFinite(m))
    .map((m) => {
      let cur = Math.round(m);
      let guard = 0;
      while (cur < minOpen && guard < 12) { cur += 12; guard++; }
      guard = 0;
      while (cur > maxPlayable && guard < 12) { cur -= 12; guard++; }
      return Math.max(minOpen, Math.min(maxPlayable, cur));
    })
    .sort((a, b) => b - a);

  const usedStrings = new Set<number>();
  const positions: TabPosition[] = [];
  let sumFret = 0;
  let countFret = 0;

  for (const midi of clampedMidis) {
    let best: { str: number; fret: number; cost: number } | null = null;
    for (let sIdx = 0; sIdx < numStrings; sIdx++) {
      const strNum = numStrings - sIdx; // VexFlow: 1 = thinnest/top, N = thickest/bottom
      if (usedStrings.has(strNum)) continue;
      const fret = midi - openMidis[sIdx];
      if (fret < 0 || fret > maxFret) continue;
      // Sanity check exact pitch match
      if (openMidis[numStrings - strNum] + fret !== midi) continue;
      const dist = Math.abs(fret - preferredFretCenter);
      const lowPosBonus = fret >= 0 && fret <= 5 ? -0.4 : fret > 12 ? 2.5 : 0;
      const cost = dist + lowPosBonus;
      if (!best || cost < best.cost) {
        best = { str: strNum, fret, cost };
      }
    }
    if (best) {
      usedStrings.add(best.str);
      positions.push({ str: best.str, fret: best.fret, midi });
      sumFret += best.fret;
      countFret += 1;
    }
  }

  if (positions.length === 0) {
    const fallbackIdx = Math.min(1, numStrings - 1);
    const fallbackStr = numStrings - fallbackIdx;
    positions.push({ str: fallbackStr, fret: 0, midi: openMidis[fallbackIdx] });
  }

  const nextCenter = countFret > 0 ? sumFret / countFret : preferredFretCenter;
  return {
    positions,
    nextCenter,
    soundingMidis: positions.map((p) => p.midi).sort((a, b) => a - b),
  };
}

function computeFinger(
  fret: number,
  anchorFret: number,
  isBass: boolean,
  bassStyle: BassFingeringStyle = 'upright_simandl'
): 0 | 1 | 2 | 3 | 4 {
  if (fret === 0) return 0;
  const offset = fret - anchorFret;

  if (isBass && (bassStyle === 'upright_simandl' || anchorFret <= 4)) {
    // Contrabajo Simandl (1 - 2 - 4): evita dedo 3 independiente en trastes anchos
    if (offset <= 0) return 1;
    if (offset === 1) return 2;
    return 4;
  }

  // Bajo eléctrico (1 dedo por traste) o Guitarra
  if (offset <= 0) return 1;
  if (offset === 1) return 2;
  if (offset === 2) return 3;
  return 4;
}

function resolveStringSetIndices(numStrings: number, system: FingeringSystem): number[] {
  const gToIdx = (guitarStringNum: number) => stringNumberToIndex(numStrings, guitarStringNum);
  switch (system) {
    case 'set_123':
      return [gToIdx(3), gToIdx(2), gToIdx(1)];
    case 'set_234':
      return [gToIdx(4), gToIdx(3), gToIdx(2)];
    case 'set_345':
      return [gToIdx(5), gToIdx(4), gToIdx(3)];
    case 'set_456':
      return [gToIdx(6), gToIdx(5), gToIdx(4)];
    case 'set_1234':
      return [gToIdx(4), gToIdx(3), gToIdx(2), gToIdx(1)];
    case 'set_2345':
      return [gToIdx(5), gToIdx(4), gToIdx(3), gToIdx(2)];
    case 'set_3456':
      return [gToIdx(6), gToIdx(5), gToIdx(4), gToIdx(3)];
    case 'set_4567':
      return numStrings >= 7
        ? [gToIdx(7), gToIdx(6), gToIdx(5), gToIdx(4)]
        : [gToIdx(6), gToIdx(5), gToIdx(4), gToIdx(3)];
    case 'set_skip':
      return numStrings >= 6
        ? [gToIdx(6), gToIdx(4), gToIdx(3), gToIdx(2)]
        : [0, Math.min(numStrings - 1, 2), numStrings - 1];
    default:
      return Array.from({ length: numStrings }, (_, i) => i);
  }
}

/**
 * Generates exact picking / plucking / legato articulation marks for a fretboard sequence.
 */
export function getArticulationMarks(notes: FretNote[], mode: ArticulationMode): string[] {
  const out: string[] = [];
  let altDown = true;

  for (let i = 0; i < notes.length; i++) {
    const cur = notes[i];
    const prev = i > 0 ? notes[i - 1] : null;

    if (mode === 'alt_pick') {
      out.push(altDown ? 'Π' : 'V');
      altDown = !altDown;
      continue;
    }

    if (mode === 'economy_sweep') {
      if (prev && cur.stringIndex !== prev.stringIndex) {
        // Carry direction into the adjacent string
        const movingUpStrings = cur.stringIndex > prev.stringIndex;
        out.push(movingUpStrings ? 'Π' : 'V');
        altDown = !movingUpStrings;
      } else {
        out.push(altDown ? 'Π' : 'V');
        altDown = !altDown;
      }
      continue;
    }

    if (mode === 'fingerstyle_pima') {
      if (cur.stringIndex <= 1 || cur.pairedMidi !== undefined) {
        out.push(cur.pairedMidi !== undefined ? 'p+m' : 'p');
      } else {
        const fingers = ['i', 'm', 'a'];
        out.push(fingers[i % fingers.length]);
      }
      continue;
    }

    if (mode === 'hybrid') {
      if (cur.stringIndex <= 2 && (!prev || cur.stringIndex <= prev.stringIndex)) {
        out.push('Π');
      } else {
        out.push(i % 2 === 0 ? 'm' : 'a');
      }
      continue;
    }

    // legato_slide
    if (!prev || cur.stringIndex !== prev.stringIndex) {
      out.push('Π');
    } else if (Math.abs(cur.fret - prev.fret) >= 3 && Math.abs(cur.fret - prev.fret) <= 5) {
      out.push('s');
    } else if (cur.fret > prev.fret) {
      out.push('H');
    } else if (cur.fret < prev.fret) {
      out.push('P');
    } else {
      out.push('Π');
    }
  }

  return out;
}

/**
 * Appends descending return without repeating the top pivot note or bottom anchor.
 */
export function buildUpDownNoDuplicatePivot(notes: FretNote[]): FretNote[] {
  if (notes.length <= 1) return notes;
  const down = [...notes].slice(0, -1).reverse().map((n, idx) => ({
    ...n,
    sequenceOrder: notes.length + idx,
  }));
  return [...notes, ...down];
}

function attachArticulations(notes: FretNote[], articulation?: ArticulationMode): FretNote[] {
  if (!articulation) return notes;
  const marks = getArticulationMarks(notes, articulation);
  return notes.map((n, idx) => ({ ...n, articulation: marks[idx] }));
}

function buildAllBoardNotes(
  rootPitchClass: number,
  scaleIntervals: number[],
  openMidis: number[],
  maxFrets: number
): Array<Omit<FretNote, 'finger' | 'sequenceOrder'>> {
  const safeRoot = normPc(rootPitchClass);
  const modIntervals = scaleIntervals.map((iv) => ((iv % 12) + 12) % 12);
  const uniqueIntervals = Array.from(new Set(modIntervals)).sort((a, b) => a - b);
  const out: Array<Omit<FretNote, 'finger' | 'sequenceOrder'>> = [];

  for (let s = 0; s < openMidis.length; s++) {
    for (let f = 0; f <= maxFrets; f++) {
      const midi = openMidis[s] + f;
      const semi = (midi - safeRoot + 120) % 12;
      const degreeIdx = uniqueIntervals.indexOf(semi);
      if (degreeIdx !== -1) {
        out.push({
          stringIndex: s,
          fret: f,
          midi,
          noteName: getNoteNameFromMidi(midi),
          degree: degreeIdx + 1,
          intervalLabel: INTERVAL_NAMES[semi],
          isRoot: semi === 0,
        });
      }
    }
  }
  return out;
}

export function generateFretboardPattern(
  rootPitchClass: number,
  scaleIntervals: number[],
  instrument: InstrumentPreset,
  system: FingeringSystem,
  maxFrets = 24,
  bassStyle: BassFingeringStyle = 'upright_simandl',
  options: FretboardPatternOptions = {}
): FretNote[] {
  const { openMidis, isBass } = TUNINGS[instrument];
  const numStrings = openMidis.length;
  const safeRoot = normPc(rootPitchClass);
  const uniqueIntervals = Array.from(new Set(scaleIntervals.map((iv) => ((iv % 12) + 12) % 12))).sort(
    (a, b) => a - b
  );
  const notesPerString = uniqueIntervals.length <= 5 ? 2 : 3;
  const allBoardNotes = buildAllBoardNotes(safeRoot, uniqueIntervals, openMidis, maxFrets);

  const finalize = (raw: FretNote[]): FretNote[] => {
    const seq = options.upAndDown ? buildUpDownNoDuplicatePivot(raw) : raw;
    return attachArticulations(seq, options.articulation);
  };

  if (system === 'all_neck') {
    const notes = allBoardNotes.map((n, idx) => ({
      ...n,
      finger: computeFinger(n.fret, Math.max(1, n.fret - 1), isBass, bassStyle),
      sequenceOrder: idx,
    }));
    return attachArticulations(notes, options.articulation);
  }

  // Horizontal 1-string (selectable string number 1..N)
  if (system === 'horiz_1') {
    const defaultStr = isBass ? 1 : 2;
    const requested = options.singleStringNum ?? defaultStr;
    const sIdx = stringNumberToIndex(numStrings, Math.max(1, Math.min(numStrings, requested)));
    const filtered = allBoardNotes
      .filter((n) => n.stringIndex === sIdx)
      .sort((a, b) => a.midi - b.midi || a.fret - b.fret)
      .map((n, idx) => ({
        ...n,
        finger: computeFinger(n.fret, Math.max(1, n.fret - 1), isBass, bassStyle),
        sequenceOrder: idx,
      }));
    return finalize(filtered);
  }

  // Horizontal 2 adjacent strings (selectable pair, e.g. 6-5, 5-4, 4-3, 3-2, 2-1)
  if (system === 'horiz_2') {
    const pair = options.stringPair ?? (isBass ? [2, 1] : [3, 2]);
    const idxA = stringNumberToIndex(numStrings, Math.max(1, Math.min(numStrings, pair[0])));
    const idxB = stringNumberToIndex(numStrings, Math.max(1, Math.min(numStrings, pair[1])));
    const targetSet = new Set([idxA, idxB]);
    const filtered = allBoardNotes
      .filter((n) => targetSet.has(n.stringIndex))
      .sort((a, b) => a.midi - b.midi || a.stringIndex - b.stringIndex || a.fret - b.fret)
      .reduce<Array<Omit<FretNote, 'finger' | 'sequenceOrder'>>>((acc, n) => {
        // Avoid duplicate unison pitches between adjacent strings so scale climbs smoothly
        if (acc.length === 0 || acc[acc.length - 1].midi !== n.midi) {
          acc.push(n);
        }
        return acc;
      }, [])
      .map((n, idx) => ({
        ...n,
        finger: computeFinger(n.fret, Math.max(1, n.fret - 1), isBass, bassStyle),
        sequenceOrder: idx,
      }));
    return finalize(filtered);
  }

  // String sets (1-2-3, 2-3-4, ..., 4-5-6-7, skipping)
  if (system.startsWith('set_')) {
    const targetStrings = Array.from(new Set(resolveStringSetIndices(numStrings, system)));
    const [zMin, zMax] = options.positionZone ? getPositionZoneFretRange(options.positionZone) : [0, Math.min(17, maxFrets)];
    const minF = options.positionZone ? Math.max(0, zMin - 1) : 1;
    const maxF = options.positionZone ? Math.min(maxFrets, zMax + 2) : Math.min(17, maxFrets);
    const filtered = allBoardNotes
      .filter((n) => targetStrings.includes(n.stringIndex) && n.fret >= minF && n.fret <= maxF)
      .sort((a, b) => a.stringIndex - b.stringIndex || a.fret - b.fret)
      .reduce<Array<Omit<FretNote, 'finger' | 'sequenceOrder'>>>((acc, n) => {
        if (acc.length === 0 || acc[acc.length - 1].midi !== n.midi) {
          acc.push(n);
        }
        return acc;
      }, [])
      .map((n, idx) => ({
        ...n,
        finger: computeFinger(n.fret, Math.max(1, n.fret - 1), isBass, bassStyle),
        sequenceOrder: idx,
      }));
    return finalize(filtered);
  }

  // Bass low position (0–5)
  if (system === 'bass_low_pos') {
    const [zMin, zMax] = options.positionZone ? getPositionZoneFretRange(options.positionZone) : [0, 5];
    const filtered = allBoardNotes
      .filter((n) => n.fret >= zMin && n.fret <= Math.max(zMax, zMin + 4))
      .sort((a, b) => a.midi - b.midi)
      .reduce<Array<Omit<FretNote, 'finger' | 'sequenceOrder'>>>((acc, n) => {
        if (acc.length === 0 || acc[acc.length - 1].midi !== n.midi) acc.push(n);
        return acc;
      }, [])
      .map((n, idx) => ({
        ...n,
        finger: computeFinger(n.fret, Math.max(1, zMin), true, bassStyle),
        sequenceOrder: idx,
      }));
    return finalize(filtered);
  }

  // Bass octaves connector
  if (system === 'bass_octaves') {
    const lowRoot =
      allBoardNotes.find((n) => n.stringIndex <= 1 && n.isRoot && n.fret >= 1 && n.fret <= 8) ||
      allBoardNotes.find((n) => n.isRoot);
    if (!lowRoot) return [];
    const targetMidis = [
      lowRoot.midi,
      lowRoot.midi + 7,
      lowRoot.midi + 12,
      lowRoot.midi + 14,
      lowRoot.midi + 19,
      lowRoot.midi + 24,
    ];
    const picked: FretNote[] = [];
    targetMidis.forEach((m, idx) => {
      const match =
        allBoardNotes.find((n) => n.midi === m && n.fret >= Math.max(1, lowRoot.fret - 1)) ||
        allBoardNotes.find((n) => n.midi === m);
      if (match) {
        picked.push({
          ...match,
          finger: computeFinger(match.fret, Math.max(1, match.fret - 1), true, bassStyle),
          sequenceOrder: idx,
          roleTag: idx === 0 || idx === 2 || idx === 5 ? 'Oct' : undefined,
        });
      }
    });
    return finalize(picked);
  }

  const minMidi = openMidis[0];
  const maxMidi = openMidis[numStrings - 1] + maxFrets;
  const linearScaleMidis: Array<{ midi: number; degree: number }> = [];
  for (let m = minMidi; m <= maxMidi; m++) {
    const semi = (m - safeRoot + 120) % 12;
    const degIdx = uniqueIntervals.indexOf(semi);
    if (degIdx !== -1) {
      linearScaleMidis.push({ midi: m, degree: degIdx + 1 });
    }
  }

  // Vertical 4–5 fret box respecting optional PositionZone selector
  if (system.startsWith('pos_')) {
    const posNumber = parseInt(system.split('_')[1], 10) || 1;
    const targetDegree = ((posNumber - 1) % uniqueIntervals.length) + 1;
    let startNote: Omit<FretNote, 'finger' | 'sequenceOrder'> | undefined;

    if (options.positionZone) {
      const [zMin, zMax] = getPositionZoneFretRange(options.positionZone);
      startNote =
        allBoardNotes.find(
          (n) => n.stringIndex === 0 && n.fret >= zMin && n.fret <= zMax
        ) ||
        allBoardNotes.find(
          (n) => n.stringIndex === 0 && n.isRoot && n.fret >= zMin && n.fret <= zMax + 2
        );
    }

    if (!startNote) {
      startNote =
        allBoardNotes.find(
          (n) => n.stringIndex === 0 && n.degree === targetDegree && n.fret >= 1 && n.fret <= 14
        ) || allBoardNotes.find((n) => n.stringIndex === 0 && n.degree === targetDegree);
    }
    if (!startNote) return [];

    const startScaleIdx = linearScaleMidis.findIndex((x) => x.midi === startNote!.midi);
    const result: FretNote[] = [];
    let currentIdx = startScaleIdx;
    const zoneAnchor = options.positionZone
      ? Math.max(1, getPositionZoneFretRange(options.positionZone)[0])
      : Math.max(1, startNote.fret);

    for (let s = 0; s < numStrings; s++) {
      const stringNotes: Array<Omit<FretNote, 'finger' | 'sequenceOrder'>> = [];
      for (let k = 0; k < notesPerString; k++) {
        const target = linearScaleMidis[currentIdx + k];
        if (!target) break;
        const match = allBoardNotes.find((n) => n.stringIndex === s && n.midi === target.midi);
        if (match && (!options.positionZone || match.fret <= zoneAnchor + 5)) {
          stringNotes.push(match);
        } else if (match && stringNotes.length === 0) {
          stringNotes.push(match);
        }
      }
      if (stringNotes.length > 0) {
        const anchorFret = stringNotes[0].fret || 1;
        stringNotes.forEach((sn) => {
          result.push({
            ...sn,
            finger: computeFinger(sn.fret, anchorFret, isBass, bassStyle),
            sequenceOrder: result.length,
          });
        });
        currentIdx += stringNotes.length;
      }
    }
    return finalize(result);
  }

  // Diagonal ↘ (Low-Left to High-Right: 3nps or 2-1-2 ergonomic slide)
  if (system === 'diag_tl_br') {
    const startNote =
      allBoardNotes.find((n) => n.stringIndex === 0 && n.isRoot && n.fret >= 0 && n.fret <= 8) ||
      allBoardNotes.find((n) => n.stringIndex === 0 && n.fret >= 1);
    if (!startNote) return [];

    const result: FretNote[] = [];
    let currentIdx = linearScaleMidis.findIndex((x) => x.midi === startNote.midi);
    const diagMode = options.diagonalPattern ?? '3nps';

    for (let s = 0; s < numStrings; s++) {
      const countOnThisString =
        diagMode === '2_1_2' ? (s % 2 === 0 ? 2 : s % 3 === 1 ? 1 : 2) : 3;
      const stringNotes: Array<Omit<FretNote, 'finger' | 'sequenceOrder'>> = [];
      for (let k = 0; k < countOnThisString; k++) {
        const target = linearScaleMidis[currentIdx + k];
        if (!target) break;
        const match = allBoardNotes.find((n) => n.stringIndex === s && n.midi === target.midi);
        if (match) stringNotes.push(match);
      }
      if (stringNotes.length > 0) {
        const anchorFret = stringNotes[0].fret || 1;
        stringNotes.forEach((sn, idx) => {
          const isShift = diagMode === '3nps' && idx === 2 && sn.fret - anchorFret >= 4;
          result.push({
            ...sn,
            finger: computeFinger(sn.fret, isShift ? anchorFret + 1 : anchorFret, isBass, bassStyle),
            sequenceOrder: result.length,
            roleTag: diagMode === '2_1_2' && countOnThisString === 1 ? 'Shift' : undefined,
          });
        });
        currentIdx += stringNotes.length;
      }
    }
    return finalize(result);
  }

  // Diagonal Reverse ↙ (Low-Right to High-Left: climbs pitch while stepping left across frets)
  if (system === 'diag_tr_bl') {
    const startNote =
      allBoardNotes.find((n) => n.stringIndex === 0 && n.isRoot && n.fret >= 10 && n.fret <= 18) ||
      allBoardNotes.find((n) => n.stringIndex === 0 && n.fret >= 10);
    if (!startNote) return [];

    const result: FretNote[] = [];
    let currentIdx = linearScaleMidis.findIndex((x) => x.midi === startNote.midi);
    let prevMaxFret = startNote.fret;

    for (let s = 0; s < numStrings; s++) {
      const stringNotes: Array<Omit<FretNote, 'finger' | 'sequenceOrder'>> = [];
      for (let k = 0; k < 2; k++) {
        const target = linearScaleMidis[currentIdx + k];
        if (!target) break;
        const match = allBoardNotes.find(
          (n) => n.stringIndex === s && n.midi === target.midi && n.fret <= prevMaxFret + 1
        ) ?? allBoardNotes.find((n) => n.stringIndex === s && n.midi === target.midi);
        if (match) stringNotes.push(match);
      }
      if (stringNotes.length > 0) {
        const anchorFret = stringNotes[0].fret || 1;
        prevMaxFret = Math.min(prevMaxFret, stringNotes[stringNotes.length - 1].fret);
        stringNotes.forEach((sn) => {
          result.push({
            ...sn,
            finger: computeFinger(sn.fret, anchorFret, isBass, bassStyle),
            sequenceOrder: result.length,
          });
        });
        currentIdx += stringNotes.length;
      }
    }
    return finalize(result);
  }

  return [];
}

/**
 * Generates parallel diatonic Double Stops (3rds, 6ths, or 10ths) ready for both fretboard & VexFlow score.
 */
export function generateDoubleStops(
  rootPitchClass: number,
  scaleIntervals: number[],
  instrument: InstrumentPreset,
  intervalType: DoubleStopInterval = '3rds',
  positionZone: PositionZone = 'open',
  articulation: ArticulationMode = 'hybrid'
): FretNote[] {
  const { openMidis, isBass } = TUNINGS[instrument];
  const numStrings = openMidis.length;
  const safeRoot = normPc(rootPitchClass);
  const uniqueIv = Array.from(new Set(scaleIntervals.map((iv) => ((iv % 12) + 12) % 12))).sort(
    (a, b) => a - b
  );
  if (uniqueIv.length < 3) return [];

  const degreeStep = intervalType === '3rds' ? 2 : intervalType === '6ths' ? 5 : 2;
  const octaveBonus = intervalType === '10ths' ? 12 : 0;
  const [zMin, zMax] = getPositionZoneFretRange(positionZone);

  const lowerStrIdx = isBass ? Math.max(0, numStrings - 3) : Math.max(0, numStrings - 3);
  const upperStrIdx = isBass ? numStrings - 1 : intervalType === '3rds' ? numStrings - 2 : numStrings - 1;
  const baseOpen = openMidis[lowerStrIdx];
  const out: FretNote[] = [];

  for (let i = 0; i < uniqueIv.length; i++) {
    const lowPc = (safeRoot + uniqueIv[i]) % 12;
    const highDegIdx = (i + degreeStep) % uniqueIv.length;
    const wrapOct = i + degreeStep >= uniqueIv.length ? 12 : 0;
    const lowMidiBase = baseOpen + zMin;
    let lowMidi = lowMidiBase + ((lowPc - (lowMidiBase % 12) + 12) % 12);
    if (lowMidi - baseOpen > zMax + 4) lowMidi -= 12;
    if (lowMidi < baseOpen) lowMidi += 12;

    const diatonicSpan = uniqueIv[highDegIdx] + wrapOct - uniqueIv[i] + octaveBonus;
    const highMidi = lowMidi + diatonicSpan;
    const highFret = highMidi - openMidis[upperStrIdx];
    const lowFret = lowMidi - baseOpen;

    if (lowFret >= 0 && lowFret <= 18 && highFret >= 0 && highFret <= 20) {
      out.push({
        stringIndex: lowerStrIdx,
        fret: lowFret,
        midi: lowMidi,
        pairedMidi: highMidi,
        noteName: getNoteNameFromMidi(lowMidi),
        degree: i + 1,
        intervalLabel: intervalType === '3rds' ? '3ª' : intervalType === '6ths' ? '6ª' : '10ª',
        finger: computeFinger(lowFret, Math.max(1, lowFret), isBass),
        isRoot: i === 0,
        sequenceOrder: out.length,
        roleTag: intervalType === '3rds' ? '3ª' : intervalType === '6ths' ? '6ª' : '10ª',
      });
    }
  }

  return attachArticulations(out, articulation);
}

/**
 * Generates Campanella ("let ring") harp-like cross-string scale fingering favoring open strings & overlaps.
 */
export function generateCampanellaPattern(
  rootPitchClass: number,
  scaleIntervals: number[],
  instrument: InstrumentPreset,
  positionZone: PositionZone = 'open'
): FretNote[] {
  const { openMidis, isBass } = TUNINGS[instrument];
  const safeRoot = normPc(rootPitchClass);
  const uniqueIv = Array.from(new Set(scaleIntervals.map((iv) => ((iv % 12) + 12) % 12))).sort(
    (a, b) => a - b
  );
  const [zMin, zMax] = getPositionZoneFretRange(positionZone);
  const allBoardNotes = buildAllBoardNotes(safeRoot, uniqueIv, openMidis, 19);

  // Build 1.5-octave ascending sequence placing consecutive degrees on different strings whenever possible
  const startMidi = openMidis[Math.max(0, openMidis.length - 4)] + Math.max(0, zMin);
  const linear: number[] = [];
  for (let m = startMidi; m <= startMidi + 19; m++) {
    const semi = (m - safeRoot + 120) % 12;
    if (uniqueIv.includes(semi)) linear.push(m);
    if (linear.length >= 10) break;
  }

  const result: FretNote[] = [];
  let prevStr = -1;
  for (let i = 0; i < linear.length; i++) {
    const midi = linear[i];
    const candidates = allBoardNotes.filter(
      (n) => n.midi === midi && (n.fret === 0 || (n.fret >= Math.max(1, zMin - 1) && n.fret <= zMax + 4))
    );
    const pool = candidates.length > 0 ? candidates : allBoardNotes.filter((n) => n.midi === midi);
    if (pool.length === 0) continue;

    // Prefer open strings or a different string than the previous note for true campanella ring
    const pick =
      pool.find((n) => n.fret === 0 && n.stringIndex !== prevStr) ||
      pool.find((n) => n.stringIndex !== prevStr) ||
      pool[0];

    prevStr = pick.stringIndex;
    result.push({
      ...pick,
      finger: computeFinger(pick.fret, Math.max(1, zMin || 1), isBass),
      sequenceOrder: result.length,
      roleTag: 'Ring',
      letRing: true,
    });
  }

  return attachArticulations(result, 'fingerstyle_pima');
}

/**
 * Generates Pedal Bass + Melody pattern: anchors tonic/open bass string while moving melody on upper strings.
 */
export function generatePedalMelodyPattern(
  rootPitchClass: number,
  scaleIntervals: number[],
  instrument: InstrumentPreset
): FretNote[] {
  const { openMidis, isBass } = TUNINGS[instrument];
  const numStrings = openMidis.length;
  const safeRoot = normPc(rootPitchClass);
  const uniqueIv = Array.from(new Set(scaleIntervals.map((iv) => ((iv % 12) + 12) % 12))).sort(
    (a, b) => a - b
  );
  const allBoardNotes = buildAllBoardNotes(safeRoot, uniqueIv, openMidis, 17);

  // Choose lowest playable tonic pedal on bottom 2 strings
  const pedalCandidate =
    allBoardNotes.find((n) => n.stringIndex <= 1 && n.isRoot && n.fret <= 7) ||
    allBoardNotes.find((n) => n.stringIndex === 0 && n.fret <= 5);
  const pedalMidi = pedalCandidate?.midi ?? openMidis[0];

  const melodyStringIdx = numStrings - 1;
  const melodyNotes = allBoardNotes
    .filter((n) => n.stringIndex === melodyStringIdx && n.fret >= 0 && n.fret <= 12)
    .sort((a, b) => a.midi - b.midi)
    .slice(0, 8);

  const out: FretNote[] = melodyNotes.map((mn, idx) => ({
    ...mn,
    pairedMidi: pedalMidi,
    finger: computeFinger(mn.fret, Math.max(1, mn.fret - 1), isBass),
    sequenceOrder: idx,
    roleTag: 'Pedal',
  }));

  return attachArticulations(out, 'fingerstyle_pima');
}

function getStringIndicesForGuitarSet(
  numStrings: number,
  stringSet: GuitarStringSet,
  family: GuitarVoicingFamily
): number[] {
  const gToIdx = (g: number) => stringNumberToIndex(numStrings, g);
  if (family === 'triads') {
    if (stringSet === '1-2-3' || stringSet === '1-2-3-4') return [gToIdx(3), gToIdx(2), gToIdx(1)];
    if (stringSet === '2-3-4' || stringSet === '2-3-4-5') return [gToIdx(4), gToIdx(3), gToIdx(2)];
    if (stringSet === '3-4-5' || stringSet === '3-4-5-6') return [gToIdx(5), gToIdx(4), gToIdx(3)];
    if (stringSet === '4-5-6' || stringSet === '4-5-6-7') return [gToIdx(6), gToIdx(5), gToIdx(4)];
    return [gToIdx(5), gToIdx(3), gToIdx(1)];
  }
  if (family === 'drop3' || family === 'drop24' || stringSet === 'skip') {
    if (stringSet === '4-5-6-7' && numStrings >= 7) return [gToIdx(7), gToIdx(5), gToIdx(4), gToIdx(3)];
    if (stringSet === '4-5-6' || stringSet === '3-4-5-6') return [gToIdx(6), gToIdx(4), gToIdx(3), gToIdx(2)];
    return [gToIdx(5), gToIdx(3), gToIdx(2), gToIdx(1)];
  }
  if (stringSet === '4-5-6-7' && numStrings >= 7) return [gToIdx(7), gToIdx(6), gToIdx(5), gToIdx(4)];
  if (stringSet === '3-4-5-6' || stringSet === '4-5-6') return [gToIdx(6), gToIdx(5), gToIdx(4), gToIdx(3)];
  if (stringSet === '2-3-4-5' || stringSet === '2-3-4' || stringSet === '3-4-5') {
    return [gToIdx(5), gToIdx(4), gToIdx(3), gToIdx(2)];
  }
  return [gToIdx(4), gToIdx(3), gToIdx(2), gToIdx(1)];
}

function buildCloseChordMidis(
  rootPc: number,
  chordIntervals: number[],
  inversion: number,
  baseOctaveMidi = 48
): number[] {
  const uniquePcs = Array.from(new Set(chordIntervals.map((iv) => ((iv % 12) + 12) % 12)));
  const tones = uniquePcs.slice(0, 4);
  if (tones.length < 3) return [];
  const rotated: number[] = [];
  for (let i = 0; i < tones.length; i++) {
    const srcIdx = (i + inversion) % tones.length;
    let pitch = baseOctaveMidi + normPc(rootPc) + tones[srcIdx];
    while (i > 0 && pitch <= rotated[i - 1]) pitch += 12;
    rotated.push(pitch);
  }
  return rotated;
}

function applyDropOrder(closeMidis: number[], family: GuitarVoicingFamily): number[] {
  if (closeMidis.length < 3) return closeMidis;
  if (family === 'triads') return closeMidis.slice(0, 3);
  if (closeMidis.length < 4) return closeMidis;

  const s = [...closeMidis];
  if (family === 'drop2') return [s[2] - 12, s[0], s[1], s[3]].sort((a, b) => a - b);
  if (family === 'drop3') return [s[1] - 12, s[0], s[2], s[3]].sort((a, b) => a - b);
  if (family === 'drop24') return [s[0] - 12, s[2] - 12, s[1], s[3]].sort((a, b) => a - b);
  return [s[1] - 12, s[0], s[3], s[2] + 12].slice(0, 4).sort((a, b) => a - b);
}

export function generateGuitarDropShape(
  rootPitchClass: number,
  chordIntervals: number[],
  instrument: InstrumentPreset,
  family: GuitarVoicingFamily,
  stringSet: GuitarStringSet,
  inversion = 0
): FretNote[] {
  const { openMidis } = TUNINGS[instrument];
  const numStrings = openMidis.length;
  const safeRoot = normPc(rootPitchClass);
  const strings = getStringIndicesForGuitarSet(numStrings, stringSet, family);
  const close = buildCloseChordMidis(safeRoot, chordIntervals, inversion, 48);
  const targetMidis = applyDropOrder(close, family);

  let bestNotes: FretNote[] = [];
  let bestSpan = 999;

  for (const octaveShift of [-12, 0, 12]) {
    const shifted = targetMidis.map((m) => m + octaveShift);
    const candidate: FretNote[] = [];
    let valid = true;
    for (let i = 0; i < strings.length && i < shifted.length; i++) {
      const sIdx = strings[i];
      let fret = shifted[i] - openMidis[sIdx];
      while (fret < 0) fret += 12;
      while (fret > 18) fret -= 12;
      if (fret < 0 || fret > 18) {
        valid = false;
        break;
      }
      const midi = openMidis[sIdx] + fret;
      const semi = (midi - safeRoot + 120) % 12;
      candidate.push({
        stringIndex: sIdx,
        fret,
        midi,
        noteName: getNoteNameFromMidi(midi),
        degree: i + 1,
        intervalLabel: INTERVAL_NAMES[semi],
        finger: 1,
        isRoot: semi === 0,
        sequenceOrder: i,
        roleTag: semi === 3 || semi === 4 ? '3ª' : semi === 10 || semi === 11 ? '7ª' : undefined,
      });
    }
    if (!valid || candidate.length === 0) continue;
    const fretted = candidate.filter((n) => n.fret > 0).map((n) => n.fret);
    const span = fretted.length > 0 ? Math.max(...fretted) - Math.min(...fretted) : 0;
    const avgFret = fretted.length > 0 ? fretted.reduce((a, b) => a + b, 0) / fretted.length : 0;
    const score = span * 10 + (span > 5 ? 80 : 0) + avgFret * 0.5;
    if (score < bestSpan) {
      bestSpan = score;
      const anchor = fretted.length > 0 ? Math.min(...fretted) : 1;
      bestNotes = candidate.map((n) => ({
        ...n,
        finger: computeFinger(n.fret, anchor, false),
      }));
    }
  }

  return bestNotes;
}

export function generateBassHarmonyPattern(
  rootPitchClass: number,
  chordIntervals: number[],
  instrument: InstrumentPreset,
  preset: BassHarmonyPreset,
  bassStyle: BassFingeringStyle = 'upright_simandl'
): FretNote[] {
  const { openMidis } = TUNINGS[instrument];
  const numStrings = openMidis.length;
  const safeRoot = normPc(rootPitchClass);
  const thirdSemi = chordIntervals.includes(3) ? 3 : 4;
  const fifthSemi = chordIntervals.includes(6) ? 6 : 7;
  const seventhSemi = chordIntervals.includes(11) ? 11 : 10;

  const findOnNeck = (
    pc: number,
    minFret: number,
    maxFret: number,
    preferString?: number
  ): Omit<FretNote, 'finger' | 'sequenceOrder'> | null => {
    const startS = preferString !== undefined ? [preferString] : Array.from({ length: numStrings }, (_, i) => i);
    for (const s of startS) {
      for (let f = minFret; f <= maxFret; f++) {
        const midi = openMidis[s] + f;
        if (midi % 12 === normPc(pc)) {
          const semi = (midi - safeRoot + 120) % 12;
          return {
            stringIndex: s,
            fret: f,
            midi,
            noteName: getNoteNameFromMidi(midi),
            degree: 1,
            intervalLabel: INTERVAL_NAMES[semi],
            isRoot: semi === 0,
          };
        }
      }
    }
    return null;
  };

  const results: FretNote[] = [];
  const push = (item: Omit<FretNote, 'finger' | 'sequenceOrder'> | null, anchor = 2, roleTag?: string) => {
    if (!item) return;
    results.push({
      ...item,
      finger: computeFinger(item.fret, anchor, true, bassStyle),
      sequenceOrder: results.length,
      roleTag,
    });
  };

  if (preset === 'tenths') {
    const root = findOnNeck(safeRoot, 1, 10, 0) ?? findOnNeck(safeRoot, 1, 12, 1);
    const anchor = root ? Math.max(1, root.fret) : 3;
    const tenth =
      findOnNeck(safeRoot + thirdSemi, Math.max(1, anchor - 1), anchor + 4, numStrings - 1) ??
      findOnNeck(safeRoot + thirdSemi, 1, 14, numStrings - 2);
    push(root, anchor, 'Fund');
    push(tenth, anchor, '10ª');
    return results;
  }

  if (preset === 'shell_high') {
    const root = findOnNeck(safeRoot, 5, 14, 0) ?? findOnNeck(safeRoot, 5, 14, 1);
    const anchor = root ? Math.max(5, root.fret - 1) : 7;
    const g3 = findOnNeck(safeRoot + thirdSemi, anchor - 1, anchor + 4, numStrings - 2);
    const g7 = findOnNeck(safeRoot + seventhSemi, anchor - 1, anchor + 4, numStrings - 1);
    push(root, anchor, 'Fund');
    push(g3, anchor, '3ª');
    push(g7, anchor, '7ª');
    return results;
  }

  if (preset === 'guide_tones') {
    const root = findOnNeck(safeRoot, 1, 9, 0) ?? findOnNeck(safeRoot, 1, 9, 1);
    const anchor = root ? Math.max(1, root.fret) : 3;
    const g3 =
      findOnNeck(safeRoot + thirdSemi, Math.max(1, anchor - 2), anchor + 3, 1) ??
      findOnNeck(safeRoot + thirdSemi, 1, 12, 2);
    const g7 = findOnNeck(safeRoot + seventhSemi, Math.max(1, anchor - 1), anchor + 4, numStrings - 1);
    push(root, anchor, '1');
    push(g3, anchor, '3ª');
    push(g7, anchor, '7ª');
    return results;
  }

  const root = findOnNeck(safeRoot, 1, 8, 0) ?? findOnNeck(safeRoot, 1, 8, 1);
  const anchor = root ? Math.max(1, root.fret - 1) : 2;
  const n3 = findOnNeck(safeRoot + thirdSemi, Math.max(1, anchor - 1), anchor + 3, 1);
  const n5 = findOnNeck(safeRoot + fifthSemi, Math.max(1, anchor), anchor + 4, Math.min(numStrings - 1, 2));
  const approach = findOnNeck(safeRoot + 4, Math.max(1, anchor), anchor + 5, Math.min(numStrings - 1, 2));
  push(root, anchor, 'T1');
  push(n3, anchor, 'T2');
  push(n5, anchor, 'T3');
  push(approach, anchor, 'Aprox');
  return results;
}