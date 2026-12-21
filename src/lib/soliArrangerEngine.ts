import { NOTE_NAMES } from "./audio";
import { parseChordSymbol } from "./voiceLeadingEngine";

export type SoliStyle = "closed_4" | "drop2_4" | "drop24_4" | "double_lead_5";

export interface SoliMelodyNote {
  midi: number;
  durationBeats: number;
  chordSymbol: string;
}

export interface SoliHarmonizedSlice {
  index: number;
  leadMidi: number;
  leadName: string;
  chordSymbol: string;
  harmonizationTag: "acorde_principal" | "disminuido_paso" | "aproximacion_cromatica";
  voices: number[]; // sorted low -> high (Lead is always top)
  voiceNames: string[];
}

export interface SoliMelodyPreset {
  id: string;
  title: string;
  bpm: number;
  notes: SoliMelodyNote[];
}

function fmt(midi: number): string {
  return `${NOTE_NAMES[((midi % 12) + 12) % 12]}${Math.floor(midi / 12) - 1}`;
}

export const SOLI_PRESETS: SoliMelodyPreset[] = [
  {
    id: "nestico_ii_v_i",
    title: "Soli Big Band II–V–I (Estilo Nestico)",
    bpm: 120,
    notes: [
      { midi: 74, durationBeats: 1, chordSymbol: "Dm9" },    // D5 (chord tone)
      { midi: 76, durationBeats: 1, chordSymbol: "Dm9" },    // E5 (9th)
      { midi: 77, durationBeats: 0.5, chordSymbol: "Dm9" },  // F5 (b3)
      { midi: 78, durationBeats: 0.5, chordSymbol: "Dm9" },  // F#5 (passing -> dim!)
      { midi: 79, durationBeats: 1, chordSymbol: "Dm9" },    // G5 (11th / passing)
      { midi: 81, durationBeats: 1, chordSymbol: "G13" },    // A5 (9th)
      { midi: 79, durationBeats: 0.5, chordSymbol: "G13" },  // G5 (root)
      { midi: 78, durationBeats: 0.5, chordSymbol: "G13" },  // F#5 (passing!)
      { midi: 77, durationBeats: 1, chordSymbol: "G13" },    // F5 (b7)
      { midi: 76, durationBeats: 2, chordSymbol: "Cmaj9" }   // E5 (3rd)
    ]
  },
  {
    id: "ellington_sax_soli",
    title: "Línea Cromática de Saxos (Double Lead)",
    bpm: 108,
    notes: [
      { midi: 76, durationBeats: 1, chordSymbol: "Fmaj7" },  // E5 (7)
      { midi: 75, durationBeats: 0.5, chordSymbol: "Fmaj7" },// Eb5 (chromatic passing!)
      { midi: 74, durationBeats: 1.5, chordSymbol: "Fmaj7" },// D5 (6)
      { midi: 72, durationBeats: 1, chordSymbol: "Gm7" },    // C5 (11)
      { midi: 74, durationBeats: 1, chordSymbol: "C7" },     // D5 (9)
      { midi: 73, durationBeats: 0.5, chordSymbol: "C7" },   // Db5 (b9 passing)
      { midi: 72, durationBeats: 0.5, chordSymbol: "C7" },   // C5 (root)
      { midi: 69, durationBeats: 2, chordSymbol: "Fmaj7" }   // A4 (3rd)
    ]
  }
];

export function harmonizeSoliMelody(
  melody: SoliMelodyNote[],
  style: SoliStyle
): SoliHarmonizedSlice[] {
  return melody.map((note, idx) => {
    const parsed = parseChordSymbol(note.chordSymbol);
    const leadPc = ((note.midi % 12) + 12) % 12;

    const structuralPcs = parsed
      ? Array.from(new Set([...parsed.essentialPcs, ...parsed.optionalPcs, ...parsed.colorPcs.slice(0, 1)]))
      : [0, 4, 7, 11];
    const isChordTone = structuralPcs.includes(leadPc);

    let harmonizationTag: SoliHarmonizedSlice["harmonizationTag"] = "acorde_principal";
    let poolPcs = Array.from(
      new Set([leadPc, ...(parsed?.essentialPcs ?? [4, 11]), ...(parsed?.optionalPcs ?? [0, 7])])
    );

    if (!isChordTone) {
      const nextNote = melody[idx + 1];
      const isChromaticNeighbor = nextNote && Math.abs(nextNote.midi - note.midi) === 1;
      harmonizationTag = isChromaticNeighbor ? "aproximacion_cromatica" : "disminuido_paso";
      poolPcs = [leadPc, (leadPc + 3) % 12, (leadPc + 6) % 12, (leadPc + 9) % 12];
    }

    // Build 4-note closed block strictly descending from leadMidi
    const closedDesc: number[] = [note.midi];
    let cursor = note.midi - 1;
    while (closedDesc.length < 4 && cursor >= 36) {
      const pc = ((cursor % 12) + 12) % 12;
      if (poolPcs.includes(pc) && !closedDesc.some((m) => ((m % 12) + 12) % 12 === pc)) {
        closedDesc.push(cursor);
      }
      cursor--;
    }
    // Fallback fill if fewer than 4 distinct pitch classes were found
    cursor = note.midi - 3;
    while (closedDesc.length < 4 && cursor >= 36) {
      if (!closedDesc.includes(cursor)) closedDesc.push(cursor);
      cursor -= 3;
    }

    const closedAsc = [...closedDesc].sort((a, b) => a - b); // [v0, v1, v2, lead]
    let voices = [...closedAsc];

    if (style === "drop2_4" && voices.length === 4) {
      voices[2] -= 12;
    } else if (style === "drop24_4" && voices.length === 4) {
      voices[2] -= 12;
      voices[0] -= 12;
    } else if (style === "double_lead_5" && voices.length === 4) {
      // 5 voices: Lead doubled an octave below + full 4-note closed block
      voices = [note.midi - 12, ...closedAsc];
    }

    voices.sort((a, b) => a - b);

    return {
      index: idx,
      leadMidi: note.midi,
      leadName: fmt(note.midi),
      chordSymbol: note.chordSymbol,
      harmonizationTag,
      voices,
      voiceNames: voices.map(fmt)
    };
  });
}
