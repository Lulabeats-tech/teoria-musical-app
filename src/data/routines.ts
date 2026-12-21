import type { PracticeConfig } from "../lib/data";
import { EXTRA_HTML_ROUTINE_MATERIALS } from "./extraRoutines";

export type RoutineTrack = "escalas" | "acordes" | "voces" | "lineas" | "color" | "oido";

export interface RoutineLevel {
  level: number;
  label: string;
  criterion: string;
  bpm: number;
  practiceOverride?: Omit<PracticeConfig, "rootPc" | "bpm" | "label">;
}

export interface RoutineMaterial {
  id: string;
  track: RoutineTrack;
  titulo: string;
  categoria: string;
  descripcion: string;
  defaultActive: boolean;
  levels: RoutineLevel[];
  conceptIds: string[];
  sectionId?: string;
  practiceBase: Omit<PracticeConfig, "rootPc" | "bpm" | "label">;
}

export const ROUTINE_TRACKS: Array<{ id: RoutineTrack; label: string; desc: string }> = [
  { id: "escalas", label: "Escalas", desc: "Mayor, menores, modos, pentatónicas y simetría" },
  { id: "acordes", label: "Acordes", desc: "Voicings, drops, cuartales y disposiciones" },
  { id: "voces", label: "Voces", desc: "Notas guía, conducción, enlaces y bajo" },
  { id: "lineas", label: "Líneas", desc: "Bergonzi, bebop, cromatismo y ritmo" },
  { id: "color", label: "Color", desc: "Barry Harris, Terefenko, tríadas y hexatónicas" },
  { id: "oido", label: "Oído", desc: "Intervalos, acordes, cadencias y memoria armónica" }
];

// 4-day rotation along Circle of Fourths (3 keys per day -> covers all 12 in 4 days)
export const DAILY_KEY_GROUPS: Array<{ dayIndex: number; pcs: number[]; label: string }> = [
  { dayIndex: 0, pcs: [0, 5, 10], label: "Do · Fa · Si♭" },
  { dayIndex: 1, pcs: [3, 8, 1], label: "Mi♭ · La♭ · Re♭" },
  { dayIndex: 2, pcs: [6, 11, 4], label: "Sol♭ · Si · Mi" },
  { dayIndex: 3, pcs: [9, 2, 7], label: "La · Re · Sol" }
];

