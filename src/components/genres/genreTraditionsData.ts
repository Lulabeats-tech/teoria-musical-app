export type LabSubTab =
  | "folklore"
  | "tango"
  | "flamenco"
  | "espejo_partitura"
  | "contrapunto"
  | "voicings"
  | "russell"
  | "coker"
  | "parker_bh"
  | "lefkowitz"
  | "boogie"
  | "neosoul"
  | "cifrados"
  | "flauta"
  | "sesion";

export const LAB_TABS: Array<{ id: LabSubTab; label: string }> = [
  { id: "folklore", label: "Folklore AR (5)" },
  { id: "tango", label: "Tango (5)" },
  { id: "flamenco", label: "Flamenco (5)" },
  { id: "espejo_partitura", label: "Espejo VexFlow" },
  { id: "contrapunto", label: "Contrapunto" },
  { id: "voicings", label: "Voicings & Drops" },
  { id: "russell", label: "Russell Lidio (7)" },
  { id: "coker", label: "Coker (18 Act.)" },
  { id: "parker_bh", label: "Parker & Harris" },
  { id: "lefkowitz", label: "Lefkowitz & Válvulas" },
  { id: "boogie", label: "Boogie-Woogie" },
  { id: "neosoul", label: "Neo-Soul" },
  { id: "cifrados", label: "Cifrados" },
  { id: "flauta", label: "Flauta & Inst." },
  { id: "sesion", label: "Sesión & ORD4" }
];

export interface ChordQualityDef {
  label: string;
  semis: number[];
}

export const CHORD_QUALITIES: Record<string, ChordQualityDef> = {
  maj7: { label: "Maj7", semis: [0, 4, 7, 11] },
  "7": { label: "7 (Dom)", semis: [0, 4, 7, 10] },
  m7: { label: "m7", semis: [0, 3, 7, 10] },
  m7b5: { label: "m7♭5", semis: [0, 3, 6, 10] },
  dim7: { label: "°7", semis: [0, 3, 6, 9] },
  m6: { label: "m6", semis: [0, 3, 7, 9] },
  maj: { label: "Mayor", semis: [0, 4, 7] },
  min: { label: "Menor", semis: [0, 3, 7] }
};

export function mod12(n: number): number {
  return ((n % 12) + 12) % 12;
}

export const RECORDER_HOLES = ["p", "1", "2", "3", "4", "5", "6", "7"];
export const NOTE_LATIN_KEYS = ["Do", "Do#", "Re", "Mib", "Mi", "Fa", "Fa#", "Sol", "Sol#", "La", "Sib", "Si"];

export interface InstrumentCompareItem {
  name: string;
  role: string;
  range: string;
  tip: string;
}

export const INSTRUMENT_COMPARE: InstrumentCompareItem[] = [
  {
    name: "Piano",
    role: "Armonía completa + melodía simultáneas. Ideal para visualizar conducción de voces, extensiones y drops.",
    range: "La0 – Do8 (88 teclas)",
    tip: "Trabajá primero voicings shell (1–3–7) en mano izquierda y melodía/color en derecha."
  },
  {
    name: "Guitarra",
    role: "Acordes transportables por formas (CAGED, drops 2 y 3) y polifonía de hasta 6 cuerdas.",
    range: "Mi2 – Mi6 (aprox.)",
    tip: "Priorizá tríadas cerradas en juegos de 3 cuerdas y enlaces por grado conjunto."
  },
  {
    name: "Bajo",
    role: "Define la función armónica, el pulso y el movimiento de inversiones en el registro grave.",
    range: "Mi1 – Sol4 (4 cuerdas)",
    tip: "Conectá tónica–3ª–5ª–cromatismo hacia la fundamental del compás siguiente."
  },
  {
    name: "Vientos / Voz / Flauta",
    role: "Fraseo melódico, articulación, respiración y oído relativo puro sobre bordón.",
    range: "Variable según instrumento (transpositores en Si♭ / Mi♭)",
    tip: "Delineá los cambios usando solo notas guía (3ª y 7ª) antes de agregar cromatismos."
  }
];

export interface RhythmDef {
  id: string;
  title: string;
  meter: string;
  accents: string;
  desc: string;
  events: (rootPc: number) => Array<{ midis: number[]; offset: number; duration: number; vexDur: "q" | "8"; label: string }>;
  practicePreset?: string;
}

