import { NOTE_NAMES } from "./audio";

export type BrazilianStyle = "bossa_nova" | "choro" | "samba" | "mpb";

export interface BrazilianChordStep {
  symbol: string;
  functionTag: string;
  protoChord: string;
  bassNoteOffset: number; // semitones relative to progression keyPc
  voicingOffsets: number[]; // semitones relative to keyPc + 48
  bassMotionNote: string;
  section?: "A" | "B" | "C";
  beats: number;
}

export interface LevadaStep {
  step: number; // 0..15 (16th notes in 2/4 or 4/4)
  bassHit: boolean;
  chordHit: boolean;
  accent?: boolean;
}

export interface BrazilianProgressionPreset {
  id: string;
  title: string;
  style: BrazilianStyle;
  reference: string;
  formLabel: string;
  defaultKeyPc: number;
  bpm: number;
  summary: string;
  levadaName: string;
  levada: LevadaStep[];
  steps: BrazilianChordStep[];
}

export interface TransposedBrazilianStep {
  index: number;
  symbol: string;
  functionTag: string;
  protoChord: string;
  bassMidi: number;
  bassNoteName: string;
  voicingMidis: number[];
  voicingNames: string[];
  bassMotionNote: string;
  section?: "A" | "B" | "C";
  beats: number;
}

const BOSSA_LEVADA: LevadaStep[] = Array.from({ length: 16 }, (_, step) => ({
  step,
  bassHit: step === 0 || step === 4 || step === 8 || step === 12,
  chordHit: step === 0 || step === 3 || step === 6 || step === 10 || step === 12,
  accent: step === 3 || step === 10,
}));

const CHORO_LEVADA: LevadaStep[] = Array.from({ length: 16 }, (_, step) => ({
  step,
  bassHit: step === 0 || step === 3 || step === 6 || step === 8 || step === 11 || step === 14,
  chordHit: step === 2 || step === 4 || step === 6 || step === 10 || step === 12 || step === 14,
  accent: step === 6 || step === 14,
}));

const SAMBA_LEVADA: LevadaStep[] = Array.from({ length: 16 }, (_, step) => ({
  step,
  bassHit: step === 0 || step === 6 || step === 8 || step === 14,
  chordHit: step === 0 || step === 3 || step === 6 || step === 9 || step === 12 || step === 14,
  accent: step === 6 || step === 14,
}));

