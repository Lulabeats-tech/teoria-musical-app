import {
  APP_NAV_MAP,
  ORDERED_SECTION_IDS,
  RUTAS_ESTUDIO as RAW_RUTAS_ESTUDIO,
  type NavSection,
  type Pilar,
  type RutaEstudio
} from "../data/navMap";
import glossaryData from "../data/glossary.json";
import rawIndexData from "../data/rawIndex.json";
import sourcesData from "../data/sources.json";
import contentData from "../data/content.json";
import bergonziData from "../data/bergonzi.json";

export interface GlossaryEntry {
  id: string;
  def: string;
}

export type ConceptCategory =
  | "Acordes y Voicings"
  | "Melodía e Improvisación"
  | "Rearmonización y Armonía"
  | "Ritmo y Fraseo"
  | "Técnica e Instrumento"
  | "Arreglo y Contrapunto";

export interface RichGlossaryEntry extends GlossaryEntry {
  label: string;
  category: ConceptCategory;
  example: string;
  sectionIds: string[];
}

export interface CitationInfo {
  books: string[];
  citas: string[];
  conceptIds: string[];
}

export interface FullSection extends NavSection {
  id: string;
  categoriaOriginal: string;
  instrumentoOriginal: string;
  content: string;
  citations: CitationInfo | null;
  orderIndex: number;
  relacionados: string[];
}

interface BergonziChapterMeta extends NavSection {
  id: string;
  vol: number;
  categoriaOriginal: string;
  instrumentoOriginal: string;
  relacionados: string[];
}

interface BergonziPayload {
  chapters: BergonziChapterMeta[];
  content: Record<string, string>;
  citations: Record<string, CitationInfo>;
  shortToChapters: Record<string, string[]>;
}

const bergonzi = bergonziData as BergonziPayload;

const rawById = new Map<string, { instLabel: string; category: string }>();
(rawIndexData as Array<{ id: string; instLabel: string; category: string }>).forEach((r) => {
  rawById.set(r.id, { instLabel: r.instLabel, category: r.category });
});

const citationsMap = (sourcesData as { citationsBySection: Record<string, CitationInfo> }).citationsBySection;
const contentMap = contentData as Record<string, string>;

// Merge original 251 sections + 111 Bergonzi volume chapters = 362 unified sections
const baseSections: FullSection[] = ORDERED_SECTION_IDS.map((id, idx) => {
  const meta = APP_NAV_MAP[id];
  const raw = rawById.get(id);
  const linkedBergonzi = bergonzi.shortToChapters[id] ?? [];
  const mergedRel = Array.from(new Set([...(meta.relacionados ?? []), ...linkedBergonzi]));
  return {
    id,
    ...meta,
    categoriaOriginal: raw?.category ?? "General",
    instrumentoOriginal: raw?.instLabel ?? "General",
    content: contentMap[id] ?? "",
    citations: citationsMap[id] ?? null,
    orderIndex: idx,
    relacionados: mergedRel
  };
});

const bergonziSections: FullSection[] = bergonzi.chapters.map((ch, idx) => ({
  id: ch.id,
  titulo: ch.titulo,
  instrumento: ch.instrumento,
  pilar: ch.pilar,
  modo: ch.modo,
  nivel: ch.nivel,
  estilo: ch.estilo,
  autor: ch.autor,
  tags: ch.tags,
  resumen: ch.resumen,
  vol: ch.vol,
  categoriaOriginal: ch.categoriaOriginal,
  instrumentoOriginal: ch.instrumentoOriginal,
  content: bergonzi.content[ch.id] ?? "",
  citations: bergonzi.citations[ch.id] ?? null,
  orderIndex: baseSections.length + idx,
  relacionados: ch.relacionados ?? []
}));

export const ALL_SECTIONS: FullSection[] = [...baseSections, ...bergonziSections];

export const UNIFIED_NAV_MAP: Record<string, NavSection> = Object.fromEntries(
  ALL_SECTIONS.map((s) => [
    s.id,
    {
      titulo: s.titulo,
      instrumento: s.instrumento,
      pilar: s.pilar,
      modo: s.modo,
      nivel: s.nivel,
      estilo: s.estilo,
      autor: s.autor,
      tags: s.tags,
      resumen: s.resumen,
      relacionados: s.relacionados,
      vol: s.vol
    }
  ])
);

