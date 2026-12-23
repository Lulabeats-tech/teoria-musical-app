// src/lib/pianoEngine.ts

export type Finger = 1 | 2 | 3 | 4 | 5;
export type Hand = 'RH' | 'LH';

export type PatternType =
  | 'linear_up_down'
  | 'thirds_step_up_down'
  | 'thirds_all_up_then_down'
  | 'broken_chords_up_down';

export interface PianoScaleOptions {
  rootMidi: number;
  scaleIntervals: number[];
  octaves?: 1 | 2;
  pattern?: PatternType;
  stepDuration?: number;
}

export interface PianoStep {
  midi: number;
  noteName: string;
  isBlack: boolean;
  duration: number;
  fingerRH: Finger;
  fingerLH: Finger;
  degree: number;
}

const BLACK_KEY_PCS = new Set<number>([1, 3, 6, 8, 10]);
const NOTE_NAMES_SHARP = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];

export function isBlackKey(midi: number): boolean {
  const pc = ((midi % 12) + 12) % 12;
  return BLACK_KEY_PCS.has(pc);
}

export function midiToNoteName(midi: number): string {
  const pc = ((midi % 12) + 12) % 12;
  const octave = Math.floor(midi / 12) - 1;
  return `${NOTE_NAMES_SHARP[pc]}${octave}`;
}

function degreeToMidi(degree: number, rootMidi: number, intervals: number[]): number {
  const n = intervals.length;
  const octave = Math.floor(degree / n);
  const idx = ((degree % n) + n) % n;
  return rootMidi + octave * 12 + intervals[idx];
}

function buildPattern(pattern: PatternType, scaleLength: number, octaves: number): number[] {
  const top = scaleLength * octaves;
  const result: number[] = [];

  switch (pattern) {
    case 'linear_up_down': {
      for (let i = 0; i <= top; i++) result.push(i);
      for (let i = top - 1; i >= 0; i--) result.push(i);
      break;
    }
    case 'thirds_step_up_down': {
      const up: number[] = [0];
      let c = 0;
      while (c + 2 <= top) {
        up.push(c + 2);
        if (c + 2 === top) break;
        if (c + 1 < top) up.push(c + 1);
        c++;
      }
      const down = [...up].reverse();
      if (down.length > 0 && up[up.length - 1] === down[0]) down.shift();
      result.push(...up, ...down);
      break;
    }
    case 'thirds_all_up_then_down': {
      const up: number[] = [];
      for (let i = 0; i <= top; i += 2) up.push(i);
      const down = [...up].reverse();
      if (down.length > 0 && up[up.length - 1] === down[0]) down.shift();
      result.push(...up, ...down);
      break;
    }
    case 'broken_chords_up_down': {
      const up: number[] = [];
      for (let oct = 0; oct < octaves; oct++) {
        const base = oct * scaleLength;
        up.push(base, base + 2, base + 4);
      }
      up.push(top);
      const filtered = up.filter((d) => d <= top);
      const down = [...filtered].reverse();
      if (down.length > 0 && filtered[filtered.length - 1] === down[0]) down.shift();
      result.push(...filtered, ...down);
      break;
    }
  }
  const deduped: number[] = [];
  for (const d of result) {
    if (deduped.length === 0 || deduped[deduped.length - 1] !== d) {
      deduped.push(d);
    }
  }
  if (deduped.length > 0 && deduped[deduped.length - 1] !== 0) {
    deduped.push(0);
  }
  return deduped;
}

