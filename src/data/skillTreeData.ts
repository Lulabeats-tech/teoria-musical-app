export type SkillCategory = "fundamentos" | "armonia" | "melodia" | "ritmo" | "oido";

export interface SkillNodeDef {
  id: string;
  title: string;
  shortTitle: string;
  category: SkillCategory;
  description: string;
  x: number; // SVG node center X (viewBox 0..920)
  y: number; // SVG node center Y (viewBox 0..420)
  requires: string[];
  targetTab: "oido" | "piano" | "diapason" | "progresiones" | "celulas" | "ritmo" | "transcribir" | "en_vivo";
}

export const SKILL_TREE_NODES: SkillNodeDef[] = [
  {
    id: "triads",
    title: "Tríadas e Inversiones",
    shortTitle: "Tríadas",
    category: "fundamentos",
    description: "Dominio de tríadas mayores, menores, disminuidas y aumentadas en 12 tonos.",
    x: 110,
    y: 120,
    requires: [],
    targetTab: "piano"
  },
  {
    id: "ear_intervals",
    title: "Oído Funcional (I–IV–V7–I)",
    shortTitle: "Oído Base",
    category: "oido",
    description: "Reconocer los grados estables y activos respecto a la tónica con cadencia preparatoria.",
    x: 110,
    y: 265,
    requires: [],
    targetTab: "oido"
  },
  {
    id: "polyrhythm_base",
    title: "Polirritmos 3:2 y 4:3",
    shortTitle: "Radar 3:2/4:3",
    category: "ritmo",
    description: "Interiorizar pulsos cruzados y mantener el tiempo interno en el radar concéntrico.",
    x: 110,
    y: 375,
    requires: [],
    targetTab: "ritmo"
  },
  {
    id: "sevenths",
    title: "Acordes con 7ª (Tétradas)",
    shortTitle: "Tétradas",
    category: "fundamentos",
    description: "Maj7, m7, 7, m7♭5 y dim7 con identificación inmediata de 3ª y 7ª (notas guía).",
    x: 310,
    y: 120,
    requires: ["triads"],
    targetTab: "piano"
  },
  {
    id: "ear_tensions",
    title: "Tensiones y Enclosures",
    shortTitle: "Oído Jazz",
    category: "oido",
    description: "Distinguir 7♭9, 7♯11, 13♭9 y aproximaciones cromáticas hacia la 3ª.",
    x: 310,
    y: 265,
    requires: ["ear_intervals"],
    targetTab: "oido"
  },
  {
    id: "world_grooves",
    title: "Flamenco (12), Tango y Clave",
    shortTitle: "Géneros",
    category: "ritmo",
    description: "Compás flamenco en 12, marcato/síncopa porteña y claves afrocubanas 3-2.",
    x: 310,
    y: 375,
    requires: ["polyrhythm_base"],
    targetTab: "ritmo"
  },
  {
    id: "ii_v_i",
    title: "Cadencia II–V–I y Voice Leading",
    shortTitle: "II–V–I Óptimo",
    category: "armonia",
    description: "Enlaces suaves Rootless A/B y Drop 2 usando el motor Viterbi en piano y guitarra.",
    x: 530,
    y: 120,
    requires: ["sevenths"],
    targetTab: "progresiones"
  },
  {
    id: "bergonzi_cells",
    title: "Celdas Bergonzi (1-2-3-5)",
    shortTitle: "Bergonzi",
    category: "melodia",
    description: "Permutaciones melódicas adaptadas a progresiones y transpuestas a Do/Si♭/Mi♭/Fa.",
    x: 530,
    y: 255,
    requires: ["sevenths", "ear_tensions"],
    targetTab: "celulas"
  },
  {
    id: "tritone_sub",
    title: "Sustitución Tritonal (Levine)",
    shortTitle: "Sust. Tritonal",
    category: "armonia",
    description: "Intercambio de V7 por ♭II7 manteniendo las mismas notas guía invertidas.",
    x: 770,
    y: 95,
    requires: ["ii_v_i"],
    targetTab: "progresiones"
  },
  {
    id: "barry_harris",
    title: "6ª Disminuida y ½ Tono (Harris)",
    shortTitle: "Barry Harris",
    category: "melodia",
    description: "Escalas bebop y movimiento cromático para aterrizar acordes en tiempos fuertes.",
    x: 770,
    y: 215,
    requires: ["ii_v_i", "bergonzi_cells"],
    targetTab: "celulas"
  },
  {
    id: "live_midi_transcribe",
    title: "Transcripción + Live Mic/MIDI",
    shortTitle: "Transcribir",
    category: "melodia",
    description: "Sacar solos en bucle A–B al 50% y validar frases en vivo por micrófono o teclado MIDI.",
    x: 770,
    y: 335,
    requires: ["bergonzi_cells", "world_grooves"],
    targetTab: "transcribir"
  }
];
