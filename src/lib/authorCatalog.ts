// src/lib/authorCatalog.ts
// Normalización de autores de sources.json / cardMeta / content.json,
// fichas completas de Maestro ("Por dónde empezar", "Conceptos Firma", progreso)
// y motor de afinidad / análisis cruzado entre libros.

import type { InstrumentFocus } from "../context/InstrumentContext";
import { ESTILO_LABELS } from "../data/navMap";
import {
  ALL_SECTIONS,
  GLOSSARY_RICH_MAP,
  SECTION_BY_ID,
  inferPracticePreset,
  type FullSection,
  type PracticeConfig
} from "./data";
import { BOOK_BY_ID, BOOK_CATALOG, type BookChapter, type BookWork } from "./bookCatalog";
import { classifySectionInstruments } from "./instrumentClassification";

export interface AuthorSignatureConcept {
  conceptId: string;
  label: string;
  rationale: string;
  bookId?: string;
  secId?: string;
  practiceConfig: PracticeConfig;
}

export interface AuthorStudyStep {
  id: string;
  kind: "book" | "section";
  title: string;
  subtitle: string;
  level: number;
  bookId?: string;
  secId?: string;
  pdfPage?: string;
}

export interface AuthorProfile {
  id: string;
  name: string;
  aliases: string[];
  primaryInstrumentFocus: InstrumentFocus;
  primaryInstrumentLabel: string;
  instrumentFocuses: InstrumentFocus[];
  styles: string[];
  philosophy: string;
  problemSolved: string;
  signatureConcepts: AuthorSignatureConcept[];
  bookIds: string[];
  sectionIds: string[];
  studyPath: {
    iniciacion: AuthorStudyStep[];
    desarrollo: AuthorStudyStep[];
    dominio: AuthorStudyStep[];
  };
}

export interface ComplementaryBookMatch {
  book: BookWork;
  affinityScore: number;
  relationshipLabel: string;
  rationale: string;
  sharedConcepts: string[];
  suggestedChapter: BookChapter | null;
}

function norm(s: string): string {
  return s
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "");
}

function slug(s: string): string {
  return norm(s)
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 64);
}

interface CanonicalAuthorRule {
  id: string;
  name: string;
  pattern: RegExp;
  primaryFocus: InstrumentFocus;
  primaryLabel: string;
  styles: string[];
  philosophy: string;
  problemSolved: string;
  signatures: Array<{
    conceptId: string;
    label: string;
    rationale: string;
    presetOverride?: Partial<PracticeConfig>;
  }>;
}

