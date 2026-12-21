// src/data/syllabusMap.ts
// Mapa curricular maestro: clasifica en modo lectura el 100% de las 362 secciones,
// 176 conceptos, 31 materiales de rutina y 7 volúmenes de Bergonzi en 8 Grandes Áreas
// con subíndices de 2 niveles + Archivo Complementario para cobertura total.

import {
  ALL_SECTIONS,
  GLOSSARY_RICH_LIST,
  type FullSection,
  type RichGlossaryEntry
} from "../lib/data";
import { ROUTINE_MATERIALS, type RoutineMaterial } from "./routines";

export type DifficultyTag = 1 | 2 | 3 | 4;
export type SyllabusItemKind = "tecnico" | "conceptual";
export type SyllabusItemType = "section" | "concept" | "routine";

export interface SyllabusEntry {
  id: string;
  refId: string;
  type: SyllabusItemType;
  title: string;
  subtitle: string;
  level: DifficultyTag;
  kind: SyllabusItemKind;
  studyBlock: 1 | 2 | 3 | 4 | 5 | 6;
  areaId: string;
  subAreaId: string;
  instrument: "piano_88" | "guitar_6" | "bass_4" | "vientos";
}

export interface SyllabusSubArea {
  id: string;
  title: string;
  entries: SyllabusEntry[];
}

export interface SyllabusArea {
  id: string;
  number: string;
  title: string;
  shortTitle: string;
  description: string;
  defaultBlock: 1 | 2 | 3 | 4 | 5 | 6;
  subAreas: SyllabusSubArea[];
  totalCount: number;
}

export const DIFFICULTY_META: Record<
  DifficultyTag,
  { code: string; label: string; desc: string }
> = {
  1: { code: "N1", label: "Iniciación", desc: "Fundamentos, pulso y digitación clara" },
  2: { code: "N2", label: "Intermedio", desc: "Conducción de voces, modos y fraseo" },
  3: { code: "N3", label: "Avanzado", desc: "Rearmonización, simetrías y Bergonzi" },
  4: { code: "N4", label: "Experimental", desc: "Microtonalismo, orquestación y lenguaje extendido" }
};

export const STUDY_BLOCK_META: Record<
  1 | 2 | 3 | 4 | 5 | 6,
  { id: 1 | 2 | 3 | 4 | 5 | 6; title: string; subtitle: string; share: number }
> = {
  1: { id: 1, title: "1. Técnico", subtitle: "Escalas, intervalos y mecánica", share: 0.2 },
  2: { id: 2, title: "2. Armónico", subtitle: "Voicings, drops y conducción", share: 0.2 },
  3: { id: 3, title: "3. Melódico", subtitle: "Bergonzi, Harris, Slonimsky y células", share: 0.2 },
  4: { id: 4, title: "4. Rearmonización", subtitle: "Sustituciones, II–V–I y disposición", share: 0.15 },
  5: { id: 5, title: "5. Géneros / Ritmo", subtitle: "Tango, folklore, flamenco y clave", share: 0.15 },
  6: { id: 6, title: "6. Oído / Composición", subtitle: "Cadencias, forma y orquestación", share: 0.1 }
};

interface AreaBlueprint {
  id: string;
  number: string;
  title: string;
  shortTitle: string;
  description: string;
  defaultBlock: 1 | 2 | 3 | 4 | 5 | 6;
  subs: Array<{ id: string; title: string }>;
}