export const ROUTINE_MATERIALS: RoutineMaterial[] = [
  // ESCALAS
  {
    id: "figuras_12",
    track: "escalas",
    titulo: "Figuras en las 12 tonalidades",
    categoria: "Base diaria",
    descripcion: "Mecanizar células breves en el ciclo de cuartas sin depender de la vista.",
    defaultActive: true,
    levels: [
      { level: 1, label: "Tríada ascendente en blancas", criterion: "Limpio sin mirar las manos", bpm: 66 },
      { level: 2, label: "Tríada + 7ª en negras", criterion: "Pulso parejo en las 3 tonalidades del día", bpm: 78 },
      { level: 3, label: "Inversiones cerradas", criterion: "Sin pausas al enlazar cada acorde", bpm: 86 },
      { level: 4, label: "Arpegios de 9ª en corcheas", criterion: "Articulación pareja asc/desc", bpm: 96 },
      { level: 5, label: "Ciclo continuo sin cortar el tiempo", criterion: "4 vueltas completas", bpm: 108 },
      { level: 6, label: "Con desplazamiento de ½ tiempo", criterion: "Acentos firmes", bpm: 112 },
      { level: 7, label: "Combinando 2 figuras seguidas", criterion: "Fluidez en 12 tonos", bpm: 120 },
      { level: 8, label: "Sobre II–V–I encadenados", criterion: "Resolución en notas guía", bpm: 126 },
      { level: 9, label: "Improvisación libre con la figura", criterion: "Musical y relajado", bpm: 132 }
    ],
    conceptIds: ["patronesjazz", "arpegioacorde"],
    sectionId: "dig",
    practiceBase: { tab: "piano", explorerMode: "escala", presetId: "ionian" }
  },
  {
    id: "escala_mayor_menores",
    track: "escalas",
    titulo: "Escala mayor y 3 menores",
    categoria: "Escalas",
    descripcion: "Mayor, menor natural, armónica y melódica con digitación estable.",
    defaultActive: true,
    levels: [
      { level: 1, label: "Mayor 2 octavas asc/desc", criterion: "Sin errores de digitación", bpm: 72, practiceOverride: { tab: "piano", explorerMode: "escala", presetId: "ionian" } },
      { level: 2, label: "Menor natural (eólica)", criterion: "Escuchar ♭3, ♭6, ♭7", bpm: 72, practiceOverride: { tab: "piano", explorerMode: "escala", presetId: "aeolian" } },
      { level: 3, label: "Menor armónica", criterion: "Fijar el salto de 2ª aumentada", bpm: 76, practiceOverride: { tab: "piano", explorerMode: "escala", presetId: "harmmin" } },
      { level: 4, label: "Menor melódica jazz", criterion: "Igual ida y vuelta (♭3 y 7)", bpm: 84, practiceOverride: { tab: "piano", explorerMode: "escala", presetId: "melmin" } },
      { level: 5, label: "Por terceras diatónicas", criterion: "Fluido sin frenar (1–3, 2–4, 3–5…)", bpm: 92, practiceOverride: { tab: "celulas", cellId: "diat_3rds_maj" } },
      { level: 6, label: "En grupos de 4 notas (1-2-3-4)", criterion: "Acento en tiempo 1", bpm: 100, practiceOverride: { tab: "celulas", cellId: "diat_groups4_maj" } },
      { level: 7, label: "Por sextas diatónicas (1–6, 2–7…)", criterion: "Saltos amplios sin tensión", bpm: 108, practiceOverride: { tab: "celulas", cellId: "diat_6ths_maj" } },
      { level: 8, label: "Terceras en menor melódica", criterion: "Sin pensar la armadura", bpm: 116, practiceOverride: { tab: "celulas", cellId: "diat_3rds_melmin" } }
    ],
    conceptIds: ["escalasmenores", "tetracordios"],
    sectionId: "ciclomenor",
    practiceBase: { tab: "piano", explorerMode: "escala", presetId: "ionian" }
  },
  {
    id: "modos_griegos",
    track: "escalas",
    titulo: "Modos griegos sobre bordón",
    categoria: "Escalas",
    descripcion: "Internalizar el sonido característico de cada modo contra su fundamental.",
    defaultActive: true,
    levels: [
      { level: 1, label: "Dórico (nota característica ♮6)", criterion: "Cantar la 6ª mayor sobre el bordón", bpm: 72, practiceOverride: { tab: "piano", explorerMode: "escala", presetId: "dorian" } },
      { level: 2, label: "Mixolidio (♭7)", criterion: "Frases de 2 compases con ♭7 clara", bpm: 80, practiceOverride: { tab: "piano", explorerMode: "escala", presetId: "mixolydian" } },
      { level: 3, label: "Lidio (♯4)", criterion: "Resolver sin caer en la 4ª justa", bpm: 84, practiceOverride: { tab: "piano", explorerMode: "escala", presetId: "lydian" } },
      { level: 4, label: "Frigio (♭2)", criterion: "Contraste de semitono sobre tónica", bpm: 88, practiceOverride: { tab: "piano", explorerMode: "escala", presetId: "phrygian" } },
      { level: 5, label: "Alternar Dórico ↔ Mixolidio", criterion: "Vamp i7 → IV7 fluido", bpm: 96, practiceOverride: { tab: "progresiones", progressionId: "modal_dorian" } },
      { level: 6, label: "Locrio y Eólico", criterion: "Enlazar con cadencia menor", bpm: 104, practiceOverride: { tab: "piano", explorerMode: "escala", presetId: "locrian" } }
    ],
    conceptIds: ["doriocentrico", "grupoarmonico"],
    sectionId: "dorcent",
    practiceBase: { tab: "piano", explorerMode: "escala", presetId: "dorian" }
  },
  {
    id: "pentatonicas_rot",
    track: "escalas",
    titulo: "Pentatónicas (Bergonzi Vol. 2)",
    categoria: "Bergonzi",
    descripcion: "Mayor, menor y m6 aplicadas sobre acordes estáticos y II–V–I.",
    defaultActive: false,
    levels: [
      { level: 1, label: "Pentatónica menor básica", criterion: "Asc/desc limpia en 3 tonos", bpm: 78 },
      { level: 2, label: "Permutaciones de 4 notas", criterion: "Sonido parejo", bpm: 90 },
      { level: 3, label: "Pentatónica m6 (1-♭3-4-5-6)", criterion: "Aplicada a m7 y 7alt", bpm: 98 },
      { level: 4, label: "Superposición por grados (II–V)", criterion: "Sin cortar el pulso", bpm: 112 },
      { level: 5, label: "Polipentatónicas", criterion: "Tensión y resolución clara", bpm: 120 }
    ],
    conceptIds: ["pentatonica", "pentgen"],
    sectionId: "pen",
    practiceBase: { tab: "piano", explorerMode: "escala", presetId: "pentmin" }
  },

  // ACORDES
  {
    id: "voicings_drops",
    track: "acordes",
    titulo: "Voicings A/B y Drop 2 (Piano)",
    categoria: "Piano",
    descripcion: "Disposiciones sin fundamental (3-5-7-9 y 7-9-3-5) y bloque Drop 2.",
    defaultActive: true,
    levels: [
      { level: 1, label: "Posición A en II–V–I", criterion: "Conducción mínima de voces", bpm: 64 },
      { level: 2, label: "Posición B en II–V–I", criterion: "Sin saltos bruscos", bpm: 70 },
      { level: 3, label: "Alternar A → B → A en ciclo", criterion: "En las 3 tonalidades del día", bpm: 84 },
      { level: 4, label: "Drop 2 sobre tríada + 7ª", criterion: "4 voces equilibradas", bpm: 92 },
      { level: 5, label: "Comping con síncopa en 2 y 4", criterion: "Groove relajado", bpm: 108 },
      { level: 6, label: "Block chords bajo melodía", criterion: "Melodía siempre al frente", bpm: 116 }
    ],
    conceptIds: ["menuvoicings", "drop2", "tensiones", "comping"],
    sectionId: "ten",
    practiceBase: { tab: "piano", explorerMode: "acorde", presetId: "maj9" }
  },
  {
    id: "guitarra_drops",
    track: "acordes",
    titulo: "Guitarra: tríadas y Drop 2 / 3",
    categoria: "Guitarra",
    descripcion: "Sets de cuerdas, inversiones sobre el diapasón y comping limpio.",
    defaultActive: true,
    levels: [
      { level: 1, label: "Tríadas mayores en cuerdas 1-2-3", criterion: "3 inversiones limpias", bpm: 68 },
      { level: 2, label: "Tríadas menores en cuerdas 2-3-4", criterion: "Visualizar la 3ª", bpm: 74 },
      { level: 3, label: "Drop 2 en cuerdas 1-2-3-4", criterion: "4 inversiones por calidad", bpm: 82 },
      { level: 4, label: "II–V–I con conducción suave", criterion: "Sin cambiar de zona del mástil", bpm: 96 },
      { level: 5, label: "Comping percusivo con notas guía", criterion: "Pulso constante", bpm: 112 }
    ],
    conceptIds: ["gtstriada", "drop2", "compperc"],
    sectionId: "gtdrp",
    practiceBase: { tab: "piano", explorerMode: "acorde", presetId: "maj7" }
  },
  {
    id: "cuartales_modal",
    track: "acordes",
    titulo: "Voicings cuartales (So What)",
    categoria: "Armonía moderna",
    descripcion: "Stacks de cuartas para acompañar modos dóricos, lidios y vamp estáticos.",
    defaultActive: false,
    levels: [
      { level: 1, label: "Forma So What sobre m7", criterion: "Equilibrio entre voces", bpm: 72 },
      { level: 2, label: "Mover paralelamente sobre Dórico", criterion: "Controlar tensión 11/13", bpm: 84 },
      { level: 3, label: "Inversiones cuartales de 3 notas", criterion: "Enlace diatónico", bpm: 94 },
      { level: 4, label: "Aplicado a II–V–I modal", criterion: "Sin empastar el grave", bpm: 108 }
    ],
    conceptIds: ["cuartal", "cuartalinv"],
    sectionId: "cua",
    practiceBase: { tab: "piano", explorerMode: "acorde", presetId: "quartal" }
  },

  // VOCES
  {
    id: "notas_guia_enlaces",
    track: "voces",
    titulo: "Conducción de notas guía (3ª y 7ª)",
    categoria: "Base armónica",
    descripcion: "Conectar cada acorde por semitono o tono manteniendo la línea de 3ª y 7ª.",
    defaultActive: true,
    levels: [
      { level: 1, label: "Solo 3ª y 7ª en blancas (II–V–I)", criterion: "Ver el descenso ♭7 → 3", bpm: 66 },
      { level: 2, label: "Cantar la voz de 3ª/7ª mientras suena", criterion: "Afinación precisa", bpm: 72 },
      { level: 3, label: "Aplicado a Turnaround I–VI–II–V", criterion: "Conducción cromática fluida", bpm: 86 },
      { level: 4, label: "Solo de notas guía con ritmo swing", criterion: "Claridad armónica total", bpm: 104 },
      { level: 5, label: "Aplicado a Blues Jazz completo", criterion: "Sin mirar el cifrado", bpm: 116 }
    ],
    conceptIds: ["guidetone", "enlaceacordes"],
    sectionId: "gtgt",
    practiceBase: { tab: "progresiones", progressionId: "ii_v_i_maj" }
  },
  {
    id: "bajo_caminante",
    track: "voces",
    titulo: "Bajo: walking y acercamientos",
    categoria: "Bajo",
    descripcion: "Líneas en negras conectando fundamentales con paso diatónico o cromático.",
    defaultActive: false,
    levels: [
      { level: 1, label: "Fundamental + 5ª en blancas", criterion: "Pulso sólido", bpm: 76 },
      { level: 2, label: "Arpegio 1-3-5-aprox cromática", criterion: "Caer firme en el tiempo 1", bpm: 92 },
      { level: 3, label: "Patrones de Ligon en II–V–I", criterion: "Sensación de empuje", bpm: 108 },
      { level: 4, label: "Walking completo sobre Blues", criterion: "Groove continuo", bpm: 120 }
    ],
    conceptIds: ["bajoacerc", "bajoelectrico"],
    sectionId: "bln",
    practiceBase: { tab: "progresiones", progressionId: "blues_jazz" }
  },

  // LÍNEAS
  {
    id: "bergonzi_celulas",
    track: "lineas",
    titulo: "Bergonzi Vol. 1 & 5: Células y permutaciones",
    categoria: "Bergonzi",
    descripcion: "Patrones 1-2-3-5, 3-5-7-9 e inversiones transportados en las 12 tonalidades.",
    defaultActive: true,
    levels: [
      { level: 1, label: "Célula 1-2-3-5 en negras", criterion: "Visualizar en piano y diapasón", bpm: 72, practiceOverride: { tab: "celulas", cellId: "b1_1235" } },
      { level: 2, label: "Permutación 2-3-5-1 y 3-5-1-2", criterion: "Sin pausas entre compases", bpm: 86, practiceOverride: { tab: "celulas", cellId: "b1_2351" } },
      { level: 3, label: "Célula 3-5-7-9 sobre II–V–I", criterion: "Enlace cromático", bpm: 98, practiceOverride: { tab: "celulas", cellId: "b1_3579" } },
      { level: 4, label: "Patrón interválico Vol. 5 #1", criterion: "Dirección clara", bpm: 112, practiceOverride: { tab: "celulas", cellId: "b5_int1" } },
      { level: 5, label: "Con desplazamiento rítmico", criterion: "Cruzar la barra de compás", bpm: 122, practiceOverride: { tab: "celulas", cellId: "b1_1235" } },
      { level: 6, label: "Aplicación improvisada libre", criterion: "Sonido bebop natural", bpm: 132, practiceOverride: { tab: "progresiones", progressionId: "ii_v_i_maj" } }
    ],
    conceptIds: ["disenointervalico", "motivo", "celulamotivica"],
    sectionId: "bgsin",
    practiceBase: { tab: "celulas", cellId: "b1_1235" }
  },
  {
    id: "patrones_bebop",
    track: "lineas",
    titulo: "Patrones bebop y notas de paso",
    categoria: "Bebop",
    descripcion: "Escala bebop dominante (♭7–7–1) y encierros cromáticos a tiempos fuertes.",
    defaultActive: true,
    levels: [
      { level: 1, label: "Escala bebop dominante descendente", criterion: "Tonos del acorde en tiempos 1-2-3-4", bpm: 84 },
      { level: 2, label: "Acercamiento cromático doble a 3ª", criterion: "Resolución exacta", bpm: 94 },
      { level: 3, label: "Encierro en II–V–I mayor", criterion: "En las 3 tonalidades del día", bpm: 108 },
      { level: 4, label: "Cruzar la barra sin cortar dirección", criterion: "8 corcheas seguidas", bpm: 124 },
      { level: 5, label: "Variaciones rítmicas de Parker", criterion: "Acentuación en off-beats", bpm: 138 }
    ],
    conceptIds: ["patronesjazz", "aproximaciones", "notameta"],
    sectionId: "bbp",
    practiceBase: { tab: "piano", explorerMode: "escala", presetId: "bebopdom" }
  },
  {
    id: "cromatismo_ritmo",
    track: "lineas",
    titulo: "Cromatismo y ritmo melódico (Vol. 4)",
    categoria: "Ritmo",
    descripcion: "Corridas de 3, 5 y 6 corcheas consecutivas, hemiolas y acentos desplazados.",
    defaultActive: false,
    levels: [
      { level: 1, label: "Corridas de 5 corcheas + silencio", criterion: "Comenzar en tiempo 1", bpm: 82 },
      { level: 2, label: "Empezar en 'and' del 1 o tiempo 2", criterion: "Mantener el pulso interno", bpm: 92 },
      { level: 3, label: "Hemiola de 3/4 sobre 4/4", criterion: "Cerrar el ciclo de 3 compases", bpm: 100 },
      { level: 4, label: "Acentos 3-3-2 (tango / latino)", criterion: "Claridad percusiva", bpm: 112 }
    ],
    conceptIds: ["ritmomelodico", "desplazamiento", "ritmotango"],
    sectionId: "ritcon",
    practiceBase: { tab: "ritmo", timeSig: 4 }
  },

  // COLOR
  {
    id: "barry_harris_6dim",
    track: "color",
    titulo: "Barry Harris: escala de 6ª disminuida",
    categoria: "Barry Harris",
    descripcion: "Alternar acordes de 6ª y disminuido de paso en conducción cromática y melódica.",
    defaultActive: true,
    levels: [
      { level: 1, label: "Escala mayor de 6ª disminuida (8 notas)", criterion: "Semitono entre 5ª y 6ª", bpm: 78, practiceOverride: { tab: "celulas", cellId: "bh_6dim_cell" } },
      { level: 2, label: "Acordes en bloque alternando 6 y °7", criterion: "Movimiento de voces parejo", bpm: 86, practiceOverride: { tab: "piano", explorerMode: "escala", presetId: "bh_maj6dim" } },
      { level: 3, label: "Regla del semitono en línea descendente", criterion: "Tonos del acorde en tierra", bpm: 100, practiceOverride: { tab: "piano", explorerMode: "escala", presetId: "bh_maj6dim" } },
      { level: 4, label: "Aplicar en m6 disminuida sobre minor", criterion: "Color clásico bebop", bpm: 110, practiceOverride: { tab: "piano", explorerMode: "escala", presetId: "bh_min6dim" } },
      { level: 5, label: "Drop 2 de las 4 estructuras", criterion: "Integrado al acompañamiento", bpm: 120, practiceOverride: { tab: "progresiones", progressionId: "turnaround" } }
    ],
    conceptIds: ["barryharris", "drop2"],
    sectionId: "bh",
    practiceBase: { tab: "piano", explorerMode: "escala", presetId: "bh_maj6dim" }
  },
  {
    id: "terefenko_4notas",
    track: "color",
    titulo: "Terefenko: estructuras de 4 notas",
    categoria: "Color moderno",
    descripcion: "Voicings sin fundamental, pares de tríadas y estructuras superiores sobre 7alt.",
    defaultActive: true,
    levels: [
      { level: 1, label: "Estructuras superiores II / tritono", criterion: "Sonido claro sobre 3ª y ♭7", bpm: 72 },
      { level: 2, label: "Hexatónica D/C sobre Maj7♯11", criterion: "Escuchar la tríada agregada", bpm: 82 },
      { level: 3, label: "B/C y F♯/C sobre dominante", criterion: "Resolver hacia IΔ7", bpm: 94 },
      { level: 4, label: "Encadenar pares de tríadas en solo", criterion: "Fraseo melódico, no mecánico", bpm: 108 }
    ],
    conceptIds: ["estructurasuperior", "hexatonica", "pardostriadas"],
    sectionId: "ust",
    practiceBase: { tab: "celulas", cellId: "b7_dc" }
  },
  {
    id: "triadas_superpuestas",
    track: "color",
    titulo: "Tríadas superpuestas (Bergonzi Vol. 7)",
    categoria: "Bergonzi",
    descripcion: "Combinar dos tríadas para generar escalas hexatónicas ricas en tensiones.",
    defaultActive: false,
    levels: [
      { level: 1, label: "D/C (1-2-3-♯4-5-6)", criterion: "Tocar ambas tríadas por separado", bpm: 76, practiceOverride: { tab: "celulas", cellId: "b7_dc" } },
      { level: 2, label: "B♭/Cm (sonoridad dórica)", criterion: "Resolución sobre Cm7", bpm: 88, practiceOverride: { tab: "celulas", cellId: "b7_bbcm" } },
      { level: 3, label: "F♯/C (dominante tritono)", criterion: "Tensión máxima → I", bpm: 98, practiceOverride: { tab: "celulas", cellId: "b7_fsc" } },
      { level: 4, label: "Secuencia ascendente en 12 tonos", criterion: "Fluidez de oído y mano", bpm: 112, practiceOverride: { tab: "celulas", cellId: "b7_dc" } }
    ],
    conceptIds: ["hexatonica", "pardostriadas"],
    sectionId: "hextri",
    practiceBase: { tab: "celulas", cellId: "b7_dc" }
  },

  // OÍDO
  {
    id: "oido_intervalos",
    track: "oido",
    titulo: "Oído: intervalos y acordes",
    categoria: "Entrenamiento",
    descripcion: "Reconocimiento melódico y armónico cantando cada respuesta antes de elegir.",
    defaultActive: true,
    levels: [
      { level: 1, label: "Intervalos básicos (2M, 3m, 3M, 4J, 5J, 8J)", criterion: "9/10 aciertos seguidos", bpm: 60, practiceOverride: { tab: "oido", earCategory: "intervalos", earLevel: "basico" } },
      { level: 2, label: "Todos los intervalos incl. tritono y 7as", criterion: "8/10 aciertos", bpm: 60, practiceOverride: { tab: "oido", earCategory: "intervalos", earLevel: "completo" } },
      { level: 3, label: "Tríadas (Mayor, Menor, Dism, Aum)", criterion: "9/10 aciertos", bpm: 60, practiceOverride: { tab: "oido", earCategory: "acordes", earLevel: "basico" } },
      { level: 4, label: "Acordes con 7ª (Maj7, m7, 7, m7♭5)", criterion: "8/10 aciertos", bpm: 60, practiceOverride: { tab: "oido", earCategory: "acordes", earLevel: "completo" } }
    ],
    conceptIds: ["analisisfuncional"],
    sectionId: "oid",
    practiceBase: { tab: "oido", earCategory: "intervalos", earLevel: "basico" }
  },
  {
    id: "oido_cadencias",
    track: "oido",
    titulo: "Oído: cadencias y funciones",
    categoria: "Entrenamiento",
    descripcion: "Distinguir II–V–I mayor, iiø–V7–i menor, intercambio modal y cadencias rotas.",
    defaultActive: true,
    levels: [
      { level: 1, label: "Cadencias básicas (I–IV–V–I, II–V–I)", criterion: "9/10 aciertos", bpm: 60, practiceOverride: { tab: "oido", earCategory: "cadencias", earLevel: "basico" } },
      { level: 2, label: "Menor iiø–V7–i y IV–iv–I", criterion: "Identificar préstamo modal", bpm: 60, practiceOverride: { tab: "oido", earCategory: "cadencias", earLevel: "completo" } },
      { level: 3, label: "Cantar el bajo fundamental de memoria", criterion: "Sin apoyo del piano", bpm: 60, practiceOverride: { tab: "oido", earCategory: "cadencias", earLevel: "completo" } }
    ],
    conceptIds: ["cadencias", "movfundamentales"],
    sectionId: "cad",
    practiceBase: { tab: "oido", earCategory: "cadencias", earLevel: "basico" }
  },
  {
    id: "guitarra_4recorridos",
    track: "escalas",
    titulo: "Guitarra: 4 recorridos físicos y Sistema V",
    categoria: "Guitarra",
    descripcion: "Diferenciá CAGED/3NPS vertical, horizontal (1-2 cuerdas), grupos de cuerdas y desplazamiento diagonal.",
    defaultActive: false,
    levels: [
      { level: 1, label: "Vertical CAGED / Posición 1 cerrada", criterion: "Sin desplazamiento lateral", bpm: 76, practiceOverride: { tab: "diapason", viewMode: "diapason", fretInstrument: "guitar_6", fretSystem: "pos_1", focusInstrument: "guitar", explorerMode: "escala", presetId: "dorian" } },
      { level: 2, label: "Horizontal en 1 y 2 cuerdas (trastes 0–15)", criterion: "Visualizar intervalos lineales", bpm: 84, practiceOverride: { tab: "diapason", viewMode: "diapason", fretInstrument: "guitar_6", fretSystem: "horiz_2", focusInstrument: "guitar", explorerMode: "escala", presetId: "dorian" } },
      { level: 3, label: "Por sets de cuerdas (1-2-3 y 2-3-4)", criterion: "Controlar cambio de púa", bpm: 92, practiceOverride: { tab: "diapason", viewMode: "diapason", fretInstrument: "guitar_6", fretSystem: "set_123", focusInstrument: "guitar", explorerMode: "escala", presetId: "dorian" } },
      { level: 4, label: "Diagonal ascendente + Sistema V (Ted Greene)", criterion: "Conectar grave a agudo fluido", bpm: 104, practiceOverride: { tab: "diapason", viewMode: "diapason", fretInstrument: "guitar_6", fretSystem: "diag_tl_br", focusInstrument: "guitar", explorerMode: "acorde", presetId: "maj7", guitarVoicingFamily: "system_v", guitarStringSet: "1-2-3-4" } }
    ],
    conceptIds: ["gtstriada", "drop2"],
    sectionId: "gtdrp",
    practiceBase: { tab: "diapason", viewMode: "diapason", fretInstrument: "guitar_6", fretSystem: "pos_1", focusInstrument: "guitar", explorerMode: "escala", presetId: "dorian" }
  },
  {
    id: "bajo_armonia_grave",
    track: "acordes",
    titulo: "Bajo: décimas abiertas, shell agudo y Simandl",
    categoria: "Bajo",
    descripcion: "Adaptá la armonía al registro grave sin empastar: 10ªs, shells en registro medio-agudo y técnica 1-2-4 vs 1-2-3-4.",
    defaultActive: false,
    levels: [
      { level: 1, label: "Posición grave con digitación Simandl (1-2-4)", criterion: "Cero tensión en mano izquierda", bpm: 72, practiceOverride: { tab: "diapason", viewMode: "diapason", fretInstrument: "bass_4", fretSystem: "bass_low_pos", bassStyle: "upright_simandl", focusInstrument: "bass", explorerMode: "escala", presetId: "mixolydian" } },
      { level: 2, label: "Décimas abiertas (1 + 10ª mayor/menor)", criterion: "Afinación limpia en ambas cuerdas", bpm: 80, practiceOverride: { tab: "diapason", viewMode: "diapason", fretInstrument: "bass_4", bassHarmonyPreset: "tenths", bassStyle: "electric_1fpf", focusInstrument: "bass", explorerMode: "acorde", presetId: "maj7" } },
      { level: 3, label: "Shell 3ª–7ª en registro medio-agudo", criterion: "Resolución suave V7 → I", bpm: 92, practiceOverride: { tab: "diapason", viewMode: "diapason", fretInstrument: "bass_4", bassHarmonyPreset: "shell_high", bassStyle: "electric_1fpf", focusInstrument: "bass", explorerMode: "acorde", presetId: "dom7" } },
      { level: 4, label: "Conexión de octavas + notas guía", criterion: "Desplazamiento fluido grave→agudo", bpm: 108, practiceOverride: { tab: "diapason", viewMode: "diapason", fretInstrument: "bass_4", fretSystem: "bass_octaves", bassHarmonyPreset: "guide_tones", focusInstrument: "bass", explorerMode: "escala", presetId: "dorian" } }
    ],
    conceptIds: ["bajoelectrico", "bajoacerc"],
    sectionId: "bln",
    practiceBase: { tab: "diapason", viewMode: "diapason", fretInstrument: "bass_4", fretSystem: "bass_low_pos", bassStyle: "upright_simandl", bassHarmonyPreset: "tenths", focusInstrument: "bass", explorerMode: "acorde", presetId: "maj7" }
  },
  {
    id: "melodico_arpegios_guia",
    track: "voces",
    titulo: "Melódicos: arpegios desplegados y guía 3ª → 7ª",
    categoria: "Vientos / Cuerdas",
    descripcion: "Armonía lineal en instrumentos monofónicos: permutaciones de acorde y enlaces horizontales 3ª → 7ª en Do, Si♭, Mi♭ y Fa.",
    defaultActive: false,
    levels: [
      { level: 1, label: "Arpegio 3-5-7-9 desplegado en Si♭/Do", criterion: "Respiración e igualación tímbrica", bpm: 80, practiceOverride: { tab: "celulas", cellId: "b1_3579", melodicApproach: "arpeggios", melodicTransposition: "Bb", focusInstrument: "melodic" } },
      { level: 2, label: "Conducción horizontal de notas guía (3ª → 7ª)", criterion: "Oír el cambio sin acompañamiento", bpm: 92, practiceOverride: { tab: "celulas", cellId: "b1_1235", melodicApproach: "guide_tones", melodicTransposition: "Bb", focusInstrument: "melodic" } },
      { level: 3, label: "Permutaciones espejo sobre II–V–I en Mi♭", criterion: "Sin pausas en los cambios", bpm: 104, practiceOverride: { tab: "celulas", cellId: "b1_2351", melodicApproach: "permutations", melodicTransposition: "Eb", focusInstrument: "melodic" } }
    ],
    conceptIds: ["guidetone", "arpegioacorde"],
    sectionId: "bgsin",
    practiceBase: { tab: "celulas", cellId: "b1_3579", melodicApproach: "arpeggios", melodicTransposition: "Bb", focusInstrument: "melodic" }
  },
  {
    id: "melodico_lefkowitz_valvulas",
    track: "escalas",
    titulo: "Melódicos: Lefkowitz-Brown y transposición real",
    categoria: "Vientos / Cuerdas",
    descripcion: "Escalas-acorde aplicadas a trompeta, saxo, flauta y cuerdas con lectura en Do, Si♭, Mi♭ y Fa.",
    defaultActive: false,
    levels: [
      { level: 1, label: "Célula 1-2-3-5 transpuesta en Si♭ (trompeta/tenor)", criterion: "Afinación centrada en todo el registro", bpm: 84, practiceOverride: { tab: "celulas", cellId: "b1_1235", melodicApproach: "lefkowitz", melodicTransposition: "Bb", focusInstrument: "melodic" } },
      { level: 2, label: "Escala-acorde lidia y dórica en Mi♭ (saxo alto)", criterion: "Articulación legato/staccato", bpm: 96, practiceOverride: { tab: "celulas", cellId: "diat_3rds_dorian", melodicApproach: "lefkowitz", melodicTransposition: "Eb", focusInstrument: "melodic" } },
      { level: 3, label: "Barry Harris + enfoque en Fa (corno)", criterion: "Control de tesitura y aire", bpm: 108, practiceOverride: { tab: "celulas", cellId: "bh_6dim_cell", melodicApproach: "barry_harris", melodicTransposition: "F", focusInstrument: "melodic" } }
    ],
    conceptIds: ["disenointervalico", "doriocentrico"],
    sectionId: "bgsin",
    practiceBase: { tab: "celulas", cellId: "b1_1235", melodicApproach: "lefkowitz", melodicTransposition: "Bb", focusInstrument: "melodic" }
  },
  {
    id: "ritmo_percusion_corporal_fase_a",
    track: "lineas",
    titulo: "Percusión corporal, señas y pulso interno",
    categoria: "Ritmo & Cuerpo",
    descripcion: "Pulso, contratiempo, disociación corporal (Ritmática, BAPNE, Filz, López) y señas dinámicas (Vázquez).",
    defaultActive: false,
    levels: [
      { level: 1, label: "Pulso en pies + ataques en 2/4 (Ritmática)", criterion: "Sin perder el 1 al apagar el clic", bpm: 72, practiceOverride: { tab: "ritmo", timeSig: 4 } },
      { level: 2, label: "Contrapulso y desplazamiento en corcheas", criterion: "4 vueltas estables", bpm: 84, practiceOverride: { tab: "ritmo", timeSig: 4 } },
      { level: 3, label: "Independencia parado (BAPNE / Filz)", criterion: "Cambiar roles sin cortar el pulso", bpm: 92, practiceOverride: { tab: "ritmo", timeSig: 4 } }
    ],
    conceptIds: ["percusioncorporal", "disociacion"],
    sectionId: "percot",
    practiceBase: { tab: "ritmo", timeSig: 4 }
  },
  {
    id: "ritmo_claves_polirritmia_fase_a",
    track: "lineas",
    titulo: "Claves, timelines euclidianas y polirritmia",
    categoria: "Clave & Polirritmia",
    descripcion: "Son 3-2/2-3, Rumba, Afro/Bembé 6/8, timelines euclidianas (Toussaint) y relaciones 3:2 / 4:3 (Magadini, Hoenig).",
    defaultActive: false,
    levels: [
      { level: 1, label: "Clave de son 3-2 y 2-3 con pulso en pies", criterion: "Cantar la clave sin correr el tempo", bpm: 88, practiceOverride: { tab: "ritmo", timeSig: 4 } },
      { level: 2, label: "Afro 6/8 y Bembé con cáscara", criterion: "Balance parejo entre clave y pulso", bpm: 96, practiceOverride: { tab: "ritmo", timeSig: 3 } },
      { level: 3, label: "Polirritmia 3:2 y morphing hacia tresillo", criterion: "Fluidez en ambos sentidos", bpm: 76, practiceOverride: { tab: "ritmo", timeSig: 3 } }
    ],
    conceptIds: ["clave", "polirritmia"],
    sectionId: "clv",
    practiceBase: { tab: "ritmo", timeSig: 4 }
  },
  {
    id: "ritmo_folklore_bombometro_fase_a",
    track: "color",
    titulo: "Folklore 6/8–3/4, Tango 3-3-2 y Flamenco",
    categoria: "Ritmos Populares",
    descripcion: "Chacarera, Zamba, Vidala, Chaya, Chamamé, Candombe 3-3-2, Huayno (Bombómetro, Ferraudi), Tango moderno (Piazzolla) y Flamenco (Migues).",
    defaultActive: false,
    levels: [
      { level: 1, label: "Chacarera y Zamba: pulso 3/4 vs 6/8", criterion: "Separar aro/parche sin empastar", bpm: 105, practiceOverride: { tab: "ritmo", timeSig: 3 } },
      { level: 2, label: "Tango 3-3-2 y desplazamiento de acentos", criterion: "Mantener semicorcheas parejas", bpm: 96, practiceOverride: { tab: "ritmo", timeSig: 4 } },
      { level: 3, label: "Candombe, Chamamé y compás de 12 (Flamenco)", criterion: "Acentos característicos claros", bpm: 112, practiceOverride: { tab: "ritmo", timeSig: 3 } }
    ],
    conceptIds: ["folklore", "tango", "flamenco"],
    sectionId: "gen",
    practiceBase: { tab: "ritmo", timeSig: 3 }
  },
  {
    id: "ritmo_konnakkol_rcs_fase_a",
    track: "oido",
    titulo: "Konnakkol, ritmo negativo y modulación métrica",
    categoria: "Entrenamiento Rítmico",
    descripcion: "Gatis/talas (Nelson, Young, Rodríguez), transformaciones RCS (∅ neg, ×3/2, ×2/3) y elasticidad (KingMetronome).",
    defaultActive: false,
    levels: [
      { level: 1, label: "Gatis 3, 4, 5 y 7 sobre pulso constante", criterion: "Sílabas claras sin acelerar", bpm: 72, practiceOverride: { tab: "ritmo", timeSig: 4 } },
      { level: 2, label: "Ritmo negativo (positivo ↔ negativo)", criterion: "Entrar exacto en los huecos", bpm: 86, practiceOverride: { tab: "ritmo", timeSig: 4 } },
      { level: 3, label: "Transiciones 4→5, 4→6 y aumentación ×3/2", criterion: "Pulso común firme", bpm: 80, practiceOverride: { tab: "ritmo", timeSig: 4 } }
    ],
    conceptIds: ["konnakkol", "ritmonegativo", "modulacionmetrica"],
    sectionId: "motrit",
    practiceBase: { tab: "ritmo", timeSig: 4 }
  },
  ...EXTRA_HTML_ROUTINE_MATERIALS
];