export const SECTION_BY_ID: Record<string, FullSection> = Object.fromEntries(
  ALL_SECTIONS.map((s) => [s.id, s])
);

export const BERGONZI_CHAPTER_IDS: string[] = bergonziSections.map((s) => s.id);
export const BERGONZI_SHORT_IDS: string[] = [
  "ritcon",
  "bgmot",
  "bgsin",
  "bgst",
  "bgcbl",
  "bgsos",
  "hextri",
  "ritmet"
];

// Validate all 6 study routes against UNIFIED_NAV_MAP so zero invalid IDs can cause empty screens
export const RUTAS_ESTUDIO: RutaEstudio[] = RAW_RUTAS_ESTUDIO.map((ruta) => {
  const rawSteps =
    ruta.id === "ruta_bergonzi_completa" ? BERGONZI_CHAPTER_IDS : ruta.pasos;
  const validSteps = rawSteps.filter((id) => Boolean(SECTION_BY_ID[id]));
  return {
    ...ruta,
    pasos: validSteps
  };
});

export const GLOSSARY_LIST: GlossaryEntry[] = glossaryData as GlossaryEntry[];
export const GLOSSARY_MAP: Record<string, string> = Object.fromEntries(
  GLOSSARY_LIST.map((g) => [g.id, g.def])
);

export const BIBLIOGRAPHY: string[] = (sourcesData as { bibliography: string[] }).bibliography;

// Cross-reference map: concept tag -> section IDs citing or tagged with it
export const SECTIONS_BY_CONCEPT: Record<string, string[]> = {};
for (const g of GLOSSARY_LIST) {
  SECTIONS_BY_CONCEPT[g.id] = [];
}
for (const s of ALL_SECTIONS) {
  const seen = new Set<string>([...s.tags, ...(s.citations?.conceptIds ?? [])]);
  for (const tag of seen) {
    if (!SECTIONS_BY_CONCEPT[tag]) SECTIONS_BY_CONCEPT[tag] = [];
    if (!SECTIONS_BY_CONCEPT[tag].includes(s.id)) SECTIONS_BY_CONCEPT[tag].push(s.id);
  }
}

