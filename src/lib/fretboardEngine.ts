// src/lib/fretboardEngine.ts

export type InstrumentPreset = 'guitar_6' | 'guitar_7' | 'bass_4' | 'bass_5' | 'drop_d';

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
  | 'skip';
export type BassHarmonyPreset = 'tenths' | 'shell_high' | 'guide_tones' | 'walking';

export interface FretNote {
  stringIndex: number;
  fret: number;
  midi: number;
  noteName: string;
  degree: number;
  intervalLabel: string;
  finger: 0 | 1 | 2 | 3 | 4;
  isRoot: boolean;
  sequenceOrder: number;
  roleTag?: string;
}

export const TUNINGS: Record<InstrumentPreset, { name: string; openMidis: number[]; isBass: boolean }> = {
  guitar_6: { name: 'Guitarra 6 Cuerdas (E A D G B E)', openMidis: [40, 45, 50, 55, 59, 64], isBass: false },
  guitar_7: { name: 'Guitarra 7 Cuerdas (B E A D G B E)', openMidis: [35, 40, 45, 50, 55, 59, 64], isBass: false },
  drop_d:   { name: 'Guitarra Drop D (D A D G B E)',    openMidis: [38, 45, 50, 55, 59, 64], isBass: false },
  bass_4:   { name: 'Bajo 4 Cuerdas (E A D G)',         openMidis: [28, 33, 38, 43],       isBass: true  },
  bass_5:   { name: 'Bajo 5 Cuerdas (B E A D G)',       openMidis: [23, 28, 33, 38, 43],   isBass: true  },
};

const NOTE_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const INTERVAL_NAMES = ['1', 'b2', '2', 'b3', '3', '4', 'b5', '5', 'b6', '6', 'b7', '7'];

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
  // openMidis index 0 = thickest string (6th in 6-str guitar, 4th in 4-str bass)
  // Guitar numbering: cuerda 1 = agudo (numStrings - 1), cuerda 6 = grave (0)
  const gToIdx = (guitarStringNum: number) => Math.max(0, Math.min(numStrings - 1, numStrings - guitarStringNum));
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
    case 'set_skip':
      return numStrings >= 6
        ? [gToIdx(6), gToIdx(4), gToIdx(3), gToIdx(2)]
        : [0, Math.min(numStrings - 1, 2), numStrings - 1];
    default:
      return Array.from({ length: numStrings }, (_, i) => i);
  }
}

