// src/lib/vexEditorialRules.ts
// Shared VexFlow editorial engraving rules (exact 4/4 rest padding, half-bar max-4 beaming,
// uniform middle-line stem direction, 8va/8vb detection, and 5-register + Register Bridging engine).

import type { InstrumentProfile } from "../context/InstrumentContext";
import { NOTE_NAMES } from "./audio";

export type VexDur = "w" | "h" | "q" | "8" | "16";
export type EditorialClef = "treble" | "bass" | "alto" | "tenor" | "percussion";
export type RegisterId = "low" | "mid" | "high" | "full" | "bridge";

export const REGISTER_STORAGE_KEY = "cuaderno_register_mode_v1";
export const REGISTER_SYNC_EVENT = "cuaderno:register-mode-change";

export interface RegisterOptionMeta {
  id: RegisterId;
  label: string;
  shortLabel: string;
  tip: string;
}

export const REGISTER_OPTIONS: RegisterOptionMeta[] = [
  {
    id: "low",
    label: "Grave",
    shortLabel: "Grave",
    tip: "Tesitura grave real (Guitarra/Bajo trastes 0–5, Piano C2–C4, Vientos chalumeau/grave).",
  },
  {
    id: "mid",
    label: "Medio",
    shortLabel: "Medio",
    tip: "Centro del pentagrama para lectura cómoda sin líneas adicionales excesivas.",
  },
  {
    id: "high",
    label: "Agudo",
    shortLabel: "Agudo",
    tip: "Tesitura aguda (Vientos palm keys, Guitarra/Bajo trastes 12–19, Piano C5–C7).",
  },
  {
    id: "full",
    label: "Todo el Rango",
    shortLabel: "Todo",
    tip: "Extensión completa en 2 octavas cuadradas sobre el registro activo.",
  },
  {
    id: "bridge",
    label: "Conector de Octavas",
    shortLabel: "Conector",
    tip: "Enlace de Octavas (Grave ↔ Agudo): Compás 1 en el registro grave cómodo del instrumento; Compás 2 una o dos octavas arriba (en Piano/Teoría: Fa → Sol).",
  },
];

export function isValidRegisterId(value: unknown): value is RegisterId {
  return (
    value === "low" ||
    value === "mid" ||
    value === "high" ||
    value === "full" ||
    value === "bridge"
  );
}

export function readSavedRegisterMode(): RegisterId {
  try {
    const raw = window.localStorage.getItem(REGISTER_STORAGE_KEY);
    if (isValidRegisterId(raw)) return raw;
  } catch {
    // ignore storage errors
  }
  return "mid";
}

export function writeSavedRegisterMode(mode: RegisterId): void {
  try {
    window.localStorage.setItem(REGISTER_STORAGE_KEY, mode);
    window.dispatchEvent(new CustomEvent<RegisterId>(REGISTER_SYNC_EVENT, { detail: mode }));
  } catch {
    // ignore storage errors
  }
}

export function durationToBeats(dur?: string): number {
  if (dur === "w") return 4;
  if (dur === "h") return 2;
  if (dur === "8") return 0.5;
  if (dur === "16") return 0.25;
  return 1;
}

export function durationToEighths(dur?: string): number {
  return durationToBeats(dur) * 2;
}

export function middleLineMidiForClef(clef: EditorialClef): number {
  if (clef === "bass") return 50; // D3
  if (clef === "tenor") return 57; // A3
  if (clef === "alto") return 60; // C4
  return 71; // B4 (treble)
}

/**
 * Returns VexFlow stem direction number: -1 = DOWN, 1 = UP.
 */
export function getUniformStemDirection(midis: number[], clef: EditorialClef): 1 | -1 {
  const valid = midis.filter((m) => Number.isFinite(m));
  if (valid.length === 0) return 1;
  const avg = valid.reduce((sum, m) => sum + m, 0) / valid.length;
  return avg >= middleLineMidiForClef(clef) ? -1 : 1;
}

/**
 * Returns greedy minimal rest durations (`w`, `h`, `q`, `8`, `16`) filling `extraEighths`
 * eighth-note units (e.g. 1 -> ["8"], 2 -> ["q"], 3 -> ["q", "8"], 4 -> ["h"], 8 -> ["w"]).
 */