export interface IntegralLayer {
  step: number;
  id: string;
  titulo: string;
  minutosFull: number;
  minutosShort: number;
  descripcion: string;
  conceptIds: string[];
  practiceBase: Omit<PracticeConfig, "rootPc" | "bpm" | "label">;
}

export const INTEGRAL_8_LAYERS: IntegralLayer[] = [
  {
    step: 1,
    id: "layer_1_sonido",
    titulo: "Sonido (bordón)",
    minutosFull: 7,
    minutosShort: 4,
    descripcion: "Activá el bordón en la 1ª tonalidad del día. Escuchá la fundamental, cantá 1–3–5–7 y tocá notas largas cuidando afinación y timbre.",
    conceptIds: ["seriearmonica", "matizsonoro"],
    practiceBase: { tab: "ritmo", timeSig: 4 }
  },
  {
    step: 2,
    id: "layer_2_escala",
    titulo: "La escala",
    minutosFull: 8,
    minutosShort: 4,
    descripcion: "Subí y bajá la escala elegida en 2 octavas (en piano y/o diapasón) observando su nota característica.",
    conceptIds: ["escalasmenores", "doriocentrico"],
    practiceBase: { tab: "piano", explorerMode: "escala", presetId: "dorian" }
  },
  {
    step: 3,
    id: "layer_3_reales",
    titulo: "Notas reales (3ª y 7ª)",
    minutosFull: 8,
    minutosShort: 4,
    descripcion: "Tocá solo los tonos del acorde (1–3–5–7) con distintas inversiones. Enlazá 3ª y 7ª entre acordes vecinos.",
    conceptIds: ["guidetone", "arpegioacorde"],
    practiceBase: { tab: "piano", explorerMode: "acorde", presetId: "maj7" }
  },
  {
    step: 4,
    id: "layer_4_patron",
    titulo: "Patrón y permutación",
    minutosFull: 10,
    minutosShort: 5,
    descripcion: "Elegí una célula de 4 notas (1-2-3-5 o 3-5-7-9) y repetila en las 3 tonalidades del día con el reproductor de pentagrama.",
    conceptIds: ["disenointervalico", "motivo"],
    practiceBase: { tab: "celulas", cellId: "b1_1235" }
  },
  {
    step: 5,
    id: "layer_5_cromatismo",
    titulo: "Cromatismo y acercamiento",
    minutosFull: 10,
    minutosShort: 5,
    descripcion: "Agregá aproximaciones cromáticas (arriba/abajo o doble encierro) resolviendo hacia notas reales en tiempos fuertes.",
    conceptIds: ["aproximaciones", "notameta"],
    practiceBase: { tab: "piano", explorerMode: "escala", presetId: "bebopdom" }
  },
  {
    step: 6,
    id: "layer_6_rearm",
    titulo: "Rearmonización y color",
    minutosFull: 8,
    minutosShort: 4,
    descripcion: "Probar un voicing A/B, un Drop 2, un cuartal o una estructura superior / hexatónica sobre la misma fundamental.",
    conceptIds: ["sustitucion", "estructurasuperior", "hexatonica"],
    practiceBase: { tab: "piano", explorerMode: "acorde", presetId: "7alt" }
  },
  {
    step: 7,
    id: "layer_7_progresion",
    titulo: "Aplicación sobre progresión",
    minutosFull: 12,
    minutosShort: 6,
    descripcion: "Improvisá y acompañá sobre II–V–I, Blues Jazz o I–VI–II–V en loop usando el material de las capas 1 a 6.",
    conceptIds: ["comping", "patronesjazz"],
    practiceBase: { tab: "progresiones", progressionId: "ii_v_i_maj" }
  },
  {
    step: 8,
    id: "layer_8_oido",
    titulo: "Oído y memoria",
    minutosFull: 7,
    minutosShort: 3,
    descripcion: "Cerrá la sesión con 5–10 preguntas de entrenamiento auditivo para fijar en el oído lo que acabás de tocar.",
    conceptIds: ["cadencias", "analisisfuncional"],
    practiceBase: { tab: "oido" }
  }
];