export const FOLKLORE_RHYTHMS: RhythmDef[] = [
  {
    id: "chacarera",
    title: "Chacarera",
    meter: "6/8",
    accents: "Birritmia 6/8 + 3/4",
    desc: "Superposición clásica entre el pulso de 3 negras en el bajo y corcheas de a 3 en el rasgueo/melodía.",
    events: (r) => {
      const b = 48 + r;
      const iM = [b, b + 3, b + 7];
      const vM = [b - 5, b + 2, b + 6, b + 10];
      return [
        { midis: [b], offset: 0, duration: 0.34, vexDur: "8", label: "bajo" },
        { midis: iM, offset: 0.25, duration: 0.22, vexDur: "8", label: "rasg." },
        { midis: [b + 7], offset: 0.5, duration: 0.3, vexDur: "8", label: "5ª" },
        { midis: iM, offset: 0.75, duration: 0.22, vexDur: "8", label: "ac." },
        { midis: [b - 5], offset: 1.0, duration: 0.34, vexDur: "8", label: "V" },
        { midis: vM, offset: 1.25, duration: 0.25, vexDur: "8", label: "V7" }
      ];
    },
    practicePreset: "aeolian"
  },
  {
    id: "zamba",
    title: "Zamba",
    meter: "6/8",
    accents: "Acento en 2 y 5 (aire pausado)",
    desc: "Compás cadencioso con apoyo melódico expresivo en el grave del compás y respuesta suave en los agudos.",
    events: (r) => {
      const b = 48 + r;
      const iM = [b, b + 3, b + 7];
      const ivM = [b + 5, b + 8, b + 12];
      const vM = [b + 7, b + 11, b + 14];
      return [
        { midis: [b], offset: 0, duration: 0.45, vexDur: "8", label: "i" },
        { midis: iM, offset: 0.36, duration: 0.42, vexDur: "q", label: "ac." },
        { midis: [b + 5], offset: 0.9, duration: 0.38, vexDur: "8", label: "iv" },
        { midis: ivM, offset: 1.25, duration: 0.35, vexDur: "8", label: "iv" },
        { midis: vM, offset: 1.65, duration: 0.55, vexDur: "q", label: "V7" },
        { midis: iM, offset: 2.25, duration: 0.85, vexDur: "q", label: "i" }
      ];
    },
    practicePreset: "harmmin"
  },
  {
    id: "chamame",
    title: "Chamamé",
    meter: "6/8",
    accents: "Acentos cruzados 1–3–5",
    desc: "Polirritmia del litoral con empuje de acordeón y bajo alternado en tónica–quinta.",
    events: (r) => {
      const b = 48 + r;
      const iM = [b, b + 4, b + 7, b + 9];
      const vM = [b - 5, b + 2, b + 5, b + 10];
      return [
        { midis: [b], offset: 0, duration: 0.3, vexDur: "8", label: "1" },
        { midis: iM, offset: 0.22, duration: 0.24, vexDur: "8", label: "I6" },
        { midis: [b + 7], offset: 0.48, duration: 0.28, vexDur: "8", label: "5" },
        { midis: vM, offset: 0.72, duration: 0.24, vexDur: "8", label: "V7" },
        { midis: [b - 5], offset: 0.98, duration: 0.28, vexDur: "8", label: "V" },
        { midis: iM, offset: 1.24, duration: 0.55, vexDur: "q", label: "I6" }
      ];
    },
    practicePreset: "ionian"
  },
  {
    id: "vidala",
    title: "Vidala / Baguala",
    meter: "3/4",
    accents: "Pulso grave + 5ª justa abierta",
    desc: "Base modal y pentatónica/tritónica de raíz andina con respiración amplia sobre bordón.",
    events: (r) => {
      const b = 48 + r;
      return [
        { midis: [b - 12, b], offset: 0, duration: 0.7, vexDur: "q", label: "bordón" },
        { midis: [b + 7], offset: 0.65, duration: 0.55, vexDur: "q", label: "5ª" },
        { midis: [b + 3, b + 10], offset: 1.25, duration: 0.55, vexDur: "q", label: "♭3·♭7" },
        { midis: [b, b + 7], offset: 1.85, duration: 0.9, vexDur: "q", label: "1·5" }
      ];
    },
    practicePreset: "pentmin"
  },
  {
    id: "gato",
    title: "Cueca / Gato",
    meter: "6/8",
    accents: "Vuelo ágil + hemiola final",
    desc: "Cierre típico en 3/4 dentro de un ciclo de 6/8 sobre I – IV – V7 – I.",
    events: (r) => {
      const b = 48 + r;
      return [
        { midis: [b, b + 4, b + 7], offset: 0, duration: 0.24, vexDur: "8", label: "I" },
        { midis: [b + 5, b + 9, b + 12], offset: 0.26, duration: 0.24, vexDur: "8", label: "IV" },
        { midis: [b + 7, b + 11, b + 14], offset: 0.52, duration: 0.24, vexDur: "8", label: "V" },
        { midis: [b + 7, b + 11, b + 14], offset: 0.78, duration: 0.24, vexDur: "8", label: "V" },
        { midis: [b, b + 4, b + 7], offset: 1.06, duration: 0.34, vexDur: "q", label: "I" },
        { midis: [b, b + 4, b + 7], offset: 1.44, duration: 0.5, vexDur: "q", label: "I" }
      ];
    },
    practicePreset: "mixolydian"
  }
];