export const BRAZILIAN_PROGRESSIONS: BrazilianProgressionPreset[] = [
  {
    id: "bossa_chromatic_bass",
    title: "Bossa Nova · Cliché Cromático y SubV7",
    style: "bossa_nova",
    reference: "Almir Chediak · Bossa Nova Songbook",
    formLabel: "Cadencia I – ♯I°7 – II – ♭II7",
    defaultKeyPc: 0,
    bpm: 118,
    summary:
      "Conducción por semitono en el bajo y tensiones 9/13 típicas de Tom Jobim y João Gilberto.",
    levadaName: "Batida João Gilberto (síncopa 3-3-4-2-4)",
    levada: BOSSA_LEVADA,
    steps: [
      {
        symbol: "{0}maj7(9)",
        functionTag: "Imaj7",
        protoChord: "Proto Tónica Mayor",
        bassNoteOffset: 0,
        voicingOffsets: [4, 7, 11, 14],
        bassMotionNote: "Fundamental de reposo",
        beats: 4,
      },
      {
        symbol: "{1}#dim7",
        functionTag: "♯I°7",
        protoChord: "Proto Disminuido Asc.",
        bassNoteOffset: 1,
        voicingOffsets: [4, 7, 10, 13],
        bassMotionNote: "Paso cromático +1 st",
        beats: 4,
      },
      {
        symbol: "{2}m9",
        functionTag: "IIm7",
        protoChord: "Proto Subdominante Menor",
        bassNoteOffset: 2,
        voicingOffsets: [5, 9, 12, 16],
        bassMotionNote: "Resolución al II grado",
        beats: 4,
      },
      {
        symbol: "{1}7(#11)",
        functionTag: "♭II7 (subV)",
        protoChord: "Proto Dominante Sust.",
        bassNoteOffset: 1,
        voicingOffsets: [5, 7, 11, 13],
        bassMotionNote: "Descenso cromático al I",
        beats: 4,
      },
    ],
  },
  {
    id: "bossa_hybrid_slash",
    title: "Bossa / MPB · Acordes Híbridos y Bajos Invertidos",
    style: "bossa_nova",
    reference: "Carlos Almada · Corpus MPB (Proto-acordes)",
    formLabel: "Imaj7 → V7/vi → VIm7 → iv6/♭VI → V/VII",
    defaultKeyPc: 5,
    bpm: 108,
    summary:
      "Uso de inversiones en el bajo (A7/C#, Fm6/Ab, G/B) para mantener una línea cantante continua.",
    levadaName: "Violão Híbrido con Bajo Lineal",
    levada: BOSSA_LEVADA,
    steps: [
      {
        symbol: "{0}maj7",
        functionTag: "Imaj7",
        protoChord: "Tónica",
        bassNoteOffset: 0,
        voicingOffsets: [4, 7, 11, 14],
        bassMotionNote: "Nota pedal inicial",
        beats: 4,
      },
      {
        symbol: "{9}7/{1}",
        functionTag: "V7/ii (1ª inv.)",
        protoChord: "Dominante Secundario",
        bassNoteOffset: 1,
        voicingOffsets: [7, 9, 13, 15],
        bassMotionNote: "3ª del V/ii en el bajo",
        beats: 2,
      },
      {
        symbol: "{2}m7",
        functionTag: "IIm7",
        protoChord: "Subdominante",
        bassNoteOffset: 2,
        voicingOffsets: [5, 9, 12, 16],
        bassMotionNote: "Enlace diatónico +1 st",
        beats: 2,
      },
      {
        symbol: "{5}m6/{8}",
        functionTag: "iv6/♭VI",
        protoChord: "Intercambio Menor",
        bassNoteOffset: 8,
        voicingOffsets: [5, 8, 12, 14],
        bassMotionNote: "Bajo en ♭6 con color modal",
        beats: 4,
      },
      {
        symbol: "{7}/{11}",
        functionTag: "V/VII",
        protoChord: "Dominante Invertido",
        bassNoteOffset: 11,
        voicingOffsets: [7, 11, 14, 17],
        bassMotionNote: "Sensible en el bajo hacia I",
        beats: 4,
      },
    ],
  },
  {
    id: "choro_rondo_abc",
    title: "Choro Tradicional · Forma A–B–C y Baixaria",
    style: "choro",
    reference: "Almir Chediak · Choro Songbook (Vol. 1–3)",
    formLabel: "Sección A (Menor) → B (Relativo) → C (Homónimo)",
    defaultKeyPc: 9,
    bpm: 128,
    summary:
      "Recorrido clásico de Choro en rondó con descenso de guitarra de 7 cuerdas (baixaria) y modulación de secciones.",
    levadaName: "Baixaria 7 Cuerdas + Cavaquinho",
    levada: CHORO_LEVADA,
    steps: [
      {
        symbol: "{0}m6",
        functionTag: "i6",
        protoChord: "Sección A · Tónica",
        bassNoteOffset: 0,
        voicingOffsets: [3, 7, 9, 12],
        bassMotionNote: "A · Inicio en menor",
        section: "A",
        beats: 4,
      },
      {
        symbol: "{0}m/{10}",
        functionTag: "i/♭7",
        protoChord: "Baixaria descendente",
        bassNoteOffset: 10,
        voicingOffsets: [3, 7, 12, 15],
        bassMotionNote: "Bajo cae tono entero",
        section: "A",
        beats: 2,
      },
      {
        symbol: "{9}m7b5",
        functionTag: "viø7",
        protoChord: "Subdominante cromático",
        bassNoteOffset: 9,
        voicingOffsets: [3, 7, 12, 15],
        bassMotionNote: "Bajo cae semitono",
        section: "A",
        beats: 2,
      },
      {
        symbol: "{7}7/{11}",
        functionTag: "V7/3ª",
        protoChord: "Cadencia Sección B",
        bassNoteOffset: 11,
        voicingOffsets: [5, 7, 11, 14],
        bassMotionNote: "B · Giro al relativo",
        section: "B",
        beats: 4,
      },
      {
        symbol: "{3}maj7",
        functionTag: "III (Relativo)",
        protoChord: "Tónica Sección B",
        bassNoteOffset: 3,
        voicingOffsets: [7, 10, 14, 17],
        bassMotionNote: "Reposo en relativo mayor",
        section: "B",
        beats: 4,
      },
      {
        symbol: "{0}6/9",
        functionTag: "I Mayor (Modulación)",
        protoChord: "Tónica Sección C",
        bassNoteOffset: 0,
        voicingOffsets: [4, 7, 9, 14],
        bassMotionNote: "C · Cambio al homónimo mayor",
        section: "C",
        beats: 4,
      },
    ],
  },
  {
    id: "samba_mpb_partido",
    title: "Samba-Jazz & MPB · Turnaround de Partido Alto",
    style: "samba",
    reference: "Almada / Chediak · Samba & MPB",
    formLabel: "IIm9 – V13 – IIIø7 – VI7♭13",
    defaultKeyPc: 2,
    bpm: 122,
    summary:
      "Turnaround rítmico de samba moderno con acordes cuartales y dominantes alterados con ♭13.",
    levadaName: "Partido Alto / Samba Telecoteco",
    levada: SAMBA_LEVADA,
    steps: [
      {
        symbol: "{2}m9",
        functionTag: "IIm9",
        protoChord: "Subdominante",
        bassNoteOffset: 2,
        voicingOffsets: [5, 9, 12, 16],
        bassMotionNote: "Anticipación de 2ª semicorchea",
        beats: 4,
      },
      {
        symbol: "{7}13",
        functionTag: "V13",
        protoChord: "Dominante Ext.",
        bassNoteOffset: 7,
        voicingOffsets: [5, 11, 14, 16],
        bassMotionNote: "Voicing sin fundamental (3-13-7-9)",
        beats: 4,
      },
      {
        symbol: "{4}m7b5",
        functionTag: "IIIm7b5",
        protoChord: "Sustitución III",
        bassNoteOffset: 4,
        voicingOffsets: [7, 10, 14, 16],
        bassMotionNote: "Color semidisminuido",
        beats: 2,
      },
      {
        symbol: "{9}7(b13)",
        functionTag: "VI7♭13",
        protoChord: "Dominante Secundario",
        bassNoteOffset: 9,
        voicingOffsets: [7, 13, 17, 19],
        bassMotionNote: "Retorno cíclico al IIm9",
        beats: 2,
      },
    ],
  },
];

