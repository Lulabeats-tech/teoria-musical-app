export type SkillCategory = "fundamentos" | "armonia" | "melodia" | "ritmo" | "oido";

export type SkillBranchId = "troncal" | "armonia" | "ritmo" | "impro_oido";

export interface SkillNodeDef {
  id: string;
  title: string;
  shortTitle: string;
  category: SkillCategory;
  branches: SkillBranchId[];
  summary: string;
  description: string;
  sectionId: string;
  x: number; // SVG node center X (viewBox 0..920)
  y: number; // SVG node center Y (viewBox 0..420)
  requires: string[];
  targetTab: "oido" | "piano" | "diapason" | "progresiones" | "celulas" | "ritmo" | "transcribir" | "en_vivo";
  targetSubTab?: "voicings" | "impro" | "ritmo" | "oido";
  targetToolId?: string;
}

export const SKILL_BRANCH_META: Array<{
  id: SkillBranchId;
  label: string;
  shortDesc: string;
}> = [
  {
    id: "troncal",
    label: "Troncal",
    shortDesc: "Ruta esencial desde tríadas hasta lenguaje armónico, rítmico e improvisación.",
  },
  {
    id: "armonia",
    label: "Armonía y Voicings",
    shortDesc: "Tríadas, tétradas, Drop 2, conducción II–V–I y sustitución tritonal.",
  },
  {
    id: "ritmo",
    label: "Ritmo y Percusión",
    shortDesc: "Polirritmos, claves, folklore argentino (Bombómetro), lectura RCS y percusión corporal.",
  },
  {
    id: "impro_oido",
    label: "Improvisación y Oído",
    shortDesc: "Oído funcional, tensiones, celdas de Bergonzi, Barry Harris y transcripción.",
  },
];