export const TANGO_RHYTHMS: RhythmDef[] = [
  {
    id: "marcato4",
    title: "Marcato en 4",
    meter: "4/4",
    accents: "1 y 3 firmes · 2 y 4 secos",
    desc: "Cuatro pulsos marcados, columna vertebral del acompañamiento tanguero tradicional.",
    events: (r) => {
      const b = 48 + r;
      const min = [b, b + 3, b + 7];
      const dom = [b + 2, b + 5, b + 7, b + 11];
      return [
        { midis: [b - 12, ...min], offset: 0, duration: 0.3, vexDur: "q", label: "1·i" },
        { midis: min, offset: 0.45, duration: 0.2, vexDur: "q", label: "2" },
        { midis: [b - 5, ...dom], offset: 0.9, duration: 0.3, vexDur: "q", label: "3·V7" },
        { midis: dom, offset: 1.35, duration: 0.2, vexDur: "q", label: "4" }
      ];
    }
  },
  {
    id: "marcato2",
    title: "Marcato en 2 (bordoneo)",
    meter: "4/4",
    accents: "1 y 3 amplios",
    desc: "Acentuación en blancas que abre espacio para frases cantables de bandoneón o violín.",
    events: (r) => {
      const b = 48 + r;
      return [
        { midis: [b - 12, b + 3, b + 7], offset: 0, duration: 0.65, vexDur: "q", label: "i" },
        { midis: [b - 10, b + 2, b + 5], offset: 0.65, duration: 0.28, vexDur: "8", label: "paso" },
        { midis: [b - 5, b + 2, b + 5, b + 11], offset: 1.0, duration: 0.65, vexDur: "q", label: "V7" },
        { midis: [b - 12, b + 3, b + 7], offset: 1.7, duration: 0.75, vexDur: "q", label: "i" }
      ];
    }
  },
  {
    id: "332",
    title: "3–3–2 (Piazzolla)",
    meter: "4/4",
    accents: "Corcheas 1 · 4 · 7",
    desc: "División aditiva de 8 corcheas en 3 + 3 + 2 que impulsa el tango nuevo.",
    events: (r) => {
      const b = 48 + r;
      const min = [b, b + 3, b + 7];
      const dom = [b + 2, b + 5, b + 7, b + 11];
      return [
        { midis: [b - 12, ...min], offset: 0, duration: 0.38, vexDur: "8", label: "1 (3)" },
        { midis: [b + 3], offset: 0.26, duration: 0.18, vexDur: "8", label: "·" },
        { midis: [b + 7], offset: 0.52, duration: 0.18, vexDur: "8", label: "·" },
        { midis: [b - 12, ...min], offset: 0.78, duration: 0.38, vexDur: "8", label: "4 (3)" },
        { midis: [b + 5], offset: 1.04, duration: 0.18, vexDur: "8", label: "·" },
        { midis: [b + 7], offset: 1.3, duration: 0.18, vexDur: "8", label: "·" },
        { midis: [b - 5, ...dom], offset: 1.56, duration: 0.42, vexDur: "q", label: "7 (2)" }
      ];
    }
  },
  {
    id: "sincopa_tierra",
    title: "Síncopa a tierra",
    meter: "4/4",
    accents: "Ataque fuerte en 1 + respuesta en «y» de 1",
    desc: "Gesto característico que marca el tiempo 1 con peso y anticipa el 2 con articulación seca.",
    events: (r) => {
      const b = 48 + r;
      return [
        { midis: [b - 12, b, b + 3], offset: 0, duration: 0.25, vexDur: "8", label: "1!" },
        { midis: [b + 3, b + 7], offset: 0.26, duration: 0.45, vexDur: "q", label: "y" },
        { midis: [b - 5, b + 2, b + 11], offset: 0.85, duration: 0.35, vexDur: "q", label: "3·V" },
        { midis: [b - 12, b, b + 3, b + 7], offset: 1.4, duration: 0.7, vexDur: "q", label: "i" }
      ];
    }
  },
  {
    id: "arrastre",
    title: "Síncopa anticipada + Arrastre",
    meter: "4/4",
    accents: "Aproximación cromática hacia el 1",
    desc: "El bajo arrastra medio tono por debajo hacia la fundamental con máxima tensión expresiva.",
    events: (r) => {
      const b = 48 + r;
      return [
        { midis: [b - 13], offset: 0, duration: 0.22, vexDur: "8", label: "arr." },
        { midis: [b - 12, b, b + 3, b + 7], offset: 0.24, duration: 0.55, vexDur: "q", label: "i" },
        { midis: [b - 6], offset: 0.88, duration: 0.22, vexDur: "8", label: "arr." },
        { midis: [b - 5, b + 2, b + 5, b + 11], offset: 1.12, duration: 0.65, vexDur: "q", label: "V7" }
      ];
    }
  }
];