const AREA_BLUEPRINTS: AreaBlueprint[] = [
  {
    id: "tecnico",
    number: "01",
    title: "Técnico y Mecánica",
    shortTitle: "Técnico y Mecánica",
    description: "Escalas, arpegios, intervalos, digitación e independencia motriz.",
    defaultBlock: 1,
    subs: [
      { id: "tec_escalas", title: "Escalas y digitaciones" },
      { id: "tec_arpegios", title: "Arpegios e intervalos" },
      { id: "tec_rutina", title: "Rutina física y mecánica" }
    ]
  },
  {
    id: "melodico",
    number: "02",
    title: "Melódico e Improvisación",
    shortTitle: "Melódico / Bergonzi",
    description: "Bergonzi Vol. 1–7, Barry Harris, Slonimsky, pentatónicas y bebop.",
    defaultBlock: 3,
    subs: [
      { id: "mel_bergonzi", title: "Jerry Bergonzi (Vol. 1–7)" },
      { id: "mel_harris_slon", title: "Barry Harris, Slonimsky y simetrías" },
      { id: "mel_fraseo", title: "Bebop, cromatismo y fraseo" }
    ]
  },
  {
    id: "armonico",
    number: "03",
    title: "Armónico y Voicings",
    shortTitle: "Armónico y Voicings",
    description: "Tríadas, acordes de 7ª, drops, cuartales, block chords y notas guía.",
    defaultBlock: 2,
    subs: [
      { id: "arm_voicings", title: "Voicings, drops y block chords" },
      { id: "arm_tensiones", title: "Tensiones, cuartales y estructuras" },
      { id: "arm_funciones", title: "Funciones, cadencias y enlaces" }
    ]
  },
  {
    id: "rearmonizacion",
    number: "04",
    title: "Rearmonización y Disposición",
    shortTitle: "Rearmonización",
    description: "Sustituciones tritonales, intercambio modal, Slash chords y armonía negativa.",
    defaultBlock: 4,
    subs: [
      { id: "rea_sustituciones", title: "Sustituciones e intercambio modal" },
      { id: "rea_negativa", title: "Disposición, pedales y ejes" }
    ]
  },
  {
    id: "composicion",
    number: "05",
    title: "Composición y Orquestación",
    shortTitle: "Composición",
    description: "Contrapunto, forma, big band, cuerdas, metales y dirección.",
    defaultBlock: 6,
    subs: [
      { id: "cmp_contrapunto", title: "Contrapunto y forma musical" },
      { id: "cmp_orquestacion", title: "Orquestación, metales y maderas" },
      { id: "cmp_arreglos", title: "Arreglo, big band y cuerdas" }
    ]
  },
  {
    id: "generos",
    number: "06",
    title: "Géneros y Ritmo",
    shortTitle: "Géneros y Ritmo",
    description: "Tango, folklore argentino, flamenco, jazz manouche, salsa, boogie y polirritmia.",
    defaultBlock: 5,
    subs: [
      { id: "gen_rioplata", title: "Tango, folklore argentino y candombe" },
      { id: "gen_mundo", title: "Flamenco, Brasil, salsa y manouche" },
      { id: "gen_ritmo", title: "Clave, síncopa y métricas irregulares" }
    ]
  },
  {
    id: "oido",
    number: "07",
    title: "Oído, Acústica y Conjuntos",
    shortTitle: "Oído y Acústica",
    description: "Serie armónica, intervalos, afinación, improvisación grupal y lectura.",
    defaultBlock: 6,
    subs: [
      { id: "oid_entrenamiento", title: "Entrenamiento auditivo y lectura" },
      { id: "oid_acustica", title: "Acústica, armónicos y conjuntos" }
    ]
  },
  {
    id: "instrumento",
    number: "08",
    title: "Especialidad por Instrumento",
    shortTitle: "Por Instrumento",
    description: "Técnicas dedicadas para Piano 88, Guitarra, Bajo/Contrabajo y Vientos.",
    defaultBlock: 1,
    subs: [
      { id: "ins_piano", title: "Piano 88 y teclados" },
      { id: "ins_guitarra", title: "Guitarra (6/7 cuerdas)" },
      { id: "ins_bajo", title: "Bajo eléctrico y contrabajo" },
      { id: "ins_vientos", title: "Vientos, flauta dulce y batería" }
    ]
  },
  {
    id: "archivo",
    number: "09",
    title: "Archivo Complementario",
    shortTitle: "Archivo Comp.",
    description: "Referencias cruzadas, apéndices y entradas misceláneas para garantizar cobertura 100%.",
    defaultBlock: 6,
    subs: [
      { id: "arc_textos", title: "Textos complementarios" },
      { id: "arc_conceptos", title: "Conceptos de referencia" }
    ]
  }
];

function norm(s: string): string {
  return s
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "");
}

function clampDifficulty(n: number): DifficultyTag {
  if (n <= 1) return 1;
  if (n === 2) return 2;
  if (n === 3) return 3;
  return 4;
}

function inferInstrumentFromText(text: string): "piano_88" | "guitar_6" | "bass_4" | "vientos" {
  const t = norm(text);
  if (/\b(bajo|contrabajo|walking|bass)\b/.test(t)) return "bass_4";
  if (/\b(guitarra|diapason|sweep|rasguido|pua|manouche)\b/.test(t) && !t.includes("piano")) {
    return "guitar_6";
  }
  if (/\b(saxo|flauta|trompeta|metales|viento|clarinete|lengueta|bateria)\b/.test(t) && !t.includes("piano")) {
    return "vientos";
  }
  return "piano_88";
}

