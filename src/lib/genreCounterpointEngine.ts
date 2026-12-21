import { NOTE_NAMES } from "./audio";
import { parseProgressionText } from "./voiceLeadingEngine";

export type CounterpointGenre = "jazz" | "tango" | "folclore" | "flamenco";

export interface GenreCounterlineBar {
  barIndex: number;
  chordSymbol: string;
  leadMidis: number[];
  counterMidis: number[];
  rhythmNote: string;
  styleExplanation: string;
}

export interface GenreCounterpointResult {
  genre: CounterpointGenre;
  title: string;
  timeSignature: string;
  summary: string;
  bars: GenreCounterlineBar[];
}

function fmt(m: number): string {
  return `${NOTE_NAMES[((m % 12) + 12) % 12]}${Math.floor(m / 12) - 1}`;
}

function nearestMidiForPc(pc: number, refMidi: number, minMidi = 44, maxMidi = 67): number {
  let best = refMidi;
  let bestDist = Infinity;
  for (let oct = 2; oct <= 5; oct++) {
    const candidate = oct * 12 + pc;
    if (candidate < minMidi || candidate > maxMidi) continue;
    const d = Math.abs(candidate - refMidi);
    if (d < bestDist) {
      bestDist = d;
      best = candidate;
    }
  }
  return best;
}

export function generateGenreCounterpoint(
  genre: CounterpointGenre,
  progressionText: string
): GenreCounterpointResult {
  const fallback =
    genre === "tango"
      ? "Am | E7 | Am | Dm"
      : genre === "flamenco"
      ? "Dm | C | Bb | A7"
      : genre === "folclore"
      ? "Am | G | F | E7"
      : "Dm9 | G13 | Cmaj9 | A7alt";

  const chords = parseProgressionText(progressionText.trim() || fallback);

  if (genre === "jazz") {
    let prevGuide = 53; // F3
    const bars: GenreCounterlineBar[] = chords.map((ch, idx) => {
      const thirdPc = (ch.rootPc + (ch.quality === "min" || ch.quality === "hdim" ? 3 : 4)) % 12;
      const seventhPc = (ch.rootPc + (ch.quality === "maj" ? 11 : 10)) % 12;
      const m3 = nearestMidiForPc(thirdPc, prevGuide, 48, 66);
      const m7 = nearestMidiForPc(seventhPc, prevGuide, 48, 66);
      const chosenGuide = Math.abs(m3 - prevGuide) <= Math.abs(m7 - prevGuide) ? m3 : m7;
      prevGuide = chosenGuide;

      const leadBase = nearestMidiForPc((ch.rootPc + 7) % 12, 72, 64, 79);
      const leadMidis = [leadBase, leadBase + 2, leadBase - 1, leadBase];
      const counterMidis = [chosenGuide, chosenGuide, chosenGuide === m3 ? m7 : m3, chosenGuide === m3 ? m7 : m3];

      return {
        barIndex: idx,
        chordSymbol: ch.symbol,
        leadMidis,
        counterMidis,
        rhythmNote: "Blancas en 3ª/7ª guía contra melodía corchea",
        styleExplanation: `Nota guía ${fmt(chosenGuide)} enlaza por grado conjunto hacia el siguiente acorde.`
      };
    });
    return {
      genre,
      title: "Contrapunto Jazz (Líneas de Guide Tones 3ª ↔ 7ª)",
      timeSignature: "4/4 Swing",
      summary: "Voz grave/media en valores largos resolviendo tercias y séptimas por semitono bajo una melodía activa.",
      bars
    };
  }

  if (genre === "tango") {
    let prevBass = 52;
    const bars: GenreCounterlineBar[] = chords.map((ch, idx) => {
      const rootM = nearestMidiForPc(ch.rootPc, prevBass, 43, 60);
      // Chromatic line cliché / bandoneón bass descent (1 - 7M - b7 - 6)
      const counterMidis = [rootM, rootM - 1, rootM - 2, rootM - 3];
      prevBass = rootM - 3;
      const leadRoot = nearestMidiForPc(ch.rootPc, 72, 65, 80);
      const leadMidis = [leadRoot, leadRoot + 3, leadRoot + 2, leadRoot];
      return {
        barIndex: idx,
        chordSymbol: ch.symbol,
        leadMidis,
        counterMidis,
        rhythmNote: "Síncopa anticipada (última corchea) + cromatismo descendente",
        styleExplanation: `Cello/Bandoneón desciende cromáticamente (${counterMidis.map(fmt).join("→")}) bajo la frase.`
      };
    });
    return {
      genre,
      title: "Contracanto de Tango (Cromatismo y Síncopa Porteña)",
      timeSignature: "4/4 Marcato",
      summary: "Línea cromática en registro grave de cello/bandoneón con anticipación en la 4ª corchea.",
      bars
    };
  }

  if (genre === "folclore") {
    const bars: GenreCounterlineBar[] = chords.map((ch, idx) => {
      const thirdSemi = ch.quality === "min" || ch.quality === "hdim" ? 3 : 4;
      const top = nearestMidiForPc((ch.rootPc + thirdSemi) % 12, 72, 64, 79);
      const leadMidis = [top, top + 2, top + 4]; // 3 quarter beats (3/4 or hemiola over 6/8)
      // Parallel 3rds/6ths + final bordoneo on root
      const counterMidis = [top - 4, top - 2, nearestMidiForPc(ch.rootPc, 52, 43, 57)];
      return {
        barIndex: idx,
        chordSymbol: ch.symbol,
        leadMidis,
        counterMidis,
        rhythmNote: "Hemiola 6/8 vs 3/4 con cierre en bordoneo",
        styleExplanation: `Dúo en 3ª/6ª paralelas (${fmt(counterMidis[0])}–${fmt(leadMidis[0])}) rematando en tónica grave.`
      };
    });
    return {
      genre,
      title: "Dúo Folclórico (Terceras/Sextas Paralelas y Bordoneo)",
      timeSignature: "6/8 – 3/4 (Hemiola)",
      summary: "Dúo vocal/guitarrístico en terceras diatónicas con resolución en bordoneo grave sobre la tónica.",
      bars
    };
  }

  // Flamenco (Phrygian / Andalusian 12-beat)
  const bars: GenreCounterlineBar[] = chords.map((ch, idx) => {
    const flat2Pc = (ch.rootPc + 1) % 12;
    const major3Pc = (ch.rootPc + 4) % 12;
    const leadTop = nearestMidiForPc(major3Pc, 71, 62, 77);
    const leadMidis = [leadTop, leadTop - 1, leadTop - 3, leadTop - 4];
    const b2 = nearestMidiForPc(flat2Pc, 52, 42, 58);
    const r = nearestMidiForPc(ch.rootPc, b2, 40, 56);
    const counterMidis = [b2 + 2, b2, r, r]; // cadencia frigia b2 -> 1
    return {
      barIndex: idx,
      chordSymbol: ch.symbol,
      leadMidis,
      counterMidis,
      rhythmNote: "Compás de 12 tiempos (acentos 3 · 6 · 8 · 10 · 12)",
      styleExplanation: `Resolución frigia característica ♭2→1 (${fmt(b2)}→${fmt(r)}) en el bajo.`
    };
  });
  return {
    genre,
    title: "Contracanto Flamenco (Cadencia Andaluza Frigia)",
    timeSignature: "12/8 (Bulería / Soleá)",
    summary: "Bordoneo modal sobre Frigio y Frigio Mayorizado enfatizando la tensión ♭2 → 1 en remates.",
    bars
  };
}
