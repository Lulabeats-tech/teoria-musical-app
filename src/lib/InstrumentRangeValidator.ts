import { NOTE_NAMES } from "./audio";
import type { InstrumentProfile, TranspositionPresetId } from "../context/InstrumentContext";

export type InstrumentFamily = "maderas" | "metales" | "cuerdas" | "armónicos" | "voces";
export type RangeZoneStatus = "optimo" | "extremo_grave" | "extremo_agudo" | "fuera_de_rango";

export interface InstrumentRangeSpec {
  id: string;
  name: string;
  family: InstrumentFamily;
  transpositionPresetId: TranspositionPresetId;
  clef: "treble" | "bass" | "alto";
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
    id: "recorder",
    name: "Flauta dulce Soprano / Contralto (Do)",
    family: "maderas",
    transpositionPresetId: "C",
    clef: "treble",
    absMin: 60,
    comfortMin: 62,
    comfortMax: 84,
    absMax: 91,
    tip: "Cuida la presión de aire en el registro agudo (sobre A5) abriendo parcialmente el orificio del pulgar."
  },
  {
    id: "oboe",
    name: "Oboe (Do)",
    family: "maderas",
    transpositionPresetId: "C",
    clef: "treble",
    absMin: 58,
    comfortMin: 62,
    comfortMax: 84,
    absMax: 91,
    tip: "Registro expresivo ideal entre D4 y C6; las notas graves bajo D4 tienden a sonar fuertes."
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
    id: "bassoon",
    name: "Fagot (Do)",
    family: "maderas",
    transpositionPresetId: "C",
    clef: "bass",
    absMin: 34,
    comfortMin: 38,
    comfortMax: 67,
    absMax: 75,
    tip: "Gran agilidad en staccato y timbre lírico en clave de Fa (D2–G4)."
  },
  {
    id: "soprano_sax",
    name: "Saxo Soprano (Si♭)",
    family: "maderas",
    transpositionPresetId: "Bb_std",
    clef: "treble",
    absMin: 56,
    comfortMin: 60,
    comfortMax: 82,
    absMax: 87,
    tip: "Afinación delicada en agudos sobre C6 escrito; gran proyección cantabile."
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
    id: "baritone_sax",
    name: "Saxo Barítono (Mi♭)",
    family: "maderas",
    transpositionPresetId: "Eb",
    clef: "treble",
    absMin: 36,
    comfortMin: 42,
    comfortMax: 64,
    absMax: 69,
    tip: "Se lee en clave de Sol una octava + 6ª mayor arriba del sonido real."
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
    id: "viola",
    name: "Viola (Do · Clave de Do en 3ª)",
    family: "cuerdas",
    transpositionPresetId: "C",
    clef: "alto",
    absMin: 48,
    comfortMin: 48,
    comfortMax: 79,
    absMax: 88,
    tip: "Lectura estándar en Clave de Do en 3ª línea (Alto); el Do central queda en la línea media."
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
    id: "contrabass",
    name: "Contrabajo (Do · Clave de Fa)",
    family: "cuerdas",
    transpositionPresetId: "C",
    clef: "bass",
    absMin: 28,
    comfortMin: 31,
    comfortMax: 55,
    absMax: 64,
    tip: "Suena una octava debajo de lo escrito; aplica digitación Simandl (1-2-4) en posiciones bajas."
  },
  {
    id: "voice_soprano",
    name: "Voz · Soprano",
    family: "voces",
    transpositionPresetId: "C",
    clef: "treble",
    absMin: 60,
    comfortMin: 64,
    comfortMax: 79,
    absMax: 84,
    tip: "Tesitura cómoda C4–G5; planifica respiraciones cada 2–4 compases."
  },
  {
    id: "voice_alto",
    name: "Voz · Contralto / Alto",
    family: "voces",
    transpositionPresetId: "C",
    clef: "treble",
    absMin: 53,
    comfortMin: 57,
    comfortMax: 72,
    absMax: 77,
    tip: "Timbre cálido entre F3 y F5; cuida el passaggio alrededor de E4."
  },
  {
    id: "voice_tenor",
    name: "Voz · Tenor",
    family: "voces",
    transpositionPresetId: "C",
    clef: "treble",
    absMin: 48,
    comfortMin: 52,
    comfortMax: 67,
    absMax: 72,
    tip: "Convencionalmente se escribe en clave de Sol sonando 8ª abajo."
  },
  {
    id: "voice_baritone_bass",
    name: "Voz · Barítono / Bajo",
    family: "voces",
    transpositionPresetId: "C",
    clef: "bass",
    absMin: 40,
    comfortMin: 45,
    comfortMax: 60,
    absMax: 65,
    tip: "Clave de Fa; registro resonantísimo entre A2 y C4."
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

/**
 * Standard Bb Trumpet valve combinations (1=index, 2=middle, 3=ring; [] = open) indexed by WRITTEN MIDI.
 */
export const TRUMPET_VALVE_FINGERINGS: Record<number, number[]> = {
  54: [1, 2, 3], // F#3
  55: [1, 3],    // G3
  56: [2, 3],    // G#3
  57: [1, 2],    // A3
  58: [1],       // Bb3
  59: [2],       // B3
  60: [],        // C4
  61: [1, 2, 3], // C#4
  62: [1, 3],    // D4
  63: [2, 3],    // Eb4
  64: [1, 2],    // E4
  65: [1],       // F4
  66: [2],       // F#4
  67: [],        // G4
  68: [2, 3],    // Ab4
  69: [1, 2],    // A4
  70: [1],       // Bb4
  71: [2],       // B4
  72: [],        // C5
  73: [1, 2],    // C#5
  74: [1],       // D5
  75: [2],       // Eb5
  76: [],        // E5
  77: [1],       // F5
  78: [2],       // F#5
  79: [],        // G5
  80: [2, 3],    // Ab5
  81: [1, 2],    // A5
  82: [1],       // Bb5
  83: [2],       // B5
  84: [],        // C6
};

/**
 * Baroque C-Soprano Recorder (Flauta Dulce) fingering vectors.
 * Array of 8 values: [thumb(0), LH1, LH2, LH3, RH1, RH2, RH3, RH4] where 1=closed, 0=open, 0.5=half-holed thumb.
 */
export const RECORDER_HOLE_FINGERINGS: Record<number, number[]> = {
  60: [1, 1, 1, 1, 1, 1, 1, 1], // C4 written (sounds C5)
  62: [1, 1, 1, 1, 1, 1, 1, 0], // D4
  64: [1, 1, 1, 1, 1, 1, 0, 0], // E4
  65: [1, 1, 1, 1, 1, 0, 1, 1], // F4 (Baroque forked)
  66: [1, 1, 1, 1, 0, 1, 1, 0], // F#4
  67: [1, 1, 1, 1, 0, 0, 0, 0], // G4
  68: [1, 1, 1, 0, 1, 1, 0.5, 0], // G#4
  69: [1, 1, 1, 0, 0, 0, 0, 0], // A4
  70: [1, 1, 0, 1, 1, 0, 0, 0], // Bb4
  71: [1, 1, 0, 0, 0, 0, 0, 0], // B4
  72: [1, 0, 1, 0, 0, 0, 0, 0], // C5
  73: [0, 1, 1, 0, 0, 0, 0, 0], // C#5
  74: [0, 0, 1, 0, 0, 0, 0, 0], // D5
  75: [0, 0, 1, 1, 1, 1, 1, 0], // Eb5
  76: [0.5, 1, 1, 1, 1, 1, 0, 0], // E5
  77: [0.5, 1, 1, 1, 1, 0, 1, 0], // F5
  79: [0.5, 1, 1, 1, 0, 0, 0, 0], // G5
};

/**
 * Returns indices where wind/vocal breath marks (',') should be engraved (typically every 4 or 8 beats).
 */
export function suggestBreathMarks(durationsInBeats: number[], phraseBeats = 8): number[] {
  const marks: number[] = [];
  let acc = 0;
  for (let i = 0; i < durationsInBeats.length - 1; i++) {
    acc += durationsInBeats[i];
    if (acc >= phraseBeats) {
      marks.push(i);
      acc = 0;
    }
  }
  return marks;
}

export function getTrumpetValveLabel(writtenMidi: number): string {
  const valves = TRUMPET_VALVE_FINGERINGS[Math.round(writtenMidi)];
  if (!valves) return "";
  return valves.length === 0 ? "0" : valves.join("-");
}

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
      tip: "Rango melódico seguro para lectura en clave de Sol, Fa o Do en 3ª.",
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

export type ReadingClefMode = "treble" | "bass" | "alto" | "tenor" | "grand_staff";

/**
 * Returns the whole-sequence octave shift (multiple of 12 semitones) that places
 * a phrase's center comfortably on the target clef without excessive ledger lines.
 */
export function getOctaveShiftForClef(
  midis: number[],
  clef: "treble" | "bass" | "alto" | "tenor"
): number {
  const valid = midis.filter((m) => Number.isFinite(m));
  if (valid.length === 0) return 0;
  const avg = valid.reduce((sum, m) => sum + m, 0) / valid.length;
  // Target centers:
  // - treble: 66 (F#4 -> keeps C4-C5 & C4-G4 cleanly centered at shift 0)
  // - alto:   60 (C4 middle line -> keeps C4-G4 right on lines 3-5, F4-C5 shifts to F3-C4)
  // - tenor:  57 (A3 middle line -> shifts C4-G4 to C3-G3, C4-C5 to C3-C4)
  // - bass:   50 (D3 middle line -> shifts C4-C5 to C3-C4, C4-G4 to C3-G3)
  const targetCenter =
    clef === "bass" ? 50 : clef === "tenor" ? 57 : clef === "alto" ? 60 : 66;
  const octaves = Math.round((targetCenter - avg) / 12);
  return octaves * 12;
}

/**
 * Shifts a MIDI array by a single uniform octave multiple to fit comfortably on the given clef.
 */
export function fitMidisOctaveForClef(
  midis: number[],
  clef: "treble" | "bass" | "alto" | "tenor"
): number[] {
  const shift = getOctaveShiftForClef(midis, clef);
  if (shift === 0) return midis;
  return midis.map((m) => (Number.isFinite(m) ? m + shift : m));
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