export function buildRestDurationsForEighths(extraEighths: number): VexDur[] {
  const out: VexDur[] = [];
  let rem = Math.round(extraEighths * 2) / 2;
  while (rem >= 0.5 - 1e-6) {
    if (rem >= 8 - 1e-6) {
      out.push("w");
      rem -= 8;
    } else if (rem >= 4 - 1e-6) {
      out.push("h");
      rem -= 4;
    } else if (rem >= 2 - 1e-6) {
      out.push("q");
      rem -= 2;
    } else if (rem >= 1 - 1e-6) {
      out.push("8");
      rem -= 1;
    } else {
      out.push("16");
      rem -= 0.5;
    }
  }
  return out;
}

/**
 * Returns greedy minimal rest durations (`w`, `h`, `q`, `8`, `16`) filling `extraBeats`.
 */
export function buildRestDurationsForBeats(extraBeats: number): VexDur[] {
  return buildRestDurationsForEighths(extraBeats * 2);
}

/**
 * Pads any partial bar in `events` with exact rests using integer eighth-note units
 * ('8' = 1, 'q' = 2, 'h' = 4, 'w' = 8) so EVERY measure sums to `beatsPerBar * 2`
 * (exactly 8 eighths = 4.0 beats in 4/4).
 */
export function padBarEventsToExactBeats<T extends { duration?: VexDur; isRest?: boolean }>(
  barEvents: T[],
  beatsPerBar = 4,
  makeRest: (dur: VexDur) => T
): T[] {
  const targetEighths = Math.round(beatsPerBar * 2 * 2) / 2;
  if (barEvents.length === 0) {
    return buildRestDurationsForEighths(targetEighths).map(makeRest);
  }
  const totalEighths = barEvents.reduce((sum, ev) => sum + durationToEighths(ev.duration), 0);
  const missingEighths = Math.round((targetEighths - totalEighths) * 2) / 2;
  if (missingEighths < 0.5 - 1e-6) return barEvents;
  const rests = buildRestDurationsForEighths(missingEighths).map(makeRest);
  return [...barEvents, ...rests];
}

/**
 * Computes editorial beam index groups for a single measure.
 * STRICTLY splits 4/4 measures by half-bar (beats 1–2 = eighth units 0..3,
 * beats 3–4 = eighth units 4..7) even when `customBeamSize` is provided.
 * NEVER spans across unit 4 (beat 3) and NEVER puts more than 4 eighths in a beam.
 */
export function computeHalfBarBeamGroups(
  durations: Array<string | undefined>,
  isRestFlags: boolean[],
  beatsPerBar = 4,
  customBeamSize = 0
): number[][] {
  const groups: number[][] = [];
  const maxGroupSize = customBeamSize >= 2 ? Math.min(4, Math.floor(customBeamSize)) : 4;
  const isBeamable = (idx: number) => {
    const d = durations[idx] ?? "8";
    return !isRestFlags[idx] && (d === "8" || d === "16");
  };

  const flushRun = (bucket: number[]) => {
    let run: number[] = [];
    const emitRun = (items: number[]) => {
      for (let s = 0; s < items.length; s += maxGroupSize) {
        const slice = items.slice(s, s + maxGroupSize);
        if (slice.length >= 2) groups.push(slice);
      }
    };
    for (let k = 0; k < bucket.length; k++) {
      if (run.length === 0 || bucket[k] === run[run.length - 1] + 1) {
        run.push(bucket[k]);
      } else {
        emitRun(run);
        run = [bucket[k]];
      }
    }
    emitRun(run);
  };

  if (beatsPerBar === 4) {
    const half1: number[] = []; // eighth units 0..3 (beats 1–2)
    const half2: number[] = []; // eighth units 4..7 (beats 3–4)
    let unitCursor = 0;
    for (let i = 0; i < durations.length; i++) {
      const units = durationToEighths(durations[i]);
      if (isBeamable(i)) {
        if (unitCursor < 4 - 1e-6) half1.push(i);
        else half2.push(i);
      }
      unitCursor += units;
    }
    flushRun(half1);
    flushRun(half2);
  } else {
    const all: number[] = [];
    for (let i = 0; i < durations.length; i++) {
      if (isBeamable(i)) all.push(i);
    }
    flushRun(all);
  }

  return groups;
}

/**
 * Detects whether a phrase exceeds > 2 ledger lines above or below the given clef
 * and recommends an editorial `8va` or `8vb` bracket.
 */