function classifySection(sec: FullSection): {
  areaId: string;
  subAreaId: string;
  kind: SyllabusItemKind;
  studyBlock: 1 | 2 | 3 | 4 | 5 | 6;
} {
  const txt = norm(`${sec.id} ${sec.titulo} ${sec.resumen} ${sec.autor} ${sec.pilar} ${sec.categoriaOriginal} ${sec.tags.join(" ")}`);
  const isBergonzi = Boolean(sec.vol) || sec.autor.toLowerCase().includes("bergonzi") || sec.id.startsWith("bg");
  const isTech = sec.modo === "practica" || /digitacion|escala|arpegio|terceras|sextas|intervalo|ejercicio|practica|sweep|tapping|tecnica|mecanica/.test(txt);

  if (isBergonzi) {
    return { areaId: "melodico", subAreaId: "mel_bergonzi", kind: "tecnico", studyBlock: 3 };
  }
  if (/barry harris|slonimsky|6a disminuida|sexta disminuida|aumentada|simetria|hexatonica|par.*triada|tetracord|messiaen|24-edo|microton/.test(txt)) {
    return { areaId: "melodico", subAreaId: "mel_harris_slon", kind: "tecnico", studyBlock: 3 };
  }
  if (/tango|folklore|chacarera|zamba|milonga|candombe|piazzolla|3-3-2/.test(txt)) {
    return { areaId: "generos", subAreaId: "gen_rioplata", kind: isTech ? "tecnico" : "conceptual", studyBlock: 5 };
  }
  if (/flamenco|brasil|bossa|samba|salsa|montuno|manouche|boogie|neo soul|gospel|blues|clave|son/.test(txt)) {
    return { areaId: "generos", subAreaId: "gen_mundo", kind: isTech ? "tecnico" : "conceptual", studyBlock: 5 };
  }
  if (/ritm|sincopa|hemiola|polirrit|desplazamiento|metrica|agrupamiento|bateria|5\/4|7\/4|fraseo|swing/.test(txt)) {
    return { areaId: "generos", subAreaId: "gen_ritmo", kind: isTech ? "tecnico" : "conceptual", studyBlock: 5 };
  }
  if (/orquest|instrumentacion|metal|sordina|madera|lengueta|clarinete|oboe|fagot|timbal|percusion|flauta|trompeta|trombon|corno/.test(txt)) {
    return { areaId: "composicion", subAreaId: "cmp_orquestacion", kind: "conceptual", studyBlock: 6 };
  }
  if (/big band|arreglo|arranjo|cuerda|arco|violin|viola|cello|soli|direccion|batuta/.test(txt)) {
    return { areaId: "composicion", subAreaId: "cmp_arreglos", kind: "conceptual", studyBlock: 6 };
  }
  if (/contrapunto|fuga|canon|forma|sonata|composicion|motivic|pregunta/.test(txt)) {
    return { areaId: "composicion", subAreaId: "cmp_contrapunto", kind: "conceptual", studyBlock: 6 };
  }
  if (/rearmon|sustitucion|tritonal|intercambio modal|negativ|eje|pivote|slash|barra|pedal|politonal|pook|coltrane/.test(txt)) {
    const sub = /negativ|eje|pedal|politonal|pook/.test(txt) ? "rea_negativa" : "rea_sustituciones";
    return { areaId: "rearmonizacion", subAreaId: sub, kind: "conceptual", studyBlock: 4 };
  }
  if (/oido|auditiv|lectura|solfeo|cifrado|intervalo.*reconoc/.test(txt)) {
    return { areaId: "oido", subAreaId: "oid_entrenamiento", kind: "tecnico", studyBlock: 6 };
  }
  if (/acustica|armonic.*serie|frecuencia|temperamento|afina|conjunto|grupo|ensamble|dean|sala/.test(txt)) {
    return { areaId: "oido", subAreaId: "oid_acustica", kind: "conceptual", studyBlock: 6 };
  }
  if (/voicing|drop 2|drop 3|block chord|shearing|comping|shell|cascara|guia|guide tone|decima/.test(txt)) {
    return { areaId: "armonico", subAreaId: "arm_voicings", kind: "tecnico", studyBlock: 2 };
  }
  if (/cuartal|tension|estructura superior|ust|triada|60 acordes|sesenta|poliacorde/.test(txt)) {
    return { areaId: "armonico", subAreaId: "arm_tensiones", kind: "conceptual", studyBlock: 2 };
  }
  if (/cadencia|funcional|dominante|tonalidad|ii-v|ii–v|progresion|enlace|conduccion|fundamental|acorde|armon/.test(txt)) {
    return { areaId: "armonico", subAreaId: "arm_funciones", kind: "conceptual", studyBlock: 2 };
  }
  if (/bebop|parker|aproximacion|cromat|target|nota meta|goal note|improvis|solo|melod|linea|pentaton|modo|doric|frigi|lidi|mixolid/.test(txt)) {
    return { areaId: "melodico", subAreaId: "mel_fraseo", kind: isTech ? "tecnico" : "conceptual", studyBlock: 3 };
  }
  if (/guitarra|diapason|sweep|rasguido|pua|chord melody/.test(txt) && !txt.includes("piano")) {
    return { areaId: "instrumento", subAreaId: "ins_guitarra", kind: "tecnico", studyBlock: 1 };
  }
  if (/\bbajo\b|contrabajo|tapping|walking/.test(txt)) {
    return { areaId: "instrumento", subAreaId: "ins_bajo", kind: "tecnico", studyBlock: 1 };
  }
  if (/saxo|flauta dulce|viento|inflexion|bateria|embocadura/.test(txt)) {
    return { areaId: "instrumento", subAreaId: "ins_vientos", kind: "tecnico", studyBlock: 1 };
  }
  if (/\bpiano\b|teclado|mano izquierda|peterson|evans|monk/.test(txt)) {
    return { areaId: "instrumento", subAreaId: "ins_piano", kind: "tecnico", studyBlock: 1 };
  }
  if (/escala|mayor|menor/.test(txt)) {
    return { areaId: "tecnico", subAreaId: "tec_escalas", kind: "tecnico", studyBlock: 1 };
  }
  if (/arpegio|inversion|permutacion|intervalo/.test(txt)) {
    return { areaId: "tecnico", subAreaId: "tec_arpegios", kind: "tecnico", studyBlock: 1 };
  }
  if (/rutina|tecnica|digitacion|practica|velocidad|mecanica/.test(txt)) {
    return { areaId: "tecnico", subAreaId: "tec_rutina", kind: "tecnico", studyBlock: 1 };
  }
  return { areaId: "archivo", subAreaId: "arc_textos", kind: isTech ? "tecnico" : "conceptual", studyBlock: 6 };
}

