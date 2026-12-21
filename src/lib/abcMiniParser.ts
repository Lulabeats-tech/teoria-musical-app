import type { VexScoreEvent } from "../components/VexFlowScore";

export interface ParsedAbcNote {
  midi: number;
  duration: "w" | "h" | "q" | "8" | "16";
  beats: number;
  chordSymbol?: string;
  label: string;
}

export interface ParsedAbcScore {
  title: string;
  timeSignature: string;
  keySignature: string;
  notes: ParsedAbcNote[];
  events: VexScoreEvent[];
}

export interface AbcExamplePreset {
  id: string;
  title: string;
  author: string;
  abc: string;
}

export const ABC_EXAMPLES: AbcExamplePreset[] = [
  {
    id: "levine_251",
    title: "Cadencia II–V–I con notas guía",
    author: "Enfoque Mark Levine",
    abc: `T:II-V-I en Do (Notas guía)
M:4/4
L:1/8
K:C
"Dm7"D F A c "G7"B d A F | "Cmaj7"E G B d c4 |`
  },
  {
    id: "bergonzi_cell",
    title: "Celda 1-2-3-5 desplazada",
    author: "Jerry Bergonzi",
    abc: `T:Celda Bergonzi 1-2-3-5
M:4/4
L:1/8
K:C
"Dm7"D E F A "G7"G A B d | "Cmaj7"C D E G c4 |`
  },
  {
    id: "barry_harris_dom",
    title: "Escala Bebop Dominante (½ tono)",
    author: "Barry Harris",
    abc: `T:G7 Bebop Descendente
M:4/4
L:1/8
K:C
"G7"g ^f =f e d c B A | "Cmaj7"G E C2 z4 |`
  },
  {
    id: "autumn_leaves_motif",
    title: "Motivo Autumn Leaves",
    author: "Estándar Real Book",
    abc: `T:Motivo Autumn Leaves (Bb)
M:4/4
L:1/8
K:Bb
"Cm7"G A B c "F7"f4 | "Bbmaj7"F G A B "Ebmaj7"e4 |`
  },
  {
    id: "blue_bossa_line",
    title: "Línea Blue Bossa (Menor)",
    author: "Estándar Jazz",
    abc: `T:Blue Bossa (Cm)
M:4/4
L:1/8
K:Eb
"Cm7"g f e d c4 | "Fm7"_d c B _A G4 |`
  },
  {
    id: "enclosure_target",
    title: "Enclosure a la 3ª (Mi)",
    author: "Lenguaje Bebop",
    abc: `T:Enclosure sobre Cmaj7
M:4/4
L:1/8
K:C
"Dm7"F A c e "G7"d f _e d | "Cmaj7"f _e =e G c4 |`
  }
];

const LETTER_PC: Record<string, number> = {
  C: 0,
  D: 2,
  E: 4,
  F: 5,
  G: 7,
  A: 9,
  B: 11
};

const KEY_SIG_OFFSETS: Record<string, Record<string, number>> = {
  C: {},
  G: { F: 1 },
  D: { F: 1, C: 1 },
  A: { F: 1, C: 1, G: 1 },
  E: { F: 1, C: 1, G: 1, D: 1 },
  F: { B: -1 },
  Bb: { B: -1, E: -1 },
  Eb: { B: -1, E: -1, A: -1 },
  Ab: { B: -1, E: -1, A: -1, D: -1 },
  Db: { B: -1, E: -1, A: -1, D: -1, G: -1 },
  Am: {},
  Cm: { B: -1, E: -1, A: -1 },
  Dm: { B: -1 },
  Gm: { B: -1, E: -1 },
  Em: { F: 1 }
};

function lengthFactorToDuration(mult: number): { duration: ParsedAbcNote["duration"]; beats: number } {
  if (mult >= 8) return { duration: "w", beats: 4 };
  if (mult >= 4) return { duration: "h", beats: 2 };
  if (mult >= 2) return { duration: "q", beats: 1 };
  if (mult >= 1) return { duration: "8", beats: 0.5 };
  return { duration: "16", beats: 0.25 };
}

