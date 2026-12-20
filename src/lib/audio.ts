// Web Audio synthesizer for piano playback, ear training, metronome, drone, and progressions

let audioCtx: AudioContext | null = null;
let droneNodes: { oscs: OscillatorNode[]; master: GainNode } | null = null;

function getContext(): AudioContext | null {
  try {
    if (!audioCtx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      audioCtx = new AudioCtx();
    }
    if (audioCtx.state === "suspended") {
      void audioCtx.resume().catch(() => {});
    }
    return audioCtx;
  } catch {
    return null;
  }
}

export function midiToFreq(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

export function playFreqNote(
  freq: number,
  duration = 1.15,
  startOffset = 0,
  gainPeak = 0.2
): void {
  const ctx = getContext();
  if (!ctx || !Number.isFinite(freq) || freq <= 20) return;
  const now = ctx.currentTime + Math.max(0, startOffset);

  const master = ctx.createGain();
  master.gain.setValueAtTime(0.0001, now);
  master.gain.linearRampToValueAtTime(gainPeak, now + 0.014);
  master.gain.exponentialRampToValueAtTime(Math.max(0.0002, gainPeak * 0.45), now + 0.16);
  master.gain.exponentialRampToValueAtTime(0.0001, now + Math.max(0.22, duration));

  const filter = ctx.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.setValueAtTime(Math.min(5200, freq * 7), now);
  filter.frequency.exponentialRampToValueAtTime(Math.max(420, freq * 2.2), now + duration * 0.9);

  const osc1 = ctx.createOscillator();
  osc1.type = "triangle";
  osc1.frequency.setValueAtTime(freq, now);

  const osc2 = ctx.createOscillator();
  osc2.type = "sine";
  osc2.frequency.setValueAtTime(freq * 2, now);
  const g2 = ctx.createGain();
  g2.gain.setValueAtTime(0.22, now);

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

export function playFreqChord(freqs: number[], duration = 1.6, arpeggiateStep = 0): void {
  const peak = Math.min(0.18, 0.52 / Math.max(freqs.length, 1));
  freqs.forEach((f, i) => {
    playFreqNote(f, duration, i * arpeggiateStep, peak);
  });
}

export function playPianoNote(
  midi: number,
  duration = 1.15,
  startOffset = 0,
  gainPeak = 0.22
): void {
  const ctx = getContext();
  if (!ctx) return;
  const now = ctx.currentTime + Math.max(0, startOffset);
  const freq = midiToFreq(midi);

  const master = ctx.createGain();
  master.gain.setValueAtTime(0.0001, now);
  master.gain.linearRampToValueAtTime(gainPeak, now + 0.012);
  master.gain.exponentialRampToValueAtTime(Math.max(0.0002, gainPeak * 0.42), now + 0.16);
  master.gain.exponentialRampToValueAtTime(0.0001, now + Math.max(0.2, duration));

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

export function playMetronomeClick(accent = false, gainLevel = 0.25): void {
  const ctx = getContext();
  if (!ctx) return;
  const now = ctx.currentTime;

  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = "triangle";
  osc.frequency.setValueAtTime(accent ? 1320 : 880, now);
  osc.frequency.exponentialRampToValueAtTime(accent ? 660 : 440, now + 0.035);

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(accent ? gainLevel : gainLevel * 0.62, now + 0.003);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.065);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.08);
}

export function startDrone(rootPc: number, includeFifth = true, volume = 0.14): void {
  stopDrone();
  const ctx = getContext();
  if (!ctx) return;
  const now = ctx.currentTime;

  const master = ctx.createGain();
  master.gain.setValueAtTime(0.0001, now);
  master.gain.linearRampToValueAtTime(volume, now + 0.22);

  const filter = ctx.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.setValueAtTime(640, now);

  const rootMidi = 36 + (rootPc % 12); // C2..B2 warm register
  const freqs = [midiToFreq(rootMidi), midiToFreq(rootMidi + 12)];
  if (includeFifth) freqs.push(midiToFreq(rootMidi + 7));

  const oscs: OscillatorNode[] = freqs.map((f, i) => {
    const osc = ctx.createOscillator();
    osc.type = i === 0 ? "sawtooth" : "triangle";
    osc.frequency.setValueAtTime(f, now);
    const g = ctx.createGain();
    g.gain.setValueAtTime(i === 0 ? 0.34 : i === 1 ? 0.26 : 0.18, now);
    osc.connect(g);
    g.connect(filter);
    osc.start(now);
    return osc;
  });

  filter.connect(master);
  master.connect(ctx.destination);
  droneNodes = { oscs, master };
}

export function updateDroneVolume(volume: number): void {
  if (!droneNodes || !audioCtx) return;
  droneNodes.master.gain.setTargetAtTime(volume, audioCtx.currentTime, 0.05);
}

export function stopDrone(): void {
  if (!droneNodes || !audioCtx) return;
  const { oscs, master } = droneNodes;
  droneNodes = null;
  try {
    const now = audioCtx.currentTime;
    master.gain.cancelScheduledValues(now);
    master.gain.setValueAtTime(Math.max(0.0001, master.gain.value), now);
    master.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);
    oscs.forEach((osc) => {
      try {
        osc.stop(now + 0.22);
      } catch {
        // Already stopped
      }
    });
  } catch {
    // Ignore context teardown errors
  }
}

