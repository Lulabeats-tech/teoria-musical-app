// Web Audio synthesizer for piano playback and ear training (no external assets required)

let audioCtx: AudioContext | null = null;

function getContext(): AudioContext {
  if (!audioCtx) {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    audioCtx = new AudioCtx();
  }
  if (audioCtx.state === "suspended") {
    void audioCtx.resume();
  }
  return audioCtx;
}

export function midiToFreq(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

export function playPianoNote(midi: number, duration = 1.15, startOffset = 0, gainPeak = 0.22): void {
  const ctx = getContext();
  const now = ctx.currentTime + startOffset;
  const freq = midiToFreq(midi);

  const master = ctx.createGain();
  master.gain.setValueAtTime(0.0001, now);
  master.gain.linearRampToValueAtTime(gainPeak, now + 0.012);
  master.gain.exponentialRampToValueAtTime(gainPeak * 0.42, now + 0.16);
  master.gain.exponentialRampToValueAtTime(0.0001, now + duration);

  const filter = ctx.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.setValueAtTime(Math.min(4800, freq * 8), now);
  filter.frequency.exponentialRampToValueAtTime(Math.max(420, freq * 2.2), now + duration * 0.9);

  // Fundamental + warm second harmonic for clean upright/grand timbre
  const osc1 = ctx.createOscillator();
  osc1.type = "triangle";
  osc1.frequency.setValueAtTime(freq, now);

  const osc2 = ctx.createOscillator();
  osc2.type = "sine";
  osc2.frequency.setValueAtTime(freq * 2, now);
  const g2 = ctx.createGain();
  g2.gain.setValueAtTime(0.28, now);

  osc1.connect(filter);
  osc2.connect(g2);
  g2.connect(filter);
  filter.connect(master);
  master.connect(ctx.destination);

  osc1.start(now);
  osc2.start(now);
  osc1.stop(now + duration + 0.04);
  osc2.stop(now + duration + 0.04);
}

export function playChord(midis: number[], duration = 1.6, arpeggiateStep = 0): void {
  const peak = Math.min(0.2, 0.55 / Math.max(midis.length, 1));
  midis.forEach((m, i) => {
    playPianoNote(m, duration, i * arpeggiateStep, peak);
  });
}

export function playTimedSequence(steps: Array<{ midis: number[]; duration?: number; offset: number }>): void {
  steps.forEach((s) => {
    const peak = Math.min(0.2, 0.55 / Math.max(s.midis.length, 1));
    s.midis.forEach((m) => playPianoNote(m, s.duration ?? 0.9, s.offset, peak));
  });
}

export const NOTE_NAMES = ["C", "D♭", "D", "E♭", "E", "F", "G♭", "G", "A♭", "A", "B♭", "B"];
export const NOTE_NAMES_ES = ["Do", "Re♭", "Re", "Mi♭", "Mi", "Fa", "Sol♭", "Sol", "La♭", "La", "Si♭", "Si"];

export interface PresetDef {
  id: string;
  label: string;
  intervals: number[];
  desc: string;
}

export const CHORD_PRESETS: PresetDef[] = [
  { id: "maj", label: "Tríada Mayor", intervals: [0, 4, 7], desc: "1 · 3 · 5" },
  { id: "min", label: "Tríada Menor", intervals: [0, 3, 7], desc: "1 · ♭3 · 5" },
  { id: "maj7", label: "Maj7", intervals: [0, 4, 7, 11], desc: "1 · 3 · 5 · 7" },
  { id: "m7", label: "m7", intervals: [0, 3, 7, 10], desc: "1 · ♭3 · 5 · ♭7" },
  { id: "dom7", label: "7 (Dominante)", intervals: [0, 4, 7, 10], desc: "1 · 3 · 5 · ♭7" },
  { id: "m7b5", label: "m7♭5", intervals: [0, 3, 6, 10], desc: "1 · ♭3 · ♭5 · ♭7" },
  { id: "dim7", label: "°7 (Disminuido)", intervals: [0, 3, 6, 9], desc: "1 · ♭3 · ♭5 · ♭♭7" },
  { id: "maj9", label: "Maj9 (sin 5ª)", intervals: [0, 4, 11, 14], desc: "1 · 3 · 7 · 9" },
  { id: "m9", label: "m9 (pos. A)", intervals: [0, 3, 10, 14], desc: "1 · ♭3 · ♭7 · 9" },
  { id: "7alt", label: "7alt (♭9, #11)", intervals: [0, 4, 10, 13, 18], desc: "1 · 3 · ♭7 · ♭9 · ♯11" },
  { id: "quartal", label: "Cuartal (So What)", intervals: [0, 5, 10, 15, 19], desc: "1 · 4 · ♭7 · ♭3 · 5" }
];

export const SCALE_PRESETS: PresetDef[] = [
  { id: "ionian", label: "Jónico (Mayor)", intervals: [0, 2, 4, 5, 7, 9, 11, 12], desc: "T T S T T T S" },
  { id: "dorian", label: "Dórico", intervals: [0, 2, 3, 5, 7, 9, 10, 12], desc: "T S T T T S T" },
  { id: "phrygian", label: "Frigio", intervals: [0, 1, 3, 5, 7, 8, 10, 12], desc: "S T T T S T T" },
  { id: "lydian", label: "Lidio", intervals: [0, 2, 4, 6, 7, 9, 11, 12], desc: "T T T S T T S" },
  { id: "mixolydian", label: "Mixolidio", intervals: [0, 2, 4, 5, 7, 9, 10, 12], desc: "T T S T T S T" },
  { id: "aeolian", label: "Eólico (Menor nat.)", intervals: [0, 2, 3, 5, 7, 8, 10, 12], desc: "T S T T S T T" },
  { id: "locrian", label: "Locrio", intervals: [0, 1, 3, 5, 6, 8, 10, 12], desc: "S T T S T T T" },
  { id: "melmin", label: "Menor melódica", intervals: [0, 2, 3, 5, 7, 9, 11, 12], desc: "1 · 2 · ♭3 · 4 · 5 · 6 · 7" },
  { id: "harmmin", label: "Menor armónica", intervals: [0, 2, 3, 5, 7, 8, 11, 12], desc: "1 · 2 · ♭3 · 4 · 5 · ♭6 · 7" },
  { id: "pentmin", label: "Pentatónica menor", intervals: [0, 3, 5, 7, 10, 12], desc: "1 · ♭3 · 4 · 5 · ♭7" },
  { id: "bebopdom", label: "Bebop dominante", intervals: [0, 2, 4, 5, 7, 9, 10, 11, 12], desc: "Mixolidio + 7ª mayor" },
  { id: "augmented", label: "Aumentada simétrica", intervals: [0, 3, 4, 7, 8, 11, 12], desc: "3ªm + S alternados" },
  { id: "dimhw", label: "Disminuida (S–T)", intervals: [0, 1, 3, 4, 6, 7, 9, 10, 12], desc: "S y T alternados" }
];

export const EAR_INTERVALS: Array<{ id: string; label: string; semitones: number; basic: boolean }> = [
  { id: "m2", label: "2ª menor", semitones: 1, basic: false },
  { id: "M2", label: "2ª mayor", semitones: 2, basic: true },
  { id: "m3", label: "3ª menor", semitones: 3, basic: true },
  { id: "M3", label: "3ª mayor", semitones: 4, basic: true },
  { id: "P4", label: "4ª justa", semitones: 5, basic: true },
  { id: "TT", label: "Tritono (4ª# / 5ª♭)", semitones: 6, basic: false },
  { id: "P5", label: "5ª justa", semitones: 7, basic: true },
  { id: "m6", label: "6ª menor", semitones: 8, basic: false },
  { id: "M6", label: "6ª mayor", semitones: 9, basic: false },
  { id: "m7", label: "7ª menor", semitones: 10, basic: false },
  { id: "M7", label: "7ª mayor", semitones: 11, basic: false },
  { id: "P8", label: "8ª justa", semitones: 12, basic: true }
];

export const EAR_CHORDS: Array<{ id: string; label: string; intervals: number[]; basic: boolean }> = [
  { id: "maj", label: "Mayor", intervals: [0, 4, 7], basic: true },
  { id: "min", label: "Menor", intervals: [0, 3, 7], basic: true },
  { id: "dim", label: "Disminuido", intervals: [0, 3, 6], basic: true },
  { id: "aug", label: "Aumentado", intervals: [0, 4, 8], basic: false },
  { id: "maj7", label: "Maj7", intervals: [0, 4, 7, 11], basic: false },
  { id: "m7", label: "m7", intervals: [0, 3, 7, 10], basic: false },
  { id: "dom7", label: "7 (Dominante)", intervals: [0, 4, 7, 10], basic: false },
  { id: "m7b5", label: "m7♭5", intervals: [0, 3, 6, 10], basic: false }
];

export const EAR_CADENCES: Array<{ id: string; label: string; steps: number[][]; basic: boolean }> = [
  { id: "II-V-I", label: "II–V–I mayor", steps: [[2, 5, 9, 12], [7, 11, 14, 17], [0, 4, 7, 11]], basic: true },
  { id: "I-IV-V-I", label: "I–IV–V–I", steps: [[0, 4, 7], [5, 9, 12], [7, 11, 14], [0, 4, 7]], basic: true },
  { id: "ii-V-i", label: "ii°–V7–i menor", steps: [[2, 5, 8, 12], [7, 11, 14, 17], [0, 3, 7, 10]], basic: false },
  { id: "I-vi-IV-V", label: "I–vi–IV–V", steps: [[0, 4, 7], [9, 12, 16], [5, 9, 12], [7, 11, 14]], basic: true },
  { id: "IV-iv-I", label: "IV–iv–I (Interc. modal)", steps: [[5, 9, 12], [5, 8, 12], [0, 4, 7]], basic: false },
  { id: "bVI-bVII-I", label: "♭VI–♭VII–I", steps: [[8, 12, 15], [10, 14, 17], [0, 4, 7]], basic: false }
];