export function detectOctaveBracket(
  midis: number[],
  clef: EditorialClef
): "8va" | "8vb" | null {
  if (clef === "percussion") return null;
  const valid = midis.filter((m) => Number.isFinite(m));
  if (valid.length === 0) return null;
  const avg = valid.reduce((sum, m) => sum + m, 0) / valid.length;
  const max = Math.max(...valid);
  const min = Math.min(...valid);

  // > 2 ledger lines thresholds:
  // Treble: lines F4(65)..F5(77); 2 ledger above = C6(84), 2 ledger below = A3(57)
  // Bass:   lines G2(43)..A3(57); 2 ledger above = E4(64), 2 ledger below = C2(36)
  // Alto:   lines F3(53)..G4(67); 2 ledger above = D5(74), 2 ledger below = B2(47)
  // Tenor:  lines D3(50)..E4(64); 2 ledger above = B4(71), 2 ledger below = G2(43)
  if (clef === "treble") {
    if (max >= 86 || avg >= 82) return "8va";
    if (min <= 52 || avg <= 55) return "8vb";
    return null;
  }
  if (clef === "bass") {
    if (max >= 67 || avg >= 62) return "8va";
    if (min <= 33 || avg <= 37) return "8vb";
    return null;
  }
  if (clef === "alto") {
    if (max >= 77 || avg >= 72) return "8va";
    if (min <= 43 || avg <= 47) return "8vb";
    return null;
  }
  if (clef === "tenor") {
    if (max >= 74 || avg >= 69) return "8va";
    if (min <= 40 || avg <= 44) return "8vb";
    return null;
  }
  return null;
}

/**
 * Returns the target octave shift (multiple of 12 semitones) for the selected RegisterId
 * relative to the active instrument family and current phrase average.
 */
export function getRegisterOctaveShift(
  registerMode: RegisterId,
  profile: InstrumentProfile,
  midis: number[]
): number {
  const valid = midis.filter((m) => Number.isFinite(m));
  if (valid.length === 0 || registerMode === "mid" || registerMode === "bridge") return 0;
  const avg = valid.reduce((s, m) => s + m, 0) / valid.length;

  if (registerMode === "low") {
    const lowTarget =
      profile === "bass" ? 36 : profile === "guitar" ? 48 : profile === "melodic" ? 55 : 48;
    const shift = Math.round((lowTarget - avg) / 12) * 12;
    return Math.min(0, Math.max(-24, shift));
  }
  if (registerMode === "high") {
    const highTarget =
      profile === "bass" ? 55 : profile === "guitar" ? 69 : profile === "melodic" ? 80 : 79;
    const shift = Math.round((highTarget - avg) / 12) * 12;
    return Math.max(0, Math.min(24, shift));
  }
  return 0;
}

export interface BridgeStepEvent {
  midis: number[];
  duration: VexDur;
  label: string;
  isRest?: boolean;
}

export interface BridgeSourceEvent {
  midis: number[];
  duration?: VexDur;
  label?: string;
  isRest?: boolean;
}

/**
 * Generates a 2-bar 4/4 Octave Connector (Grave ↔ Agudo) for ALL instruments & Teoría General:
 * - Bar 1 (4.0 beats): Phrase/scale in the instrument's comfortable LOW octave.
 * - Bar 2 (4.0 beats): Exact same phrase/scale linked +12 (or +24 for Piano/Teoría) semitones UP.
 */