const CANONICAL_AUTHOR_RULES: CanonicalAuthorRule[] = [
  {
    id: "jerry_bergonzi",
    name: "Jerry Bergonzi",
    pattern: /\bbergonzi\b/i,
    primaryFocus: "melodic",
    primaryLabel: "Melódicos (Saxo / Vientos)",
    styles: ["Jazz Moderno", "Bebop", "Post-Bop"],
    philosophy:
      "La improvisación nace de combinaciones claras de altura (permutaciones, hexatónicas, pares de tríadas) unidas a un control consciente del ritmo melódico sobre el compás.",
    problemSolved:
      "Elimina los clichés sueltos dando un sistema combinatorio de 7 volúmenes para crear líneas melódicas modernas en las 12 tonalidades.",
    signatures: [
      {
        conceptId: "celulamotivica",
        label: "Celdas melódicas 1-2-3-5",
        rationale: "Permutaciones de 4 notas (24 combinaciones) conectadas por grado conjunto.",
        presetOverride: { tab: "celulas", cellId: "b1_1235", melodicApproach: "bergonzi" }
      },
      {
        conceptId: "hexatonica",
        label: "Hexatónicas y Pares de Tríadas",
        rationale: "Dos tríadas adyacentes generan colores armónicos modernos y líneas interválicas.",
        presetOverride: { tab: "celulas", cellId: "b7_triads", melodicApproach: "bergonzi" }
      },
      {
        conceptId: "ritmomelodico",
        label: "Ritmo Melódico (Vol. 4)",
        rationale: "Desplazamientos, corridas y acentos polirrítmicos de grupos de notas en el compás.",
        presetOverride: { tab: "celulas", cellId: "b1_1357", melodicApproach: "bergonzi" }
      }
    ]
  },
  {
    id: "mark_levine",
    name: "Mark Levine",
    pattern: /\blevine\b/i,
    primaryFocus: "piano",
    primaryLabel: "Piano",
    styles: ["Jazz Moderno", "Armonía Aplicada"],
    philosophy:
      "Los acordes y las escalas son dos caras de una misma moneda; la conducción mínima de 3ª y 7ª y los modos de la menor melódica sostienen el lenguaje pianístico moderno.",
    problemSolved:
      "Sistematiza los voicings A/B sin fundamental, cuartales So What, slash chords y escalas alteradas en el teclado.",
    signatures: [
      {
        conceptId: "tensiones",
        label: "Voicings A/B sin fundamental",
        rationale: "Posiciones en mano izquierda con 3ª, 5ª, 7ª y 9ª en el rango óptimo C3–G4.",
        presetOverride: { tab: "piano", explorerMode: "acorde", presetId: "maj9", pianoVoicingMode: "rootless_a" }
      },
      {
        conceptId: "cuartal",
        label: "Voicings Cuartales (So What)",
        rationale: "Cuartas apiladas más una tercera mayor superior sobre modos dóricos y menores.",
        presetOverride: { tab: "piano", explorerMode: "acorde", presetId: "m11", pianoVoicingMode: "lh_rh_split" }
      },
      {
        conceptId: "acordesbarra",
        label: "Slash Chords y Tríadas sobre Bajo",
        rationale: "Policordios claros combinando tríadas mayores/menores sobre bajos independientes.",
        presetOverride: { tab: "piano", explorerMode: "acorde", presetId: "dom7sus", pianoVoicingMode: "moody" }
      }
    ]
  },
  {
    id: "ted_greene",
    name: "Ted Greene",
    pattern: /\bt\.?\s*greene\b|\bted greene\b|\bgreene\s*\/\s*hill\b/i,
    primaryFocus: "guitar",
    primaryLabel: "Guitarra",
    styles: ["Jazz Guitar", "Chord Melody", "Armonía en Diapasón"],
    philosophy:
      "La guitarra permite verdadero contrapunto y movimiento de voces internas si se organizan las formas por juegos de cuerdas y familias Drop sin saltar por el mástil.",
    problemSolved:
      "Resuelve la armonización fluida en 6 cuerdas (Sistema V, Drop 2, Drop 3 y 2+4) manteniendo notas guía cantables.",
    signatures: [
      {
        conceptId: "drop2",
        label: "Sistema V y Voicings Drop 2 / Drop 3",
        rationale: "Inversiones reales por grupos de cuerdas (1-2-3-4, 2-3-4-5 y saltos de cuerda).",
        presetOverride: { tab: "diapason", viewMode: "diapason", explorerMode: "acorde", fretInstrument: "guitar_6", guitarVoicingFamily: "drop2", guitarStringSet: "1-2-3-4" }
      },
      {
        conceptId: "gtstriada",
        label: "Tríadas en Sets de Cuerdas",
        rationale: "Superposición de tríadas cerradas y abiertas para chord melody y voces internas.",
        presetOverride: { tab: "diapason", viewMode: "diapason", explorerMode: "acorde", fretInstrument: "guitar_6", guitarVoicingFamily: "triads", guitarStringSet: "1-2-3" }
      },
      {
        conceptId: "vocesinternas",
        label: "Conducción de Voces Internas",
        rationale: "Mover una sola voz a la vez sobre II–V–I manteniendo notas comunes en el diapasón.",
        presetOverride: { tab: "diapason", viewMode: "diapason", explorerMode: "acorde", fretInstrument: "guitar_6", guitarVoicingFamily: "drop3" }
      }
    ]
  },
  {
    id: "ian_guest",
    name: "Ian Guest",
    pattern: /\bguest\b/i,
    primaryFocus: "theory",
    primaryLabel: "Teoría y Arreglo",
    styles: ["Música Brasileña / MPB", "Jazz", "Arreglo"],
    philosophy:
      "La armonía popular se entiende escuchando funciones (Tónica, Subdominante, Dominante) y trazando con flechas el impulso de resolución de cada acorde dentro del arreglo.",
    problemSolved:
      "Conecta el análisis funcional práctico (corchetes, flechas, tono menor en 14 acordes, disminuidos) con la escritura real para conjunto.",
    signatures: [
      {
        conceptId: "analisisfuncional",
        label: "Análisis Funcional (T / SD / D)",
        rationale: "Clasificación inmediata de áreas armónicas, relativos y sustituciones.",
        presetOverride: { tab: "progresiones", progressionId: "ii_v_i_maj" }
      },
      {
        conceptId: "tonomenor",
        label: "El Tono Menor y sus 14 Acordes",
        rationale: "Integración de las escalas menor natural, armónica y melódica en una sola paleta.",
        presetOverride: { tab: "progresiones", progressionId: "ii_v_i_min" }
      },
      {
        conceptId: "escrituravoces",
        label: "Cortina Armónica y Plan de Arreglo",
        rationale: "Orquestación progresiva por chorus, contraste textural y equilibrio de voces.",
        presetOverride: { tab: "piano", explorerMode: "acorde", presetId: "maj7", pianoVoicingMode: "lh_rh_split" }
      }
    ]
  },
  {
    id: "barry_harris",
    name: "Barry Harris",
    pattern: /\bharris\b|transcripci[oó]n de r\.?\s*clavell/i,
    primaryFocus: "piano",
    primaryLabel: "Piano (y método universal)",
    styles: ["Bebop", "Jazz Tradicional / Hard Bop"],
    philosophy:
      "Todo el movimiento armónico y lineal del bebop nace de alternar acordes de 6ª con el acorde disminuido de paso y respetar la regla del semitono en líneas descendentes.",
    problemSolved:
      "Unifica escalas, acordes en bloque y líneas bebop bajo una mecánica simétrica de 8 notas sin memorizar docenas de modos aislados.",
    signatures: [
      {
        conceptId: "barryharris",
        label: "Escalas de 6ª Disminuida (Mayor y Menor)",
        rationale: "Ocho notas donde grados impares forman Imaj6 y pares forman vii°7 simétrico.",
        presetOverride: { tab: "piano", explorerMode: "escala", presetId: "barry_major6_dim", pianoVoicingMode: "drop2" }
      },
      {
        conceptId: "blockchord",
        label: "Block Chords y Movimiento en Bloque",
        rationale: "Armonización automática de cualquier melodía diatónica o cromática en 4 voces.",
        presetOverride: { tab: "piano", explorerMode: "acorde", presetId: "maj6", pianoVoicingMode: "drop2" }
      },
      {
        conceptId: "bebop",
        label: "Reglas del Semitono en Bajadas Bebop",
        rationale: "Inserción precisa de notas de paso cromáticas para caer con notas del acorde en tiempo fuerte.",
        presetOverride: { tab: "celulas", melodicApproach: "barry_harris", cellId: "bh_6dim" }
      }
    ]
  },
  {
    id: "george_russell",
    name: "George Russell",
    pattern: /\brussell\b/i,
    primaryFocus: "theory",
    primaryLabel: "Teoría General",
    styles: ["Jazz Modal", "Armonía Cromática"],
    philosophy:
      "La verdadera tónica acústica de la serie armónica es la Lidia (apilamiento de quintas justas), no la Jónica: desde ella se ordena la gravedad tonal de las escalas del afuera al adentro.",
    problemSolved:
      "Da un mapa objetivo de tensión-consonancia (vertical vs horizontal) para elegir escalas-acorde e improvisar dentro o fuera de la tonalidad.",
    signatures: [
      {
        conceptId: "lidiocromatico",
        label: "Concepto Lidio-Cromático de Gravedad Tonal",
        rationale: "Ordenamiento de escalas por cercanía acústica de quintas desde el centro lidio.",
        presetOverride: { tab: "piano", explorerMode: "escala", presetId: "lydian" }
      },
      {
        conceptId: "modoscromaticos",
        label: "Gradiente Ingrediente / Saliente",
        rationale: "Control gradual desde consonancia lidia hasta sonoridades aumentadas y cromáticas.",
        presetOverride: { tab: "piano", explorerMode: "escala", presetId: "lydian_aug" }
      }
    ]
  },
  {
    id: "john_mehegan",
    name: "John Mehegan",
    pattern: /\bmehegan\b/i,
    primaryFocus: "piano",
    primaryLabel: "Piano",
    styles: ["Jazz Clásico / Swing / Bebop"],
    philosophy:
      "La armonía pianística se aprende pensando por números romanos funcionales y resoluciones en 5 familias de acordes, trasladables al instante a las 12 tonalidades.",
    problemSolved:
      "Establece los fundamentos históricos del sistema de 5 cualidades (M, 7, m, ø, °) y voicings A/B con notas guía.",
    signatures: [
      {
        conceptId: "sesentaacordes",
        label: "60 Acordes Fundamentales (5 Cualidades × 12)",
        rationale: "Dominio sistemático de los cinco tipos esenciales de tétradas en todo el teclado.",
        presetOverride: { tab: "piano", explorerMode: "acorde", presetId: "maj7", pianoVoicingMode: "shell" }
      },
      {
        conceptId: "guidetone",
        label: "Enlace de Notas Guía 3ª ↔ 7ª",
        rationale: "Conducción mínima en mano izquierda sobre progresiones II–V–I y standards.",
        presetOverride: { tab: "progresiones", progressionId: "ii_v_i_maj", pianoVoicingMode: "shell" }
      }
    ]
  },
  {
    id: "bill_dobbins",
    name: "Bill Dobbins",
    pattern: /\bdobbins\b/i,
    primaryFocus: "piano",
    primaryLabel: "Piano y Arreglo",
    styles: ["Jazz Piano", "Big Band", "Arreglo Lineal"],
    philosophy:
      "Un arreglo musical respira cuando cada línea posee independencia contrapuntística, articulación idiomática y equilibrio entre sección rítmica y vientos.",
    problemSolved:
      "Enseña la escritura práctica de piano, bajo y batería junto a técnicas de armonización melódica a 2, 3, 4 y 5 voces.",
    signatures: [
      {
        conceptId: "armonizacionmelodia",
        label: "Armonización Lineal (Paralelismo y Tonicización)",
        rationale: "Tres técnicas complementarias para vestir cualquier melodía según su ritmo armónico.",
        presetOverride: { tab: "piano", explorerMode: "acorde", presetId: "maj9", pianoVoicingMode: "drop2" }
      },
      {
        conceptId: "soli",
        label: "Escritura a 4–5 Voces y Solis",
        rationale: "Reparto en bloque cerrado, Drop 2, Drop 3 y spread para secciones de vientos.",
        presetOverride: { tab: "piano", explorerMode: "acorde", presetId: "dom9", pianoVoicingMode: "drop3" }
      }
    ]
  },
  {
    id: "david_baker",
    name: "David Baker",
    pattern: /\bbaker\b/i,
    primaryFocus: "melodic",
    primaryLabel: "Melódicos (Trombón / Improvisación)",
    styles: ["Bebop", "Jazz Tradicional y Moderno"],
    philosophy:
      "El lenguaje bebop se domina internalizando las escalas dominantes/mayores/menores de 8 notas y proyectando recursos dramáticos sobre la forma.",
    problemSolved:
      "Codifica el vocabulario bebop en patrones digitales y ciclos II–V listos para ejecutarse a tiempos rápidos.",
    signatures: [
      {
        conceptId: "bebop",
        label: "Escala Bebop Dominante y Mayor",
        rationale: "Añade un paso cromático entre b7 y 1 (o 5 y 6) para alinear notas estructurales a tierra.",
        presetOverride: { tab: "celulas", melodicApproach: "bergonzi", cellId: "b1_1235" }
      },
      {
        conceptId: "recursosdramaticos",
        label: "Recursos Dramáticos y Curva de Solo",
        rationale: "Construcción de clímax mediante secuencias, pedales, repetición motívica y cambio de registro.",
        presetOverride: { tab: "celulas", melodicApproach: "arpeggios", cellId: "b1_3579" }
      }
    ]
  },
  {
    id: "bert_ligon",
    name: "Bert Ligon",
    pattern: /\bligon\b/i,
    primaryFocus: "theory",
    primaryLabel: "Teoría General",
    styles: ["Jazz", "Armonía Lineal", "Improvisación"],
    philosophy:
      "Todas las grandes líneas del jazz clásico y moderno se apoyan en tres contornos melódicos ('outlines') que conectan 3ª y 7ª por encima del cambio armónico.",
    problemSolved:
      "Muestra exactamente qué notas resuelven un II–V–I sin perder fluidez rítmica al cruzar compases.",
    signatures: [
      {
        conceptId: "outlinemelodico",
        label: "Los 3 Outlines Melódicos",
        rationale: "Estructuras 1-2-3, 1-3-5 y arpegio descendente para coser II–V–I.",
        presetOverride: { tab: "celulas", melodicApproach: "guide_tones", cellId: "b1_1235" }
      },
      {
        conceptId: "aproximaciones",
        label: "Notas de Aproximación y Encierros",
        rationale: "Ornamentación diatónica y cromática de las notas guía en tiempos débiles.",
        presetOverride: { tab: "celulas", melodicApproach: "guide_tones", cellId: "b1_3579" }
      }
    ]
  },
  {
    id: "ed_friedland",
    name: "Ed Friedland",
    pattern: /\bfriedland\b/i,
    primaryFocus: "bass",
    primaryLabel: "Bajo (4/5 cuerdas)",
    styles: ["Jazz Walking Bass", "Música Popular"],
    philosophy:
      "Una buena línea de walking bass combina claridad funcional (fundamental en 1), impulso rítmico continuo en negras y conducción cromática al tiempo 1 del próximo acorde.",
    problemSolved:
      "Enseña paso a paso a construir líneas de bajo en tiempo real sin repetir patrones mecánicos.",
    signatures: [
      {
        conceptId: "bajoacerc",
        label: "Walking Bass y Aproximaciones",
        rationale: "Uso sistemático de 1–3–5 + nota de aproximación diatónica, cromática o dominante en tiempo 4.",
        presetOverride: { tab: "diapason", viewMode: "diapason", explorerMode: "escala", fretInstrument: "bass_4", bassStyle: "electric_1fpf", bassHarmonyPreset: "walking" }
      }
    ]
  },
  {
    id: "carlos_del_puerto",
    name: "Carlos Del Puerto",
    pattern: /\bdel puerto\b/i,
    primaryFocus: "bass",
    primaryLabel: "Bajo",
    styles: ["Afrocubano / Salsa / Timba", "Jazz Latino"],
    philosophy:
      "El tumbao del bajo articula la clave armónica y rítmica anticipando el pulso 1 en el 'y' del tiempo 4.",
    problemSolved:
      "Explica la relación real entre clave, bombo, congas y línea de bajo sincopada en música latina.",
    signatures: [
      {
        conceptId: "clave",
        label: "Tumbao y Anticipación sobre Clave",
        rationale: "Anticipo al tiempo 4+ sosteniendo la base armónica sin chocar con la percusión.",
        presetOverride: { tab: "diapason", viewMode: "diapason", explorerMode: "acorde", fretInstrument: "bass_4", bassHarmonyPreset: "guide_tones" }
      }
    ]
  },
  {
    id: "gary_willis",
    name: "Gary Willis",
    pattern: /\bwillis\b/i,
    primaryFocus: "bass",
    primaryLabel: "Bajo (4/5 cuerdas)",
    styles: ["Jazz Fusión", "Técnica de Bajo Eléctrico"],
    philosophy:
      "La articulación limpia y el conocimiento armónico en todo el diapasón convierten al bajo en un instrumento melódico y armónico completo.",
    problemSolved:
      "Integra digitación sin tensión, notas guía y armonía abierta (décimas/shells) en el bajo eléctrico.",
    signatures: [
      {
        conceptId: "decimasswing",
        label: "Décimas y Shells en Bajo Eléctrico",
        rationale: "Intervalos abiertos en registro medio-agudo para evitar saturación grave.",
        presetOverride: { tab: "diapason", viewMode: "diapason", explorerMode: "acorde", fretInstrument: "bass_4", bassHarmonyPreset: "tenths" }
      }
    ]
  },
  {
    id: "chad_lefkowitz_brown",
    name: "Chad Lefkowitz-Brown",
    pattern: /\blefkowitz\b/i,
    primaryFocus: "melodic",
    primaryLabel: "Melódicos (Saxofón Tenor)",
    styles: ["Jazz Moderno", "Post-Bop"],
    philosophy:
      "Las líneas modernas combinan vocabulario bebop clásico con pares de tríadas, aproximaciones dobles y control de tesitura.",
    problemSolved:
      "Ofrece 5 familias progresivas de vocabulario II–V–I (diatónico, aproximación, bebop, sustituciones y moderno).",
    signatures: [
      {
        conceptId: "patronesjazz",
        label: "5 Familias de Lenguaje II–V–I",
        rationale: "Progresión directa desde líneas diatónicas hasta sustituciones modernas en el saxo.",
        presetOverride: { tab: "celulas", melodicApproach: "lefkowitz", melodicTransposition: "Bb" }
      }
    ]
  },
  {
    id: "william_leavitt",
    name: "William Leavitt",
    pattern: /\bleavitt\b/i,
    primaryFocus: "guitar",
    primaryLabel: "Guitarra",
    styles: ["Guitarra Moderna / Berklee"],
    philosophy:
      "La lectura a primera vista y el dominio ordenado de las posiciones fijas del mástil liberan al guitarrista para leer e improvisar en cualquier tonalidad.",
    problemSolved:
      "Ordena el diapasón en posiciones fijas con digitación estricta (1 dedo por traste + estiramientos).",
    signatures: [
      {
        conceptId: "diapasoninteractivo",
        label: "Posiciones Fijas del Mástil",
        rationale: "Lectura posicional y escalas mayores/menores con digitación ergonómica.",
        presetOverride: { tab: "diapason", viewMode: "diapason", explorerMode: "escala", fretInstrument: "guitar_6", fretSystem: "pos_1" }
      }
    ]
  },
  {
    id: "julian_graciano",
    name: "Julián Graciano",
    pattern: /\bgraciano\b/i,
    primaryFocus: "guitar",
    primaryLabel: "Guitarra (Tango)",
    styles: ["Tango"],
    philosophy:
      "La guitarra de tango sintetiza toda la orquesta típica combinando marcato, bordoneos en cuerdas graves, síncopas y armonía romántico-moderna.",
    problemSolved:
      "Codifica los toques idiomáticos de acompañamiento, arreglos solistas y bordoneos del tango.",
    signatures: [
      {
        conceptId: "guitarratango",
        label: "Bordoneos, Marcato y 3-3-2",
        rationale: "Conducción de bajos graves y acentuación característica de tango en guitarra.",
        presetOverride: { tab: "progresiones", progressionId: "tango_minor", focusInstrument: "guitar" }
      }
    ]
  },
  {
    id: "randy_felts",
    name: "Randy Felts",
    pattern: /\bfelts\b/i,
    primaryFocus: "theory",
    primaryLabel: "Teoría y Rearmonización",
    styles: ["Jazz", "Arreglo", "Rearmonización"],
    philosophy:
      "Rearmonizar es multiplicar el color de una melodía manteniendo su coherencia funcional mediante sustituciones, intercambio modal y pedales.",
    problemSolved:
      "Cataloga técnicas claras de rearmonización aplicables acorde por acorde sobre cualquier standard.",
    signatures: [
      {
        conceptId: "sustitucion",
        label: "Sustituciones Funcionales y Tritono",
        rationale: "Reemplazo sistemático de dominantes y cadencias conservando notas guía.",
        presetOverride: { tab: "progresiones", progressionId: "ii_v_i_maj" }
      }
    ]
  },
  {
    id: "dariusz_terefenko",
    name: "Dariusz Terefenko",
    pattern: /\bterefenko\b/i,
    primaryFocus: "piano",
    primaryLabel: "Piano y Teoría Jazz",
    styles: ["Jazz", "Pedagogía Académica"],
    philosophy:
      "El estudio simultáneo de teclado, conducción de voces, modelo de frase y transformación armónica acelera la comprensión musical profunda.",
    problemSolved:
      "Integra modelos de frase, voicings de 4 notas y lectura analítica de standards.",
    signatures: [
      {
        conceptId: "modelosfrase",
        label: "Modelos de Frase y Voicings 4 Notas",
        rationale: "Unión de estructura armónica a 4 voces con desarrollo motívico de la frase.",
        presetOverride: { tab: "piano", explorerMode: "acorde", presetId: "m9", pianoVoicingMode: "rootless_a" }
      }
    ]
  },
  {
    id: "jerry_coker",
    name: "Jerry Coker",
    pattern: /\bcoker\b/i,
    primaryFocus: "theory",
    primaryLabel: "Teoría y Metodología de Estudio",
    styles: ["Jazz", "Pedagogía"],
    philosophy:
      "El progreso diario exige repartir la sesión entre oído, patrones digitales, vocabulario, transcripción y repertorio con metas medibles.",
    problemSolved:
      "Define las 18 actividades esenciales de estudio diario y patrones digitales para interiorizar cambios II–V.",
    signatures: [
      {
        conceptId: "rutinapractica",
        label: "Sistema de 18 Actividades y Patrones Digitales",
        rationale: "División equilibrada de rutina técnica, auditiva y creativa por sesión.",
        presetOverride: { tab: "celulas", cellId: "b1_1235" }
      }
    ]
  },
  {
    id: "walter_piston",
    name: "Walter Piston",
    pattern: /\bpiston\b/i,
    primaryFocus: "theory",
    primaryLabel: "Teoría General y Orquestación",
    styles: ["Académico", "Contrapunto", "Orquestación"],
    philosophy:
      "Las reglas de conducción de voces y orquestación surgen de observar la acústica real de la práctica común.",
    problemSolved:
      "Fundamenta armonía clásica, contrapunto, modulación y balance orquestal.",
    signatures: [
      {
        conceptId: "orquestacion",
        label: "Balance Orquestal y Conducción",
        rationale: "Equilibrio entre familias de cuerdas, maderas y metales por registro.",
        presetOverride: { tab: "oido", earCategory: "cadencias" }
      }
    ]
  },
  {
    id: "samuel_adler",
    name: "Samuel Adler",
    pattern: /\badler\b/i,
    primaryFocus: "melodic",
    primaryLabel: "Vientos, Cuerdas y Orquestación",
    styles: ["Académico", "Orquestación"],
    philosophy:
      "Orquestar exige conocer los límites físicos, arcos, digitaciones y timbres de cada instrumento real antes de combinarlos.",
    problemSolved:
      "Detalla rangos, articulaciones y combinaciones tímbricas reales de orquesta completa.",
    signatures: [
      {
        conceptId: "balanceorquestal",
        label: "Tesitura y Timbre Real de Familias",
        rationale: "Registros efectivos, sordinas y doblajes de cuerdas, maderas y metales.",
        presetOverride: { tab: "celulas", melodicTransposition: "C" }
      }
    ]
  },
  {
    id: "rodolfo_alchourron",
    name: "Rodolfo Alchourrón",
    pattern: /\balchourr[oó]n\b/i,
    primaryFocus: "theory",
    primaryLabel: "Arreglo y Composición Popular",
    styles: ["Tango", "Jazz", "Música Popular Argentina"],
    philosophy:
      "La forma del arreglo popular equilibra unidad motívica, variación tímbrica y diálogo entre melodía principal y contracanto.",
    problemSolved:
      "Estructura la composición y arreglo profesional para ensembles populares argentinos y de jazz.",
    signatures: [
      {
        conceptId: "contracanto",
        label: "Contracanto y Forma del Arreglo",
        rationale: "Líneas secundarias que responden en los espacios de la melodía principal.",
        presetOverride: { tab: "progresiones", progressionId: "ii_v_i_maj" }
      }
    ]
  },
  {
    id: "jeff_brent",
    name: "Jeff Brent",
    pattern: /\bbrent\b/i,
    primaryFocus: "theory",
    primaryLabel: "Teoría Modal",
    styles: ["Jazz Modal", "Composición Modal"],
    philosophy:
      "Cada modo posee una nota característica y un grado de fuerza cadencial propio que define su atmósfera sin necesidad de V7 tonal.",
    problemSolved:
      "Mapea las notas características, cadencias modales y tetracordios en Modalogy.",
    signatures: [
      {
        conceptId: "cadenciamodal",
        label: "Cadencias Modales y Notas Características",
        rationale: "Uso de acordes cadenciales que refuerzan la tónica modal sin resolver como dominante tonal.",
        presetOverride: { tab: "progresiones", progressionId: "modal_dorian" }
      }
    ]
  },
  {
    id: "ron_miller",
    name: "Ron Miller",
    pattern: /\bmiller\b/i,
    primaryFocus: "theory",
    primaryLabel: "Composición y Armonía Modal",
    styles: ["Jazz Modal"],
    philosophy:
      "Las progresiones modales alternan plataformas fijas (plateaus) con contornos de escala y pentatónicas derivadas de colores modales.",
    problemSolved:
      "Distingue modalidades verticales, por plataforma y lineales para componer temas modales modernos.",
    signatures: [
      {
        conceptId: "modosmayor",
        label: "Colores Modales y Pentatónicas Derivadas",
        rationale: "Extracción de pentatónicas características desde modos mayores y menores melódicos.",
        presetOverride: { tab: "piano", explorerMode: "escala", presetId: "lydian" }
      }
    ]
  },
  {
    id: "claudio_gabis",
    name: "Claudio Gabis",
    pattern: /\bgabis\b/i,
    primaryFocus: "guitar",
    primaryLabel: "Guitarra / Armonía Funcional",
    styles: ["Blues", "Rock", "Armonía Popular"],
    philosophy:
      "La armonía funcional puede explicarse de forma clara y directa desde el instrumento popular y el análisis práctico de progresiones.",
    problemSolved:
      "Clarifica grados, funciones tonales y sustituciones en música popular y guitarra.",
    signatures: [
      {
        conceptId: "analisisfuncional",
        label: "Armonía Funcional Aplicada",
        rationale: "Conexión clara entre funciones diatónicas y cifrado popular.",
        presetOverride: { tab: "diapason", viewMode: "diapason", fretInstrument: "guitar_6" }
      }
    ]
  },
  {
    id: "greg_moody",
    name: "Greg Moody",
    pattern: /\bmoody\b/i,
    primaryFocus: "piano",
    primaryLabel: "Piano",
    styles: ["Jazz Piano", "Neo-Soul", "Re-armonización"],
    philosophy:
      "Armonizar directamente sobre el bajo con tríadas, sus4 y voicings abiertos permite crear paletas ricas de inmediato sin perder claridad.",
    problemSolved:
      "Organiza los voicings de mano derecha sobre grados del bajo (Paleta de Moody).",
    signatures: [
      {
        conceptId: "triadasbajo",
        label: "Paleta de Moody (Armonizar sobre el Bajo)",
        rationale: "Superposición de tríadas y cuartales en RH sobre fundamentales claras en LH.",
        presetOverride: { tab: "piano", explorerMode: "acorde", presetId: "maj9", pianoVoicingMode: "moody" }
      }
    ]
  },
  {
    id: "patricio_martin_vidal_pua",
    name: "Martín Vidal & Púa Reyes",
    pattern: /\bmart[ií]n vidal\b|\bp[uú]a reyes\b/i,
    primaryFocus: "melodic",
    primaryLabel: "Ensembles de Tango (Vientos / Cuerdas)",
    styles: ["Tango"],
    philosophy:
      "El fraseo de tango descansa en el contraste entre pasajes rítmicos (pesante/marcato) y cantabile expresivo con articulaciones precisas.",
    problemSolved:
      "Sistematiza articulaciones, yeites y arreglo para orquesta típica de tango.",
    signatures: [
      {
        conceptId: "ritmotango",
        label: "Fraseo y Articulación de Tango",
        rationale: "Acentuaciones marcato, síncopa y transición entre rítmico y expresivo.",
        presetOverride: { tab: "progresiones", progressionId: "tango_minor" }
      }
    ]
  },
  {
    id: "frank_gambale",
    name: "Frank Gambale",
    pattern: /\bgambale\b/i,
    primaryFocus: "guitar",
    primaryLabel: "Guitarra",
    styles: ["Jazz Fusión", "Técnica de Púa"],
    philosophy:
      "El barrido continuo de púa (economy/sweep picking) elimina movimientos inútiles al cruzar cuerdas con arpegios rápidos.",
    problemSolved:
      "Organiza arpegios en el diapasón con dirección continua de púa hacia abajo o arriba.",
    signatures: [
      {
        conceptId: "sweep",
        label: "Sweep & Economy Picking",
        rationale: "Arpegios de 3, 4 y 5 cuerdas con dirección única de púa.",
        presetOverride: { tab: "diapason", viewMode: "diapason", explorerMode: "acorde", fretInstrument: "guitar_6" }
      }
    ]
  },
  {
    id: "catedra_ilmt_unlp",
    name: "Cátedra ILMT / UNLP",
    pattern: /\b(ilmt|unlp|catedra|c[aá]tedra)\b/i,
    primaryFocus: "theory",
    primaryLabel: "Teoría General y Lenguaje Popular",
    styles: ["Música Popular", "Folklore", "Jazz"],
    philosophy:
      "Integra lenguaje tonal, formas populares argentinas y análisis armónico universitario con práctica auditiva.",
    problemSolved:
      "Conecta la teoría formal académica con las estructuras vivas de la música popular.",
    signatures: [
      {
        conceptId: "analisisfuncional",
        label: "Lenguaje Tonal y Popular",
        rationale: "Articulación de análisis funcional, ritmo y forma popular.",
        presetOverride: { tab: "progresiones", progressionId: "ii_v_i_maj" }
      }
    ]
  }
];