export function playChord(midis: number[], duration = 1.6, arpeggiateStep = 0): void {
  const peak = Math.min(0.2, 0.55 / Math.max(midis.length, 1));
  midis.forEach((m, i) => {
    playPianoNote(m, duration, i * arpeggiateStep, peak);
  });
}

export function playTimedSequence(
  steps: Array<{ midis: number[]; duration?: number; offset: number }>
): void {
  steps.forEach((s) => {
    const peak = Math.min(0.2, 0.55 / Math.max(s.midis.length, 1));
    s.midis.forEach((m) => playPianoNote(m, s.duration ?? 0.9, s.offset, peak));
  });
}

export type GrooveStyle = "pad" | "swing" | "tango" | "bossa";

export function playBassNote(midi: number, duration = 0.45, startOffset = 0, gainPeak = 0.24): void {
  const ctx = getContext();
  if (!ctx) return;
  const now = ctx.currentTime + Math.max(0, startOffset);
  const freq = midiToFreq(midi);

  const master = ctx.createGain();
  master.gain.setValueAtTime(0.0001, now);
  master.gain.linearRampToValueAtTime(gainPeak, now + 0.015);
  master.gain.exponentialRampToValueAtTime(Math.max(0.0002, gainPeak * 0.45), now + 0.14);
  master.gain.exponentialRampToValueAtTime(0.0001, now + Math.max(0.18, duration));

  const filter = ctx.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.setValueAtTime(Math.min(1100, freq * 5), now);
  filter.frequency.exponentialRampToValueAtTime(Math.max(200, freq * 1.8), now + duration * 0.85);

  const osc = ctx.createOscillator();
  osc.type = "triangle";
  osc.frequency.setValueAtTime(freq, now);

  const sub = ctx.createOscillator();
  sub.type = "sine";
  sub.frequency.setValueAtTime(freq, now);
  const subG = ctx.createGain();
  subG.gain.setValueAtTime(0.4, now);

  osc.connect(filter);
  sub.connect(subG);
  subG.connect(filter);
  filter.connect(master);
  master.connect(ctx.destination);

  osc.start(now);
  sub.start(now);
  osc.stop(now + duration + 0.04);
  sub.stop(now + duration + 0.04);
}

