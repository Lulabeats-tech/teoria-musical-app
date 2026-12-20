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
  | 'diag_tr_bl';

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

function computeFinger(fret: number, anchorFret: number, isBass: boolean): 0 | 1 | 2 | 3 | 4 {
  if (fret === 0) return 0;
  const offset = fret - anchorFret;

  if (isBass && anchorFret <= 4) {
    if (offset <= 0) return 1;
    if (offset === 1) return 2;
    return 4;
  }

  if (offset <= 0) return 1;
  if (offset === 1) return 2;
  if (offset === 2) return 3;
  return 4;
}

export function generateFretboardPattern(
  rootPitchClass: number,
  scaleIntervals: number[],
  instrument: InstrumentPreset,
  system: FingeringSystem,
  maxFrets = 24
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
      finger: computeFinger(n.fret, Math.max(1, n.fret - 1), isBass),
      sequenceOrder: idx,
    }));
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
            finger: computeFinger(sn.fret, anchorFret, isBass),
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
            finger: computeFinger(sn.fret, adjustedAnchor, isBass),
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
            finger: computeFinger(sn.fret, anchorFret, isBass),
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