function formatPitchName(midi: number): string {
  const pc = ((midi % 12) + 12) % 12;
  const oct = Math.floor(midi / 12) - 1;
  return `${NOTE_NAMES[pc]}${oct}`;
}

function renderSymbolTemplate(template: string, keyPc: number): string {
  return template.replace(/\{(\d+)\}/g, (_, offsetStr) => {
    const offset = Number(offsetStr);
    const pc = ((keyPc + offset) % 12 + 12) % 12;
    return NOTE_NAMES[pc];
  });
}

export function transposeBrazilianProgression(
  preset: BrazilianProgressionPreset,
  keyPc: number
): TransposedBrazilianStep[] {
  return preset.steps.map((step, index) => {
    const bassMidi = 48 + ((keyPc + step.bassNoteOffset) % 12);
    const voicingMidis = step.voicingOffsets
      .map((off) => 48 + keyPc + off)
      .sort((a, b) => a - b);

    return {
      index,
      symbol: renderSymbolTemplate(step.symbol, keyPc),
      functionTag: step.functionTag,
      protoChord: step.protoChord,
      bassMidi,
      bassNoteName: formatPitchName(bassMidi),
      voicingMidis,
      voicingNames: voicingMidis.map(formatPitchName),
      bassMotionNote: step.bassMotionNote,
      section: step.section,
      beats: step.beats,
    };
  });
}
