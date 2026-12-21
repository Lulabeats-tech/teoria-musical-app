import { NOTE_NAMES } from "./audio";

export type ChordSize = 3 | 4;

export type UniversalDropType =
  | "closed"
  | "spread"
  | "drop2"
  | "drop3"
  | "drop24"
  | "drop23";

export interface ChordTemplate {
  id: string;
  label: string;
  suffix: string;
  size: ChordSize;
  intervals: number[];
  degreeLabels: string[];
}

export const CHORD_TEMPLATES: ChordTemplate[] = [
  // Tríadas (3 notas)
  { id: "maj_triad", label: "Mayor", suffix: "", size: 3, intervals: [0, 4, 7], degreeLabels: ["1", "3", "5"] },
  { id: "min_triad", label: "Menor", suffix: "m", size: 3, intervals: [0, 3, 7], degreeLabels: ["1", "♭3", "5"] },
  { id: "dim_triad", label: "Disminuida", suffix: "°", size: 3, intervals: [0, 3, 6], degreeLabels: ["1", "♭3", "♭5"] },
  { id: "aug_triad", label: "Aumentada", suffix: "+", size: 3, intervals: [0, 4, 8], degreeLabels: ["1", "3", "♯5"] },
  { id: "sus4_triad", label: "Sus4", suffix: "sus4", size: 3, intervals: [0, 5, 7], degreeLabels: ["1", "4", "5"] },
  { id: "sus2_triad", label: "Sus2", suffix: "sus2", size: 3, intervals: [0, 2, 7], degreeLabels: ["1", "2", "5"] },

  // Tétradas (4 notas)
  { id: "maj7", label: "Mayor 7", suffix: "maj7", size: 4, intervals: [0, 4, 7, 11], degreeLabels: ["1", "3", "5", "7"] },
  { id: "dom7", label: "Dominante 7", suffix: "7", size: 4, intervals: [0, 4, 7, 10], degreeLabels: ["1", "3", "5", "♭7"] },
  { id: "min7", label: "Menor 7", suffix: "m7", size: 4, intervals: [0, 3, 7, 10], degreeLabels: ["1", "♭3", "5", "♭7"] },
  { id: "hdim7", label: "Semidisminuido", suffix: "m7♭5", size: 4, intervals: [0, 3, 6, 10], degreeLabels: ["1", "♭3", "♭5", "♭7"] },
  { id: "dim7", label: "Disminuido 7", suffix: "°7", size: 4, intervals: [0, 3, 6, 9], degreeLabels: ["1", "♭3", "♭5", "𝄫7"] },
  { id: "minmaj7", label: "Menor Maj7", suffix: "m(maj7)", size: 4, intervals: [0, 3, 7, 11], degreeLabels: ["1", "♭3", "5", "7"] }
];

export interface UniversalVoicing {
  inversion: number;
  inversionLabel: string;
  dropType: UniversalDropType;
  closedMidis: number[];
  midis: number[];
  noteNames: string[];
  degreeOrder: string[];
  spanSemitones: number;
  bassToNextInterval: number;
}

export function getAllowedDropsForSize(size: ChordSize): Array<{ id: UniversalDropType; label: string; desc: string }> {
  if (size === 3) {
    return [
      { id: "closed", label: "Cerrada", desc: "3 voces en menos de una octava" },
      { id: "spread", label: "Spread (Drop 2)", desc: "Baja 1 octava la voz intermedia" },
      { id: "drop3", label: "Drop 3 (Bajo)", desc: "Baja 1 octava la voz grave" }
    ];
  }
  return [
    { id: "closed", label: "Cerrada", desc: "4 voces dentro de una octava" },
    { id: "drop2", label: "Drop 2", desc: "Baja 1 octava la 2ª voz desde el agudo" },
    { id: "drop3", label: "Drop 3", desc: "Baja 1 octava la 3ª voz desde el agudo" },
    { id: "drop24", label: "Drop 2&4", desc: "Baja 1 octava la 2ª y 4ª voz desde el agudo" },
    { id: "drop23", label: "Drop 2&3", desc: "Baja 1 octava la 2ª y 3ª voz desde el agudo" }
  ];
}

export function applyUniversalDrop(closedAsc: number[], dropType: UniversalDropType): number[] {
  const out = [...closedAsc].sort((a, b) => a - b);
  const n = out.length;
  if (dropType === "closed") return out;

  const dropFromTop = (k: number) => {
    const idx = n - k;
    if (idx >= 0 && idx < n) out[idx] -= 12;
  };

  if (n === 3) {
    if (dropType === "spread" || dropType === "drop2") dropFromTop(2);
    else if (dropType === "drop3") dropFromTop(3);
  } else if (n === 4) {
    if (dropType === "drop2" || dropType === "spread") dropFromTop(2);
    else if (dropType === "drop3") dropFromTop(3);
    else if (dropType === "drop24") {
      dropFromTop(2);
      dropFromTop(4);
    } else if (dropType === "drop23") {
      dropFromTop(2);
      dropFromTop(3);
    }
  }

  return out.sort((a, b) => a - b);
}

export function generateUniversalInversions(
  rootPc: number,
  template: ChordTemplate,
  dropType: UniversalDropType,
  baseOctave = 4
): UniversalVoicing[] {
  const baseMidis = template.intervals.map((iv) => (baseOctave + 1) * 12 + rootPc + iv);
  const pcToDeg = new Map<number, string>();
  template.intervals.forEach((iv, i) => {
    pcToDeg.set((rootPc + iv) % 12, template.degreeLabels[i]);
  });

  const invNames = ["Fundamental", "1ª inv.", "2ª inv.", "3ª inv."];

  return Array.from({ length: template.size }, (_, inv) => {
    const closed = baseMidis
      .map((m, i) => (i < inv ? m + 12 : m))
      .sort((a, b) => a - b);
    const midis = applyUniversalDrop(closed, dropType);
    const degreeOrder = midis.map((m) => pcToDeg.get(((m % 12) + 12) % 12) ?? "?");
    const noteNames = midis.map(
      (m) => `${NOTE_NAMES[((m % 12) + 12) % 12]}${Math.floor(m / 12) - 1}`
    );

    return {
      inversion: inv,
      inversionLabel: `${invNames[inv]} (${degreeOrder[0]} bajo)`,
      dropType,
      closedMidis: closed,
      midis,
      noteNames,
      degreeOrder,
      spanSemitones: midis[midis.length - 1] - midis[0],
      bassToNextInterval: midis.length > 1 ? midis[1] - midis[0] : 0
    };
  });
}