function cleanSingleAuthorName(raw: string): string {
  return raw
    .replace(/\([^)]*\)/g, "")
    .replace(/\s+y\s+chordmelodyguitar\.blogspot\.com/gi, "")
    .replace(/\s+/g, " ")
    .trim();
}

export function resolveAuthorRulesForString(rawAuthor: string): CanonicalAuthorRule[] {
  const clean = (rawAuthor || "").trim();
  if (!clean) return [];
  const matches: CanonicalAuthorRule[] = [];
  for (const rule of CANONICAL_AUTHOR_RULES) {
    if (rule.pattern.test(clean)) {
      matches.push(rule);
    }
  }
  return matches;
}

export function resolvePrimaryAuthorDisplay(rawAuthor: string): { id: string; name: string } {
  const rules = resolveAuthorRulesForString(rawAuthor);
  if (rules.length > 0) {
    return { id: rules[0].id, name: rules[0].name };
  }
  const cleaned = cleanSingleAuthorName(rawAuthor) || "Varios autores";
  return { id: `author_${slug(cleaned) || "varios"}`, name: cleaned };
}

function buildSectionPracticeConfig(
  sec: FullSection,
  override?: Partial<PracticeConfig>,
  focus?: InstrumentFocus
): PracticeConfig {
  const base = inferPracticePreset(sec);
  return {
    ...base,
    ...override,
    focusInstrument: override?.focusInstrument ?? focus ?? base.focusInstrument,
    sourceSectionId: sec.id,
    sourceTitle: override?.sourceTitle ?? sec.titulo
  };
}