export interface QuickSessionBlock {
  id: string;
  minutos: number;
  titulo: string;
  accion: string;
  practiceBase: Omit<PracticeConfig, "rootPc" | "bpm" | "label">;
}

export const QUICK_SESSION_20: QuickSessionBlock[] = [
  {
    id: "quick_1",
    minutos: 5,
    titulo: "Sonido + escala del día",
    accion: "Bordón en la 1ª tonalidad del ciclo + escala lenta cantando grados.",
    practiceBase: { tab: "ritmo", timeSig: 4 }
  },
  {
    id: "quick_2",
    minutos: 5,
    titulo: "1 célula melódica en 3 tonos",
    accion: "Reproductor de pentagrama + piano encendido en las 3 tonalidades del día.",
    practiceBase: { tab: "celulas", cellId: "b1_1235" }
  },
  {
    id: "quick_3",
    minutos: 6,
    titulo: "II–V–I en loop",
    accion: "Voicing o improvisación relajada con metrónomo suave.",
    practiceBase: { tab: "progresiones", progressionId: "ii_v_i_maj" }
  },
  {
    id: "quick_4",
    minutos: 4,
    titulo: "Chequeo de oído",
    accion: "Al menos 5 aciertos seguidos antes de cerrar el día.",
    practiceBase: { tab: "oido" }
  }
];

