// Web Audio synthesizer for piano playback, ear training, metronome, drone, and progressions

import { CANONICAL_KEYS } from "./noteNames";

let audioCtx: AudioContext | null = null;
let droneNodes: {
  oscs: OscillatorNode[];
  gains: GainNode[];
  filter: BiquadFilterNode;
  master: GainNode;
  cleanupTimer: number | null;
} | null = null;

export const STOP_ALL_AUDIO_EVENT = "cm:stop-all-audio";
const activeSchedulers = new Set<{ stop: () => void }>();

function safeDisconnect(node: AudioNode | null | undefined): void {
  if (!node) return;
  try {
    node.disconnect();
  } catch {
    // Already disconnected
  }
}

function disconnectNodesOnEnd(
  source: AudioScheduledSourceNode,
  nodes: Array<AudioNode | null | undefined>
): void {
  source.onended = () => {
    safeDisconnect(source);
    for (const node of nodes) {
      safeDisconnect(node);
    }
    source.onended = null;
  };
}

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
  if (!Number.isFinite(midi)) return NaN;
  const clamped = Math.max(0, Math.min(127, midi));
  return 440 * Math.pow(2, (clamped - 69) / 12);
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

  disconnectNodesOnEnd(osc1, [osc2, g2, filter, master]);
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
  gainPeak = 0.22,
  scheduledTime?: number
): void {
  const ctx = getContext();
  if (!ctx || !Number.isFinite(midi)) return;
  const now = scheduledTime !== undefined ? scheduledTime : ctx.currentTime + Math.max(0, startOffset);
  const freq = midiToFreq(midi);
  if (!Number.isFinite(freq) || freq <= 20) return;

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

  disconnectNodesOnEnd(osc1, [osc2, g2, filter, master]);
  osc1.start(now);
  osc2.start(now);
  osc1.stop(now + duration + 0.04);
  osc2.stop(now + duration + 0.04);
}

/**
 * Plucked acoustic/jazz guitar timbre using filtered saw+triangle with rapid lowpass pluck decay.
 */
export function playGuitarNote(
  midi: number,
  duration = 0.95,
  startOffset = 0,
  gainPeak = 0.22,
  scheduledTime?: number
): void {
  const ctx = getContext();
  if (!ctx || !Number.isFinite(midi)) return;
  const now = scheduledTime !== undefined ? scheduledTime : ctx.currentTime + Math.max(0, startOffset);
  const freq = midiToFreq(Math.max(35, Math.min(96, midi)));
  if (!Number.isFinite(freq) || freq <= 20) return;

  const master = ctx.createGain();
  master.gain.setValueAtTime(0.0001, now);
  master.gain.linearRampToValueAtTime(gainPeak, now + 0.004);
  master.gain.exponentialRampToValueAtTime(Math.max(0.0002, gainPeak * 0.52), now + 0.14);
  master.gain.exponentialRampToValueAtTime(0.0001, now + Math.max(0.2, duration));

  // Classic Karplus-like lowpass pluck sweep
  const filter = ctx.createBiquadFilter();
  filter.type = "lowpass";
  filter.Q.setValueAtTime(1.15, now);
  filter.frequency.setValueAtTime(Math.min(5400, freq * 9.5), now);
  filter.frequency.exponentialRampToValueAtTime(Math.max(340, freq * 1.8), now + Math.min(0.65, duration * 0.8));

  const osc1 = ctx.createOscillator();
  osc1.type = "sawtooth";
  osc1.frequency.setValueAtTime(freq, now);

  const osc2 = ctx.createOscillator();
  osc2.type = "triangle";
  osc2.frequency.setValueAtTime(freq, now);
  osc2.detune.setValueAtTime(3.2, now);
  const g2 = ctx.createGain();
  g2.gain.setValueAtTime(0.65, now);

  osc1.connect(filter);
  osc2.connect(g2);
  g2.connect(filter);
  filter.connect(master);
  master.connect(ctx.destination);

  disconnectNodesOnEnd(osc1, [osc2, g2, filter, master]);
  osc1.start(now);
  osc2.start(now);
  osc1.stop(now + duration + 0.04);
  osc2.stop(now + duration + 0.04);
}

/**
 * Soft wind / bowed string timbre with gentle breath attack (no raw square waves).
 */