function buildAuthorCatalog(): {
  authors: AuthorProfile[];
  byId: Record<string, AuthorProfile>;
} {
  interface MutableAuthor {
    id: string;
    name: string;
    rule?: CanonicalAuthorRule;
    aliases: Set<string>;
    bookIds: Set<string>;
    sectionIds: Set<string>;
    focusCounts: Record<InstrumentFocus, number>;
    styleSet: Set<string>;
  }

  const acc = new Map<string, MutableAuthor>();

  const ensureAuthor = (id: string, name: string, rule?: CanonicalAuthorRule): MutableAuthor => {
    let rec = acc.get(id);
    if (!rec) {
      rec = {
        id,
        name,
        rule,
        aliases: new Set<string>(),
        bookIds: new Set<string>(),
        sectionIds: new Set<string>(),
        focusCounts: { piano: 0, guitar: 0, bass: 0, melodic: 0, theory: 0 },
        styleSet: new Set<string>(rule?.styles ?? [])
      };
      acc.set(id, rec);
    }
    return rec;
  };

  // 1. Index every BookWork into its canonical author(s)
  for (const book of BOOK_CATALOG) {
    const authorSource =
      book.author && book.author !== "Bibliografía de referencia" && book.author !== "Varios autores"
        ? book.author
        : `${book.author} ${book.title}`;
    const matchedRules = resolveAuthorRulesForString(authorSource);
    if (matchedRules.length > 0) {
      for (const r of matchedRules) {
        const rec = ensureAuthor(r.id, r.name, r);
        if (book.author) rec.aliases.add(book.author.trim());
        rec.bookIds.add(book.id);
        for (const ch of book.chapters) rec.sectionIds.add(ch.secId);
        for (const f of book.instrumentFocuses) rec.focusCounts[f] += 1;
      }
    } else {
      const cleaned = cleanSingleAuthorName(book.author);
      if (!cleaned || /^(varios|bibliograf[ií]a|app|sin autor|—)$/i.test(cleaned)) continue;
      const parts = cleaned.split(/\s*\/\s*|\s+y\s+(?=[A-ZÁÉÍÓÚÑ])/);
      for (const part of parts) {
        const p = part.trim();
        if (!p || p.length < 3) continue;
        const pRules = resolveAuthorRulesForString(p);
        if (pRules.length > 0) {
          for (const r of pRules) {
            const rec = ensureAuthor(r.id, r.name, r);
            rec.aliases.add(p);
            rec.bookIds.add(book.id);
            for (const f of book.instrumentFocuses) rec.focusCounts[f] += 1;
          }
        } else {
          const aid = `author_${slug(p)}`;
          const rec = ensureAuthor(aid, p);
          rec.aliases.add(book.author.trim());
          rec.bookIds.add(book.id);
          for (const ch of book.chapters) rec.sectionIds.add(ch.secId);
          for (const f of book.instrumentFocuses) rec.focusCounts[f] += 1;
        }
      }
    }
  }

  // 2. Index every FullSection into its canonical author(s)
  for (const sec of ALL_SECTIONS) {
    const matchedRules = resolveAuthorRulesForString(sec.autor);
    const secFocuses = classifySectionInstruments(sec);
    if (matchedRules.length > 0) {
      for (const r of matchedRules) {
        const rec = ensureAuthor(r.id, r.name, r);
        rec.aliases.add(sec.autor.trim());
        rec.sectionIds.add(sec.id);
        for (const f of secFocuses) rec.focusCounts[f] += 1;
        for (const st of sec.estilo) rec.styleSet.add(ESTILO_LABELS[st] ?? st);
      }
    } else {
      const cleaned = cleanSingleAuthorName(sec.autor);
      if (!cleaned || /^(varios|app|—)$/i.test(cleaned)) continue;
      const parts = cleaned.split(/\s*\/\s*/);
      for (const part of parts) {
        const p = part.trim();
        if (!p || p.length < 3) continue;
        const subRules = resolveAuthorRulesForString(p);
        if (subRules.length > 0) {
          for (const r of subRules) {
            const rec = ensureAuthor(r.id, r.name, r);
            rec.aliases.add(sec.autor.trim());
            rec.sectionIds.add(sec.id);
            for (const f of secFocuses) rec.focusCounts[f] += 1;
            for (const st of sec.estilo) rec.styleSet.add(ESTILO_LABELS[st] ?? st);
          }
        } else {
          const aid = `author_${slug(p)}`;
          const rec = ensureAuthor(aid, p);
          rec.aliases.add(sec.autor.trim());
          rec.sectionIds.add(sec.id);
          for (const f of secFocuses) rec.focusCounts[f] += 1;
          for (const st of sec.estilo) rec.styleSet.add(ESTILO_LABELS[st] ?? st);
        }
      }
    }
  }

  const FOCUS_LABEL_MAP: Record<InstrumentFocus, string> = {
    piano: "Piano",
    guitar: "Guitarra",
    bass: "Bajo",
    melodic: "Melódicos (Vientos / Cuerdas)",
    theory: "Teoría y Arreglo"
  };

  const authors: AuthorProfile[] = [];

  for (const rec of acc.values()) {
    const books = Array.from(rec.bookIds)
      .map((id) => BOOK_BY_ID[id])
      .filter(Boolean)
      .sort((a, b) => (a.volumeNumber ?? 99) - (b.volumeNumber ?? 99) || b.chapters.length - a.chapters.length);

    const sections = Array.from(rec.sectionIds)
      .map((id) => SECTION_BY_ID[id])
      .filter(Boolean)
      .sort((a, b) => a.nivel - b.nivel || a.orderIndex - b.orderIndex);

    if (books.length === 0 && sections.length === 0) continue;

    // Determine primary focus & eligible instrument filters
    let primaryFocus: InstrumentFocus = rec.rule?.primaryFocus ?? "theory";
    if (!rec.rule) {
      let bestCount = -1;
      for (const f of ["guitar", "bass", "melodic", "piano", "theory"] as InstrumentFocus[]) {
        if (rec.focusCounts[f] > bestCount) {
          bestCount = rec.focusCounts[f];
          primaryFocus = f;
        }
      }
    }

    const focusSet = new Set<InstrumentFocus>([primaryFocus]);
    for (const f of ["piano", "guitar", "bass", "melodic", "theory"] as InstrumentFocus[]) {
      if (rec.focusCounts[f] > 0) focusSet.add(f);
    }

    // Build Signature Concepts (curated first, dynamic fallback from section tags)
    const signatureConcepts: AuthorSignatureConcept[] = [];
    if (rec.rule?.signatures) {
      for (const sig of rec.rule.signatures) {
        const linkedSec =
          sections.find((s) => s.tags.includes(sig.conceptId) || s.citations?.conceptIds?.includes(sig.conceptId)) ??
          sections[0];
        const linkedBook =
          books.find((b) => b.chapters.some((c) => c.secId === linkedSec?.id || c.tags.includes(sig.conceptId))) ??
          books[0];

        signatureConcepts.push({
          conceptId: sig.conceptId,
          label: sig.label,
          rationale: sig.rationale,
          bookId: linkedBook?.id,
          secId: linkedSec?.id,
          practiceConfig: linkedSec
            ? buildSectionPracticeConfig(linkedSec, sig.presetOverride, primaryFocus)
            : {
                tab: primaryFocus === "guitar" || primaryFocus === "bass" ? "diapason" : primaryFocus === "melodic" ? "celulas" : "piano",
                focusInstrument: primaryFocus,
                rootPc: 0,
                sourceTitle: `${rec.name} · ${sig.label}`,
                practiceGuide: sig.rationale,
                ...sig.presetOverride
              }
        });
      }
    }

    if (signatureConcepts.length === 0) {
      const tagFreq = new Map<string, number>();
      for (const s of sections) {
        for (const t of s.tags) {
          if (GLOSSARY_RICH_MAP[t]) tagFreq.set(t, (tagFreq.get(t) ?? 0) + 1);
        }
      }
      const topTags = Array.from(tagFreq.entries())
        .sort((a, b) => b[1] - a[1])
        .slice(0, 3);
      for (const [cid] of topTags) {
        const g = GLOSSARY_RICH_MAP[cid];
        const linkedSec = sections.find((s) => s.tags.includes(cid)) ?? sections[0];
        const linkedBook = books.find((b) => b.chapters.some((c) => c.secId === linkedSec?.id)) ?? books[0];
        if (!g) continue;
        signatureConcepts.push({
          conceptId: cid,
          label: g.label,
          rationale: g.def,
          bookId: linkedBook?.id,
          secId: linkedSec?.id,
          practiceConfig: linkedSec
            ? buildSectionPracticeConfig(linkedSec, undefined, primaryFocus)
            : { tab: "piano", focusInstrument: primaryFocus, rootPc: 0, sourceTitle: g.label }
        });
      }
    }

    // Build 3-stage study path ("Iniciación → Desarrollo → Dominio")
    const iniciacion: AuthorStudyStep[] = [];
    const desarrollo: AuthorStudyStep[] = [];
    const dominio: AuthorStudyStep[] = [];

    for (const bk of books) {
      const vol = bk.volumeNumber;
      const firstCh = bk.chapters[0];
      const avgLevel =
        bk.chapters.length > 0
          ? bk.chapters.reduce((sum, ch) => sum + (SECTION_BY_ID[ch.secId]?.nivel ?? 2), 0) / bk.chapters.length
          : 2;
      const step: AuthorStudyStep = {
        id: `step_book_${bk.id}`,
        kind: "book",
        title: bk.title,
        subtitle: `${bk.chapters.length > 0 ? `${bk.chapters.length} capítulos` : "Obra de referencia"}`,
        level: Math.round(avgLevel),
        bookId: bk.id,
        secId: firstCh?.secId,
        pdfPage: firstCh?.pdfPageLabel
      };
      if ((vol && vol <= 2) || (!vol && avgLevel <= 2.3)) {
        iniciacion.push(step);
      } else if ((vol && vol <= 4) || (!vol && avgLevel <= 3.4)) {
        desarrollo.push(step);
      } else {
        dominio.push(step);
      }
    }

    for (const s of sections.slice(0, 18)) {
      const linkedBook = books.find((b) => b.chapters.some((c) => c.secId === s.id));
      const ch = linkedBook?.chapters.find((c) => c.secId === s.id);
      const step: AuthorStudyStep = {
        id: `step_sec_${s.id}`,
        kind: "section",
        title: s.titulo,
        subtitle: `${s.categoriaOriginal} · Nivel ${s.nivel}`,
        level: s.nivel,
        bookId: linkedBook?.id,
        secId: s.id,
        pdfPage: ch?.pdfPageLabel
      };
      if (s.nivel <= 2) iniciacion.push(step);
      else if (s.nivel === 3) desarrollo.push(step);
      else dominio.push(step);
    }

    const stylesList = Array.from(rec.styleSet).slice(0, 4);
    const philosophy =
      rec.rule?.philosophy ??
      books[0]?.methodSheet.problemSolved ??
      `Referencia clave de ${FOCUS_LABEL_MAP[primaryFocus]} enfocada en ${stylesList.join(", ") || "lenguaje armónico-melódico"}.`;
    const problemSolved =
      rec.rule?.problemSolved ??
      books[0]?.methodSheet.howToPractice ??
      `Sistematiza ${sections[0]?.titulo ?? "su enfoque técnico"} mediante progresión práctica por capítulos y tonalidades.`;

    authors.push({
      id: rec.id,
      name: rec.name,
      aliases: Array.from(rec.aliases).sort(),
      primaryInstrumentFocus: primaryFocus,
      primaryInstrumentLabel: rec.rule?.primaryLabel ?? FOCUS_LABEL_MAP[primaryFocus],
      instrumentFocuses: Array.from(focusSet),
      styles: stylesList.length > 0 ? stylesList : ["Teoría Aplicada"],
      philosophy,
      problemSolved,
      signatureConcepts,
      bookIds: books.map((b) => b.id),
      sectionIds: sections.map((s) => s.id),
      studyPath: { iniciacion, desarrollo, dominio }
    });
  }

  authors.sort(
    (a, b) =>
      b.sectionIds.length + b.bookIds.length * 2 - (a.sectionIds.length + a.bookIds.length * 2) ||
      a.name.localeCompare(b.name, "es")
  );

  return {
    authors,
    byId: Object.fromEntries(authors.map((a) => [a.id, a]))
  };
}