export function parseAbcMini(abcText: string): ParsedAbcScore {
  const lines = abcText.split(/\r?\n/);
  let title = "Ejercicio ABC";
  let timeSignature = "4/4";
  let keySignature = "C";
  let baseUnit = 0.5; // L:1/8 default -> 0.5 beat
  const bodyTokens: string[] = [];

  for (const raw of lines) {
    const line = raw.trim();
    if (!line || line.startsWith("%")) continue;
    if (/^[A-Z]:/.test(line)) {
      const k = line[0];
      const val = line.slice(2).trim();
      if (k === "T") title = val || title;
      else if (k === "M") timeSignature = val || timeSignature;
      else if (k === "K") keySignature = val.replace(/\s+/g, "") || "C";
      else if (k === "L") {
        const frac = val.split("/").map(Number);
        if (frac.length === 2 && frac[0] > 0 && frac[1] > 0) {
          baseUnit = (frac[0] / frac[1]) * 4;
        }
      }
      continue;
    }
    bodyTokens.push(line);
  }

  const body = bodyTokens.join(" ").replace(/\|/g, " ");
  const keyAcc = KEY_SIG_OFFSETS[keySignature] ?? {};
  const notes: ParsedAbcNote[] = [];
  let pendingChord: string | undefined;

  // Tokenize quoted chords ("Dm7") and ABC note specs (^f'2, _B,1/2, z4, etc.)
  const regex = /"([^"]+)"|([\^_=]?)([A-Ga-gz])([,']*)(\d*(?:\/\d*)?)/g;
  let match: RegExpExecArray | null;

  while ((match = regex.exec(body)) !== null) {
    if (match[1]) {
      pendingChord = match[1].trim();
      continue;
    }

    const accStr = match[2];
    const rawLetter = match[3];
    const octMods = match[4] || "";
    const lenStr = match[5] || "";

    if (rawLetter === "z") {
      // Skip explicit rest glyph while keeping chord symbol flowing cleanly
      continue;
    }

    const upper = rawLetter.toUpperCase();
    const basePc = LETTER_PC[upper];
    if (basePc === undefined) continue;

    // ABC convention: uppercase C-B = octave 4, lowercase c-b = octave 5
    let octave = rawLetter === upper ? 4 : 5;
    for (const ch of octMods) {
      if (ch === ",") octave -= 1;
      if (ch === "'") octave += 1;
    }

    let accOffset = keyAcc[upper] ?? 0;
    if (accStr === "^") accOffset = 1;
    else if (accStr === "_") accOffset = -1;
    else if (accStr === "=") accOffset = 0;

    const midi = (octave + 1) * 12 + basePc + accOffset;

    let mult = 1;
    if (lenStr) {
      if (lenStr.includes("/")) {
        const [numStr, denStr] = lenStr.split("/");
        const num = numStr ? Number(numStr) : 1;
        const den = denStr ? Number(denStr) : 2;
        if (den > 0) mult = num / den;
      } else {
        mult = Number(lenStr) || 1;
      }
    }

    // Scale relative to L:1/8 baseline
    const eighthUnits = (baseUnit * mult) / 0.5;
    const { duration, beats } = lengthFactorToDuration(eighthUnits);

    const chordSymbol = pendingChord;
    pendingChord = undefined;

    const accLabel = accStr === "^" ? "♯" : accStr === "_" ? "♭" : "";
    notes.push({
      midi,
      duration,
      beats,
      chordSymbol,
      label: chordSymbol ? `${chordSymbol}` : `${upper}${accLabel}`
    });
  }

  const events: VexScoreEvent[] = notes.map((n) => ({
    midis: [n.midi],
    duration: n.duration,
    label: n.label
  }));

  return {
    title,
    timeSignature,
    keySignature: keySignature.replace(/m$/, ""),
    notes,
    events
  };
}