export function playWindNote(
  midi: number,
  duration = 0.75,
  startOffset = 0,
  gainPeak = 0.18,
  scheduledTime?: number
): void {
  const ctx = getContext();
  if (!ctx || !Number.isFinite(midi)) return;
  const now = scheduledTime !== undefined ? scheduledTime : ctx.currentTime + Math.max(0, startOffset);
  const freq = midiToFreq(Math.max(34, Math.min(100, midi)));
  if (!Number.isFinite(freq) || freq <= 20) return;

  const master = ctx.createGain();
  master.gain.setValueAtTime(0.0001, now);
  master.gain.linearRampToValueAtTime(gainPeak, now + 0.045);
  master.gain.setValueAtTime(gainPeak * 0.92, now + Math.max(0.06, duration * 0.72));
  master.gain.exponentialRampToValueAtTime(0.0001, now + Math.max(0.2, duration));

  const filter = ctx.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.setValueAtTime(Math.min(3400, freq * 4.5), now);
  filter.Q.setValueAtTime(0.85, now);

  const osc1 = ctx.createOscillator();
  osc1.type = "triangle";
  osc1.frequency.setValueAtTime(freq, now);

  const osc2 = ctx.createOscillator();
  osc2.type = "sine";
  osc2.frequency.setValueAtTime(freq * 2, now);
  const g2 = ctx.createGain();
  g2.gain.setValueAtTime(0.24, now);

  osc1.connect(filter);
  osc2.connect(g2);
  g2.connect(filter);
  filter.connect(master);
  master.connect(ctx.destination);

  disconnectNodesOnEnd(osc1, [osc2, g2, filter, master]);
  osc1.start(now);
  osc2.start(now);
  osc1.stop(now + duration + 0.04);
  osc2.stop(now + duration + 0.04);
}

/**
 * Clean vibraphone reference timbre for tonal exercises when Percussion profile is active.
 */
export function playVibraphoneNote(
  midi: number,
  duration = 1.05,
  startOffset = 0,
  gainPeak = 0.2,
  scheduledTime?: number
): void {
  const ctx = getContext();
  if (!ctx || !Number.isFinite(midi)) return;
  const now = scheduledTime !== undefined ? scheduledTime : ctx.currentTime + Math.max(0, startOffset);
  const freq = midiToFreq(Math.max(48, Math.min(96, midi)));
  if (!Number.isFinite(freq) || freq <= 20) return;

  const master = ctx.createGain();
  master.gain.setValueAtTime(0.0001, now);
  master.gain.linearRampToValueAtTime(gainPeak, now + 0.006);
  master.gain.exponentialRampToValueAtTime(0.0001, now + Math.max(0.3, duration));

  const osc1 = ctx.createOscillator();
  osc1.type = "sine";
  osc1.frequency.setValueAtTime(freq, now);

  // Vibraphone characteristic 4th harmonic overtone bar
  const osc2 = ctx.createOscillator();
  osc2.type = "sine";
  osc2.frequency.setValueAtTime(freq * 4, now);
  const g2 = ctx.createGain();
  g2.gain.setValueAtTime(0.18, now);
  g2.gain.exponentialRampToValueAtTime(0.0001, now + Math.min(0.22, duration * 0.4));

  osc1.connect(master);
  osc2.connect(g2);
  g2.connect(master);
  master.connect(ctx.destination);

  disconnectNodesOnEnd(osc1, [osc2, g2, master]);
  osc1.start(now);
  osc2.start(now);
  osc1.stop(now + duration + 0.04);
  osc2.stop(now + duration + 0.04);
}

export function playMetronomeClick(accent = false, gainLevel = 0.25, scheduledTime?: number): void {
  const ctx = getContext();
  if (!ctx) return;
  const now = scheduledTime !== undefined ? scheduledTime : ctx.currentTime;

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
  disconnectNodesOnEnd(osc, [gain]);
  osc.start(now);
  osc.stop(now + 0.08);
}