const BUILT = buildAuthorCatalog();
export const AUTHOR_CATALOG: AuthorProfile[] = BUILT.authors;
export const AUTHOR_BY_ID: Record<string, AuthorProfile> = BUILT.byId;

export function getAuthorByIdOrName(idOrRawName: string): AuthorProfile | null {
  if (!idOrRawName) return null;
  if (AUTHOR_BY_ID[idOrRawName]) return AUTHOR_BY_ID[idOrRawName];
  const resolved = resolvePrimaryAuthorDisplay(idOrRawName);
  if (AUTHOR_BY_ID[resolved.id]) return AUTHOR_BY_ID[resolved.id];
  const q = norm(idOrRawName.trim());
  return (
    AUTHOR_CATALOG.find(
      (a) => norm(a.name) === q || a.aliases.some((al) => norm(al) === q)
    ) ??
    AUTHOR_CATALOG.find(
      (a) => norm(a.name).includes(q) || a.aliases.some((al) => norm(al).includes(q))
    ) ??
    null
  );
}

// Curated Pedagogical Cross-Book Dialogues
const CURATED_DIALOGUE_CLUSTERS: Array<{
  label: string;
  rationale: string;
  authorIds: string[];
}> = [
  {
    label: "Diálogo de Voicings (Piano ↔ Guitarra)",
    rationale:
      "Compara el Sistema V / Drop 2 en 6 cuerdas (Ted Greene) con los voicings A/B y cuartales en teclado (Mark Levine) y la armonía por números romanos (John Mehegan).",
    authorIds: ["ted_greene", "mark_levine", "john_mehegan", "dariusz_terefenko", "greg_moody"]
  },
  {
    label: "Arquitectura de Líneas Melódicas e Improvisación",
    rationale:
      "Cruza las celdas combinatorias de Jerry Bergonzi con la escala de 6ª disminuida de Barry Harris, el vocabulario bebop de David Baker, los outlines de Bert Ligon y la gravedad lidia de George Russell.",
    authorIds: [
      "jerry_bergonzi",
      "barry_harris",
      "david_baker",
      "george_russell",
      "bert_ligon",
      "chad_lefkowitz_brown"
    ]
  },
  {
    label: "Arreglo, Voces y Rearmonización",
    rationale:
      "Conecta el arreglo funcional brasileño-jazz de Ian Guest con el arreglo lineal de big band de Bill Dobbins, Rodolfo Alchourrón y la rearmonización de Randy Felts.",
    authorIds: ["ian_guest", "bill_dobbins", "rodolfo_alchourron", "randy_felts"]
  },
  {
    label: "Líneas y Armonía en Registro Grave",
    rationale:
      "Integra walking bass (Ed Friedland), clave y tumbao (Carlos Del Puerto) y técnica moderna en décimas (Gary Willis).",
    authorIds: ["ed_friedland", "carlos_del_puerto", "gary_willis"]
  },
  {
    label: "Tango e Idioma Rioplatense",
    rationale:
      "Une los bordoneos y marcato de guitarra (Julián Graciano) con el fraseo de ensemble (Martín Vidal & Púa Reyes) y el arreglo popular argentino (Rodolfo Alchourrón).",
    authorIds: ["julian_graciano", "patricio_martin_vidal_pua", "rodolfo_alchourron"]
  },
  {
    label: "Teoría Modal y Orquestación",
    rationale:
      "Contrasta la modalidad de Jeff Brent y Ron Miller con la gravedad de George Russell y el balance orquestal de Walter Piston / Samuel Adler.",
    authorIds: ["jeff_brent", "ron_miller", "george_russell", "walter_piston", "samuel_adler"]
  }
];