function classifyConcept(c: RichGlossaryEntry): {
  areaId: string;
  subAreaId: string;
  kind: SyllabusItemKind;
  level: DifficultyTag;
  studyBlock: 1 | 2 | 3 | 4 | 5 | 6;
} {
  const txt = norm(`${c.id} ${c.label} ${c.category} ${c.def}`);
  const level: DifficultyTag =
    /microton|politonal|invertible|estructura superior|lidiocromatic|simetria|orquest/.test(txt)
      ? 4
      : /bergonzi|harris|alterad|cuartal|drop|hexaton|sustitucion|rearmon|cromatic/.test(txt)
      ? 3
      : /modo|voicing|cadencia|tension|comping|syncop|sincopa|tango|flamenco|bajo/.test(txt)
      ? 2
      : 1;

  if (/barry harris|hexaton|par.*triada|simetria|tetracord|escala4notas/.test(txt)) {
    return { areaId: "melodico", subAreaId: "mel_harris_slon", kind: "conceptual", level, studyBlock: 3 };
  }
  if (/bergonzi|bebop|parker|aproximacion|goal note|nota meta|motivo|celula|patronesjazz|pentaton|escalaporacorde/.test(txt)) {
    return { areaId: "melodico", subAreaId: "mel_fraseo", kind: "conceptual", level, studyBlock: 3 };
  }
  if (/tango|folklore|candombe|zamba|chacarera/.test(txt)) {
    return { areaId: "generos", subAreaId: "gen_rioplata", kind: "conceptual", level, studyBlock: 5 };
  }
  if (/flamenco|brasil|salsa|montuno|manouche|boogie|neosoul|clave/.test(txt)) {
    return { areaId: "generos", subAreaId: "gen_mundo", kind: "conceptual", level, studyBlock: 5 };
  }
  if (/ritm|sincopa|desplazamiento|agrupamiento|anticipacion|nivelestiempo|genealogia|bateria|fraseo|pregunta/.test(txt)) {
    return { areaId: "generos", subAreaId: "gen_ritmo", kind: "conceptual", level, studyBlock: 5 };
  }
  if (/orquest|metal|sordina|lengueta|percusionorq/.test(txt)) {
    return { areaId: "composicion", subAreaId: "cmp_orquestacion", kind: "conceptual", level, studyBlock: 6 };
  }
  if (/bigband|cuerdas|direccion/.test(txt)) {
    return { areaId: "composicion", subAreaId: "cmp_arreglos", kind: "conceptual", level, studyBlock: 6 };
  }
  if (/contrapunto|forma/.test(txt)) {
    return { areaId: "composicion", subAreaId: "cmp_contrapunto", kind: "conceptual", level, studyBlock: 6 };
  }
  if (/sustitucion|pivote|acordesbarra|realirreal|centrotonal|tonalidadescercanas/.test(txt)) {
    return { areaId: "rearmonizacion", subAreaId: "rea_sustituciones", kind: "conceptual", level, studyBlock: 4 };
  }
  if (/voicing|drop|blockchord|shearing|comping|decima|guidetone|textura|vocesinternas/.test(txt)) {
    return { areaId: "armonico", subAreaId: "arm_voicings", kind: "conceptual", level, studyBlock: 2 };
  }
  if (/cuartal|tension|estructurasuperior|sesenta|triadasarea|notaevitada/.test(txt)) {
    return { areaId: "armonico", subAreaId: "arm_tensiones", kind: "conceptual", level, studyBlock: 2 };
  }
  if (/cadencia|funcional|dominante|enlace|movfundamentales|inversion|disposicion|armarprogresion|grupoarmonico|nota.*ajena/.test(txt)) {
    return { areaId: "armonico", subAreaId: "arm_funciones", kind: "conceptual", level, studyBlock: 2 };
  }
  if (/lectura|cifrado|acustica|armonico|seriearmonica|dean|matiz/.test(txt)) {
    return { areaId: "oido", subAreaId: "oid_acustica", kind: "conceptual", level, studyBlock: 6 };
  }
  if (/guitarra|diapason|sweep|rasguido|chordmelody/.test(txt)) {
    return { areaId: "instrumento", subAreaId: "ins_guitarra", kind: "tecnico", level, studyBlock: 1 };
  }
  if (/bajo|contrabajo|tapping/.test(txt)) {
    return { areaId: "instrumento", subAreaId: "ins_bajo", kind: "tecnico", level, studyBlock: 1 };
  }
  if (/viento|saxo|inflexion/.test(txt)) {
    return { areaId: "instrumento", subAreaId: "ins_vientos", kind: "tecnico", level, studyBlock: 1 };
  }
  if (/piano/.test(txt)) {
    return { areaId: "instrumento", subAreaId: "ins_piano", kind: "tecnico", level, studyBlock: 1 };
  }
  if (/arpegio|disenointervalico/.test(txt)) {
    return { areaId: "tecnico", subAreaId: "tec_arpegios", kind: "tecnico", level, studyBlock: 1 };
  }
  if (/escala|rutina|tecbasica/.test(txt)) {
    return { areaId: "tecnico", subAreaId: "tec_escalas", kind: "tecnico", level, studyBlock: 1 };
  }
  return { areaId: "archivo", subAreaId: "arc_conceptos", kind: "conceptual", level, studyBlock: 6 };
}