export function playRideCymbal(scheduledTime?: number, accent = false, gainLevel = 0.12): void {
  const ctx = getContext();
  if (!ctx) return;
  const now = scheduledTime !== undefined ? scheduledTime : ctx.currentTime;
  const dur = accent ? 0.32 : 0.15;

  // 1. High-pass and band-pass noise wash for jazz stick response
  const bufferSize = Math.max(1, Math.floor(ctx.sampleRate * Math.min(0.35, dur)));
  const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < bufferSize; i++) {
    data[i] = Math.random() * 2 - 1;
  }

  const noise = ctx.createBufferSource();
  noise.buffer = buffer;

  const hpFilter = ctx.createBiquadFilter();
  hpFilter.type = "highpass";
  hpFilter.frequency.setValueAtTime(accent ? 5600 : 7000, now);

  const bpFilter = ctx.createBiquadFilter();
  bpFilter.type = "bandpass";
  bpFilter.frequency.setValueAtTime(accent ? 8400 : 9600, now);
  bpFilter.Q.setValueAtTime(1.4, now);

  const noiseGain = ctx.createGain();
  noiseGain.gain.setValueAtTime(0.0001, now);
  noiseGain.gain.linearRampToValueAtTime(accent ? gainLevel : gainLevel * 0.72, now + 0.002);
  noiseGain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

  noise.connect(hpFilter);
  hpFilter.connect(bpFilter);
  bpFilter.connect(noiseGain);
  noiseGain.connect(ctx.destination);

  // 2. Metallic bronze ping resonance (characteristic of jazz ride bell / sweet spot)
  const oscPing = ctx.createOscillator();
  oscPing.type = "sine";
  oscPing.frequency.setValueAtTime(accent ? 3150 : 3750, now);
  const pingGain = ctx.createGain();
  pingGain.gain.setValueAtTime(0.0001, now);
  pingGain.gain.linearRampToValueAtTime(gainLevel * 0.42, now + 0.001);
  pingGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.04);

  oscPing.connect(pingGain);
  pingGain.connect(ctx.destination);

  disconnectNodesOnEnd(noise, [hpFilter, bpFilter, noiseGain]);
  disconnectNodesOnEnd(oscPing, [pingGain]);
  noise.start(now);
  noise.stop(now + dur + 0.02);
  oscPing.start(now);
  oscPing.stop(now + 0.05);
}

export type PercVoice = "kick" | "rim" | "clave" | "cowbell";

export function getAudioCurrentTime(): number | null {
  const ctx = audioCtx;
  if (!ctx) return null;
  return ctx.currentTime;
}

export function playPercKick(accent = false, gainLevel = 0.34, scheduledTime?: number): void {
  const ctx = getContext();
  if (!ctx) return;
  const now = scheduledTime !== undefined ? scheduledTime : ctx.currentTime;
  const peak = accent ? gainLevel : gainLevel * 0.72;

  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = "sine";
  osc.frequency.setValueAtTime(accent ? 155 : 132, now);
  osc.frequency.exponentialRampToValueAtTime(46, now + 0.11);

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(peak, now + 0.004);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);

  osc.connect(gain);
  gain.connect(ctx.destination);
  disconnectNodesOnEnd(osc, [gain]);
  osc.start(now);
  osc.stop(now + 0.24);
}

export function playPercRim(accent = false, gainLevel = 0.22, scheduledTime?: number): void {
  const ctx = getContext();
  if (!ctx) return;
  const now = scheduledTime !== undefined ? scheduledTime : ctx.currentTime;
  const peak = accent ? gainLevel : gainLevel * 0.68;

  // Crisp wood body knock
  const osc = ctx.createOscillator();
  const oscGain = ctx.createGain();
  osc.type = "triangle";
  osc.frequency.setValueAtTime(accent ? 480 : 420, now);
  osc.frequency.exponentialRampToValueAtTime(210, now + 0.025);
  oscGain.gain.setValueAtTime(0.0001, now);
  oscGain.gain.linearRampToValueAtTime(peak, now + 0.0015);
  oscGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.04);
  osc.connect(oscGain);
  oscGain.connect(ctx.destination);
  disconnectNodesOnEnd(osc, [oscGain]);
  osc.start(now);
  osc.stop(now + 0.048);

  // Short filtered click transient
  const osc2 = ctx.createOscillator();
  const g2 = ctx.createGain();
  osc2.type = "square";
  osc2.frequency.setValueAtTime(accent ? 1720 : 1480, now);
  g2.gain.setValueAtTime(0.0001, now);
  g2.gain.linearRampToValueAtTime(peak * 0.24, now + 0.001);
  g2.gain.exponentialRampToValueAtTime(0.0001, now + 0.016);
  const bp = ctx.createBiquadFilter();
  bp.type = "bandpass";
  bp.frequency.setValueAtTime(2100, now);
  bp.Q.setValueAtTime(2.8, now);
  osc2.connect(bp);
  bp.connect(g2);
  g2.connect(ctx.destination);
  disconnectNodesOnEnd(osc2, [bp, g2]);
  osc2.start(now);
  osc2.stop(now + 0.022);
}

export function playPercClave(accent = false, gainLevel = 0.24, scheduledTime?: number): void {
  const ctx = getContext();
  if (!ctx) return;
  const now = scheduledTime !== undefined ? scheduledTime : ctx.currentTime;
  const peak = accent ? gainLevel : gainLevel * 0.72;

  const osc1 = ctx.createOscillator();
  const osc2 = ctx.createOscillator();
  const gain = ctx.createGain();

  osc1.type = "sine";
  osc2.type = "sine";
  osc1.frequency.setValueAtTime(accent ? 2680 : 2480, now);
  osc2.frequency.setValueAtTime(accent ? 3020 : 2840, now);

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(peak, now + 0.002);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.055);

  const g2 = ctx.createGain();
  g2.gain.setValueAtTime(0.35, now);

  osc1.connect(gain);
  osc2.connect(g2);
  g2.connect(gain);
  gain.connect(ctx.destination);
  disconnectNodesOnEnd(osc1, [osc2, g2, gain]);
  osc1.start(now);
  osc2.start(now);
  osc1.stop(now + 0.068);
  osc2.stop(now + 0.068);
}