export function playHiHat(startOffset = 0, gainLevel = 0.08, open = false): void {
  const ctx = getContext();
  if (!ctx) return;
  const now = ctx.currentTime + Math.max(0, startOffset);
  const dur = open ? 0.14 : 0.048;
  const bufferSize = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < bufferSize; i++) {
    data[i] = Math.random() * 2 - 1;
  }

  const noise = ctx.createBufferSource();
  noise.buffer = buffer;

  const filter = ctx.createBiquadFilter();
  filter.type = "highpass";
  filter.frequency.setValueAtTime(open ? 5200 : 7200, now);

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(gainLevel, now + 0.004);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

  noise.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);
  noise.start(now);
  noise.stop(now + dur + 0.01);
}

export function playGrooveChordSegment(
  groove: GrooveStyle,
  midis: number[],
  beats: number,
  bpm: number,
  nextRootMidi?: number
): void {
  const secPerBeat = 60 / Math.max(40, bpm);
  const durSec = beats * secPerBeat;
  if (midis.length === 0) return;

  const bassMidi = Math.min(...midis);
  const upperMidis = midis.length > 1 ? midis.slice(1) : midis;
  const upperPeak = Math.min(0.16, 0.44 / Math.max(upperMidis.length, 1));
  const targetBass = nextRootMidi ?? bassMidi + 5;

  if (groove === "pad") {
    playChord(midis, Math.min(2.9, durSec * 0.94), 0.018);
    playMetronomeClick(true, 0.12);
    return;
  }

  if (groove === "swing") {
    // Walking bass quarter notes
    const walkSteps = [0, 4, 7, targetBass - bassMidi > 0 ? targetBass - bassMidi - 1 : targetBass - bassMidi + 1];
    for (let b = 0; b < beats; b++) {
      const offset = b * secPerBeat;
      const wSemi = walkSteps[b % walkSteps.length];
      playBassNote(b === 0 ? bassMidi : bassMidi + wSemi, secPerBeat * 0.9, offset, b === 0 ? 0.25 : 0.21);
      // Ride cymbal swing pattern (spang-a-lang)
      playHiHat(offset, b % 2 === 1 ? 0.075 : 0.045, b % 2 === 1);
      if (b % 2 === 1) {
        playHiHat(offset + secPerBeat * 0.66, 0.036, false);
      }
      // Syncopated comping stabs on beat 1 and the "and" of 2 (and "and" of 6)
      if (b % 4 === 0) {
        upperMidis.forEach((m) => playPianoNote(m, secPerBeat * 0.62, offset, upperPeak));
      } else if (b % 4 === 2) {
        const stabOffset = offset - secPerBeat * 0.34;
        upperMidis.forEach((m) => playPianoNote(m, secPerBeat * 0.55, Math.max(0, stabOffset), upperPeak * 0.85));
      }
    }
    return;
  }

  if (groove === "tango") {
    // Classic 3-3-2 / marcato en 4 hybrid feel
    for (let b = 0; b < beats; b++) {
      const offset = b * secPerBeat;
      const isAccent = b % 4 === 0 || b % 4 === 1.5 || b % 4 === 3;
      playBassNote(b % 4 === 2 ? bassMidi + 7 : bassMidi, secPerBeat * 0.45, offset, b % 2 === 0 ? 0.26 : 0.18);
      if (b % 4 === 0) {
        // Strong 3-3-2 accent hits: 0, 1.5, 3
        [0, 1.5, 3].forEach((pos) => {
          if (pos < beats - b) {
            const pOff = offset + pos * secPerBeat;
            upperMidis.forEach((m) => playPianoNote(m, secPerBeat * 0.36, pOff, upperPeak * (pos === 0 ? 1.05 : 0.85)));
            playHiHat(pOff, isAccent ? 0.065 : 0.04, false);
          }
        });
      }
      playMetronomeClick(b % 4 === 0, 0.08);
    }
    return;
  }

  // bossa nova
  for (let b = 0; b < beats; b++) {
    const offset = b * secPerBeat;
    if (b % 2 === 0) {
      playBassNote(bassMidi, secPerBeat * 1.1, offset, 0.23);
    } else {
      playBassNote(bassMidi + 7, secPerBeat * 0.85, offset + secPerBeat * 0.5, 0.19);
    }
    playHiHat(offset, 0.032, false);
    playHiHat(offset + secPerBeat * 0.5, 0.025, false);
    // Clave-inspired bossa comping inside each 4-beat bar
    if (b % 4 === 0) {
      [0, 1.5, 3].forEach((pos) => {
        if (pos < beats - b) {
          upperMidis.forEach((m) => playPianoNote(m, secPerBeat * 0.52, offset + pos * secPerBeat, upperPeak * 0.85));
        }
      });
    }
  }
}

