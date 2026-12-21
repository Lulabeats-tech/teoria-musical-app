export interface ChordProSegment {
  chord?: string;
  text: string;
}

export interface ChordProLine {
  type: "comment" | "lyric";
  raw: string;
  segments: ChordProSegment[];
}

export interface ParsedChordPro {
  title: string;
  artist: string;
  key: string;
  tempo: number;
  lines: ChordProLine[];
  allChords: string[];
}

export interface ChordProSongPreset {
  id: string;
  title: string;
  artist: string;
  genre: string;
  content: string;
}

const NOTE_TO_PC: Record<string, number> = {
  C: 0, "C#": 1, Db: 1, D: 2, "D#": 3, Eb: 3, E: 4, Fb: 4,
  F: 5, "F#": 6, Gb: 6, G: 7, "G#": 8, Ab: 8, A: 9, "A#": 10, Bb: 10, B: 11, Cb: 11
};

const SHARP_NAMES = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];
const FLAT_NAMES = ["C", "Db", "D", "Eb", "E", "F", "Gb", "G", "Ab", "A", "Bb", "B"];
const FLAT_KEY_PCS = new Set([0, 1, 3, 5, 6, 8, 10]);

const AMERICAN_TO_LATIN: Record<string, string> = {
  C: "Do",
  D: "Re",
  E: "Mi",
  F: "Fa",
  G: "Sol",
  A: "La",
  B: "Si"
};

export const CHORDPRO_PRESETS: ChordProSongPreset[] = [
  {
    id: "estandar_ii_v_i",
    title: "Estudio Cadencia II–V–I (Ejemplo)",
    artist: "Armonía Jazz Moderna",
    genre: "Jazz",
    content: `{title: Estudio Cadencia II–V–I}
{artist: Armonía Jazz Moderna}
{key: C}
{tempo: 118}
{comment: Sección A — Mayor}
[Dm9]Camina el bajo en [G13b9]cuartas hacia el [Cmaj9]centro de la [A7alt]luz
[Dm9]Enlace suave de [G7b9]voces sin un [Cmaj9]salto de ma[Cmaj9]más
{comment: Sección B — Menor y Tritono}
[Em7b5]Tensión oscura [A7b9]llama al reposo [Dm9]firme del me[G7]nor
[Dm7]Cambia el acorde [Db7#11]por tritono y [Cmaj9]brilla el color`
  },
  {
    id: "tango_porteño",
    title: "Milonga de Estudio en La Menor",
    artist: "Tradición Porteña",
    genre: "Tango",
    content: `{title: Milonga de Estudio en La Menor}
{artist: Tradición Porteña}
{key: Am}
{tempo: 116}
{comment: Marcato en 4}
[Am]Marca firme el [E7/B]pulso en el [Am/C]bajo al ca[Dm9]minar
[Am]Síncopa que [E7b9]empuja y re[Am]suelve en el fi[E7]nal
{comment: Cadencia Andaluza}
[Am]Baja el [G]canto por la [Fmaj7]escala hasta el [E7]dominante`
  },
  {
    id: "bossa_brisa",
    title: "Brisa de Bossa (Estudio)",
    artist: "Lenguaje Bossa Nova",
    genre: "Bossa / MPB",
    content: `{title: Brisa de Bossa (Estudio)}
{artist: Lenguaje Bossa Nova}
{key: Cm}
{tempo: 126}
{comment: Progresión estilo Blue Bossa}
[Cm9]Sombra tibia [Cm9]sobre el mar [Fm9]suave de la [Fm9]tarde
[Dm7b5]Un acorde [G7b9]gira lento [Cm9]vuelve a su lu[Cm9]gar
{comment: Modulación temporal}
[Ebm7]Cambio breve a [Ab13]Re bemol y [Dbmaj9]luego un giro [Dbmaj9]más
[Dm7b5]Otra vez la [G7alt]llave abre [Cm9]toda la ciu[G7b9]dad`
  }
];

function transposeNoteName(root: string, acc: string, semitones: number, preferFlats: boolean): string {
  const pc = NOTE_TO_PC[`${root}${acc}`];
  if (pc === undefined) return `${root}${acc}`;
  const nextPc = (((pc + semitones) % 12) + 12) % 12;
  return (preferFlats ? FLAT_NAMES : SHARP_NAMES)[nextPc];
}

export function transposeChordSymbol(symbol: string, semitones: number): string {
  if (!semitones) return symbol;
  const preferFlats = true;
  // Handle optional slash bass (/E)
  const parts = symbol.split("/");
  const main = parts[0].replace(/^([A-G])([#b]?)/, (_, r: string, a: string) => {
    const basePc = NOTE_TO_PC[`${r}${a}`] ?? 0;
    const targetPc = (((basePc + semitones) % 12) + 12) % 12;
    return transposeNoteName(r, a, semitones, FLAT_KEY_PCS.has(targetPc) && preferFlats);
  });

  if (parts.length > 1) {
    const bass = parts[1].replace(/^([A-G])([#b]?)/, (_, r: string, a: string) => {
      const basePc = NOTE_TO_PC[`${r}${a}`] ?? 0;
      const targetPc = (((basePc + semitones) % 12) + 12) % 12;
      return transposeNoteName(r, a, semitones, FLAT_KEY_PCS.has(targetPc));
    });
    return `${main}/${bass}`;
  }
  return main;
}

export function formatChordNotation(symbol: string, useLatin: boolean): string {
  if (!useLatin) return symbol;
  // Replace main root and optional slash bass note without touching suffixes like maj/m/b/dim
  const parts = symbol.split("/");
  const convertPart = (p: string) =>
    p.replace(/^([A-G])([#b♯♭]?)/, (_, l: string, a: string) => `${AMERICAN_TO_LATIN[l] ?? l}${a}`);
  return parts.map(convertPart).join("/");
}

export function parseChordPro(raw: string): ParsedChordPro {
  const lines: ChordProLine[] = [];
  const allChords: string[] = [];
  let title = "Sin título";
  let artist = "";
  let key = "C";
  let tempo = 110;

  for (const rawLine of raw.split(/\r?\n/)) {
    const trimmed = rawLine.trim();
    if (!trimmed) continue;

    const dirMatch = trimmed.match(/^\{(\w+):\s*(.*?)\}$/);
    if (dirMatch) {
      const tag = dirMatch[1].toLowerCase();
      const val = dirMatch[2].trim();
      if (tag === "title" || tag === "t") title = val;
      else if (tag === "artist" || tag === "a") artist = val;
      else if (tag === "key" || tag === "k") key = val;
      else if (tag === "tempo") tempo = Number(val) || tempo;
      else if (tag === "comment" || tag === "c") {
        lines.push({ type: "comment", raw: val, segments: [] });
      }
      continue;
    }

    // Parse inline [Chord]text segments
    const segments: ChordProSegment[] = [];
    const regex = /\[([^\]]+)\]([^[]*)/g;
    let lastIndex = 0;
    let m: RegExpExecArray | null;

    while ((m = regex.exec(trimmed)) !== null) {
      if (m.index > lastIndex) {
        segments.push({ text: trimmed.slice(lastIndex, m.index) });
      }
      const ch = m[1].trim();
      if (ch) allChords.push(ch);
      segments.push({ chord: ch, text: m[2] });
      lastIndex = regex.lastIndex;
    }
    if (lastIndex < trimmed.length) {
      segments.push({ text: trimmed.slice(lastIndex) });
    }
    lines.push({ type: "lyric", raw: trimmed, segments });
  }

  return { title, artist, key, tempo, lines, allChords };
}