export function playPercCowbell(accent = false, gainLevel = 0.16, scheduledTime?: number): void {
  const ctx = getContext();
  if (!ctx) return;
  const now = scheduledTime !== undefined ? scheduledTime : ctx.currentTime;
  const peak = accent ? gainLevel : gainLevel * 0.68;

  const osc1 = ctx.createOscillator();
  const osc2 = ctx.createOscillator();
  osc1.type = "square";
  osc2.type = "square";
  osc1.frequency.setValueAtTime(accent ? 560 : 540, now);
  osc2.frequency.setValueAtTime(accent ? 845 : 805, now);

  const bp = ctx.createBiquadFilter();
  bp.type = "bandpass";
  bp.frequency.setValueAtTime(accent ? 1200 : 1050, now);
  bp.Q.setValueAtTime(2.6, now);

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(peak, now + 0.002);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + (accent ? 0.16 : 0.11));

  osc1.connect(bp);
  osc2.connect(bp);
  bp.connect(gain);
  gain.connect(ctx.destination);

  disconnectNodesOnEnd(osc1, [osc2, bp, gain]);
  osc1.start(now);
  osc2.start(now);
  osc1.stop(now + 0.18);
  osc2.stop(now + 0.18);
}

export function playPercVoice(
  voice: PercVoice,
  accent = false,
  gainLevel?: number,
  scheduledTime?: number
): void {
  if (voice === "kick") playPercKick(accent, gainLevel ?? 0.34, scheduledTime);
  else if (voice === "rim") playPercRim(accent, gainLevel ?? 0.22, scheduledTime);
  else if (voice === "clave") playPercClave(accent, gainLevel ?? 0.24, scheduledTime);
  else playPercCowbell(accent, gainLevel ?? 0.16, scheduledTime);
}

export function playAcousticBassNote(
  midi: number,
  duration = 0.52,
  gainLevel = 0.32,
  scheduledTime?: number
): void {
  const ctx = getContext();
  if (!ctx || !Number.isFinite(midi)) return;
  const now = scheduledTime !== undefined ? scheduledTime : ctx.currentTime;
  const freq = midiToFreq(Math.max(28, Math.min(64, midi)));
  if (!Number.isFinite(freq) || freq <= 20) return;

  const filter = ctx.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.setValueAtTime(Math.min(1200, freq * 6.5), now);
  filter.frequency.exponentialRampToValueAtTime(Math.max(180, freq * 1.9), now + duration * 0.85);

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(gainLevel, now + 0.012);
  gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, gainLevel * 0.48), now + 0.12);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + Math.max(0.24, duration));

  // Warm upright body (sawtooth + fundamental sine sub)
  const osc1 = ctx.createOscillator();
  osc1.type = "sawtooth";
  osc1.frequency.setValueAtTime(freq, now);

  const osc2 = ctx.createOscillator();
  osc2.type = "sine";
  osc2.frequency.setValueAtTime(freq, now);
  const subGain = ctx.createGain();
  subGain.gain.setValueAtTime(0.55, now);

  osc1.connect(filter);
  osc2.connect(subGain);
  subGain.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);

  disconnectNodesOnEnd(osc1, [osc2, subGain, filter, gain]);
  osc1.start(now);
  osc2.start(now);
  osc1.stop(now + duration + 0.04);
  osc2.stop(now + duration + 0.04);
}

