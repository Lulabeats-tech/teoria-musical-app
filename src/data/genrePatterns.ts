import type { PercVoice } from "../lib/audio";

/** 0 = silence, 1 = normal hit, 2 = accent */
export type StepState = 0 | 1 | 2;

export type GenreId = "polirritmia" | "flamenco" | "tango" | "afro_latin" | "jazz";

export interface GenrePattern {
  id: string;
  genre: GenreId;
  label: string;
  badge: string;
  description: string;
  bpm: number;
  cycleBeats: number;
  stepsA: number;
  patternA: StepState[];
  stepsB: number;
  patternB: StepState[];
  voiceA: PercVoice;
  voiceB: PercVoice;
  /** Optional custom ring step labels (e.g. Flamenco 12,1,2...11) */
  displayNumbersA?: number[];
  /** Micro-timing or stylistic feel note */
  feelNote?: string;
  /** Typical harmonic progression hint */
  typicalProgression?: string;
}

export const GENRE_FILTER_OPTIONS: Array<{ id: GenreId | "todos"; label: string }> = [
  { id: "todos", label: "Todos" },
  { id: "polirritmia", label: "Polirritmos" },
  { id: "flamenco", label: "Flamenco (12)" },
  { id: "tango", label: "Tango" },
  { id: "afro_latin", label: "Afro-Latino" },
  { id: "jazz", label: "Jazz" }
];

