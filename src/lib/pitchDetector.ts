import { NOTE_NAMES } from "./audio";

export interface DetectedPitch {
  freq: number;
  midi: number;
  pc: number;
  octave: number;
  noteName: string;
  cents: number; // -50 .. +50
  rms: number;
  clarity: number;
}

/**
 * Lightweight YIN-inspired difference function pitch detector for monophonic
 * instruments (voice, bass, guitar, winds). Zero external dependencies.
 */
export function detectPitchYIN(
  buffer: Float32Array,
  sampleRate: number,
  minFreq = 41,   // Bass low E1
  maxFreq = 1200, // Winds / upper melody
  threshold = 0.16
): DetectedPitch | null {
  if (!buffer || buffer.length < 4 || !Number.isFinite(sampleRate) || sampleRate <= 0) {
    return null;
  }
  if (!Number.isFinite(minFreq) || !Number.isFinite(maxFreq) || minFreq <= 0 || maxFreq <= minFreq) {
    return null;
  }
  const n = buffer.length;
  let rmsSum = 0;
  for (let i = 0; i < n; i++) {
    const sample = buffer[i];
    if (!Number.isFinite(sample)) return null;
    rmsSum += sample * sample;
  }
  const rms = Math.sqrt(rmsSum / n);
  if (!Number.isFinite(rms) || rms < 0.014) return null; // Silence gate

  const minLag = Math.max(2, Math.floor(sampleRate / maxFreq));
  const maxLag = Math.min(Math.floor(n / 2), Math.floor(sampleRate / minFreq));
  if (maxLag <= minLag) return null;

  const diff = new Float32Array(maxLag + 1);
  const cmndf = new Float32Array(maxLag + 1);
  cmndf[0] = 1;

  let runningSum = 0;
  for (let tau = 1; tau <= maxLag; tau++) {
    let sum = 0;
    for (let i = 0; i < maxLag; i++) {
      const delta = buffer[i] - buffer[i + tau];
      sum += delta * delta;
    }
    diff[tau] = sum;
    runningSum += sum;
    cmndf[tau] = runningSum > 0 ? (diff[tau] * tau) / runningSum : 1;
  }

  let tauEstimate = -1;
  for (let tau = minLag; tau <= maxLag; tau++) {
    if (cmndf[tau] < threshold) {
      while (tau + 1 <= maxLag && cmndf[tau + 1] < cmndf[tau]) {
        tau++;
      }
      tauEstimate = tau;
      break;
    }
  }

  if (tauEstimate === -1) return null;

  // Parabolic interpolation for sub-sample frequency accuracy
  let betterTau = tauEstimate;
  if (tauEstimate > 1 && tauEstimate < maxLag) {
    const s0 = cmndf[tauEstimate - 1];
    const s1 = cmndf[tauEstimate];
    const s2 = cmndf[tauEstimate + 1];
    const denom = 2 * (2 * s1 - s2 - s0);
    if (Math.abs(denom) > 1e-6) {
      betterTau = tauEstimate + (s2 - s0) / denom;
    }
  }

  const freq = sampleRate / betterTau;
  if (!Number.isFinite(freq) || freq < minFreq || freq > maxFreq) return null;

  const midiFloat = 69 + 12 * Math.log2(freq / 440);
  const midi = Math.round(midiFloat);
  const pc = ((midi % 12) + 12) % 12;
  const octave = Math.floor(midi / 12) - 1;
  const cents = Math.round((midiFloat - midi) * 100);
  const clarity = Math.max(0, Math.min(1, 1 - cmndf[tauEstimate]));

  return {
    freq: Math.round(freq * 10) / 10,
    midi,
    pc,
    octave,
    noteName: `${NOTE_NAMES[pc]}${octave}`,
    cents,
    rms,
    clarity
  };
}

export class MonophonicCellEvaluator {
  private cursor = 0;

  constructor(private targetPcs: number[]) {}

  public setTarget(targetPcs: number[]) {
    this.targetPcs = targetPcs;
    this.cursor = 0;
  }

  public getCursor(): number {
    return this.cursor;
  }

  public feedPitchClass(pc: number): { matched: boolean; completed: boolean; matchedIndex: number } {
    if (this.targetPcs.length === 0) {
      return { matched: false, completed: false, matchedIndex: -1 };
    }
    if (this.targetPcs[this.cursor] === pc) {
      const matchedIndex = this.cursor;
      this.cursor += 1;
      const completed = this.cursor >= this.targetPcs.length;
      if (completed) this.cursor = 0;
      return { matched: true, completed, matchedIndex };
    }
    return { matched: false, completed: false, matchedIndex: -1 };
  }

  public reset() {
    this.cursor = 0;
  }
}