export function playHiHatChick(gainLevel = 0.085, scheduledTime?: number): void {
  const ctx = getContext();
  if (!ctx) return;
  const now = scheduledTime !== undefined ? scheduledTime : ctx.currentTime;
  const dur = 0.065;
  const bufferSize = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;

  const noise = ctx.createBufferSource();
  noise.buffer = buffer;

  const hp = ctx.createBiquadFilter();
  hp.type = "highpass";
  hp.frequency.setValueAtTime(7200, now);

  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, now);
  g.gain.linearRampToValueAtTime(gainLevel, now + 0.002);
  g.gain.exponentialRampToValueAtTime(0.0001, now + dur);

  noise.connect(hp);
  hp.connect(g);
  g.connect(ctx.destination);
  disconnectNodesOnEnd(noise, [hp, g]);
  noise.start(now);
  noise.stop(now + dur + 0.01);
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

  const safeRootPc = Number.isFinite(rootPc) ? ((Math.round(rootPc) % 12) + 12) % 12 : 0;
  const rootMidi = 36 + safeRootPc; // C2..B2 warm register
  const freqs = [midiToFreq(rootMidi), midiToFreq(rootMidi + 12)];
  if (includeFifth) freqs.push(midiToFreq(rootMidi + 7));

  const gains: GainNode[] = [];
  const oscs: OscillatorNode[] = freqs.map((f, i) => {
    const osc = ctx.createOscillator();
    osc.type = i === 0 ? "sawtooth" : "triangle";
    osc.frequency.setValueAtTime(f, now);
    const g = ctx.createGain();
    g.gain.setValueAtTime(i === 0 ? 0.34 : i === 1 ? 0.26 : 0.18, now);
    osc.connect(g);
    g.connect(filter);
    osc.start(now);
    gains.push(g);
    return osc;
  });

  filter.connect(master);
  master.connect(ctx.destination);
  droneNodes = { oscs, gains, filter, master, cleanupTimer: null };
}

export function startChordDrone(midis: number[], volume = 0.095): void {
  stopDrone();
  const ctx = getContext();
  if (!ctx || midis.length === 0) return;
  const now = ctx.currentTime;

  const master = ctx.createGain();
  master.gain.setValueAtTime(0.0001, now);
  master.gain.linearRampToValueAtTime(volume, now + 0.25);

  const filter = ctx.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.setValueAtTime(920, now);

  const uniqueMidis = Array.from(new Set(midis.filter((m) => Number.isFinite(m)))).slice(0, 6);
  const perVoice = 0.62 / Math.max(1, uniqueMidis.length);
  const gains: GainNode[] = [];
  const oscs: OscillatorNode[] = uniqueMidis.map((midi, i) => {
    const osc = ctx.createOscillator();
    osc.type = i === 0 ? "triangle" : "sine";
    osc.frequency.setValueAtTime(midiToFreq(midi), now);
    const g = ctx.createGain();
    g.gain.setValueAtTime(i === 0 ? perVoice * 1.35 : perVoice, now);
    osc.connect(g);
    g.connect(filter);
    osc.start(now);
    gains.push(g);
    return osc;
  });

  filter.connect(master);
  master.connect(ctx.destination);
  droneNodes = { oscs, gains, filter, master, cleanupTimer: null };
}

export function updateDroneVolume(volume: number): void {
  if (!droneNodes || !audioCtx || !Number.isFinite(volume)) return;
  droneNodes.master.gain.setTargetAtTime(Math.max(0.0001, volume), audioCtx.currentTime, 0.05);
}