// Human-friendly labels & categories for the 176 glossary concepts
const FRIENDLY_LABELS: Record<string, string> = {
  analisisfuncional: "Análisis funcional",
  acordesbarra: "Acordes con barra (slash)",
  acordepivote: "Acorde pivote",
  acusticaviento: "Acústica de vientos",
  agrupairreg: "Agrupamientos irregulares",
  anticipacion: "Anticipación",
  aproximaciones: "Aproximaciones cromáticas",
  armarprogresion: "Armar progresión",
  armonicos: "Armónicos",
  arpegioacorde: "Arpegio de acorde",
  arpegioextendido: "Arpegio extendido",
  bajoelectrico: "Bajo eléctrico",
  bajoacerc: "Bajo de acercamiento",
  barryharris: "Sistema Barry Harris",
  bateriatango: "Batería en el tango",
  bigband: "Big Band",
  blockchord: "Block chords",
  bloqueshearing: "Bloque Shearing",
  boogiewoogie: "Boogie-woogie",
  cadencias: "Cadencias",
  cadenciamodal: "Cadencia modal",
  candombe: "Candombe",
  celulamotivica: "Célula motívica",
  centrotonal: "Centro tonal temporario",
  chordmelody: "Chord melody",
  clave: "Clave",
  comping: "Comping",
  compperc: "Comping percusivo",
  contrapunto: "Contrapunto",
  contrapuntoinvertible: "Contrapunto invertible",
  contrabajoacordes: "Acordes en contrabajo",
  cpguit: "Contrapunto en guitarra",
  cuartal: "Armonía cuartal",
  cuartalinv: "Inversiones cuartales",
  cuerdasarco: "Cuerdas y arco",
  deanimprov: "Improvisación grupal (Dean)",
  decimasswing: "Décimas de swing",
  desplazamiento: "Desplazamiento métrico",
  diapasoninteractivo: "Diapasón interactivo",
  digitacionbajo: "Digitación de bajo",
  direccion: "Dirección orquestal",
  disenointervalico: "Diseño interválico",
  disposicionacordes: "Disposición de acordes",
  domsecundario: "Dominante secundario",
  doriocentrico: "Dorio-céntrico",
  drop2: "Voicing Drop 2",
  efectospercusionviolin: "Percusión del violín",
  enlaceacordes: "Enlace de acordes",
  escala4notas: "Escala de 4 notas",
  escalaporacorde: "Escala por acorde",
  escalasencadenadas: "Escalas encadenadas",
  escalasmenores: "Escalas menores",
  estructurasuperior: "Estructuras superiores",
  flamenco: "Flamenco",
  folkloreargentino: "Folklore argentino",
  formasolo: "Forma del solo",
  genealogia: "Genealogía rítmica",
  generosiiv: "II–V–I por géneros",
  goalnote: "Nota meta (goal note)",
  grupoarmonico: "Grupos armónicos",
  gtstriada: "Tríadas en guitarra",
  guidetone: "Notas guía (3ª y 7ª)",
  guitarratango: "Guitarra de tango",
  hexatonica: "Hexatónicas (pares de tríadas)",
  inflexionsax: "Inflexión en saxo",
  inversionacordes: "Inversión de acordes",
  lecturacifrado: "Lectura de cifrado",
  lengueta: "Lengüeta doble",
  lenguetadoble: "Expresión en lengüeta doble",
  lidiocromatico: "Concepto lidio-cromático",
  manouche: "Jazz manouche",
  masgeneros: "Patrones por género",
  matizsonoro: "Matiz sonoro y articulación",
  menuvoicings: "Menú de voicings",
  metales: "Familia de metales",
  metalesorq: "Metales orquestales",
  modalogyglosario: "Glosario modal",
  motivo: "Motivo",
  movfundamentales: "Movimiento de fundamentales",
  neosoul: "Neo soul",
  nivelestiempo: "Niveles de tiempo",
  notaevitada: "Nota evitada (avoid note)",
  notameta: "Nota meta",
  notasajenas: "Notas ajenas",
  orquestacion: "Orquestación",
  pardostriadas: "Pares de tríadas",
  patronesbateria: "Patrones de batería",
  patronesjazz: "Patrones de jazz y bebop",
  pentatonica: "Pentatónicas",
  pentgen: "Pentatónicas generadas",
  percusionorq: "Percusión orquestal",
  pianobrasileno: "Piano brasileño",
  pianojazzjoven: "Piano jazz (Peterson)",
  pianotango: "Piano de tango",
  preferenciascoltrane: "Preferencias de Coltrane",
  preguntarespuesta: "Pregunta y respuesta",
  rasguidos: "Rasguidos de guitarra",
  realirreal: "Acordes reales e irreales",
  ritmobebop: "Ritmo bebop (Parker)",
  ritmomelodico: "Ritmo melódico",
  ritmotango: "Ritmo de tango (3-3-2)",
  rutinapractica: "Rutina práctica",
  salsapiano: "Salsa y montuno",
  seriearmonica: "Serie armónica",
  sesentaacordes: "Las 60 tríadas",
  simetriaradial: "Simetría radial",
  sincopajazz: "Síncopa en jazz",
  sordinasmetales: "Sordinas de metales",
  sustitucion: "Sustitución armónica",
  sweep: "Sweep picking",
  tangoinstrumentos: "Tango: piano y guitarra",
  tappingbajo: "Tapping en bajo",
  tecbasica: "Técnica básica",
  tecnicapiano: "Técnica de piano",
  tecnicaviento: "Técnica de vientos",
  tensiones: "Tensiones",
  tetracordios: "Tetracordios",
  textura: "Textura de acompañamiento",
  tonalidadescercanas: "Tonalidades cercanas",
  triadasarea: "Tríadas de área",
  triadasbajo: "Tríadas en el bajo",
  vocesinternas: "Voces internas"
};

export const CONCEPT_CATEGORIES: ConceptCategory[] = [
  "Acordes y Voicings",
  "Melodía e Improvisación",
  "Rearmonización y Armonía",
  "Ritmo y Fraseo",
  "Técnica e Instrumento",
  "Arreglo y Contrapunto"
];

function inferConceptLabel(id: string): string {
  if (FRIENDLY_LABELS[id]) return FRIENDLY_LABELS[id];
  return id
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .replace(/_/g, " ")
    .replace(/^./, (c) => c.toUpperCase());
}

