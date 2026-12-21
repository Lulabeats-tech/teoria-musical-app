import { NOTE_NAMES } from "./audio";
import { parseProgressionText } from "./voiceLeadingEngine";

export type BaixariaTechnique =
  | "arpegio_choro"
  | "bordadura_cromatica"
  | "pedal_guinga"
  | "escala_descendente";

export interface BaixariaNoteEvent {
  stepIndex: number; // 0..3 (4 sixteenth/eighth notes per bar)
  midi: number;
  noteName: string;
  tag: string;
  isPedal: boolean;
}

export interface BaixariaBarResult {
  barIndex: number;
  chordSymbol: string;
  chordVoicingMidis: number[];
  chordNoteNames: string[];
  events: BaixariaNoteEvent[];
  summary: string;
}

function fmt(midi: number): string {
  const pc = ((midi % 12) + 12) % 12;
  const oct = Math.floor(midi / 12) - 1;
  return `${NOTE_NAMES[pc]}${oct}`;
}

function bassMidiForPc(pc: number, minMidi = 40, maxMidi = 55): number {
  let m = 36 + ((pc % 12) + 12) % 12;
  while (m < minMidi) m += 12;
  while (m > maxMidi) m -= 12;
  return m;
}

export function generateBaixariaLines(
  progressionText: string,
  technique: BaixariaTechnique,
  pedalOpenMidi: number | null = 45 // A2 open string by default if pedal_guinga
): BaixariaBarResult[] {
  const chords = parseProgressionText(
    progressionText.trim() || "Am7 | D7 | Gmaj7 | Cmaj7 | F#m7b5 | B7 | Em"
  );

  return chords.map((ch, idx) => {
    const nextCh = chords[(idx + 1) % chords.length];
    const currRoot = bassMidiForPc(ch.rootPc, 40, 52);
    const nextRoot = bassMidiForPc(nextCh.rootPc, 40, 52);
    const thirdSemi = ch.quality === "min" || ch.quality === "hdim" || ch.quality === "dim" ? 3 : 4;
    const fifthSemi = ch.quality === "hdim" || ch.quality === "dim" ? 6 : 7;

    // Upper guitar chord voicing (D3..G4 region)
    const upperVoicing = [
      60 + ((ch.rootPc + thirdSemi) % 12),
      60 + ((ch.rootPc + fifthSemi) % 12),
      60 + (ch.essentialPcs[1] ?? (ch.rootPc + 10) % 12),
    ].sort((a, b) => a - b);

    // Leading chromatic approach to nextRoot
    const approachUp = nextRoot - 1;
    const approachDown = nextRoot + 1;

    let rawEvents: Array<{ midi: number; tag: string; isPedal?: boolean }> = [];
    let summary = "";

    if (technique === "arpegio_choro") {
      const m5 = currRoot + fifthSemi;
      const m3 = currRoot + thirdSemi;
      const lead = Math.abs(m3 - approachDown) <= Math.abs(m3 - approachUp) ? approachDown : approachUp;
      rawEvents = [
        { midi: currRoot, tag: "Fund." },
        { midi: m5, tag: "5ª" },
        { midi: m3, tag: "3ª" },
        { midi: lead, tag: "Aprox. crom." },
      ];
      summary = `Arpegio descendente/quebrado de 7 cuerdas enlazando a ${fmt(nextRoot)}.`;
    } else if (technique === "bordadura_cromatica") {
      rawEvents = [
        { midi: currRoot, tag: "Fund." },
        { midi: nextRoot + 2, tag: "Bord. sup." },
        { midi: nextRoot - 1, tag: "Sensible crom." },
        { midi: nextRoot + 1, tag: "SubV aprox." },
      ];
      summary = `Doble bordadura cromática cercando la fundamental destino (${fmt(nextRoot)}).`;
    } else if (technique === "pedal_guinga") {
      const pedal = pedalOpenMidi ?? 45;
      const m3 = bassMidiForPc((ch.rootPc + thirdSemi) % 12, 46, 58);
      rawEvents = [
        { midi: currRoot, tag: "Bajo real" },
        { midi: pedal, tag: "Pedal aire", isPedal: true },
        { midi: m3, tag: "3ª / contrapunto" },
        { midi: pedal, tag: "Pedal aire", isPedal: true },
      ];
      summary = `Contrapunto estilo Guinga intercalando cuerda al aire pedal (${fmt(pedal)}).`;
    } else {
      // escala_descendente
      const m7 = currRoot + (ch.quality === "maj" ? 11 : 10) - 12;
      const step1 = currRoot;
      const step2 = currRoot - 1 >= 38 ? currRoot - 1 : currRoot + 2;
      const step3 = m7 >= 38 ? m7 : currRoot - 2;
      rawEvents = [
        { midi: step1, tag: "Fund." },
        { midi: step2, tag: "Paso" },
        { midi: step3, tag: "7ª / grado" },
        { midi: approachUp >= 38 ? approachUp : nextRoot + 1, tag: "Enlace" },
      ];
      summary = `Conducción escalar descendente hacia ${nextCh.symbol}.`;
    }

    return {
      barIndex: idx,
      chordSymbol: ch.symbol,
      chordVoicingMidis: upperVoicing,
      chordNoteNames: upperVoicing.map(fmt),
      events: rawEvents.map((ev, stepIndex) => ({
        stepIndex,
        midi: ev.midi,
        noteName: fmt(ev.midi),
        tag: ev.tag,
        isPedal: Boolean(ev.isPedal),
      })),
      summary,
    };
  });
}