export function stopDrone(): void {
  if (!droneNodes || !audioCtx) return;
  const { oscs, gains, filter, master, cleanupTimer } = droneNodes;
  if (cleanupTimer !== null && typeof window !== "undefined") {
    window.clearTimeout(cleanupTimer);
  }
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
    const disconnectAll = () => {
      oscs.forEach((osc) => safeDisconnect(osc));
      gains.forEach((g) => safeDisconnect(g));
      safeDisconnect(filter);
      safeDisconnect(master);
    };
    if (typeof window !== "undefined") {
      window.setTimeout(disconnectAll, 260);
    } else {
      disconnectAll();
    }
  } catch {
    oscs.forEach((osc) => safeDisconnect(osc));
    gains.forEach((g) => safeDisconnect(g));
    safeDisconnect(filter);
    safeDisconnect(master);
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

export function playBassNote(
  midi: number,
  duration = 0.45,
  startOffset = 0,
  gainPeak = 0.24,
  scheduledTime?: number
): void {
  const ctx = getContext();
  if (!ctx || !Number.isFinite(midi)) return;
  const now = scheduledTime !== undefined ? scheduledTime : ctx.currentTime + Math.max(0, startOffset);
  const freq = midiToFreq(midi);
  if (!Number.isFinite(freq) || freq <= 20) return;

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

  disconnectNodesOnEnd(osc, [sub, subG, filter, master]);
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
  disconnectNodesOnEnd(noise, [filter, gain]);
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

export const NOTE_NAMES: string[] = [...CANONICAL_KEYS];
export const NOTE_NAMES_ES = ["Do", "Re♭", "Re", "Mi♭", "Mi", "Fa", "Fa♯", "Sol", "La♭", "La", "Si♭", "Si"];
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

// ---------------------------------------------------------------------------
// Precision Lookahead Scheduler with Adjustable Swing and Ride Cymbal
// ---------------------------------------------------------------------------

export type MetroSoundType = "click" | "ride" | "both" | "silent";

export interface PrecisionSchedulerStepEvent {
  stepIndex: number;
  audioTime: number;
  beatInBar: number;
  isOffBeat: boolean;
  bpm: number;
}

export interface PrecisionSchedulerConfig {
  bpm: number;
  swingFactor: number; // 0.50 = straight 8ths, 0.67 = triplet swing
  metroSound: MetroSoundType;
  bpmLadder: boolean; // if true: +5 BPM every 2 complete loops
  subdivisionsPerBeat?: 1 | 2; // 1 = quarter notes, 2 = eighth notes
  beatsPerBar?: number;
  onStep: (e: PrecisionSchedulerStepEvent) => void;
  onLoopComplete?: (completedLoops: number, currentBpm: number) => void;
  onBpmChange?: (newBpm: number) => void;
}

export class AudioPrecisionScheduler {
  private config: PrecisionSchedulerConfig;
  private isRunning = false;
  private nextNoteTime = 0;
  private currentStep = 0;
  private totalSteps = 0;
  private completedLoops = 0;
  private timerId: number | null = null;
  private lookaheadMs = 25.0;
  private scheduleAheadSec = 0.12;

  constructor(config: PrecisionSchedulerConfig) {
    this.config = {
      subdivisionsPerBeat: 2,
      beatsPerBar: 4,
      ...config
    };
  }

  public getBpm(): number {
    return this.config.bpm;
  }

  public setBpm(newBpm: number): void {
    this.config.bpm = Math.min(260, Math.max(30, Math.round(newBpm)));
  }

  public setSwingFactor(factor: number): void {
    this.config.swingFactor = Math.min(0.75, Math.max(0.50, factor));
  }

  public setMetroSound(sound: MetroSoundType): void {
    this.config.metroSound = sound;
  }

  public setBpmLadder(enabled: boolean): void {
    this.config.bpmLadder = enabled;
  }

  public updateConfig(partial: Partial<PrecisionSchedulerConfig>): void {
    this.config = { ...this.config, ...partial };
  }

  public start(totalSteps: number, startStepIndex = 0): void {
    if (this.isRunning) return;
    const ctx = getContext();
    if (!ctx) return;
    if (ctx.state === "suspended") {
      void ctx.resume();
    }
    this.totalSteps = Math.max(1, totalSteps);
    this.currentStep = startStepIndex % this.totalSteps;
    this.completedLoops = 0;
    this.isRunning = true;
    activeSchedulers.add(this);
    this.nextNoteTime = ctx.currentTime + 0.04;
    this.runLoop();
  }

  public stop(): void {
    this.isRunning = false;
    activeSchedulers.delete(this);
    if (this.timerId !== null) {
      window.clearTimeout(this.timerId);
      this.timerId = null;
    }
  }

  public isActive(): boolean {
    return this.isRunning;
  }

  public getCurrentStep(): number {
    return this.currentStep;
  }

  private runLoop = (): void => {
    const ctx = getContext();
    if (!ctx || !this.isRunning) return;

    while (this.nextNoteTime < ctx.currentTime + this.scheduleAheadSec) {
      this.scheduleCurrentStep(this.nextNoteTime);
      this.advanceStep();
    }

    if (this.isRunning) {
      this.timerId = window.setTimeout(this.runLoop, this.lookaheadMs);
    }
  };

  private scheduleCurrentStep(time: number): void {
    const subdivisions = this.config.subdivisionsPerBeat ?? 2;
    const beatsPerBar = this.config.beatsPerBar ?? 4;
    const isOffBeat = subdivisions === 2 && this.currentStep % 2 === 1;
    const beatIndex = subdivisions === 2 ? Math.floor(this.currentStep / 2) : this.currentStep;
    const beatInBar = beatIndex % beatsPerBar;

    // Metronome / Jazz Ride Cymbal
    const metro = this.config.metroSound;
    if (metro !== "silent") {
      if (metro === "click" || metro === "both") {
        if (!isOffBeat) {
          playMetronomeClick(beatInBar === 0, beatInBar === 0 ? 0.22 : 0.13, time);
        }
      }
      if (metro === "ride" || metro === "both") {
        // Authentic jazz ride pattern:
        // Beats 2 and 4 have accent / wash
        // Beats 1 and 3 have clean stick taps
        // The swung off-beat skip note ("ding... ding-a-ding") occurs on the off-beat of 2 and 4
        if (!isOffBeat) {
          const isAccent = beatInBar === 1 || beatInBar === 3;
          playRideCymbal(time, isAccent, isAccent ? 0.14 : 0.09);
        } else if (beatInBar === 1 || beatInBar === 3) {
          // Swung skip note on 2-and / 4-and
          playRideCymbal(time, false, 0.07);
        }
      }
    }

    this.config.onStep({
      stepIndex: this.currentStep,
      audioTime: time,
      beatInBar,
      isOffBeat,
      bpm: this.config.bpm
    });
  }

  private advanceStep(): void {
    const subdivisions = this.config.subdivisionsPerBeat ?? 2;
    const secPerBeat = 60.0 / this.config.bpm;

    if (subdivisions === 2) {
      const isEven = this.currentStep % 2 === 0;
      const stepDuration = isEven
        ? secPerBeat * this.config.swingFactor
        : secPerBeat * (1.0 - this.config.swingFactor);
      this.nextNoteTime += stepDuration;
    } else {
      this.nextNoteTime += secPerBeat;
    }

    this.currentStep++;
    if (this.currentStep >= this.totalSteps) {
      this.currentStep = 0;
      this.completedLoops++;
      if (this.config.bpmLadder && this.completedLoops % 2 === 0) {
        this.config.bpm = Math.min(240, this.config.bpm + 5);
        this.config.onBpmChange?.(this.config.bpm);
      }
      this.config.onLoopComplete?.(this.completedLoops, this.config.bpm);
    }
  }
}

// ---------------------------------------------------------------------------
// Fase B: Folklore Percussion Voices (Bombómetro), Spanish TTS & Euclidean Math
// ---------------------------------------------------------------------------

export function playBomboParche(accent = false, gainLevel = 0.42, scheduledTime?: number): void {
  const ctx = getContext();
  if (!ctx) return;
  const now = scheduledTime !== undefined ? scheduledTime : ctx.currentTime;
  const peak = accent ? gainLevel : gainLevel * 0.72;

  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = "sine";
  osc.frequency.setValueAtTime(accent ? 128 : 108, now);
  osc.frequency.exponentialRampToValueAtTime(52, now + 0.16);

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(peak, now + 0.006);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.34);

  const lpf = ctx.createBiquadFilter();
  lpf.type = "lowpass";
  lpf.frequency.setValueAtTime(accent ? 360 : 280, now);

  osc.connect(lpf);
  lpf.connect(gain);
  gain.connect(ctx.destination);
  disconnectNodesOnEnd(osc, [lpf, gain]);
  osc.start(now);
  osc.stop(now + 0.36);
}

export function playBomboAro(accent = false, gainLevel = 0.28, scheduledTime?: number): void {
  const ctx = getContext();
  if (!ctx) return;
  const now = scheduledTime !== undefined ? scheduledTime : ctx.currentTime;
  const peak = accent ? gainLevel : gainLevel * 0.68;

  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = "triangle";
  osc.frequency.setValueAtTime(accent ? 860 : 720, now);
  osc.frequency.exponentialRampToValueAtTime(340, now + 0.03);

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(peak, now + 0.002);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.055);

  const bp = ctx.createBiquadFilter();
  bp.type = "bandpass";
  bp.frequency.setValueAtTime(accent ? 1450 : 1200, now);
  bp.Q.setValueAtTime(2.2, now);

  osc.connect(bp);
  bp.connect(gain);
  gain.connect(ctx.destination);
  disconnectNodesOnEnd(osc, [bp, gain]);
  osc.start(now);
  osc.stop(now + 0.065);
}