export function findComplementaryBooks(
  bookId: string,
  focusSecId?: string,
  limit = 8
): ComplementaryBookMatch[] {
  const sourceBook = BOOK_BY_ID[bookId];
  if (!sourceBook) return [];

  const sourceAuthors = new Set(
    resolveAuthorRulesForString(`${sourceBook.author} ${sourceBook.title}`).map((r) => r.id)
  );
  const focusChapter = focusSecId
    ? sourceBook.chapters.find((c) => c.secId === focusSecId)
    : sourceBook.chapters[0];

  const sourceTags = new Set<string>(
    focusChapter
      ? focusChapter.tags
      : sourceBook.chapters.flatMap((c) => c.tags)
  );
  const sourceConcepts = Array.from(sourceTags).filter((t) => Boolean(GLOSSARY_RICH_MAP[t]));

  const results: ComplementaryBookMatch[] = [];

  for (const cand of BOOK_CATALOG) {
    if (cand.id === sourceBook.id) continue;
    if (cand.chapters.length === 0) continue;
    // Skip trivial duplicates inside same narrow series volume when better cross-author matches exist
    const sameSeries = sourceBook.seriesId && cand.seriesId === sourceBook.seriesId;

    const candAuthors = new Set(
      resolveAuthorRulesForString(`${cand.author} ${cand.title}`).map((r) => r.id)
    );

    let score = 0;
    let relLabel = "Afinidad conceptual";
    let rationale = "";

    // 1. Curated pedagogical cluster dialogue
    for (const cluster of CURATED_DIALOGUE_CLUSTERS) {
      const srcIn = cluster.authorIds.some((id) => sourceAuthors.has(id));
      const candIn = cluster.authorIds.some((id) => candAuthors.has(id));
      if (srcIn && candIn && !sameSeries) {
        const diffAuthor = Array.from(candAuthors).some((id) => !sourceAuthors.has(id));
        score += diffAuthor ? 40 : 12;
        relLabel = cluster.label;
        rationale = cluster.rationale;
        break;
      }
    }

    // 2. Overlapping concepts / tags
    const candTags = new Set<string>(cand.chapters.flatMap((c) => c.tags));
    const shared = sourceConcepts.filter((t) => candTags.has(t));
    score += Math.min(30, shared.length * 8);

    // 3. Cross-instrument enrichment bonus when sharing concepts
    const sharedInstrument = cand.instrumentFocuses.some((f) =>
      sourceBook.instrumentFocuses.includes(f)
    );
    if (!sharedInstrument && shared.length > 0) {
      score += 10;
      if (relLabel === "Afinidad conceptual") relLabel = "Cruce entre instrumentos";
    } else if (sharedInstrument && shared.length > 0 && relLabel === "Afinidad conceptual") {
      relLabel = "Mismo concepto base";
    }

    if (sameSeries) score -= 25;
    if (score < 12) continue;

    // Pick best matching chapter in candidate book
    let bestChapter = cand.chapters[0] ?? null;
    let bestChOverlap = -1;
    for (const ch of cand.chapters) {
      const overlap = ch.tags.filter((t) => sourceTags.has(t)).length;
      if (overlap > bestChOverlap) {
        bestChOverlap = overlap;
        bestChapter = ch;
      }
    }

    const sharedLabels = shared
      .slice(0, 3)
      .map((cid) => GLOSSARY_RICH_MAP[cid]?.label ?? cid);

    if (!rationale) {
      rationale =
        sharedLabels.length > 0
          ? `Ambos profundizan en ${sharedLabels.join(", ")} desde su propio instrumento y método.`
          : `Complementa la lectura de ${sourceBook.title} con ejemplos paralelos de ${cand.author}.`;
    }

    results.push({
      book: cand,
      affinityScore: score,
      relationshipLabel: relLabel,
      rationale,
      sharedConcepts: sharedLabels,
      suggestedChapter: bestChapter
    });
  }

  return results
    .sort((a, b) => b.affinityScore - a.affinityScore || b.book.chapters.length - a.book.chapters.length)
    .slice(0, limit);
}
