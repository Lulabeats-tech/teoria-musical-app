import { NOTE_NAMES } from "./audio";
import type { InstrumentProfile, TranspositionPresetId } from "../context/InstrumentContext";

export type InstrumentFamily = "maderas" | "metales" | "cuerdas" | "armónicos";
export type RangeZoneStatus = "optimo" | "extremo_grave" | "extremo_agudo" | "fuera_de_rango";

export interface InstrumentRangeSpec {
  id: string;
  name: string;
  family: InstrumentFamily;
  transpositionPresetId: TranspositionPresetId;
  clef: "treble" | "bass";
  absMin: number;     // Concert pitch MIDI
  comfortMin: number; // Concert pitch MIDI
  comfortMax: number; // Concert pitch MIDI
  absMax: number;     // Concert pitch MIDI
  tip: string;
}

export interface MidiRangeEvaluation {
  midi: number;
  noteName: string;
  status: RangeZoneStatus;
}

export interface RangeValidationSummary {
  instrument: InstrumentRangeSpec;
  evaluations: MidiRangeEvaluation[];
  outOfRangeCount: number;
  extremeCount: number;
  optimalCount: number;
  suggestedOctaveShift: -12 | 0 | 12;
}

export const ORCHESTRAL_RANGES: InstrumentRangeSpec[] = [
  {
    id: "flute",
    name: "Flauta traversa (Do)",
    family: "maderas",
    transpositionPresetId: "C",
    clef: "treble",
    absMin: 60,
    comfortMin: 64,
    comfortMax: 89,
    absMax: 96,
    tip: "Debajo de E4 suena suave y airosa; encima de F6 exige mayor apoyo de aire."
  },
  {
    id: "clarinet",
    name: "Clarinete (Si♭)",
    family: "maderas",
    transpositionPresetId: "Bb_std",
    clef: "treble",
    absMin: 50,
    comfortMin: 54,
    comfortMax: 84,
    absMax: 92,
    tip: "Registro chalumeau (D3–F4 real) muy aterciopelado; clarino (A4–C6) brillante y versátil."
  },
  {
    id: "alto_sax",
    name: "Saxo Alto (Mi♭)",
    family: "maderas",
    transpositionPresetId: "Eb",
    clef: "treble",
    absMin: 49,
    comfortMin: 55,
    comfortMax: 77,
    absMax: 81,
    tip: "Registro cantabile ideal entre G3 y F5 real; por encima de A5 entra en altísimo."
  },
  {
    id: "tenor_sax",
    name: "Saxo Tenor (Si♭)",
    family: "maderas",
    transpositionPresetId: "Bb_tenor",
    clef: "treble",
    absMin: 44,
    comfortMin: 50,
    comfortMax: 72,
    absMax: 76,
    tip: "Gran calidez y cuerpo en el medio (D3–C5 real)."
  },
  {
    id: "trumpet",
    name: "Trompeta (Si♭)",
    family: "metales",
    transpositionPresetId: "Bb_std",
    clef: "treble",
    absMin: 52,
    comfortMin: 58,
    comfortMax: 79,
    absMax: 84,
    tip: "Evita pasajes sostenidos sobre G5 real para no fatigar la embocadura."
  },
  {
    id: "trombone",
    name: "Trombón Tenor (Do)",
    family: "metales",
    transpositionPresetId: "C",
    clef: "bass",
    absMin: 40,
    comfortMin: 43,
    comfortMax: 67,
    absMax: 72,
    tip: "Ideal en clave de Fa entre G2 y G4; da cuerpo cálido o potencia en metales."
  },
  {
    id: "french_horn",
    name: "Corno Francés (Fa)",
    family: "metales",
    transpositionPresetId: "F",
    clef: "treble",
    absMin: 41,
    comfortMin: 50,
    comfortMax: 74,
    absMax: 77,
    tip: "Registro noble y redondo entre D3 y D5 real."
  },
  {
    id: "violin",
    name: "Violín (Do)",
    family: "cuerdas",
    transpositionPresetId: "C",
    clef: "treble",
    absMin: 55,
    comfortMin: 55,
    comfortMax: 88,
    absMax: 98,
    tip: "Cuerda G3 muy expresiva; sobre E6 entra en posiciones agudas exigentes."
  },
  {
    id: "cello",
    name: "Violonchelo (Do)",
    family: "cuerdas",
    transpositionPresetId: "C",
    clef: "bass",
    absMin: 36,
    comfortMin: 38,
    comfortMax: 69,
    absMax: 79,
    tip: "Cuerda C2 rica en fundamentales; registro tenor cantabile entre C3 y A4."
  },
  {
    id: "guitar",
    name: "Guitarra (Do)",
    family: "armónicos",
    transpositionPresetId: "C",
    clef: "treble",
    absMin: 40,
    comfortMin: 45,
    comfortMax: 76,
    absMax: 84,
    tip: "Suena una octava abajo de lo escrito; evita acordes densos debajo de A2."
  },
  {
    id: "bass",
    name: "Bajo / Contrabajo (Do)",
    family: "cuerdas",
    transpositionPresetId: "C",
    clef: "bass",
    absMin: 28,
    comfortMin: 31,
    comfortMax: 58,
    absMax: 67,
    tip: "Para acordes o double stops busca registro desde G2 hacia arriba."
  },
  {
    id: "piano",
    name: "Piano (88 teclas)",
    family: "armónicos",
    transpositionPresetId: "C",
    clef: "treble",
    absMin: 21,
    comfortMin: 36,
    comfortMax: 96,
    absMax: 108,
    tip: "Respeta los Low Interval Limits debajo de C3 para mantener claridad armónica."
  }
];