function inferConceptCategory(id: string, def: string): ConceptCategory {
  const txt = `${id} ${def}`.toLowerCase();
  if (/orquest|big\s*band|contrapunto|batuta|direcci|metal|sordina|leng[uü]eta|clarinete|cuerda|arco|timbal|percus|arreglo|balance|soli|sala/.test(txt)) {
    return "Arreglo y Contrapunto";
  }
  if (/ritm|clave|s[ií]ncopa|hemiola|polirr|anticipaci|desplazamiento|agrupamiento|nivel.*tiempo|bater|tango|folklore|candombe|salsa|montuno|flamenco|brasil|garfo|zamba|chacarera|3-3-2|fraseo|pregunta/.test(txt)) {
    return "Ritmo y Fraseo";
  }
  if (/voicing|drop\s*2|drop\s*3|comping|block\s*chord|shearing|cuartal|disposici|chord\s*melody|textura|d[eé]cima|voces\s*internas|barra|slash|tensi|tr[ií]ada|60\s*acordes|sesenta|estructura\s*sup|pares\s*de\s*tr/.test(txt)) {
    return "Acordes y Voicings";
  }
  if (/rearmon|armon|cadenc|funci|dominante|sustituci|intercambio|pivote|cifrado|fundamental|tonalidad|menor.*mel|menor.*arm|real.*irreal|grupo.*armon|lidiocrom|simetr/.test(txt)) {
    return "Rearmonización y Armonía";
  }
  if (/guitarr|diapas|bajo|contrabajo|tapping|sweep|manouche|rasguido|p[uú]a|bordoneo|digitaci|t[eé]cnica|piano|rutina|inflexi|matiz|ac[uú]stica|viento/.test(txt)) {
    return "Técnica e Instrumento";
  }
  return "Melodía e Improvisación";
}