export function playCaja(accent = false, gainLevel = 0.24, scheduledTime?: number): void {
  const ctx = getContext();
  if (!ctx) return;
  const now = scheduledTime !== undefined ? scheduledTime : ctx.currentTime;
  const dur = accent ? 0.14 : 0.095;
  const bufferSize = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < bufferSize; i++) {
    data[i] = Math.random() * 2 - 1;
  }

  const noise = ctx.createBufferSource();
  noise.buffer = buffer;

  const bp = ctx.createBiquadFilter();
  bp.type = "bandpass";
  bp.frequency.setValueAtTime(accent ? 2400 : 1950, now);
  bp.Q.setValueAtTime(1.1, now);

  const nGain = ctx.createGain();
  nGain.gain.setValueAtTime(0.0001, now);
  nGain.gain.linearRampToValueAtTime(accent ? gainLevel : gainLevel * 0.65, now + 0.003);
  nGain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

  noise.connect(bp);
  bp.connect(nGain);
  nGain.connect(ctx.destination);
  disconnectNodesOnEnd(noise, [bp, nGain]);
  noise.start(now);
  noise.stop(now + dur + 0.01);

  const body = ctx.createOscillator();
  const bGain = ctx.createGain();
  body.type = "triangle";
  body.frequency.setValueAtTime(accent ? 225 : 195, now);
  body.frequency.exponentialRampToValueAtTime(125, now + 0.045);
  bGain.gain.setValueAtTime(0.0001, now);
  bGain.gain.linearRampToValueAtTime(gainLevel * 0.45, now + 0.002);
  bGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.06);
  body.connect(bGain);
  bGain.connect(ctx.destination);
  disconnectNodesOnEnd(body, [bGain]);
  body.start(now);
  body.stop(now + 0.07);
}