export function generateFretboardPattern(
  rootPitchClass: number,
  scaleIntervals: number[],
  instrument: InstrumentPreset,
  system: FingeringSystem,
  maxFrets = 24,
  bassStyle: BassFingeringStyle = 'upright_simandl'
): FretNote[] {
  const { openMidis, isBass } = TUNINGS[instrument];
  const numStrings = openMidis.length;
  const notesPerString = scaleIntervals.length <= 5 ? 2 : 3;

  const allBoardNotes: Omit<FretNote, 'finger' | 'sequenceOrder'>[] = [];
  for (let s = 0; s < numStrings; s++) {
    for (let f = 0; f <= maxFrets; f++) {
      const midi = openMidis[s] + f;
      const semitoneFromRoot = (midi - rootPitchClass + 120) % 12;
      const degreeIdx = scaleIntervals.indexOf(semitoneFromRoot);
      if (degreeIdx !== -1) {
        allBoardNotes.push({
          stringIndex: s,
          fret: f,
          midi,
          noteName: NOTE_NAMES[midi % 12],
          degree: degreeIdx + 1,
          intervalLabel: INTERVAL_NAMES[semitoneFromRoot],
          isRoot: semitoneFromRoot === 0,
        });
      }
    }
  }

  if (system === 'all_neck') {
    return allBoardNotes.map((n, idx) => ({
      ...n,
      finger: computeFinger(n.fret, Math.max(1, n.fret - 1), isBass, bassStyle),
      sequenceOrder: idx,
    }));
  }

  // Recorrido horizontal: 1 cuerda (más aguda o cantabile) o 2 cuerdas a lo largo de todo el mástil
  if (system === 'horiz_1' || system === 'horiz_2') {
    const targetStrings =
      system === 'horiz_1'
        ? [isBass ? numStrings - 1 : Math.max(0, numStrings - 2)]
        : [Math.max(0, numStrings - 3), Math.max(0, numStrings - 2)];
    const filtered = allBoardNotes
      .filter((n) => targetStrings.includes(n.stringIndex))
      .sort((a, b) => a.midi - b.midi || a.fret - b.fret);
    return filtered.map((n, idx) => ({
      ...n,
      finger: computeFinger(n.fret, Math.max(1, n.fret - 1), isBass, bassStyle),
      sequenceOrder: idx,
    }));
  }

  // Recorrido por grupos/sets de cuerdas (1-2-3, 2-3-4, ..., saltos)
  if (system.startsWith('set_')) {
    const targetStrings = Array.from(new Set(resolveStringSetIndices(numStrings, system)));
    const filtered = allBoardNotes
      .filter((n) => targetStrings.includes(n.stringIndex) && n.fret >= 1 && n.fret <= Math.min(17, maxFrets))
      .sort((a, b) => a.stringIndex - b.stringIndex || a.fret - b.fret);
    return filtered.map((n, idx) => ({
      ...n,
      finger: computeFinger(n.fret, Math.max(1, n.fret - 1), isBass, bassStyle),
      sequenceOrder: idx,
    }));
  }

  // Bajo: Posición grave (trastes 0-5)
  if (system === 'bass_low_pos') {
    const filtered = allBoardNotes
      .filter((n) => n.fret >= 0 && n.fret <= 5)
      .sort((a, b) => a.stringIndex - b.stringIndex || a.fret - b.fret);
    return filtered.map((n, idx) => ({
      ...n,
      finger: computeFinger(n.fret, 1, true, bassStyle),
      sequenceOrder: idx,
    }));
  }

  // Bajo: Conexión de octavas (tónica + 5ª + octava ascendente en 2 zonas)
  if (system === 'bass_octaves') {
    const lowRoot =
      allBoardNotes.find((n) => n.stringIndex <= 1 && n.isRoot && n.fret >= 1 && n.fret <= 8) ||
      allBoardNotes.find((n) => n.isRoot);
    if (!lowRoot) return [];
    const targetMidis = [lowRoot.midi, lowRoot.midi + 7, lowRoot.midi + 12, lowRoot.midi + 14, lowRoot.midi + 19, lowRoot.midi + 24];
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
    return picked;
  }

  const minMidi = openMidis[0];
  const maxMidi = openMidis[numStrings - 1] + maxFrets;
  const linearScaleMidis: { midi: number; degree: number }[] = [];
  for (let m = minMidi; m <= maxMidi; m++) {
    const semi = (m - rootPitchClass + 120) % 12;
    const degIdx = scaleIntervals.indexOf(semi);
    if (degIdx !== -1) {
      linearScaleMidis.push({ midi: m, degree: degIdx + 1 });
    }
  }

  if (system.startsWith('pos_')) {
    const posNumber = parseInt(system.split('_')[1], 10);
    const targetDegree = ((posNumber - 1) % scaleIntervals.length) + 1;
    const startNote =
      allBoardNotes.find(
        (n) => n.stringIndex === 0 && n.degree === targetDegree && n.fret >= 1 && n.fret <= 14
      ) || allBoardNotes.find((n) => n.stringIndex === 0 && n.degree === targetDegree);

    if (!startNote) return [];

    const startScaleIdx = linearScaleMidis.findIndex((x) => x.midi === startNote.midi);
    const result: FretNote[] = [];
    let currentIdx = startScaleIdx;

    for (let s = 0; s < numStrings; s++) {
      const stringNotes: Omit<FretNote, 'finger' | 'sequenceOrder'>[] = [];
      for (let k = 0; k < notesPerString; k++) {
        const target = linearScaleMidis[currentIdx + k];
        if (!target) break;
        const match = allBoardNotes.find((n) => n.stringIndex === s && n.midi === target.midi);
        if (match) stringNotes.push(match);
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
    return result;
  }

  if (system === 'diag_tl_br') {
    const startNote =
      allBoardNotes.find((n) => n.stringIndex === 0 && n.isRoot && n.fret >= 1 && n.fret <= 8) ||
      allBoardNotes.find((n) => n.stringIndex === 0 && n.fret >= 1);
    if (!startNote) return [];

    const result: FretNote[] = [];
    let currentIdx = linearScaleMidis.findIndex((x) => x.midi === startNote.midi);

    for (let s = 0; s < numStrings; s++) {
      const countOnThisString = s % 2 === 0 ? notesPerString + 1 : notesPerString;
      const stringNotes: Omit<FretNote, 'finger' | 'sequenceOrder'>[] = [];
      for (let k = 0; k < countOnThisString; k++) {
        const target = linearScaleMidis[currentIdx + k];
        if (!target) break;
        const match = allBoardNotes.find((n) => n.stringIndex === s && n.midi === target.midi);
        if (match) stringNotes.push(match);
      }
      if (stringNotes.length > 0) {
        const anchorFret = stringNotes[0].fret || 1;
        stringNotes.forEach((sn, idx) => {
          const adjustedAnchor = idx >= 3 ? anchorFret + 2 : anchorFret;
          result.push({
            ...sn,
            finger: computeFinger(sn.fret, adjustedAnchor, isBass, bassStyle),
            sequenceOrder: result.length,
          });
        });
        currentIdx += stringNotes.length;
      }
    }
    return result;
  }

  if (system === 'diag_tr_bl') {
    const startNote =
      allBoardNotes.find((n) => n.stringIndex === 0 && n.isRoot && n.fret >= 10 && n.fret <= 17) ||
      allBoardNotes.find((n) => n.stringIndex === 0 && n.fret >= 10);
    if (!startNote) return [];

    const result: FretNote[] = [];
    let currentIdx = linearScaleMidis.findIndex((x) => x.midi === startNote.midi);

    for (let s = 0; s < numStrings; s++) {
      const countOnThisString = 2;
      const stringNotes: Omit<FretNote, 'finger' | 'sequenceOrder'>[] = [];
      for (let k = 0; k < countOnThisString; k++) {
        const target = linearScaleMidis[currentIdx + k];
        if (!target) break;
        const match = allBoardNotes.find((n) => n.stringIndex === s && n.midi === target.midi);
        if (match) stringNotes.push(match);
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
    return result;
  }

  return [];
}

function getStringIndicesForGuitarSet(numStrings: number, stringSet: GuitarStringSet, family: GuitarVoicingFamily): number[] {
  const gToIdx = (g: number) => Math.max(0, Math.min(numStrings - 1, numStrings - g));
  if (family === 'triads') {
    if (stringSet === '1-2-3' || stringSet === '1-2-3-4') return [gToIdx(3), gToIdx(2), gToIdx(1)];
    if (stringSet === '2-3-4' || stringSet === '2-3-4-5') return [gToIdx(4), gToIdx(3), gToIdx(2)];
    if (stringSet === '3-4-5' || stringSet === '3-4-5-6') return [gToIdx(5), gToIdx(4), gToIdx(3)];
    if (stringSet === '4-5-6') return [gToIdx(6), gToIdx(5), gToIdx(4)];
    return [gToIdx(5), gToIdx(3), gToIdx(1)];
  }
  if (family === 'drop3' || family === 'drop24' || stringSet === 'skip') {
    if (stringSet === '4-5-6' || stringSet === '3-4-5-6') return [gToIdx(6), gToIdx(4), gToIdx(3), gToIdx(2)];
    return [gToIdx(5), gToIdx(3), gToIdx(2), gToIdx(1)];
  }
  // Drop 2 & System V (Ted Greene): 4 cuerdas adyacentes o set elegido
  if (stringSet === '3-4-5-6' || stringSet === '4-5-6') return [gToIdx(6), gToIdx(5), gToIdx(4), gToIdx(3)];
  if (stringSet === '2-3-4-5' || stringSet === '2-3-4' || stringSet === '3-4-5') {
    return [gToIdx(5), gToIdx(4), gToIdx(3), gToIdx(2)];
  }
  return [gToIdx(4), gToIdx(3), gToIdx(2), gToIdx(1)];
}

function buildCloseChordMidis(rootPc: number, chordIntervals: number[], inversion: number, baseOctaveMidi = 48): number[] {
  const uniquePcs = Array.from(new Set(chordIntervals.map((iv) => ((iv % 12) + 12) % 12)));
  const tones = uniquePcs.slice(0, 4);
  if (tones.length < 3) return [];
  const rotated: number[] = [];
  for (let i = 0; i < tones.length; i++) {
    const srcIdx = (i + inversion) % tones.length;
    let pitch = baseOctaveMidi + rootPc + tones[srcIdx];
    while (i > 0 && pitch <= rotated[i - 1]) pitch += 12;
    rotated.push(pitch);
  }
  return rotated;
}

function applyDropOrder(closeMidis: number[], family: GuitarVoicingFamily): number[] {
  if (closeMidis.length < 3) return closeMidis;
  if (family === 'triads') return closeMidis.slice(0, 3);
  if (closeMidis.length < 4) return closeMidis;

  const s = [...closeMidis]; // [lowest ... highest]
  if (family === 'drop2') {
    // Drop 2nd from top (s[2]) down 1 octave
    return [s[2] - 12, s[0], s[1], s[3]].sort((a, b) => a - b);
  }
  if (family === 'drop3') {
    // Drop 3rd from top (s[1]) down 1 octave
    return [s[1] - 12, s[0], s[2], s[3]].sort((a, b) => a - b);
  }
  if (family === 'drop24') {
    // Drop 2nd (s[2]) & 4th (s[0]) from top down 1 octave
    return [s[0] - 12, s[2] - 12, s[1], s[3]].sort((a, b) => a - b);
  }
  // Ted Greene System V (spread/hybrid close + drop voicing)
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
  const strings = getStringIndicesForGuitarSet(numStrings, stringSet, family);
  const close = buildCloseChordMidis(rootPitchClass, chordIntervals, inversion, 48);
  const targetMidis = applyDropOrder(close, family);

  let bestNotes: FretNote[] = [];
  let bestSpan = 999;

  // Try shifting entire chord ±12 semitones to land cleanly on frets 1..15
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
      const semi = (midi - rootPitchClass + 120) % 12;
      candidate.push({
        stringIndex: sIdx,
        fret,
        midi,
        noteName: NOTE_NAMES[midi % 12],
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
    // Prefer comfortable grip span <= 5 frets near lower/middle neck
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
  const thirdSemi = chordIntervals.includes(3) ? 3 : 4;
  const fifthSemi = chordIntervals.includes(6) ? 6 : 7;
  const seventhSemi = chordIntervals.includes(11) ? 11 : 10;

  const findOnNeck = (pc: number, minFret: number, maxFret: number, preferString?: number): Omit<FretNote, 'finger' | 'sequenceOrder'> | null => {
    const startS = preferString !== undefined ? [preferString] : Array.from({ length: numStrings }, (_, i) => i);
    for (const s of startS) {
      for (let f = minFret; f <= maxFret; f++) {
        const midi = openMidis[s] + f;
        if (midi % 12 === ((pc % 12) + 12) % 12) {
          const semi = (midi - rootPitchClass + 120) % 12;
          return {
            stringIndex: s,
            fret: f,
            midi,
            noteName: NOTE_NAMES[midi % 12],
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
    const root = findOnNeck(rootPitchClass, 1, 10, 0) ?? findOnNeck(rootPitchClass, 1, 12, 1);
    const anchor = root ? Math.max(1, root.fret) : 3;
    const tenth = findOnNeck(rootPitchClass + thirdSemi, Math.max(1, anchor - 1), anchor + 4, numStrings - 1)
      ?? findOnNeck(rootPitchClass + thirdSemi, 1, 14, numStrings - 2);
    push(root, anchor, 'Fund');
    push(tenth, anchor, '10ª');
    return results;
  }

  if (preset === 'shell_high') {
    const root = findOnNeck(rootPitchClass, 5, 14, 0) ?? findOnNeck(rootPitchClass, 5, 14, 1);
    const anchor = root ? Math.max(5, root.fret - 1) : 7;
    const g3 = findOnNeck(rootPitchClass + thirdSemi, anchor - 1, anchor + 4, numStrings - 2);
    const g7 = findOnNeck(rootPitchClass + seventhSemi, anchor - 1, anchor + 4, numStrings - 1);
    push(root, anchor, 'Fund');
    push(g3, anchor, '3ª');
    push(g7, anchor, '7ª');
    return results;
  }

  if (preset === 'guide_tones') {
    const root = findOnNeck(rootPitchClass, 1, 9, 0) ?? findOnNeck(rootPitchClass, 1, 9, 1);
    const anchor = root ? Math.max(1, root.fret) : 3;
    const g3 = findOnNeck(rootPitchClass + thirdSemi, Math.max(1, anchor - 2), anchor + 3, 1)
      ?? findOnNeck(rootPitchClass + thirdSemi, 1, 12, 2);
    const g7 = findOnNeck(rootPitchClass + seventhSemi, Math.max(1, anchor - 1), anchor + 4, numStrings - 1);
    push(root, anchor, '1');
    push(g3, anchor, '3ª');
    push(g7, anchor, '7ª');
    return results;
  }

  // walking bass line: 1 -> 3 -> 5 -> approach (chromatic below next 4th)
  const root = findOnNeck(rootPitchClass, 1, 8, 0) ?? findOnNeck(rootPitchClass, 1, 8, 1);
  const anchor = root ? Math.max(1, root.fret - 1) : 2;
  const n3 = findOnNeck(rootPitchClass + thirdSemi, Math.max(1, anchor - 1), anchor + 3, 1);
  const n5 = findOnNeck(rootPitchClass + fifthSemi, Math.max(1, anchor), anchor + 4, Math.min(numStrings - 1, 2));
  const approach = findOnNeck(rootPitchClass + 4, Math.max(1, anchor), anchor + 5, Math.min(numStrings - 1, 2));
  push(root, anchor, 'T1');
  push(n3, anchor, 'T2');
  push(n5, anchor, 'T3');
  push(approach, anchor, 'Aprox');
  return results;
}