export interface StudyMethodology {
  id: string;
  titulo: string;
  duracion: string;
  resumen: string;
  cuandoUsar: string;
  pasos: string[];
  activateTab: "plan" | "integral" | "rapida";
  shortMode?: boolean;
}

export const STUDY_METHODOLOGIES: StudyMethodology[] = [
  {
    id: "por_capas",
    titulo: "Por Capas / Inmersión (70 min)",
    duracion: "70 min",
    resumen: "Un solo material atravesado en 8 capas de lo general a lo específico (Sonido → Escala → Notas reales → Patrón → Cromatismo → Rearmonización → Progresión → Oído).",
    cuandoUsar: "Días con más tiempo (fin de semana o sesiones profundas) para transformar un concepto teórico en lenguaje propio.",
    pasos: [
      "Elegí 1 solo tema o célula.",
      "Atravesá las 8 capas sin cambiar de tonalidad hasta la capa 7.",
      "Usá la versión corta (35 min) si solo tenés media hora."
    ],
    activateTab: "integral",
    shortMode: false
  },
  {
    id: "mixta_intercalada",
    titulo: "Sesión Mixta / Intercalada (35–40 min)",
    duracion: "35–40 min",
    resumen: "Bloques cortos de 8–10 min alternando áreas distintas (Escalas + Acordes + Líneas + Oído) para fijar memoria a largo plazo.",
    cuandoUsar: "Entre semana cuando querés mantener varios frentes activos (Piano, Guitarra, Bergonzi y Oído) sin aburrirte.",
    pasos: [
      "Activá 4–6 materiales en el Plan por pestañas.",
      "Practicá el nivel actual de cada uno 8 min y marcá «Hecho hoy».",
      "Recién subís de nivel cuando cumplís el criterio de tempo."
    ],
    activateTab: "plan"
  },
  {
    id: "tres_tonos",
    titulo: "3 Tonalidades por Día (Ciclo de Cuartas)",
    duracion: "4 días = 12 tonos",
    resumen: "Profundidad limpia en 3 centros tonales por jornada (Do·Fa·Si♭ → Mi♭·La♭·Re♭ → Sol♭·Si·Mi → La·Re·Sol) hasta dominar los 12.",
    cuandoUsar: "Siempre. Evita estudiar «siempre en Do» y evita correr apurado por las 12 tonalidades sin asimilarlas.",
    pasos: [
      "Respetá las 3 tonalidades que marca tu día actual.",
      "Al terminar tu día, pulsá «Avanzar ciclo» para pasar al siguiente trío.",
      "En 4 jornadas completaste el círculo entero."
    ],
    activateTab: "integral",
    shortMode: true
  },
  {
    id: "rapida_repaso",
    titulo: "Sesión Rápida + Repaso Espaciado (20 min)",
    duracion: "20 min",
    resumen: "Mantenimiento diario de alta precisión para no cortar la racha y consolidar materiales anteriores con repetición espaciada.",
    cuandoUsar: "Días ocupados o con poca energía: 20 minutos constantes ganan a 2 horas una vez por semana.",
    pasos: [
      "Hacé los 4 bloques de la Sesión Rápida.",
      "Respondé «Me acordaba ✓» o «No me acordaba» en el Repaso Espaciado.",
      "Cerrá con 5 preguntas de oído."
    ],
    activateTab: "rapida"
  }
];