export function formatMidiName(midi: number): string {
  if (!Number.isFinite(midi)) return "—";
  const rounded = Math.round(midi);
  const pc = ((rounded % 12) + 12) % 12;
  const oct = Math.floor(rounded / 12) - 1;
  return `${NOTE_NAMES[pc]}${oct}`;
}

export function classifyMidiForInstrument(midi: number, spec: InstrumentRangeSpec): RangeZoneStatus {
  if (!Number.isFinite(midi) || midi < spec.absMin || midi > spec.absMax) return "fuera_de_rango";
  if (midi < spec.comfortMin) return "extremo_grave";
  if (midi > spec.comfortMax) return "extremo_agudo";
  return "optimo";
}

export function getRangeSpecForProfile(profile?: InstrumentProfile): InstrumentRangeSpec {
  if (profile === "guitar") {
    return ORCHESTRAL_RANGES.find((r) => r.id === "guitar")!;
  }
  if (profile === "bass") {
    return ORCHESTRAL_RANGES.find((r) => r.id === "bass")!;
  }
  if (profile === "melodic") {
    return {
      id: "melodic_generic",
      name: "Vientos / Cuerdas Melódicas",
      family: "maderas",
      transpositionPresetId: "C",
      clef: "treble",
      absMin: 48,
      comfortMin: 55,
      comfortMax: 84,
      absMax: 92,
      tip: "Rango melódico seguro para lectura en clave de Sol o Fa.",
    };
  }
  return ORCHESTRAL_RANGES.find((r) => r.id === "piano")!;
}

/**
 * Filters out NaN/Infinity/undefined MIDI values and shifts any out-of-range
 * pitches by octaves so they fit safely inside the target instrument range.
 */
export function sanitizeMidisForProfile(
  rawMidis: unknown,
  profile?: InstrumentProfile,
  fallbackMidi = 60
): number[] {
  const safeFallback = Number.isFinite(fallbackMidi) ? Math.round(fallbackMidi) : 60;
  if (!Array.isArray(rawMidis)) return [safeFallback];
  const spec = getRangeSpecForProfile(profile);
  const out: number[] = [];

  for (const item of rawMidis) {
    if (typeof item !== "number" || !Number.isFinite(item)) continue;
    let m = Math.round(item);
    let guard = 0;
    while (m < spec.absMin && guard < 12) {
      m += 12;
      guard++;
    }
    guard = 0;
    while (m > spec.absMax && guard < 12) {
      m -= 12;
      guard++;
    }
    if (m < spec.absMin) m = spec.absMin;
    if (m > spec.absMax) m = spec.absMax;
    out.push(m);
  }

  return out.length > 0 ? out : [Math.max(spec.absMin, Math.min(spec.absMax, safeFallback))];
}

export function validateMidisForInstrument(
  concertMidis: number[],
  spec: InstrumentRangeSpec
): RangeValidationSummary {
  const evaluations: MidiRangeEvaluation[] = concertMidis.map((midi) => ({
    midi,
    noteName: formatMidiName(midi),
    status: classifyMidiForInstrument(midi, spec)
  }));

  const outOfRangeCount = evaluations.filter((e) => e.status === "fuera_de_rango").length;
  const extremeCount = evaluations.filter(
    (e) => e.status === "extremo_grave" || e.status === "extremo_agudo"
  ).length;
  const optimalCount = evaluations.filter((e) => e.status === "optimo").length;

  let suggestedOctaveShift: -12 | 0 | 12 = 0;
  if (concertMidis.length > 0 && outOfRangeCount > 0) {
    const avg = concertMidis.reduce((a, b) => a + b, 0) / concertMidis.length;
    const comfortCenter = (spec.comfortMin + spec.comfortMax) / 2;
    suggestedOctaveShift = avg < comfortCenter ? 12 : -12;
  }

  return {
    instrument: spec,
    evaluations,
    outOfRangeCount,
    extremeCount,
    optimalCount,
    suggestedOctaveShift
  };
}