export const GENRE_PATTERNS: GenrePattern[] = [
  // POLIRRITMOS
  {
    id: "3_over_2",
    genre: "polirritmia",
    label: "3 contra 2 (Hemiola)",
    badge: "3:2",
    description: "El polirritmo base: tres golpes cruzados sobre dos pulsos iguales. Frase mnemotécnica: «No-es-fá-cil».",
    bpm: 92,
    cycleBeats: 2,
    stepsA: 2,
    patternA: [2, 1],
    stepsB: 3,
    patternB: [2, 1, 1],
    voiceA: "kick",
    voiceB: "clave"
  },
  {
    id: "4_over_3",
    genre: "polirritmia",
    label: "4 contra 3",
    badge: "4:3",
    description: "Cuatro pulsos exteriores contra tres interiores sobre el mismo compás. Base de jazz afro-cubano y vals moderno.",
    bpm: 96,
    cycleBeats: 4,
    stepsA: 4,
    patternA: [2, 1, 1, 1],
    stepsB: 3,
    patternB: [2, 1, 1],
    voiceA: "kick",
    voiceB: "cowbell"
  },
  {
    id: "5_over_4",
    genre: "polirritmia",
    label: "5 contra 4",
    badge: "5:4",
    description: "Cinco ataques equidistantes contra cuatro negras exactas. Desarrolla subdivisión fluida en quintillos.",
    bpm: 84,
    cycleBeats: 4,
    stepsA: 4,
    patternA: [2, 1, 1, 1],
    stepsB: 5,
    patternB: [2, 1, 1, 1, 1],
    voiceA: "rim",
    voiceB: "clave"
  },
  {
    id: "displaced_triplet",
    genre: "polirritmia",
    label: "Tresillo desplazado",
    badge: "Despl.",
    description: "Tresillo sobre el pulso desplazado una subdivisión para flotar sobre el tiempo 1 y resolver en el siguiente ciclo.",
    bpm: 90,
    cycleBeats: 2,
    stepsA: 4,
    patternA: [2, 0, 1, 0],
    stepsB: 6,
    patternB: [0, 2, 0, 1, 0, 1],
    voiceA: "kick",
    voiceB: "cowbell"
  },
  {
    id: "meter_5_4",
    genre: "polirritmia",
    label: "Irregular 5/4 (3+2)",
    badge: "5/4",
    description: "Pulso de 5 negras agrupado 3+2 frente a corcheas con acento en los tiempos 1 y 4.",
    bpm: 112,
    cycleBeats: 5,
    stepsA: 5,
    patternA: [2, 1, 1, 2, 1],
    stepsB: 10,
    patternB: [2, 0, 1, 0, 1, 0, 2, 0, 1, 0],
    voiceA: "kick",
    voiceB: "rim"
  },
  {
    id: "meter_7_8",
    genre: "polirritmia",
    label: "Irregular 7/8 (2+2+3)",
    badge: "7/8",
    description: "Siete corcheas agrupadas 2+2+3 (estilo Balkan / jazz contemporáneo) con pulso cruzado.",
    bpm: 120,
    cycleBeats: 3.5,
    stepsA: 7,
    patternA: [2, 0, 2, 0, 2, 0, 0],
    stepsB: 7,
    patternB: [2, 1, 1, 2, 1, 1, 1],
    voiceA: "kick",
    voiceB: "cowbell"
  },

  // FLAMENCO (CICLO DE 12 TIEMPOS)
  {
    id: "flamenco_bulerias",
    genre: "flamenco",
    label: "Bulerías (12 tiempos)",
    badge: "Bul.",
    description: "Reloj flamenco arrancando en el 12. Acentos clásicos en 12, 3, 6, 8 y 10.",
    bpm: 168,
    cycleBeats: 12,
    stepsA: 12,
    displayNumbersA: [12, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11],
    patternA: [2, 0, 0, 2, 0, 0, 2, 0, 2, 0, 2, 0],
    stepsB: 12,
    patternB: [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
    voiceA: "kick",
    voiceB: "rim",
    feelNote: "Palmas secas en 12-3-6-8-10; compás vivo en 12.",
    typicalProgression: "Cadencia andaluza: Am – G – F – E7"
  },
  {
    id: "flamenco_solea",
    genre: "flamenco",
    label: "Soleá (12 tiempos)",
    badge: "Sol.",
    description: "Cante jondo pausado y profundo. Acentos en 3, 6, 8, 10 y remate en 12.",
    bpm: 96,
    cycleBeats: 12,
    stepsA: 12,
    displayNumbersA: [12, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11],
    patternA: [2, 0, 0, 2, 0, 0, 2, 0, 2, 0, 2, 0],
    stepsB: 12,
    patternB: [0, 1, 1, 0, 1, 1, 0, 1, 0, 1, 0, 1],
    voiceA: "kick",
    voiceB: "clave",
    feelNote: "Aire grave; silencio expresivo antes del cierre en el 10.",
    typicalProgression: "Por arriba: Am – G – F – E7 (o Fmaj7 – E7)"
  },
  {
    id: "flamenco_alegrias",
    genre: "flamenco",
    label: "Alegrías (12 tiempos)",
    badge: "Ale.",
    description: "Palo luminoso en tonalidad mayor con acentuación en 12, 3, 6, 8 y 10.",
    bpm: 136,
    cycleBeats: 12,
    stepsA: 12,
    displayNumbersA: [12, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11],
    patternA: [2, 0, 0, 2, 0, 0, 2, 0, 2, 0, 2, 0],
    stepsB: 12,
    patternB: [1, 0, 1, 1, 0, 1, 1, 0, 1, 0, 1, 0],
    voiceA: "kick",
    voiceB: "rim",
    feelNote: "Carácter brillante y bailable en modo mayor.",
    typicalProgression: "I – V7 – I (E – B7 – E)"
  },

  // TANGO ARGENTINO
  {
    id: "tango_marcato",
    genre: "tango",
    label: "Tango Marcato en 4",
    badge: "Marc.",
    description: "Marcación fundamental porteña: 4 negras con acento firme en 1 y 3 y leve empuje en 2 y 4.",
    bpm: 118,
    cycleBeats: 4,
    stepsA: 4,
    patternA: [2, 1, 2, 1],
    stepsB: 8,
    patternB: [2, 0, 1, 0, 2, 0, 1, 1],
    voiceA: "kick",
    voiceB: "rim",
    feelNote: "Marcato pesado en el bajo; staccato seco en tiempos 2 y 4.",
    typicalProgression: "i – iv – V7 – i (Am – Dm – E7 – Am)"
  },
  {
    id: "tango_sincopa",
    genre: "tango",
    label: "Tango Síncopa anticipada",
    badge: "Sínc.",
    description: "Célula característica del tango clásico: ataque en 1, anticipación en la «y» del 2 (paso 4) y resolución en 3 y 4.",
    bpm: 114,
    cycleBeats: 4,
    stepsA: 4,
    patternA: [2, 1, 2, 1],
    stepsB: 16,
    patternB: [2, 0, 0, 0, 0, 0, 2, 0, 1, 0, 0, 0, 1, 0, 0, 0],
    voiceA: "kick",
    voiceB: "rim",
    feelNote: "La síncopa lleva acento dramático antes de caer en el 3.",
    typicalProgression: "Am – E7/B – Am/C – Dm – E7"
  },
  {
    id: "tango_332",
    genre: "tango",
    label: "Tango 3-3-2 (Piazzolla)",
    badge: "3-3-2",
    description: "Revolución rítmica del Nuevo Tango: 8 corcheas agrupadas 3+3+2 (posiciones 1, 4 y 7).",
    bpm: 126,
    cycleBeats: 4,
    stepsA: 8,
    patternA: [2, 0, 0, 2, 0, 0, 2, 0],
    stepsB: 4,
    patternB: [2, 1, 1, 1],
    voiceA: "kick",
    voiceB: "cowbell",
    feelNote: "Acentuación incisiva sobre 1, 2-and y 4 (euclidiano E(3,8)).",
    typicalProgression: "Dm9 – Gm7 – A7b9 – Dm9"
  },

  // AFRO-LATINO
  {
    id: "son_clave_32",
    genre: "afro_latin",
    label: "Clave de Son (3-2)",
    badge: "Son",
    description: "Columna vertebral afrocubana en 16 semicorcheas: 1, 4, 7, 11 y 13.",
    bpm: 98,
    cycleBeats: 4,
    stepsA: 4,
    patternA: [2, 1, 1, 1],
    stepsB: 16,
    patternB: [2, 0, 0, 1, 0, 0, 1, 0, 0, 0, 1, 0, 1, 0, 0, 0],
    voiceA: "kick",
    voiceB: "clave",
    feelNote: "Lado 3 (tresillo) seguido del lado 2 (dos negras desplazadas).",
    typicalProgression: "Tumbao: Dm7 – G7 – Cmaj7 – Cmaj7"
  },
  {
    id: "rumba_clave_32",
    genre: "afro_latin",
    label: "Clave de Rumba (3-2)",
    badge: "Rumba",
    description: "Variante sincopada donde el tercer golpe se atrasa media negra (posiciones 1, 4, 8, 11 y 13).",
    bpm: 94,
    cycleBeats: 4,
    stepsA: 4,
    patternA: [2, 1, 1, 1],
    stepsB: 16,
    patternB: [2, 0, 0, 1, 0, 0, 0, 1, 0, 0, 1, 0, 1, 0, 0, 0],
    voiceA: "kick",
    voiceB: "clave",
    feelNote: "El golpe en la posición 8 genera tensión típica del guaguancó.",
    typicalProgression: "Montuno: Gm7 – C7 – Fmaj7"
  },

  // JAZZ
  {
    id: "jazz_swing_24",
    genre: "jazz",
    label: "Swing Backbeat (2 y 4)",
    badge: "Swing",
    description: "Acento firme en 2 y 4 (estilo hi-hat jazz) sobre subdivisión ternaria de tresillo.",
    bpm: 132,
    cycleBeats: 4,
    stepsA: 4,
    patternA: [1, 2, 1, 2],
    stepsB: 12,
    patternB: [2, 0, 0, 2, 0, 1, 2, 0, 0, 2, 0, 1],
    voiceA: "rim",
    voiceB: "cowbell",
    feelNote: "El swing nace de relajar el skip-note (3ª corchea del tresillo) en 2 y 4.",
    typicalProgression: "II–V–I: Dm9 – G13 – Cmaj9"
  }
];