function classifyRoutine(mat: RoutineMaterial): {
  areaId: string;
  subAreaId: string;
  studyBlock: 1 | 2 | 3 | 4 | 5 | 6;
} {
  switch (mat.track) {
    case "escalas":
      return { areaId: "tecnico", subAreaId: "tec_escalas", studyBlock: 1 };
    case "acordes":
      return { areaId: "armonico", subAreaId: "arm_voicings", studyBlock: 2 };
    case "voces":
      return { areaId: "armonico", subAreaId: "arm_funciones", studyBlock: 2 };
    case "lineas":
      return { areaId: "melodico", subAreaId: "mel_bergonzi", studyBlock: 3 };
    case "color":
      return { areaId: "rearmonizacion", subAreaId: "rea_sustituciones", studyBlock: 4 };
    case "oido":
    default:
      return { areaId: "oido", subAreaId: "oid_entrenamiento", studyBlock: 6 };
  }
}

export interface BuiltSyllabus {
  areas: SyllabusArea[];
  entryById: Record<string, SyllabusEntry>;
  sectionCount: number;
  conceptCount: number;
  routineCount: number;
  totalSectionsInSource: number;
  totalConceptsInSource: number;
  totalRoutinesInSource: number;
  bergonziCount: number;
}

function buildSyllabus(): BuiltSyllabus {
  const buckets = new Map<string, Map<string, SyllabusEntry[]>>();
  for (const bp of AREA_BLUEPRINTS) {
    const subMap = new Map<string, SyllabusEntry[]>();
    for (const s of bp.subs) subMap.set(s.id, []);
    buckets.set(bp.id, subMap);
  }

  const entryById: Record<string, SyllabusEntry> = {};
  const coveredSections = new Set<string>();
  const coveredConcepts = new Set<string>();
  const coveredRoutines = new Set<string>();

  // 1. Classify 31 Routine materials (187 levels)
  for (const mat of ROUTINE_MATERIALS) {
    const c = classifyRoutine(mat);
    const id = `routine:${mat.id}`;
    const entry: SyllabusEntry = {
      id,
      refId: mat.id,
      type: "routine",
      title: mat.titulo,
      subtitle: `${mat.levels.length} niveles · ${mat.categoria}`,
      level: 1,
      kind: "tecnico",
      studyBlock: c.studyBlock,
      areaId: c.areaId,
      subAreaId: c.subAreaId,
      instrument: inferInstrumentFromText(`${mat.titulo} ${mat.descripcion}`)
    };
    buckets.get(c.areaId)?.get(c.subAreaId)?.push(entry);
    entryById[id] = entry;
    coveredRoutines.add(mat.id);
  }

  // 2. Classify 100% of 362 Sections (251 base + 111 Bergonzi chapters)
  for (const sec of ALL_SECTIONS) {
    const c = classifySection(sec);
    const id = `section:${sec.id}`;
    const entry: SyllabusEntry = {
      id,
      refId: sec.id,
      type: "section",
      title: sec.titulo,
      subtitle: `${sec.autor}${sec.vol ? ` · Vol. ${sec.vol}` : ""}`,
      level: clampDifficulty(sec.nivel),
      kind: c.kind,
      studyBlock: c.studyBlock,
      areaId: c.areaId,
      subAreaId: c.subAreaId,
      instrument: inferInstrumentFromText(`${sec.instrumento} ${sec.titulo}`)
    };
    buckets.get(c.areaId)?.get(c.subAreaId)?.push(entry);
    entryById[id] = entry;
    coveredSections.add(sec.id);
  }

  // 3. Classify 100% of 176 Glossary Concepts
  for (const concept of GLOSSARY_RICH_LIST) {
    const c = classifyConcept(concept);
    const id = `concept:${concept.id}`;
    const entry: SyllabusEntry = {
      id,
      refId: concept.id,
      type: "concept",
      title: concept.label,
      subtitle: `Concepto · ${concept.category}`,
      level: c.level,
      kind: c.kind,
      studyBlock: c.studyBlock,
      areaId: c.areaId,
      subAreaId: c.subAreaId,
      instrument: inferInstrumentFromText(`${concept.label} ${concept.def}`)
    };
    buckets.get(c.areaId)?.get(c.subAreaId)?.push(entry);
    entryById[id] = entry;
    coveredConcepts.add(concept.id);
  }

  const areas: SyllabusArea[] = AREA_BLUEPRINTS.map((bp) => {
    const subMap = buckets.get(bp.id)!;
    const subAreas: SyllabusSubArea[] = bp.subs
      .map((s) => ({
        id: s.id,
        title: s.title,
        entries: (subMap.get(s.id) ?? []).sort(
          (a, b) => a.level - b.level || a.title.localeCompare(b.title, "es")
        )
      }))
      .filter((s) => s.entries.length > 0);
    const totalCount = subAreas.reduce((sum, s) => sum + s.entries.length, 0);
    return {
      id: bp.id,
      number: bp.number,
      title: bp.title,
      shortTitle: bp.shortTitle,
      description: bp.description,
      defaultBlock: bp.defaultBlock,
      subAreas,
      totalCount
    };
  });

  const bergonziCount = ALL_SECTIONS.filter((s) => Boolean(s.vol)).length;

  return {
    areas,
    entryById,
    sectionCount: coveredSections.size,
    conceptCount: coveredConcepts.size,
    routineCount: coveredRoutines.size,
    totalSectionsInSource: ALL_SECTIONS.length,
    totalConceptsInSource: GLOSSARY_RICH_LIST.length,
    totalRoutinesInSource: ROUTINE_MATERIALS.length,
    bergonziCount
  };
}

export const SYLLABUS: BuiltSyllabus = buildSyllabus();