export function generateRegisterBridgeEvents(
  rootPc: number,
  profile: InstrumentProfile,
  scaleIntervals: number[] = [0, 2, 4, 5, 7, 9, 11],
  sourceEvents?: BridgeSourceEvent[]
): { title: string; events: BridgeStepEvent[]; rhEvents?: BridgeStepEvent[]; lhEvents?: BridgeStepEvent[] } {
  const pc = ((Math.round(rootPc) % 12) + 12) % 12;
  const iv = scaleIntervals.length >= 4 ? scaleIntervals : [0, 2, 4, 5, 7, 9, 11];
  const noteName = (m: number) => {
    const oct = Math.floor(Math.round(m) / 12) - 1;
    return `${NOTE_NAMES[((Math.round(m) % 12) + 12) % 12]}${oct}`;
  };
  const pick = (base: number, degIdx: number) => {
    const oct = Math.floor(degIdx / iv.length);
    const idx = ((degIdx % iv.length) + iv.length) % iv.length;
    return base + oct * 12 + iv[idx];
  };

  // Base LOW sounding octave per instrument family
  const lowBaseMidi =
    profile === "bass"
      ? 36 + pc // C2..B2 (real bass low register, e.g. C2 = str 3 fret 3)
      : profile === "guitar"
      ? 48 + pc // C3..B3 (real guitar low register, e.g. C3 = str 5 fret 3)
      : profile === "melodic"
      ? 55 + pc // G3..F#4 (comfortable low wind/vocal register)
      : 36 + pc; // Piano / Teoría: C2..B2 in Bass clef

  // Octave leap into Bar 2 (Piano/Teoría jumps 2 octaves Fa -> Sol so both staves read cleanly)
  const highJump = profile === "piano" || profile === "theory" ? 24 : 12;

  // Build Bar 1 phrase (exact 4.0 beats) either from the caller's active phrase or active scale
  let bar1Base: BridgeStepEvent[];
  const usableSource = (sourceEvents ?? []).filter((e) => !e.isRest && e.midis.length > 0);
  if (usableSource.length >= 2) {
    // Take first bar (up to 4.0 beats) of the active exercise and anchor its lowest note/first note to lowBaseMidi
    const taken: BridgeStepEvent[] = [];
    let beats = 0;
    for (const ev of usableSource) {
      const dur: VexDur = ev.duration ?? "8";
      const b = durationToBeats(dur);
      if (taken.length > 0 && beats + b > 4 + 1e-6) break;
      taken.push({
        midis: [...ev.midis],
        duration: dur,
        label: ev.label ?? "",
      });
      beats += b;
      if (beats >= 4 - 1e-6) break;
    }
    const firstMidi = taken[0]?.midis[0] ?? 60;
    const shiftToLow = Math.round((lowBaseMidi - firstMidi) / 12) * 12;
    const rawBar1 = taken.map((ev) => ({
      midis: ev.midis.map((m) => m + shiftToLow),
      duration: ev.duration,
      label: ev.label,
    }));
    bar1Base = padBarEventsToExactBeats(rawBar1, 4, (dur) => ({
      midis: [],
      duration: dur,
      label: "",
      isRest: true,
    }));
  } else {
    // Fallback: 1-octave ascending phrase (exact 8 eighths = 4.0 beats)
    const eightNotes = [0, 1, 2, 3, 4, 5, 6, 7].map((deg) => pick(lowBaseMidi, deg));
    bar1Base = eightNotes.map((m, i) => ({
      midis: [m],
      duration: "8" as const,
      label: i === 0 ? `Grave (${noteName(m)})` : noteName(m),
    }));
  }

  // Ensure Bar 1 has clear Grave marker on first note
  const bar1: BridgeStepEvent[] = bar1Base.map((ev, i) =>
    ev.isRest
      ? ev
      : {
          ...ev,
          label: i === 0 ? noteName(ev.midis[0]) : noteName(ev.midis[0]),
        }
  );

  // Bar 2: exact same rhythm/contour jumped +highJump semitones (Agudo)
  const bar2: BridgeStepEvent[] = bar1Base.map((ev, i) =>
    ev.isRest
      ? ev
      : {
          midis: ev.midis.map((m) => m + highJump),
          duration: ev.duration,
          label: i === 0 ? `8ª↑ ${noteName(ev.midis[0] + highJump)}` : noteName(ev.midis[0] + highJump),
        }
  );

  if (profile === "piano" || profile === "theory") {
    // Bar 1 in Bass clef (LH active, RH whole rest); Bar 2 in Treble clef (RH active, LH whole rest)
    const lhEvents: BridgeStepEvent[] = [
      ...bar1,
      { midis: [], duration: "w", label: "", isRest: true },
    ];
    const rhEvents: BridgeStepEvent[] = [
      { midis: [], duration: "w", label: "", isRest: true },
      ...bar2,
    ];
    return {
      title: `Conector de Octavas (Fa → Sol · ${noteName(bar1.find((e) => !e.isRest)?.midis[0] ?? lowBaseMidi)} ↔ ${noteName((bar2.find((e) => !e.isRest)?.midis[0] ?? (lowBaseMidi + highJump)))})`,
      events: [...bar1, ...bar2],
      rhEvents,
      lhEvents,
    };
  }

  const lowLabel = noteName(bar1.find((e) => !e.isRest)?.midis[0] ?? lowBaseMidi);
  const highLabel = noteName(bar2.find((e) => !e.isRest)?.midis[0] ?? (lowBaseMidi + highJump));
  const instName =
    profile === "bass"
      ? "Bajo"
      : profile === "guitar"
      ? "Guitarra"
      : "Melódico / Viento";

  return {
    title: `Conector de Octavas (${instName} · ${lowLabel} ↔ ${highLabel})`,
    events: [...bar1, ...bar2],
  };
}