export const SKILL_TREE_NODES: SkillNodeDef[] = [
  {
    id: "triads",
    title: "Tríadas e Inversiones",
    shortTitle: "Tríadas",
    category: "fundamentos",
    branches: ["troncal", "armonia"],
    summary: "Mayores, menores, disminuidas y aumentadas en 12 tonalidades.",
    description: "Dominio de tríadas mayores, menores, disminuidas y aumentadas en 12 tonos.",
    sectionId: "gts",
    x: 110,
    y: 120,
    requires: [],
    targetTab: "piano",
    targetSubTab: "voicings",
    targetToolId: "universal",
  },
  {
    id: "ear_intervals",
    title: "Oído Funcional (I–IV–V7–I)",
    shortTitle: "Oído Base",
    category: "oido",
    branches: ["troncal", "impro_oido"],
    summary: "Reconoce grados estables y activos respecto a la tónica.",
    description: "Reconocer los grados estables y activos respecto a la tónica con cadencia preparatoria.",
    sectionId: "oid",
    x: 110,
    y: 255,
    requires: [],
    targetTab: "oido",
    targetSubTab: "oido",
    targetToolId: "funcional",
  },
  {
    id: "polyrhythm_base",
    title: "Polirritmos 3:2 y 4:3",
    shortTitle: "Polirritmos",
    category: "ritmo",
    branches: ["troncal", "ritmo"],
    summary: "Pulsos cruzados y anillos circulares para interiorizar el pulso.",
    description: "Interiorizar pulsos cruzados y mantener el tiempo interno en el radar concéntrico.",
    sectionId: "ritmet",
    x: 110,
    y: 375,
    requires: [],
    targetTab: "ritmo",
    targetSubTab: "ritmo",
    targetToolId: "claves",
  },
  {
    id: "sevenths",
    title: "Acordes con 7ª (Tétradas)",
    shortTitle: "Tétradas",
    category: "fundamentos",
    branches: ["troncal", "armonia"],
    summary: "Maj7, m7, 7, m7♭5 y sus notas guía (3ª y 7ª).",
    description: "Maj7, m7, 7, m7♭5 y dim7 con identificación inmediata de 3ª y 7ª (notas guía).",
    sectionId: "pvc",
    x: 310,
    y: 120,
    requires: ["triads"],
    targetTab: "piano",
    targetSubTab: "voicings",
    targetToolId: "universal",
  },
  {
    id: "ear_tensions",
    title: "Tensiones y Enclosures",
    shortTitle: "Oído Jazz",
    category: "oido",
    branches: ["troncal", "impro_oido"],
    summary: "Distingue 7♭9, 7♯11, 13♭9 y aproximaciones cromáticas.",
    description: "Distinguir 7♭9, 7♯11, 13♭9 y aproximaciones cromáticas hacia la 3ª.",
    sectionId: "ten",
    x: 310,
    y: 255,
    requires: ["ear_intervals"],
    targetTab: "oido",
    targetSubTab: "oido",
    targetToolId: "gimnasio",
  },
  {
    id: "world_grooves",
    title: "Flamenco (12), Tango y Clave",
    shortTitle: "Géneros",
    category: "ritmo",
    branches: ["troncal", "ritmo"],
    summary: "Compás de 12, marcato porteño, clave 3-2 y Bombómetro.",
    description: "Compás flamenco en 12, marcato/síncopa porteña y claves afrocubanas 3-2.",
    sectionId: "fla",
    x: 310,
    y: 375,
    requires: ["polyrhythm_base"],
    targetTab: "ritmo",
    targetSubTab: "ritmo",
    targetToolId: "bombometro",
  },
  {
    id: "ii_v_i",
    title: "Cadencia II–V–I y Voice Leading",
    shortTitle: "II–V–I Óptimo",
    category: "armonia",
    branches: ["troncal", "armonia"],
    summary: "Enlaces suaves Rootless A/B y Drop 2 con tonos guía.",
    description: "Enlaces suaves Rootless A/B y Drop 2 usando conducción óptima en piano y guitarra.",
    sectionId: "lfbph",
    x: 530,
    y: 120,
    requires: ["sevenths"],
    targetTab: "progresiones",
    targetSubTab: "impro",
    targetToolId: "progresiones",
  },
  {
    id: "bergonzi_cells",
    title: "Celdas Bergonzi (1-2-3-5)",
    shortTitle: "Bergonzi",
    category: "melodia",
    branches: ["troncal", "impro_oido"],
    summary: "Permutaciones de 4 notas transpuestas a Do, Si♭, Mi♭ y Fa.",
    description: "Permutaciones melódicas adaptadas a progresiones y transpuestas a Do/Si♭/Mi♭/Fa.",
    sectionId: "bg_v1_02_four_note_groupings_1_5",
    x: 530,
    y: 255,
    requires: ["sevenths", "ear_tensions"],
    targetTab: "celulas",
    targetSubTab: "impro",
    targetToolId: "celulas",
  },
  {
    id: "tritone_sub",
    title: "Sustitución Tritonal (Levine)",
    shortTitle: "Sust. Tritonal",
    category: "armonia",
    branches: ["troncal", "armonia"],
    summary: "Cambia V7 por ♭II7 conservando las mismas notas guía invertidas.",
    description: "Intercambio de V7 por ♭II7 manteniendo las mismas notas guía invertidas.",
    sectionId: "bkpksub",
    x: 770,
    y: 95,
    requires: ["ii_v_i"],
    targetTab: "progresiones",
    targetSubTab: "impro",
    targetToolId: "progresiones",
  },
  {
    id: "barry_harris",
    title: "6ª Disminuida y ½ Tono (Harris)",
    shortTitle: "Barry Harris",
    category: "melodia",
    branches: ["troncal", "armonia", "impro_oido"],
    summary: "Escalas de 6ª disminuida y movimiento cromático bebop.",
    description: "Escalas bebop y movimiento cromático para aterrizar acordes en tiempos fuertes.",
    sectionId: "bh",
    x: 770,
    y: 225,
    requires: ["ii_v_i", "bergonzi_cells"],
    targetTab: "celulas",
    targetSubTab: "impro",
    targetToolId: "celulas",
  },
  {
    id: "live_midi_transcribe",
    title: "Transcripción + Live Mic/MIDI",
    shortTitle: "Transcribir",
    category: "melodia",
    branches: ["troncal", "ritmo", "impro_oido"],
    summary: "Loops A–B al 50% y validación en vivo por micrófono o MIDI.",
    description: "Sacar solos en bucle A–B al 50% y validar frases en vivo por micrófono o teclado MIDI.",
    sectionId: "mehl1",
    x: 770,
    y: 355,
    requires: ["bergonzi_cells", "world_grooves"],
    targetTab: "transcribir",
    targetSubTab: "oido",
    targetToolId: "transcribir",
  },
];