export function playShaker(accent = false, gainLevel = 0.12, scheduledTime?: number): void {
  const ctx = getContext();
  if (!ctx) return;
  const now = scheduledTime !== undefined ? scheduledTime : ctx.currentTime;
  const dur = accent ? 0.075 : 0.045;
  const bufferSize = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < bufferSize; i++) {
    data[i] = Math.random() * 2 - 1;
  }

  const noise = ctx.createBufferSource();
  noise.buffer = buffer;

  const hp = ctx.createBiquadFilter();
  hp.type = "highpass";
  hp.frequency.setValueAtTime(accent ? 6200 : 7400, now);

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(accent ? gainLevel : gainLevel * 0.55, now + 0.008);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

  noise.connect(hp);
  hp.connect(gain);
  gain.connect(ctx.destination);
  disconnectNodesOnEnd(noise, [hp, gain]);
  noise.start(now);
  noise.stop(now + dur + 0.01);
}

export function speakSpanish(text: string, rate = 1.05): void {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
  try {
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    const voices = window.speechSynthesis.getVoices();
    const preferred =
      voices.find((v) => v.lang.toLowerCase() === "es-ar") ||
      voices.find((v) => v.lang.toLowerCase().startsWith("es"));
    if (preferred) utter.voice = preferred;
    utter.lang = preferred?.lang || "es-AR";
    utter.rate = Math.max(0.7, Math.min(1.5, rate));
    window.speechSynthesis.speak(utter);
  } catch {
    // ignore speech errors in sandboxed iframes
  }
}

export function cancelSpeech(): void {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
  try {
    window.speechSynthesis.cancel();
  } catch {
    // ignore
  }
}

export function computeEuclideanRhythm(hits: number, steps: number, rotation = 0): boolean[] {
  const n = Math.max(2, Math.min(32, Math.round(steps)));
  const k = Math.max(0, Math.min(n, Math.round(hits)));
  if (k === 0) return Array(n).fill(false);
  const raw: boolean[] = [];
  for (let i = 0; i < n; i++) {
    const prev = i === 0 ? -1 : Math.floor(((i - 1) * k) / n);
    const curr = Math.floor((i * k) / n);
    raw.push(curr !== prev);
  }
  const rot = ((Math.round(rotation) % n) + n) % n;
  return raw.map((_, i) => raw[(i - rot + n) % n]);
}

const activeAudioTimeouts = new Set<number>();
const activeAudioIntervals = new Set<number>();

export function registerAudioTimeout(fn: () => void, ms: number): number {
  const id = window.setTimeout(() => {
    activeAudioTimeouts.delete(id);
    fn();
  }, ms);
  activeAudioTimeouts.add(id);
  return id;
}

export function registerAudioInterval(fn: () => void, ms: number): number {
  const id = window.setInterval(fn, ms);
  activeAudioIntervals.add(id);
  return id;
}

export function clearTrackedAudioTimer(id: number | null): void {
  if (id === null) return;
  if (activeAudioTimeouts.has(id)) {
    window.clearTimeout(id);
    activeAudioTimeouts.delete(id);
  }
  if (activeAudioIntervals.has(id)) {
    window.clearInterval(id);
    activeAudioIntervals.delete(id);
  }
}

/**
 * Globally halts every active audio source in the application:
 * drone oscillators, all active AudioPrecisionScheduler instances,
 * all tracked timeouts/intervals, Spanish speech synthesis, and broadcasts
 * STOP_ALL_AUDIO_EVENT so component-level lookahead loops can stop cleanly.
 */
export function stopAllAudio(): void {
  stopDrone();
  for (const sched of Array.from(activeSchedulers)) {
    try {
      sched.stop();
    } catch {
      // ignore individual teardown errors
    }
  }
  activeSchedulers.clear();
  if (typeof window !== "undefined") {
    for (const id of Array.from(activeAudioTimeouts)) {
      window.clearTimeout(id);
    }
    activeAudioTimeouts.clear();
    for (const id of Array.from(activeAudioIntervals)) {
      window.clearInterval(id);
    }
    activeAudioIntervals.clear();
  }
  cancelSpeech();
  if (typeof window !== "undefined") {
    try {
      window.dispatchEvent(new Event(STOP_ALL_AUDIO_EVENT));
    } catch {
      // ignore event dispatch errors
    }
  }
}
