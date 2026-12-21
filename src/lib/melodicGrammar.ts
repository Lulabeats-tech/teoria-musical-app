import type { VexScoreEvent } from "../components/VexFlowScore";

export type PhraseAuthor = "Bergonzi" | "Barry Harris" | "Bebop";
export type PhrasePermutation = "original" | "retrograda" | "inversion";

export interface PhraseChordSpec {
  degree: string;
  suffix: string;
  rootOffset: number; // semitones above key root
  scale: number[];    // 7-note scale pitch-class offsets relative to chord root
  chordTones: Record<"1" | "3" | "5" | "7", number>; // semitones above chord root
}

export interface PhraseProgression {
  id: string;
  label: string;
  chords: PhraseChordSpec[];
}

export type GrammarToken =
  | { type: "degree"; deg: 1 | 2 | 3 | 4 | 5 | 6 | 7; oct?: number }
  | { type: "guide"; which: "3" | "7" }
  | { type: "chrom_below"; target: "1" | "3" | "5" | "7" }
  | { type: "chrom_above"; target: "1" | "3" | "5" | "7" }
  | { type: "enclosure"; target: "1" | "3" | "5" | "7" }
  | { type: "bh_halfstep"; fromDeg: 1 | 2 | 3 | 4 | 5 | 6 | 7; dir: 1 | -1 };

export interface PhraseRule {
  id: string;
  author: PhraseAuthor;
  label: string;
  description: string;
  tokens: GrammarToken[];
}

export const PHRASE_PROGRESSIONS: PhraseProgression[] = [
  {
    id: "ii_v_i_maj",
    label: "II – V – I Mayor",
    chords: [
      {
        degree: "ii7",
        suffix: "m7",
        rootOffset: 2,
        scale: [0, 2, 3, 5, 7, 9, 10], // Dórico
        chordTones: { "1": 0, "3": 3, "5": 7, "7": 10 }
      },
      {
        degree: "V7",
        suffix: "7",
        rootOffset: 7,
        scale: [0, 2, 4, 5, 7, 9, 10], // Mixolidio
        chordTones: { "1": 0, "3": 4, "5": 7, "7": 10 }
      },
      {
        degree: "Imaj7",
        suffix: "maj7",
        rootOffset: 0,
        scale: [0, 2, 4, 5, 7, 9, 11], // Jónico
        chordTones: { "1": 0, "3": 4, "5": 7, "7": 11 }
      }
    ]
  },
  {
    id: "ii_v_i_min",
    label: "iiø – V7♭9 – i Menor",
    chords: [
      {
        degree: "iiø",
        suffix: "m7♭5",
        rootOffset: 2,
        scale: [0, 1, 3, 5, 6, 8, 10], // Locrio
        chordTones: { "1": 0, "3": 3, "5": 6, "7": 10 }
      },
      {
        degree: "V7♭9",
        suffix: "7♭9",
        rootOffset: 7,
        scale: [0, 1, 4, 5, 7, 8, 10], // Frigio dominante / HM5
        chordTones: { "1": 0, "3": 4, "5": 7, "7": 10 }
      },
      {
        degree: "im7",
        suffix: "m7",
        rootOffset: 0,
        scale: [0, 2, 3, 5, 7, 9, 10], // Dórico / menor jazz
        chordTones: { "1": 0, "3": 3, "5": 7, "7": 10 }
      }
    ]
  },
  {
    id: "turnaround",
    label: "Turnaround I – VI7 – ii – V7",
    chords: [
      {
        degree: "Imaj7",
        suffix: "maj7",
        rootOffset: 0,
        scale: [0, 2, 4, 5, 7, 9, 11],
        chordTones: { "1": 0, "3": 4, "5": 7, "7": 11 }
      },
      {
        degree: "VI7",
        suffix: "7",
        rootOffset: 9,
        scale: [0, 1, 4, 5, 7, 8, 10],
        chordTones: { "1": 0, "3": 4, "5": 7, "7": 10 }
      },
      {
        degree: "ii7",
        suffix: "m7",
        rootOffset: 2,
        scale: [0, 2, 3, 5, 7, 9, 10],
        chordTones: { "1": 0, "3": 3, "5": 7, "7": 10 }
      },
      {
        degree: "V7",
        suffix: "7",
        rootOffset: 7,
        scale: [0, 2, 4, 5, 7, 9, 10],
        chordTones: { "1": 0, "3": 4, "5": 7, "7": 10 }
      }
    ]
  }
];