export interface FlamencoPalo {
  id: string;
  title: string;
  length: number;
  accents: number[];
  stepSec: number;
  desc: string;
}

export const FLAMENCO_PALOS: FlamencoPalo[] = [
  { id: "solea", title: "Soleá", length: 12, accents: [3, 6, 8, 10, 12], stepSec: 0.32, desc: "Columna solemne de 12 tiempos con acentos en 3, 6, 8, 10 y 12 sobre cadencia andaluza." },
  { id: "buleria", title: "Bulería", length: 12, accents: [3, 6, 8, 10, 12], stepSec: 0.22, desc: "El mismo esqueleto de 12 tiempos pero rápido, festivo y con acentos cruzados." },
  { id: "alegrias", title: "Alegrías (Mayor)", length: 12, accents: [3, 6, 8, 10, 12], stepSec: 0.27, desc: "Palo luminoso de Cádiz en modo mayor manteniendo el compás de 12." },
  { id: "tangos_fl", title: "Tangos flamencos", length: 8, accents: [2, 4, 6, 8], stepSec: 0.28, desc: "Compás binario vivo (4/4) con remate acentuado en el cuarto pulso." },
  { id: "seguiriya", title: "Seguiriya", length: 12, accents: [1, 3, 5, 8, 11], stepSec: 0.34, desc: "Estructura jonda asimétrica (2 + 2 + 3 + 3 + 2) de profunda intensidad dramática." }
];

export interface VoicingPreset {
  id: string;
  label: string;
  semis: number[];
  fingers: string;
}

export const VOICING_PRESETS: VoicingPreset[] = [
  { id: "drop2_maj7", label: "Drop 2 Maj7 (Piano/Guitarra)", semis: [0, 7, 11, 16], fingers: "1–2–3–5 · juego cuerdas 1-4" },
  { id: "drop3_dom7", label: "Drop 3 Dom7", semis: [0, 10, 16, 19], fingers: "Bajo separado · cuerdas 2-3-4-6" },
  { id: "shell_m7", label: "Shell m7 (1–♭7–♭3)", semis: [0, 10, 15], fingers: "Esqueleto mínimo de comping" },
  { id: "rootless_a", label: "Rootless Pos. A (m9: ♭3–5–♭7–9)", semis: [3, 7, 10, 14], fingers: "Bill Evans · mano izq." },
  { id: "rootless_b", label: "Rootless Pos. B (7: ♭7–9–3–13)", semis: [10, 14, 16, 21], fingers: "Resolución directa a Imaj9" },
  { id: "quartal_sw", label: "Cuartal «So What»", semis: [0, 5, 10, 15, 19], fingers: "Tres 4as justas + 3ª mayor" }
];

export interface BoogiePattern {
  id: "fijo" | "caminante";
  title: string;
  semis: number[];
  desc: string;
}

export const BOOGIE_PATTERNS: BoogiePattern[] = [
  {
    id: "fijo",
    title: "Bajo caminante (ocho por compás)",
    semis: [0, 4, 7, 9, 10, 9, 7, 4],
    desc: "1–3–5–6–♭7–6–5–3 en corcheas atresilladas sobre blues."
  },
  {
    id: "caminante",
    title: "Bajo fijo en quintas/sextas",
    semis: [0, 0, 4, 4, 7, 7, 9, 7],
    desc: "Patrón repetitivo de empuje constante típico de Albert Ammons."
  }
];