function computeFingering(
  notes: number[],
  degrees: number[],
  scaleLength: number,
  hand: Hand
): Finger[] {
  const fingers: Finger[] = [];
  const n = notes.length;
  if (n === 0) return fingers;

  const isRH = hand === 'RH';
  const initialDir = n > 1 ? Math.sign(notes[1] - notes[0]) || 1 : 1;

  let prev: Finger;
  if (isRH) {
    if (initialDir >= 0) prev = isBlackKey(notes[0]) ? 2 : 1;
    else prev = isBlackKey(notes[0]) ? 4 : 5;
  } else {
    if (initialDir >= 0) prev = isBlackKey(notes[0]) ? 4 : 5;
    else prev = isBlackKey(notes[0]) ? 2 : 1;
  }
  fingers.push(prev);

  let internalCrossedThisOctave = false;
  let currentOctave = Math.floor(degrees[0] / scaleLength);

  for (let i = 1; i < n; i++) {
    const black = isBlackKey(notes[i]);
    const dir = Math.sign(notes[i] - notes[i - 1]) || 1;
    const octave = Math.floor(degrees[i] / scaleLength);
    const isOctaveNote = degrees[i] % scaleLength === 0 && degrees[i] > 0;

    if (octave !== currentOctave) {
      internalCrossedThisOctave = false;
      currentOctave = octave;
    }

    let f: Finger;
    if (dir === 0) f = prev;
    else if (isRH) {
      if (dir > 0) {
        if (prev === 5) { f = 1; internalCrossedThisOctave = false; }
        else if (isOctaveNote) { f = Math.min((prev + 1) as number, 5) as Finger; }
        else if ((prev === 3 || prev === 4) && !black && !internalCrossedThisOctave && i < n - 1) {
          f = 1; internalCrossedThisOctave = true;
        } else { f = Math.min((prev + 1) as number, 5) as Finger; }
      } else {
        if (prev === 1) { f = 3; internalCrossedThisOctave = true; }
        else if (isOctaveNote) { f = Math.max((prev - 1) as number, 1) as Finger; }
        else { f = Math.max((prev - 1) as number, 1) as Finger; }
      }
    } else {
      if (dir > 0) {
        if (prev === 1) { f = 3; internalCrossedThisOctave = true; }
        else if (isOctaveNote) { f = Math.max((prev - 1) as number, 1) as Finger; }
        else { f = Math.max((prev - 1) as number, 1) as Finger; }
      } else {
        if (prev === 5) { f = 1; internalCrossedThisOctave = false; }
        else if (isOctaveNote) { f = Math.min((prev + 1) as number, 5) as Finger; }
        else if ((prev === 3 || prev === 4) && !black && !internalCrossedThisOctave && i < n - 1) {
          f = 1; internalCrossedThisOctave = true;
        } else { f = Math.min((prev + 1) as number, 5) as Finger; }
      }
    }

    if (f < 1) f = 1;
    if (f > 5) f = 5;
    if (f === 1 && black) f = 2;

    fingers.push(f);
    prev = f;
  }
  return fingers;
}

export function generatePianoSequence(options: PianoScaleOptions): PianoStep[] {
  const {
    rootMidi,
    scaleIntervals,
    octaves = 1,
    pattern = 'linear_up_down',
    stepDuration = 0.5,
  } = options;

  if (scaleIntervals.length === 0) return [];

  const scaleLength = scaleIntervals.length;
  const degreeSequence = buildPattern(pattern, scaleLength, octaves);
  const notes = degreeSequence.map((d) => degreeToMidi(d, rootMidi, scaleIntervals));
  const fingersRH = computeFingering(notes, degreeSequence, scaleLength, 'RH');
  const fingersLH = computeFingering(notes, degreeSequence, scaleLength, 'LH');

  return notes.map((midi, i) => ({
    midi,
    noteName: midiToNoteName(midi),
    isBlack: isBlackKey(midi),
    duration: stepDuration,
    fingerRH: fingersRH[i],
    fingerLH: fingersLH[i],
    degree: degreeSequence[i],
  }));
}

function encodeVLQ(value: number): number[] {
  const bytes: number[] = [value & 0x7f];
  let v = value >> 7;
  while (v > 0) {
    bytes.unshift((v & 0x7f) | 0x80);
    v >>= 7;
  }
  return bytes;
}

export function exportSequenceToMidi(steps: PianoStep[], bpm: number): Blob {
  const TICKS_PER_BEAT = 480;
  const microsecondsPerBeat = Math.round(60_000_000 / Math.max(1, bpm));
  const trackData: number[] = [];

  trackData.push(...encodeVLQ(0));
  trackData.push(0xff, 0x51, 0x03);
  trackData.push((microsecondsPerBeat >> 16) & 0xff);
  trackData.push((microsecondsPerBeat >> 8) & 0xff);
  trackData.push(microsecondsPerBeat & 0xff);

  trackData.push(...encodeVLQ(0));
  trackData.push(0xc0, 0x00);

  const velocity = 80;
  for (const step of steps) {
    const ticks = Math.max(1, Math.round(TICKS_PER_BEAT * step.duration));
    trackData.push(...encodeVLQ(0));
    trackData.push(0x90, step.midi & 0x7f, velocity);
    trackData.push(...encodeVLQ(ticks));
    trackData.push(0x80, step.midi & 0x7f, 0x00);
  }

  trackData.push(...encodeVLQ(0));
  trackData.push(0xff, 0x2f, 0x00);

  const headerChunk: number[] = [
    0x4d, 0x54, 0x68, 0x64,
    0x00, 0x00, 0x00, 0x06,
    0x00, 0x00,
    0x00, 0x01,
    (TICKS_PER_BEAT >> 8) & 0xff,
    TICKS_PER_BEAT & 0xff,
  ];

  const trackLength = trackData.length;
  const trackChunk: number[] = [
    0x4d, 0x54, 0x72, 0x6b,
    (trackLength >> 24) & 0xff,
    (trackLength >> 16) & 0xff,
    (trackLength >> 8) & 0xff,
    trackLength & 0xff,
    ...trackData,
  ];

  const bytes = new Uint8Array([...headerChunk, ...trackChunk]);
  return new Blob([bytes], { type: 'audio/midi' });
}

export function downloadMidiBlob(blob: Blob, filename = 'exercise.mid'): void {
  if (typeof document === 'undefined') return;
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}