function inferConceptExample(id: string, sectionIds: string[]): string {
  const firstSec = sectionIds.map((sid) => SECTION_BY_ID[sid]).find(Boolean);
  if (firstSec) {
    const lineMatch = firstSec.content
      .split(/\r?\n/)
      .map((l) => l.trim())
      .find(
        (l) =>
          l.length > 22 &&
          l.length < 180 &&
          /(ejemplo|ej\.|en do|dm7|g7|cmaj7|c7|c–|i–iv|ii–v|d\/c|→|tr[ií]ada|1\s*[–·-]\s*3)/i.test(l)
      );
    if (lineMatch) {
      return lineMatch.replace(/^[-•*#]+\s*/, "").replace(/\*\*/g, "");
    }
    return `Aplicado en «${firstSec.titulo}»: ${firstSec.resumen}`;
  }
  return `Concepto de referencia (${inferConceptLabel(id)}) vinculado al estudio teórico y práctico.`;
}

export const GLOSSARY_RICH_LIST: RichGlossaryEntry[] = GLOSSARY_LIST.map((g) => {
  const sectionIds = SECTIONS_BY_CONCEPT[g.id] ?? [];
  return {
    ...g,
    label: inferConceptLabel(g.id),
    category: inferConceptCategory(g.id, g.def),
    example: inferConceptExample(g.id, sectionIds),
    sectionIds
  };
});

export const GLOSSARY_RICH_MAP: Record<string, RichGlossaryEntry> = Object.fromEntries(
  GLOSSARY_RICH_LIST.map((g) => [g.id, g])
);

export const UNIQUE_AUTHORS: string[] = Array.from(
  new Set(ALL_SECTIONS.map((s) => s.autor))
).sort((a, b) => a.localeCompare(b, "es"));

export const PILAR_COUNTS: Record<Pilar, number> = ALL_SECTIONS.reduce(
  (acc, s) => {
    acc[s.pilar] = (acc[s.pilar] ?? 0) + 1;
    return acc;
  },
  {} as Record<Pilar, number>
);

// Practice preset inference for "Practicar este tema ahora"
export interface PracticeConfig {
  tab: "oido" | "piano" | "ritmo" | "progresiones" | "celulas";
  explorerMode?: "acorde" | "escala";
  rootPc?: number;
  presetId?: string;
  progressionId?: string;
  cellId?: string;
  bpm?: number;
  timeSig?: 3 | 4 | 5 | 7;
  label?: string;
  viewMode?: "piano" | "diapason" | "ambos";
  earCategory?: "intervalos" | "acordes" | "cadencias";
  earLevel?: "basico" | "completo";
}

export function inferPracticePresetFromConcept(entry: RichGlossaryEntry): PracticeConfig {
  const firstSec = entry.sectionIds.map((id) => SECTION_BY_ID[id]).find(Boolean);
  if (firstSec) return { ...inferPracticePreset(firstSec), label: `Concepto: ${entry.label}` };
  const t = `${entry.id} ${entry.label} ${entry.def}`.toLowerCase();
  if (/terceras|3as\s+diat/.test(t)) return { tab: "celulas", cellId: "diat_3rds_maj", rootPc: 0, label: `Concepto: ${entry.label}` };
  if (/barry\s*harris|6.*dismin/.test(t)) return { tab: "piano", explorerMode: "escala", presetId: "bh_maj6dim", rootPc: 0, label: `Concepto: ${entry.label}` };
  if (/hexat|tr[ií]ada/.test(t)) return { tab: "celulas", cellId: "b7_dc", rootPc: 0, label: `Concepto: ${entry.label}` };
  if (/ritm|clave|tango|s[ií]ncopa/.test(t)) return { tab: "ritmo", timeSig: 4, bpm: 108, rootPc: 0, label: `Concepto: ${entry.label}` };
  if (/cadenc|funci/.test(t)) return { tab: "oido", earCategory: "cadencias", earLevel: "completo", rootPc: 0, label: `Concepto: ${entry.label}` };
  if (/voicing|drop|cuartal|tensi/.test(t)) return { tab: "piano", explorerMode: "acorde", presetId: "maj9", rootPc: 0, label: `Concepto: ${entry.label}` };
  return { tab: "piano", explorerMode: "escala", presetId: "dorian", rootPc: 0, label: `Concepto: ${entry.label}` };
}

export function inferPracticePreset(sec: FullSection): PracticeConfig {
  const text = `${sec.titulo} ${sec.resumen} ${sec.tags.join(" ")}`.toLowerCase();
  const isGuitar = sec.instrumento.includes("guitarra") && !sec.instrumento.includes("piano");
  const isBass = sec.instrumento.includes("bajo") && !sec.instrumento.includes("piano");
  const viewMode: "piano" | "diapason" | "ambos" = isGuitar || isBass ? "ambos" : "ambos";

  // Root detection (avoid false hits on Spanish word "re")
  let rootPc = 0; // Do default
  if (/\b(g7|gΔ|gm7|en\s+sol)\b/.test(text)) rootPc = 7;
  else if (/\b(f7|f#|fΔ|fm7|en\s+fa)\b/.test(text)) rootPc = 5;
  else if (/\b(d7|d\/c|dm7|en\s+re)\b/.test(text)) rootPc = 2;
  else if (/\b(si♭|bb|b♭)\b/.test(text)) rootPc = 10;
  else if (/\b(mi♭|eb|e♭)\b/.test(text)) rootPc = 3;

  // 1. Specific diatonic / interval / melodic cell exercises FIRST
  if (/terceras\s+diat|en\s+terceras|monk\s+moves|pasos\s+crom[aá]ticos\s+entre\s+terceras/.test(text)) {
    const cellId = /menor\s+mel[oó]d/.test(text)
      ? "diat_3rds_melmin"
      : /d[oó]ric/.test(text)
      ? "diat_3rds_dorian"
      : /menor/.test(text)
      ? "diat_3rds_min"
      : "diat_3rds_maj";
    return {
      tab: "celulas",
      cellId,
      rootPc,
      bpm: 88,
      viewMode,
      label: `Terceras diatónicas · ${sec.titulo}`
    };
  }
  if (/sextas\s+diat|en\s+sextas/.test(text)) {
    return { tab: "celulas", cellId: "diat_6ths_maj", rootPc, bpm: 84, viewMode, label: `Sextas diatónicas · ${sec.titulo}` };
  }
  if (/grupos\s+de\s+4|cuatrillos\s+diat/.test(text)) {
    return { tab: "celulas", cellId: "diat_groups4_maj", rootPc, bpm: 92, viewMode, label: `Grupos de 4 notas · ${sec.titulo}` };
  }
  if (/hexat|pares\s+de\s+tr[ií]adas|d\/c|f#\/c|b♭\/cm/.test(text)) {
    const cellId = /f#\/c|tritono/.test(text) ? "b7_fsc" : /b♭\/cm|d[oó]ric/.test(text) ? "b7_bbcm" : "b7_dc";
    return { tab: "celulas", cellId, rootPc, bpm: 92, viewMode, label: `Hexatónica / Par de tríadas · ${sec.titulo}` };
  }
  if (/bergonzi\s+vol\.\s*5|disenointervalico|salto\s+fijo/.test(text)) {
    return { tab: "celulas", cellId: "b5_int1", rootPc, bpm: 96, viewMode, label: `Patrón interválico · ${sec.titulo}` };
  }
  if (/1-2-3-5|1–2–3–5|bergonzi\s+vol\.\s*1|permutaci/.test(text)) {
    const cellId = /3-5-7-9|3–5–7–9/.test(text) ? "b1_3579" : /2-3-5-1/.test(text) ? "b1_2351" : "b1_1235";
    return { tab: "celulas", cellId, rootPc, bpm: 96, viewMode, label: `Célula Bergonzi · ${sec.titulo}` };
  }

  // 2. Barry Harris 6th diminished scale (exact scale, not dimhw!)
  if (/barry\s*harris|6[ªa]\s+disminuid/.test(text)) {
    const presetId = /menor|m6/.test(text) ? "bh_min6dim" : "bh_maj6dim";
    return { tab: "piano", explorerMode: "escala", rootPc, presetId, viewMode, label: `Barry Harris 6ª dism. · ${sec.titulo}` };
  }

  // 3. Rhythm / Metronome
  if (/hemiola|5\/4|7\/4|ritmomelodico|corridas|polirr|time\s+zone|tango.*3-3-2|ritmtg|\bbater[ií]a\b/.test(text)) {
    const timeSig: 3 | 4 | 5 | 7 = /5\/4/.test(text) ? 5 : /7\/4/.test(text) ? 7 : /3\/4|zamba|vals/.test(text) ? 3 : 4;
    const bpm = /tango/.test(text) ? 116 : /bebop|fast/.test(text) ? 160 : 104;
    return {
      tab: "ritmo",
      rootPc,
      bpm,
      timeSig,
      label: `${timeSig}/4 a ${bpm} BPM · ${sec.titulo}`
    };
  }

  // 4. Ear training (tight word boundaries)
  if (/\bo[ií]do\b|\bcadencias?\b|\ban[aá]lisis\s+funcional\b|\bmovimiento\s+de\s+fundamentales\b/.test(text)) {
    const earCategory = /\bcadencias?\b/.test(text) ? "cadencias" : /\bacordes\b/.test(text) ? "acordes" : "intervalos";
    return {
      tab: "oido",
      earCategory,
      earLevel: sec.nivel >= 2 ? "completo" : "basico",
      rootPc,
      label: `Entrenamiento auditivo (${earCategory}) · ${sec.titulo}`
    };
  }

  // 5. Progressions / Backing tracks
  if (/ii[–-]v[–-]i|blues|rearmon|sustituc|intercambio\s+modal|comping|walking|turnaround|progresi|c[ií]rculo|tango/.test(text)) {
    const progressionId = /tango/.test(text)
      ? "tango_minor"
      : /blues/.test(text)
      ? "blues_jazz"
      : /menor|ii°|iiø/.test(text)
      ? "ii_v_i_min"
      : /turnaround/.test(text)
      ? "turnaround"
      : /intercambio|modal/.test(text)
      ? "modal_dorian"
      : "ii_v_i_maj";
    return {
      tab: "progresiones",
      rootPc,
      progressionId,
      bpm: 112,
      label: `Backing track · ${sec.titulo}`
    };
  }

  // 6. Specific scales
  if (/pentat/.test(text)) {
    return { tab: "piano", explorerMode: "escala", rootPc, presetId: "pentmin", viewMode, label: `Pentatónica · ${sec.titulo}` };
  }
  if (/bebop|bop\s+scale/.test(text)) {
    return { tab: "piano", explorerMode: "escala", rootPc, presetId: "bebopdom", viewMode, label: `Escala bebop · ${sec.titulo}` };
  }
  if (/d[oó]ric/.test(text)) {
    return { tab: "piano", explorerMode: "escala", rootPc, presetId: "dorian", viewMode, label: `Modo dórico · ${sec.titulo}` };
  }
  if (/frigi|flamenco/.test(text)) {
    return { tab: "piano", explorerMode: "escala", rootPc, presetId: "phrygian", viewMode, label: `Modo frigio · ${sec.titulo}` };
  }
  if (/lidi/.test(text)) {
    return { tab: "piano", explorerMode: "escala", rootPc, presetId: "lydian", viewMode, label: `Modo lidio · ${sec.titulo}` };
  }
  if (/mixolid/.test(text)) {
    return { tab: "piano", explorerMode: "escala", rootPc, presetId: "mixolydian", viewMode, label: `Modo mixolidio · ${sec.titulo}` };
  }
  if (/locri/.test(text)) {
    return { tab: "piano", explorerMode: "escala", rootPc, presetId: "locrian", viewMode, label: `Modo locrio · ${sec.titulo}` };
  }
  if (/menor\s+mel[oó]dic/.test(text)) {
    return { tab: "piano", explorerMode: "escala", rootPc, presetId: "melmin", viewMode, label: `Menor melódica · ${sec.titulo}` };
  }
  if (/menor\s+arm[oó]nic/.test(text)) {
    return { tab: "piano", explorerMode: "escala", rootPc, presetId: "harmmin", viewMode, label: `Menor armónica · ${sec.titulo}` };
  }
  if (/disminuid/.test(text)) {
    return { tab: "piano", explorerMode: "escala", rootPc, presetId: "dimhw", viewMode, label: `Disminuida S–T · ${sec.titulo}` };
  }
  if (/aumentad/.test(text)) {
    return { tab: "piano", explorerMode: "escala", rootPc, presetId: "augmented", viewMode, label: `Aumentada simétrica · ${sec.titulo}` };
  }

  // 7. Chords / Voicings (NO blind catch-all on bare "piano"/"guitar"!)
  if (/cuartal/.test(text)) {
    return { tab: "piano", explorerMode: "acorde", rootPc, presetId: "quartal", viewMode, label: `Voicing cuartal · ${sec.titulo}` };
  }
  if (/alterad|\b7alt\b|estructura.*sup|\bust\b/.test(text)) {
    return { tab: "piano", explorerMode: "acorde", rootPc, presetId: "7alt", viewMode, label: `Dominante alterado · ${sec.titulo}` };
  }
  if (/m7[♭b]5|semidismin/.test(text)) {
    return { tab: "piano", explorerMode: "acorde", rootPc, presetId: "m7b5", viewMode, label: `Acorde m7♭5 · ${sec.titulo}` };
  }
  if (/voicing|drop\s*2|drop\s*3|block\s*chord|c[aá]scara|shell|tr[ií]ada/.test(text)) {
    return { tab: "piano", explorerMode: "acorde", rootPc, presetId: "maj9", viewMode, label: `Voicing Maj9 · ${sec.titulo}` };
  }

  return {
    tab: "piano",
    explorerMode: "escala",
    rootPc,
    presetId: "ionian",
    viewMode,
    label: sec.titulo
  };
}

export function buildOrderedExportJS(): string {
  const lines: string[] = [
    `// Ordenado pedagógicamente (${ALL_SECTIONS.length} secciones: 251 base + ${bergonziSections.length} Bergonzi Vol. 1–7)`,
    "const APP_NAV_MAP = {"
  ];
  ALL_SECTIONS.forEach((o, i) => {
    const comma = i < ALL_SECTIONS.length - 1 ? "," : "";
    lines.push(
      `  ${JSON.stringify(o.id)}: { titulo: ${JSON.stringify(o.titulo)}, instrumento: ${JSON.stringify(o.instrumento)}, pilar: ${JSON.stringify(o.pilar)}, modo: ${JSON.stringify(o.modo)}, nivel: ${o.nivel}, estilo: ${JSON.stringify(o.estilo)}, autor: ${JSON.stringify(o.autor)}, tags: ${JSON.stringify(o.tags)}, resumen: ${JSON.stringify(o.resumen)}, relacionados: ${JSON.stringify(o.relacionados)} }${comma}`
    );
  });
  lines.push("};");
  lines.push("");
  lines.push("const RUTAS_ESTUDIO = [");
  RUTAS_ESTUDIO.forEach((r, i) => {
    const comma = i < RUTAS_ESTUDIO.length - 1 ? "," : "";
    lines.push(
      `  { id: ${JSON.stringify(r.id)}, titulo: ${JSON.stringify(r.titulo)}, descripcion: ${JSON.stringify(r.descripcion)}, pasos: ${JSON.stringify(r.pasos)} }${comma}`
    );
  });
  lines.push("];");
  return lines.join("\n");
}