export const NOTE_NAMES = ["C", "D♭", "D", "E♭", "E", "F", "G♭", "G", "A♭", "A", "B♭", "B"];
export const NOTE_NAMES_ES = ["Do", "Re♭", "Re", "Mi♭", "Mi", "Fa", "Sol♭", "Sol", "La♭", "La", "Si♭", "Si"];
export const CIRCLE_OF_FOURTHS = [0, 5, 10, 3, 8, 1, 6, 11, 4, 9, 2, 7];

export interface PresetDef {
  id: string;
  label: string;
  intervals: number[];
  desc: string;
}

export const CHORD_PRESETS: PresetDef[] = [
  { id: "maj", label: "Tríada Mayor", intervals: [0, 4, 7], desc: "1 · 3 · 5" },
  { id: "min", label: "Tríada Menor", intervals: [0, 3, 7], desc: "1 · ♭3 · 5" },
  { id: "aug", label: "Aumentado (aug)", intervals: [0, 4, 8], desc: "1 · 3 · ♯5" },
  { id: "dim", label: "Disminuido (dim)", intervals: [0, 3, 6], desc: "1 · ♭3 · ♭5" },
  { id: "sus2", label: "sus2", intervals: [0, 2, 7], desc: "1 · 2 · 5" },
  { id: "sus4", label: "sus4", intervals: [0, 5, 7], desc: "1 · 4 · 5" },
  { id: "maj7", label: "Maj7", intervals: [0, 4, 7, 11], desc: "1 · 3 · 5 · 7" },
  { id: "m7", label: "m7", intervals: [0, 3, 7, 10], desc: "1 · ♭3 · 5 · ♭7" },
  { id: "dom7", label: "7 (Dominante)", intervals: [0, 4, 7, 10], desc: "1 · 3 · 5 · ♭7" },
  { id: "m7b5", label: "m7♭5 (ø7)", intervals: [0, 3, 6, 10], desc: "1 · ♭3 · ♭5 · ♭7" },
  { id: "dim7", label: "°7 (Disminuido)", intervals: [0, 3, 6, 9], desc: "1 · ♭3 · ♭5 · ♭♭7" },
  { id: "mmaj7", label: "m(Δ7)", intervals: [0, 3, 7, 11], desc: "1 · ♭3 · 5 · 7" },
  { id: "maj6", label: "6", intervals: [0, 4, 7, 9], desc: "1 · 3 · 5 · 6" },
  { id: "min6", label: "m6", intervals: [0, 3, 7, 9], desc: "1 · ♭3 · 5 · 6" },
  { id: "7sus4", label: "7sus4", intervals: [0, 5, 7, 10], desc: "1 · 4 · 5 · ♭7" },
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
  { id: "harmmaj", label: "Mayor armónica", intervals: [0, 2, 4, 5, 7, 8, 11, 12], desc: "1 · 2 · 3 · 4 · 5 · ♭6 · 7" },
  { id: "dblharm", label: "Doble armónica (Bizantina)", intervals: [0, 1, 4, 5, 7, 8, 11, 12], desc: "1 · ♭2 · 3 · 4 · 5 · ♭6 · 7" },
  { id: "hungmin", label: "Húngara menor", intervals: [0, 2, 3, 6, 7, 8, 11, 12], desc: "1 · 2 · ♭3 · ♯4 · 5 · ♭6 · 7" },
  { id: "hungmaj", label: "Húngara mayor", intervals: [0, 3, 4, 6, 7, 9, 10, 12], desc: "1 · ♯2 · 3 · ♯4 · 5 · 6 · ♭7" },
  { id: "neapmin", label: "Napolitana menor", intervals: [0, 1, 3, 5, 7, 8, 11, 12], desc: "1 · ♭2 · ♭3 · 4 · 5 · ♭6 · 7" },
  { id: "neapmaj", label: "Napolitana mayor", intervals: [0, 1, 3, 5, 7, 9, 11, 12], desc: "1 · ♭2 · 3 · 4 · 5 · 6 · 7" },
  { id: "pentmaj", label: "Pentatónica mayor", intervals: [0, 2, 4, 7, 9, 12], desc: "1 · 2 · 3 · 5 · 6" },
  { id: "pentmin", label: "Pentatónica menor", intervals: [0, 3, 5, 7, 10, 12], desc: "1 · ♭3 · 4 · 5 · ♭7" },
  { id: "blues", label: "Blues", intervals: [0, 3, 5, 6, 7, 10, 12], desc: "1 · ♭3 · 4 · ♯4 · 5 · ♭7" },
  { id: "lyddom", label: "Lidia dominante", intervals: [0, 2, 4, 6, 7, 9, 10, 12], desc: "1 · 2 · 3 · ♯4 · 5 · 6 · ♭7" },
  { id: "altered", label: "Alterada (Superlocria)", intervals: [0, 1, 3, 4, 6, 8, 10, 12], desc: "1 · ♭2 · ♭3 · ♭4 · ♭5 · ♭6 · ♭7" },
  { id: "phrygdom", label: "Frigia dominante (Española)", intervals: [0, 1, 4, 5, 7, 8, 10, 12], desc: "1 · ♭2 · 3 · 4 · 5 · ♭6 · ♭7" },
  { id: "wholetone", label: "Tonos enteros", intervals: [0, 2, 4, 6, 8, 10, 12], desc: "T T T T T T" },
  { id: "bebopmaj", label: "Bebop mayor", intervals: [0, 2, 4, 5, 7, 8, 9, 11, 12], desc: "Mayor + ♯5/♭6" },
  { id: "bebopdom", label: "Bebop dominante", intervals: [0, 2, 4, 5, 7, 9, 10, 11, 12], desc: "Mixolidio + 7ª mayor" },
  { id: "bebopmin", label: "Bebop menor (Dórica)", intervals: [0, 2, 3, 4, 5, 7, 9, 10, 12], desc: "Dórico + 3ª mayor" },
  { id: "bh_maj6dim", label: "Barry Harris 6ª disminuida (Mayor)", intervals: [0, 2, 4, 5, 7, 8, 9, 11, 12], desc: "1 · 2 · 3 · 4 · 5 · ♭6 · 6 · 7" },
  { id: "bh_min6dim", label: "Barry Harris m6 disminuida (Menor)", intervals: [0, 2, 3, 5, 7, 8, 9, 11, 12], desc: "1 · 2 · ♭3 · 4 · 5 · ♭6 · 6 · 7" },
  { id: "augmented", label: "Aumentada simétrica", intervals: [0, 3, 4, 7, 8, 11, 12], desc: "3ªm + S alternados" },
  { id: "dimhw", label: "Disminuida (S–T)", intervals: [0, 1, 3, 4, 6, 7, 9, 10, 12], desc: "S y T alternados" },
  { id: "chromatic", label: "Cromática (12 notas)", intervals: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], desc: "12 semitonos" }
];