export const PHRASE_RULES: PhraseRule[] = [
  {
    id: "bergonzi_1235",
    author: "Bergonzi",
    label: "Celda 1 – 2 – 3 – 5",
    description: "Estructura melódica fundamental de Jerry Bergonzi adaptada automáticamente a la cualidad de cada acorde.",
    tokens: [
      { type: "degree", deg: 1 },
      { type: "degree", deg: 2 },
      { type: "degree", deg: 3 },
      { type: "degree", deg: 5 }
    ]
  },
  {
    id: "bergonzi_3579",
    author: "Bergonzi",
    label: "Arpegio superior 3 – 5 – 7 – 9",
    description: "Despliega la tétrada desde la 3ª hasta la 9ª creando sonido moderno de superestructura.",
    tokens: [
      { type: "degree", deg: 3 },
      { type: "degree", deg: 5 },
      { type: "degree", deg: 7 },
      { type: "degree", deg: 2, oct: 1 }
    ]
  },
  {
    id: "bergonzi_perm_2351",
    author: "Bergonzi",
    label: "Permutación 2 – 3 – 5 – 1",
    description: "Desplazamiento melódico que evita comenzar siempre en la fundamental.",
    tokens: [
      { type: "degree", deg: 2 },
      { type: "degree", deg: 3 },
      { type: "degree", deg: 5 },
      { type: "degree", deg: 1, oct: 1 }
    ]
  },
  {
    id: "guide_enclosure",
    author: "Bebop",
    label: "Notas guía + Enclosure a la 3ª",
    description: "Rodea la 3ª del acorde con aproximación diatónica superior y cromática inferior (lenguaje Parker/Cannonball).",
    tokens: [
      { type: "guide", which: "7" },
      { type: "enclosure", target: "3" },
      { type: "degree", deg: 5 }
    ]
  },
  {
    id: "chromatic_approach_3",
    author: "Bebop",
    label: "Aproximación cromática hacia 3ª y 7ª",
    description: "Conecta notas del acorde mediante semitonos ascendentes y descendentes para resolver en tiempos fuertes.",
    tokens: [
      { type: "chrom_below", target: "3" },
      { type: "guide", which: "3" },
      { type: "chrom_above", target: "7" },
      { type: "guide", which: "7" }
    ]
  },
  {
    id: "barry_harris_halfstep",
    author: "Barry Harris",
    label: "Regla de ½ tono descendente",
    description: "Inserta cromatismos entre la 8ª y la 7ª (escala bebop / 6ª disminuida) para mantener las notas del acorde en tiempo fuerte.",
    tokens: [
      { type: "degree", deg: 1, oct: 1 },
      { type: "bh_halfstep", fromDeg: 1, dir: -1 },
      { type: "degree", deg: 7 },
      { type: "degree", deg: 5 }
    ]
  }
];

function closestOctaveMidi(targetPc: number, referenceMidi: number): number {
  let best = referenceMidi;
  let bestDist = Infinity;
  for (let oct = 3; oct <= 6; oct++) {
    const candidate = oct * 12 + targetPc;
    const dist = Math.abs(candidate - referenceMidi);
    if (dist < bestDist) {
      bestDist = dist;
      best = candidate;
    }
  }
  return best;
}

export interface GeneratedPhraseNote {
  midi: number; // Always Concert Pitch (C)
  chordIdx: number;
  tag: string;  // "1", "3", "7", "cr.", "enc."
}

