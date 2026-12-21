export type StrumAction = "rest" | "down" | "up" | "down_accent" | "up_accent" | "ghost";

export interface StringTuningPreset {
  id: string;
  label: string;
  stringCount: number;
  openMidis: number[]; // low -> high
  noteSummary: string;
}

export const STRING_TUNING_PRESETS: StringTuningPreset[] = [
  {
    id: "guitar_6_std",
    label: "Guitarra 6c (Estándar)",
    stringCount: 6,
    openMidis: [40, 45, 50, 55, 59, 64],
    noteSummary: "E–A–D–G–B–E"
  },
  {
    id: "bass_4_std",
    label: "Bajo 4c (Estándar)",
    stringCount: 4,
    openMidis: [28, 33, 38, 43],
    noteSummary: "E–A–D–G"
  },
  {
    id: "guitar_7_std",
    label: "Guitarra 7c (B estándar)",
    stringCount: 7,
    openMidis: [35, 40, 45, 50, 55, 59, 64],
    noteSummary: "B–E–A–D–G–B–E"
  },
  {
    id: "guitar_8_std",
    label: "Guitarra 8c (F# estándar)",
    stringCount: 8,
    openMidis: [30, 35, 40, 45, 50, 55, 59, 64],
    noteSummary: "F#–B–E–A–D–G–B–E"
  },
  {
    id: "guitar_12_std",
    label: "Guitarra 12c (Octavada)",
    stringCount: 12,
    openMidis: [40, 52, 45, 57, 50, 62, 55, 67, 59, 59, 64, 64],
    noteSummary: "Ee–Aa–Dd–Gg–BB–EE"
  },
  {
    id: "guitar_drop_d",
    label: "Guitarra 6c (Drop D)",
    stringCount: 6,
    openMidis: [38, 45, 50, 55, 59, 64],
    noteSummary: "D–A–D–G–B–E"
  }
];

export interface StrumPatternPreset {
  id: string;
  name: string;
  genre: string;
  resolution: 8 | 16;
  bpm: number;
  swingFactor: number;
  steps: StrumAction[];
}

export const STRUM_PATTERN_PRESETS: StrumPatternPreset[] = [
  {
    id: "pop_rock_8",
    name: "Pop / Rock Clásico",
    genre: "Pop",
    resolution: 8,
    bpm: 108,
    swingFactor: 0.5,
    steps: ["down_accent", "rest", "down", "up", "rest", "up", "down", "up"]
  },
  {
    id: "funk_16",
    name: "Funk Semicorcheas",
    genre: "Funk",
    resolution: 16,
    bpm: 98,
    swingFactor: 0.54,
    steps: [
      "down_accent", "ghost", "up", "ghost",
      "down_accent", "up", "ghost", "up",
      "ghost", "up", "down_accent", "ghost",
      "down", "ghost", "up_accent", "ghost"
    ]
  },
  {
    id: "bossa_8",
    name: "Bossa / Acústica",
    genre: "Bossa",
    resolution: 8,
    bpm: 124,
    swingFactor: 0.5,
    steps: ["down_accent", "rest", "up", "down", "rest", "up", "down_accent", "rest"]
  },
  {
    id: "reggae_skank",
    name: "Reggae Skank (Contratiempo)",
    genre: "Reggae",
    resolution: 8,
    bpm: 84,
    swingFactor: 0.56,
    steps: ["rest", "down_accent", "rest", "ghost", "rest", "down_accent", "rest", "up"]
  },
  {
    id: "folk_chacarera",
    name: "Folclore / Rasgueo 6/8–4/4",
    genre: "Folclore",
    resolution: 16,
    bpm: 92,
    swingFactor: 0.5,
    steps: [
      "down_accent", "rest", "rest", "up",
      "down", "rest", "ghost", "rest",
      "down_accent", "rest", "up", "rest",
      "down", "ghost", "up", "rest"
    ]
  }
];