export interface ProgressionChord {
  degree: string;
  suffix: string;
  rootOffset: number;
  voicing: number[]; // relative to key root midi
  beats: number;
}

export interface ProgressionPreset {
  id: string;
  label: string;
  desc: string;
  chords: ProgressionChord[];
}

export const PROGRESSION_PRESETS: ProgressionPreset[] = [
  {
    id: "ii_v_i_maj",
    label: "II–V–I Mayor",
    desc: "Cadencia jazz fundamental en 4 compases",
    chords: [
      { degree: "ii7", suffix: "m7", rootOffset: 2, voicing: [-10, 2, 5, 9, 12], beats: 4 },
      { degree: "V7", suffix: "7", rootOffset: 7, voicing: [-5, 5, 9, 11, 14], beats: 4 },
      { degree: "IΔ7", suffix: "maj7", rootOffset: 0, voicing: [-12, 4, 7, 11, 14], beats: 8 }
    ]
  },
  {
    id: "ii_v_i_min",
    label: "iiø–V7alt–i Menor",
    desc: "Cadencia menor con 5ª bemol y dominante alterado",
    chords: [
      { degree: "iiø", suffix: "m7♭5", rootOffset: 2, voicing: [-10, 2, 5, 8, 12], beats: 4 },
      { degree: "V7alt", suffix: "7(♭9)", rootOffset: 7, voicing: [-5, 5, 8, 11, 15], beats: 4 },
      { degree: "im7", suffix: "m7", rootOffset: 0, voicing: [-12, 3, 7, 10, 14], beats: 8 }
    ]
  },
  {
    id: "turnaround",
    label: "Turnaround I–VI–II–V",
    desc: "Ciclo clásico de standards y Rhythm Changes",
    chords: [
      { degree: "IΔ7", suffix: "maj7", rootOffset: 0, voicing: [-12, 4, 7, 11], beats: 4 },
      { degree: "VI7", suffix: "7", rootOffset: 9, voicing: [-3, 7, 10, 13], beats: 4 },
      { degree: "ii7", suffix: "m7", rootOffset: 2, voicing: [-10, 5, 9, 12], beats: 4 },
      { degree: "V7", suffix: "7", rootOffset: 7, voicing: [-5, 5, 9, 11], beats: 4 }
    ]
  },
  {
    id: "modal_dorian",
    label: "Vamp Dórico (i7 → IV7)",
    desc: "Colores modales y voicings cuartales tipo So What",
    chords: [
      { degree: "i7", suffix: "m7", rootOffset: 0, voicing: [-12, 3, 7, 10, 14], beats: 4 },
      { degree: "IV7", suffix: "7", rootOffset: 5, voicing: [-7, 3, 5, 9, 14], beats: 4 }
    ]
  },
  {
    id: "blues_jazz",
    label: "Blues Jazz (4 compases base)",
    desc: "Esqueleto I7–IV7–I7–V7 para improvisar en las 12 tonalidades",
    chords: [
      { degree: "I7", suffix: "7", rootOffset: 0, voicing: [-12, 4, 10, 14], beats: 4 },
      { degree: "IV7", suffix: "7", rootOffset: 5, voicing: [-7, 3, 9, 12], beats: 4 },
      { degree: "I7", suffix: "7", rootOffset: 0, voicing: [-12, 4, 10, 14], beats: 4 },
      { degree: "V7", suffix: "7", rootOffset: 7, voicing: [-5, 5, 11, 14], beats: 4 }
    ]
  },
  {
    id: "tango_minor",
    label: "Cadencia Tanguera (i – iv – V7 – i)",
    desc: "Movimiento armónico típico del tango menor",
    chords: [
      { degree: "i", suffix: "m", rootOffset: 0, voicing: [-12, 3, 7, 12], beats: 4 },
      { degree: "iv", suffix: "m6", rootOffset: 5, voicing: [-7, 2, 5, 8], beats: 4 },
      { degree: "V7", suffix: "7", rootOffset: 7, voicing: [-5, 5, 7, 11], beats: 4 },
      { degree: "i", suffix: "m", rootOffset: 0, voicing: [-12, 3, 7, 12], beats: 4 }
    ]
  }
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