export function generatePhraseFromRule(
  keyRootPc: number,
  progression: PhraseProgression,
  rule: PhraseRule,
  permutation: PhrasePermutation = "original",
  variationShift = 0
): { notes: GeneratedPhraseNote[]; events: VexScoreEvent[] } {
  const rawNotes: GeneratedPhraseNote[] = [];
  let lastMidi = 64 + ((keyRootPc + variationShift * 2) % 7);

  progression.chords.forEach((chord, cIdx) => {
    const chordRootPc = (keyRootPc + chord.rootOffset) % 12;
    const scaleMidi = (deg: 1 | 2 | 3 | 4 | 5 | 6 | 7, oct = 0) => {
      const semi = chord.scale[(deg - 1) % 7] ?? 0;
      return closestOctaveMidi((chordRootPc + semi) % 12, lastMidi) + oct * 12;
    };
    const toneMidi = (which: "1" | "3" | "5" | "7") => {
      const semi = chord.chordTones[which];
      return closestOctaveMidi((chordRootPc + semi) % 12, lastMidi);
    };

    const chordNotes: GeneratedPhraseNote[] = [];

    // Apply optional rotation offset across variation clicks
    const tokens = [...rule.tokens];
    if (variationShift > 0 && tokens.length > 2) {
      const k = variationShift % tokens.length;
      const rotated = [...tokens.slice(k), ...tokens.slice(0, k)];
      tokens.splice(0, tokens.length, ...rotated);
    }

    tokens.forEach((tok) => {
      if (tok.type === "degree") {
        const m = scaleMidi(tok.deg, tok.oct ?? 0);
        const clamped = Math.max(55, Math.min(82, m));
        chordNotes.push({ midi: clamped, chordIdx: cIdx, tag: String(tok.deg) });
        lastMidi = clamped;
      } else if (tok.type === "guide") {
        const m = toneMidi(tok.which);
        const clamped = Math.max(55, Math.min(82, m));
        chordNotes.push({ midi: clamped, chordIdx: cIdx, tag: `${tok.which}ª` });
        lastMidi = clamped;
      } else if (tok.type === "chrom_below") {
        const target = Math.max(56, Math.min(82, toneMidi(tok.target)));
        chordNotes.push({ midi: target - 1, chordIdx: cIdx, tag: "cr↑" });
        lastMidi = target - 1;
      } else if (tok.type === "chrom_above") {
        const target = Math.max(55, Math.min(81, toneMidi(tok.target)));
        chordNotes.push({ midi: target + 1, chordIdx: cIdx, tag: "cr↓" });
        lastMidi = target + 1;
      } else if (tok.type === "enclosure") {
        const target = Math.max(57, Math.min(80, toneMidi(tok.target)));
        // Above diatonic/whole-step + below chromatic -> target
        chordNotes.push({ midi: target + 2, chordIdx: cIdx, tag: "e+" });
        chordNotes.push({ midi: target - 1, chordIdx: cIdx, tag: "e-" });
        chordNotes.push({ midi: target, chordIdx: cIdx, tag: `${tok.target}ª` });
        lastMidi = target;
      } else if (tok.type === "bh_halfstep") {
        const base = Math.max(56, Math.min(82, scaleMidi(tok.fromDeg)));
        const passing = base + tok.dir;
        chordNotes.push({ midi: passing, chordIdx: cIdx, tag: "½t" });
        lastMidi = passing;
      }
    });

    if (permutation === "retrograda") {
      chordNotes.reverse();
    } else if (permutation === "inversion" && chordNotes.length > 1) {
      const pivot = chordNotes[0].midi;
      chordNotes.forEach((n) => {
        n.midi = Math.max(52, Math.min(84, pivot - (n.midi - pivot)));
      });
    }

    rawNotes.push(...chordNotes);
  });

  const events: VexScoreEvent[] = rawNotes.map((n) => ({
    midis: [n.midi],
    duration: "8",
    label: n.tag
  }));

  return { notes: rawNotes, events };
}
