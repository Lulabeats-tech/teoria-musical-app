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
import { resolveReadingContentDomain } from "./topicToCabinMapper";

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
  tab: "oido" | "piano" | "diapason" | "ritmo" | "progresiones" | "celulas";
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
  focusInstrument?: "piano" | "guitar" | "bass" | "melodic" | "theory";
  fretInstrument?: "guitar_6" | "guitar_7" | "drop_d" | "bass_4" | "bass_5";
  fretSystem?:
    | "all_neck"
    | "pos_1"
    | "pos_2"
    | "pos_3"
    | "pos_4"
    | "pos_5"
    | "pos_6"
    | "pos_7"
    | "diag_tl_br"
    | "diag_tr_bl"
    | "horiz_1"
    | "horiz_2"
    | "set_123"
    | "set_234"
    | "set_345"
    | "set_456"
    | "set_1234"
    | "set_2345"
    | "set_3456"
    | "set_skip"
    | "bass_low_pos"
    | "bass_octaves";
  guitarVoicingFamily?: "triads" | "drop2" | "drop3" | "drop24" | "system_v";
  guitarStringSet?: "1-2-3" | "2-3-4" | "3-4-5" | "4-5-6" | "1-2-3-4" | "2-3-4-5" | "3-4-5-6" | "skip";
  bassStyle?: "electric_1fpf" | "upright_simandl";
  bassHarmonyPreset?: "tenths" | "shell_high" | "guide_tones" | "walking";
  pianoVoicingMode?: "standard" | "drop2" | "drop3" | "lh_rh_split" | "shell" | "rootless_a" | "rootless_b" | "moody";
  pianoScaleApproach?:
    | "one_hand"
    | "two_hands_parallel"
    | "parallel_tenths"
    | "two_hands_contrary"
    | "canon_2beats"
    | "cross_speed_2_1"
    | "thirds_sixths_tenths";
  movementPattern?: "linear_up_down" | "thirds_step_up_down" | "thirds_all_up_then_down" | "broken_chords_up_down";
  melodicTransposition?: "C" | "Bb" | "Eb" | "F";
  melodicApproach?: "arpeggios" | "permutations" | "guide_tones" | "bergonzi" | "barry_harris" | "lefkowitz";
  voicingTool?: "universal" | "piano88" | "diapason" | "goodrick" | "fingering" | "flashcards" | "drop_legacy";
  improTool?: "celulas" | "progresiones" | "backing" | "cancionero";
  melodicViewMode?: "celulas" | "generador" | "abc";
  ritmoViewMode?: "radar" | "subdivisiones" | "desplaza" | "claves" | "bombometro" | "corporal" | "rasgueo" | "dictado";
  oidoTool?: "funcional" | "funciones" | "clasico" | "gimnasio" | "transcribir" | "solfeo" | "en_vivo" | "fsrs" | "eq" | "stems";
  group?: "voicings" | "impro" | "ritmo" | "oido" | "cuaderno";
  toolId?: string;
  preserveInstrument?: boolean;
  sourceSectionId?: string;
  sourceTitle?: string;
  practiceGuide?: string;
}

function detectRootPc(text: string): number {
  if (/\b(g7|gΔ|gm7|gmaj7|en\s+sol|sol\s+mayor|sol\s+menor)\b/.test(text)) return 7;
  if (/\b(f7|f#|fΔ|fm7|en\s+fa|fa\s+mayor|fa\s+menor)\b/.test(text)) return 5;
  if (/\b(d7|d\/c|dm7|en\s+re|re\s+d[oó]rico|re\s+menor)\b/.test(text)) return 2;
  if (/\b(a7|am7|aΔ|en\s+la|la\s+menor)\b/.test(text)) return 9;
  if (/\b(e7|em7|eΔ|en\s+mi|mi\s+menor)\b/.test(text)) return 4;
  if (/\b(si♭|bb|b♭)\b/.test(text)) return 10;
  if (/\b(mi♭|eb|e♭)\b/.test(text)) return 3;
  if (/\b(la♭|ab|a♭)\b/.test(text)) return 8;
  return 0;
}

function detectTransposition(text: string): "C" | "Bb" | "Eb" | "F" {
  if (/\b(saxo\s*alto|saxof[oó]n\s*alto|saxo\s*bar[ií]tono|mi♭|eb|e♭)\b/.test(text)) return "Eb";
  if (/\b(corno\s*franc[eé]s|trompa|en\s+fa)\b/.test(text)) return "F";
  if (/\b(trompeta|clarinete|saxo\s*tenor|tenor|soprano|si♭|bb|b♭)\b/.test(text)) return "Bb";
  return "C";
}

function detectScalePreset(text: string): { presetId: string; label: string } | null {
  if (/barry\s*harris|6[ªa]\s+disminuid/.test(text)) {
    return { presetId: /menor|m6/.test(text) ? "bh_min6dim" : "bh_maj6dim", label: "Barry Harris 6ª disminuida" };
  }
  if (/lidia?\s+dominante|lidio\s*[♭b]7|bart[oó]k/.test(text)) return { presetId: "lyddom", label: "Lidia dominante" };
  if (/alterad|superlocri/.test(text)) return { presetId: "altered", label: "Escala alterada" };
  if (/frigia?\s+dominante|espa[nñ]ola/.test(text)) return { presetId: "phrygdom", label: "Frigia dominante" };
  if (/tonos\s+enteros|hex[aá]tona/.test(text)) return { presetId: "wholetone", label: "Tonos enteros" };
  if (/bebop\s+mayor/.test(text)) return { presetId: "bebopmaj", label: "Escala bebop mayor" };
  if (/bebop\s+menor|bebop\s+d[oó]ric/.test(text)) return { presetId: "bebopmin", label: "Escala bebop menor" };
  if (/bebop|bop\s+scale/.test(text)) return { presetId: "bebopdom", label: "Escala bebop dominante" };
  if (/pentat[oó]nica\s+mayor/.test(text)) return { presetId: "pentmaj", label: "Pentatónica mayor" };
  if (/pentat/.test(text)) return { presetId: "pentmin", label: "Pentatónica menor" };
  if (/\bblues\b/.test(text)) return { presetId: "blues", label: "Escala blues" };
  if (/d[oó]ric/.test(text)) return { presetId: "dorian", label: "Modo dórico" };
  if (/frigi|flamenc/.test(text)) return { presetId: "phrygian", label: "Modo frigio" };
  if (/lidi|russell|lidiocrom/.test(text)) return { presetId: "lydian", label: "Modo lidio" };
  if (/mixolid/.test(text)) return { presetId: "mixolydian", label: "Modo mixolidio" };
  if (/locri/.test(text)) return { presetId: "locrian", label: "Modo locrio" };
  if (/e[oó]lic|menor\s+natural/.test(text)) return { presetId: "aeolian", label: "Modo eólico" };
  if (/menor\s+mel[oó]dic/.test(text)) return { presetId: "melmin", label: "Menor melódica" };
  if (/menor\s+arm[oó]nic/.test(text)) return { presetId: "harmmin", label: "Menor armónica" };
  if (/mayor\s+arm[oó]nic/.test(text)) return { presetId: "harmmaj", label: "Mayor armónica" };
  if (/disminuid|octat[oó]nic/.test(text)) return { presetId: "dimhw", label: "Disminuida S–T" };
  if (/aumentad/.test(text)) return { presetId: "augmented", label: "Aumentada simétrica" };
  return null;
}

function detectChordPreset(text: string): { presetId: string; label: string } | null {
  if (/cuartal|so\s*what/.test(text)) return { presetId: "quartal", label: "Voicing cuartal" };
  if (/alterad|\b7alt\b|estructura.*sup|\bust\b/.test(text)) return { presetId: "7alt", label: "Dominante alterado" };
  if (/m7[♭b]5|semidismin/.test(text)) return { presetId: "m7b5", label: "Acorde m7♭5" };
  if (/°7|disminuido\s*7|dim7/.test(text)) return { presetId: "dim7", label: "Acorde °7" };
  if (/\bm9\b/.test(text)) return { presetId: "m9", label: "Voicing m9" };
  if (/maj9|9[ªa]/.test(text)) return { presetId: "maj9", label: "Voicing Maj9" };
  if (/maj7|Δ7/.test(text)) return { presetId: "maj7", label: "Acorde Maj7" };
  if (/m7/.test(text)) return { presetId: "m7", label: "Acorde m7" };
  if (/dominante|v7|\b7\b/.test(text)) return { presetId: "dom7", label: "Dominante 7" };
  if (/drop\s*2|drop\s*3|drop\s*2\+4|sistema\s*v|ted\s*greene|c[aá]scara|shell|rootless/.test(text)) {
    return { presetId: "maj7", label: "Voicing 4 notas (Drop/Sistema V)" };
  }
  if (/tr[ií]ada\s+menor/.test(text)) return { presetId: "min", label: "Tríada menor" };
  if (/tr[ií]ada/.test(text)) return { presetId: "maj", label: "Tríada mayor" };
  if (/voicing|block\s*chord|moody|comping|cifrado|acorde/.test(text)) {
    return { presetId: "maj9", label: "Voicings y drops" };
  }
  return null;
}

export function inferPracticePresetFromConcept(entry: RichGlossaryEntry): PracticeConfig {
  const firstSec = entry.sectionIds.map((id) => SECTION_BY_ID[id]).find(Boolean);
  if (firstSec) {
    return {
      ...inferPracticePreset(firstSec),
      label: `Concepto: ${entry.label}`,
      sourceTitle: entry.label
    };
  }
  const t = `${entry.id} ${entry.label} ${entry.def}`.toLowerCase();
  const rootPc = detectRootPc(t);
  const domainRoute = resolveReadingContentDomain({
    title: entry.label,
    category: entry.category,
    blockText: entry.def,
    conceptIds: [entry.id],
  });
  if (domainRoute && domainRoute.domain !== "voicings") {
    return {
      tab: domainRoute.tab,
      improTool: domainRoute.improTool,
      melodicViewMode: domainRoute.melodicViewMode,
      melodicApproach: domainRoute.melodicApproach,
      cellId: domainRoute.cellId,
      ritmoViewMode: domainRoute.ritmoViewMode,
      oidoTool: domainRoute.oidoTool,
      earCategory: domainRoute.earCategory,
      bpm: domainRoute.bpm,
      rootPc,
      preserveInstrument: true,
      sourceTitle: entry.label,
      practiceGuide: domainRoute.practiceGuide,
      label: `Concepto: ${entry.label}`,
    };
  }
  if (/terceras|3as\s+diat/.test(t)) {
    return {
      tab: "celulas",
      improTool: "celulas",
      melodicViewMode: "celulas",
      cellId: "int_3rds",
      rootPc,
      preserveInstrument: true,
      melodicApproach: "arpeggios",
      sourceTitle: entry.label,
      practiceGuide: "Ejecutá las terceras diatónicas cuidando ligado y digitación pareja.",
      label: `Concepto: ${entry.label}`
    };
  }
  const scaleHit = detectScalePreset(t);
  if (scaleHit) {
    return {
      tab: "piano",
      voicingTool: "piano88",
      explorerMode: "escala",
      presetId: scaleHit.presetId,
      rootPc,
      preserveInstrument: true,
      sourceTitle: entry.label,
      practiceGuide: `Practicá ${scaleHit.label} en las tonalidades del ciclo.`,
      label: `Concepto: ${entry.label}`
    };
  }
  const chordHit = detectChordPreset(t);
  if (chordHit) {
    return {
      tab: "piano",
      voicingTool: "universal",
      explorerMode: "acorde",
      presetId: chordHit.presetId,
      rootPc,
      preserveInstrument: true,
      pianoVoicingMode: /drop\s*3/.test(t) ? "drop3" : /drop\s*2/.test(t) ? "drop2" : /shell/.test(t) ? "shell" : /moody/.test(t) ? "moody" : "rootless_a",
      sourceTitle: entry.label,
      practiceGuide: "Explorá el reparto LH/RH y la conducción mínima hacia el siguiente acorde.",
      label: `Concepto: ${entry.label}`
    };
  }
  if (/hexat|tr[ií]ada\s+superp/.test(t)) {
    return {
      tab: "celulas",
      improTool: "celulas",
      melodicViewMode: "celulas",
      cellId: "wp_triad_d_c",
      rootPc,
      preserveInstrument: true,
      sourceTitle: entry.label,
      practiceGuide: "Alterná la tríada base con su tríada superior en tres tonalidades.",
      label: `Concepto: ${entry.label}`
    };
  }
  if (/cadenc|funci|o[ií]do/.test(t)) {
    return {
      tab: "oido",
      earCategory: "cadencias",
      earLevel: "completo",
      rootPc,
      sourceTitle: entry.label,
      practiceGuide: "Cantá la fundamental y las notas guía antes de marcar tu respuesta.",
      label: `Concepto: ${entry.label}`
    };
  }
  return {
    tab: "piano",
    explorerMode: "escala",
    presetId: "dorian",
    rootPc,
    sourceTitle: entry.label,
    practiceGuide: `Trabajá "${entry.label}" en modo práctico.`,
    label: `Concepto: ${entry.label}`
  };
}

export function inferPracticePresetFromBook(
  bookTitle: string,
  author?: string,
  sectionIds: string[] = []
): PracticeConfig {
  const firstSec = sectionIds.map((id) => SECTION_BY_ID[id]).find(Boolean);
  if (firstSec) {
    const base = inferPracticePreset(firstSec);
    return {
      ...base,
      label: `${bookTitle} · ${firstSec.titulo}`,
      sourceTitle: `${bookTitle}${author ? ` (${author})` : ""}`,
      practiceGuide:
        base.practiceGuide ??
        `Practicá el enfoque de ${author ?? bookTitle} directamente en la cabina.`
    };
  }
  const text = `${bookTitle} ${author ?? ""}`.toLowerCase();
  const rootPc = detectRootPc(text);
  const isGuitar = /guitar|greene|leavitt|crespo|kingstone|chord chemistry/.test(text);
  const isBass = /bass|bajo|contrabajo|friedland|simandl|willis|del puerto/.test(text);
  const isMelodic = /bergonzi|lefkowitz|arban|trompeta|saxo|flauta|clarinete|violin|cello|adler|viento/.test(text);

  if (isGuitar) {
    const chord = detectChordPreset(text);
    const scale = detectScalePreset(text);
    return {
      tab: "diapason",
      viewMode: "diapason",
      focusInstrument: "guitar",
      fretInstrument: "guitar_6",
      explorerMode: chord ? "acorde" : "escala",
      presetId: chord?.presetId ?? scale?.presetId ?? ( /greene|leavitt/.test(text) ? "maj7" : "dorian"),
      guitarVoicingFamily: /drop\s*3/.test(text) ? "drop3" : /greene|sistema\s*v/.test(text) ? "system_v" : "drop2",
      guitarStringSet: "1-2-3-4",
      fretSystem: /leavitt/.test(text) ? "pos_1" : "diag_tl_br",
      rootPc,
      sourceTitle: bookTitle,
      practiceGuide: "Recorré las inversiones por set de cuerdas o alterná posiciones verticales y diagonales en el mástil de 6 cuerdas.",
      label: bookTitle
    };
  }

  if (isBass) {
    return {
      tab: "diapason",
      viewMode: "diapason",
      focusInstrument: "bass",
      fretInstrument: "bass_4",
      explorerMode: /walking|friedland/.test(text) ? "escala" : "acorde",
      presetId: /walking|friedland/.test(text) ? "mixolydian" : "m7",
      fretSystem: /simandl/.test(text) ? "bass_low_pos" : "bass_octaves",
      bassStyle: /simandl|contrabajo/.test(text) ? "upright_simandl" : "electric_1fpf",
      bassHarmonyPreset: /walking|friedland/.test(text) ? "walking" : "tenths",
      rootPc,
      sourceTitle: bookTitle,
      practiceGuide: "Practicá digitación limpia (1-2-4 o 1-2-3-4) y conducí fundamentales con notas guía.",
      label: bookTitle
    };
  }

  const domainRoute = resolveReadingContentDomain({
    title: bookTitle,
    author,
  });
  if (domainRoute && domainRoute.domain !== "voicings") {
    return {
      tab: domainRoute.tab,
      improTool: domainRoute.improTool,
      melodicViewMode: domainRoute.melodicViewMode,
      melodicApproach: domainRoute.melodicApproach,
      cellId: domainRoute.cellId,
      ritmoViewMode: domainRoute.ritmoViewMode,
      oidoTool: domainRoute.oidoTool,
      earCategory: domainRoute.earCategory,
      bpm: domainRoute.bpm ?? 94,
      rootPc,
      preserveInstrument: true,
      melodicTransposition: detectTransposition(text),
      sourceTitle: `${bookTitle}${author ? ` (${author})` : ""}`,
      practiceGuide: domainRoute.practiceGuide,
      label: bookTitle,
    };
  }

  if (isMelodic) {
    const transp = detectTransposition(text);
    return {
      tab: "celulas",
      improTool: "celulas",
      melodicViewMode: "celulas",
      preserveInstrument: true,
      melodicTransposition: transp,
      melodicApproach: /lefkowitz/.test(text) ? "lefkowitz" : /bergonzi/.test(text) ? "bergonzi" : "arpeggios",
      cellId: /vol\.?\s*7|triad/.test(text) ? "wp_triad_d_c" : /vol\.?\s*5/.test(text) ? "diorio_skips_4ths" : "bg_v1_perm_1234",
      rootPc,
      bpm: 92,
      sourceTitle: bookTitle,
      practiceGuide: "Elegí tu transposición (Do, Si♭, Mi♭ o Fa) y practicá la línea con lectura en partitura.",
      label: bookTitle
    };
  }

  const scale = detectScalePreset(text);
  const chord = detectChordPreset(text);
  return {
    tab: "piano",
    focusInstrument: "piano",
    explorerMode: chord ? "acorde" : "escala",
    presetId: chord?.presetId ?? scale?.presetId ?? "maj9",
    pianoVoicingMode: chord ? "rootless_a" : "standard",
    rootPc,
    sourceTitle: bookTitle,
    practiceGuide: `Practicá el material de ${bookTitle} repartiendo voces o probando sus escalas.`,
    label: bookTitle
  };
}

export function inferPracticePreset(sec: FullSection): PracticeConfig {
  const text = `${sec.titulo} ${sec.autor} ${sec.resumen} ${sec.categoriaOriginal} ${sec.tags.join(" ")}`.toLowerCase();
  const rootPc = detectRootPc(text);

  const isGuitar =
    (sec.instrumento.includes("guitarra") && !sec.instrumento.includes("piano")) ||
    /\b(guitarra|ted greene|sistema v|leavitt|caged|chord melody|manouche|flamenc|cuerdas 1-2-3|cuerdas 2-3-4)\b/.test(text);
  const isBass =
    (sec.instrumento.includes("bajo") && !sec.instrumento.includes("piano")) ||
    /\b(bajo|contrabajo|walking bass|simandl|friedland|decimas en el bajo)\b/.test(text);
  const isMelodic =
    sec.instrumento.includes("vientos") ||
    sec.instrumento.includes("cuerdas") ||
    /\b(voz|canto)\b/.test(sec.instrumentoOriginal.toLowerCase()) ||
    typeof sec.vol === "number" ||
    /\b(bergonzi|lefkowitz|arban|trompeta|saxo|flauta|clarinete|violin|cello|valvula|transposi)\b/.test(text);

  const focusInstrument: PracticeConfig["focusInstrument"] = isGuitar
    ? "guitar"
    : isBass
    ? "bass"
    : isMelodic
    ? "melodic"
    : sec.instrumento.includes("piano")
    ? "piano"
    : "theory";

  const viewMode: "piano" | "diapason" | "ambos" =
    isGuitar || isBass ? "diapason" : focusInstrument === "piano" ? "piano" : "ambos";

  const baseMeta = {
    focusInstrument,
    preserveInstrument: true,
    sourceSectionId: sec.id,
    sourceTitle: sec.titulo
  };

  // 0. Intelligent domain routing (Melodía/Improvisación, Ritmo, Oído, Goodrick)
  const domainRoute = resolveReadingContentDomain({
    sectionId: sec.id,
    title: sec.titulo,
    author: sec.autor,
    category: sec.categoriaOriginal,
    pilar: sec.pilar,
    tags: sec.tags,
    conceptIds: sec.citations?.conceptIds,
    blockText: `${sec.resumen} ${sec.content.slice(0, 600)}`,
  });

  if (domainRoute && domainRoute.domain !== "voicings") {
    return {
      ...baseMeta,
      tab: domainRoute.tab,
      improTool: domainRoute.improTool,
      melodicViewMode: domainRoute.melodicViewMode,
      melodicApproach: domainRoute.melodicApproach,
      cellId: domainRoute.cellId,
      ritmoViewMode: domainRoute.ritmoViewMode,
      oidoTool: domainRoute.oidoTool,
      earCategory: domainRoute.earCategory,
      earLevel: sec.nivel >= 2 ? "completo" : "basico",
      rootPc,
      bpm: domainRoute.bpm ?? 94,
      viewMode,
      melodicTransposition: detectTransposition(text),
      practiceGuide: domainRoute.practiceGuide,
      label: sec.titulo,
    };
  }

  if (domainRoute?.voicingTool === "goodrick") {
    return {
      ...baseMeta,
      tab: isGuitar || isBass ? "diapason" : "piano",
      voicingTool: "goodrick",
      explorerMode: "acorde",
      presetId: "maj7",
      rootPc,
      bpm: 84,
      viewMode,
      practiceGuide: domainRoute.practiceGuide,
      label: `Goodrick · ${sec.titulo}`,
    };
  }

  // 1. Specific diatonic / interval / Bergonzi / Lefkowitz melodic cell exercises
  if (/terceras\s+diat|en\s+terceras|monk\s+moves|pasos\s+crom[aá]ticos\s+entre\s+terceras/.test(text)) {
    return {
      ...baseMeta,
      tab: "celulas",
      improTool: "celulas",
      melodicViewMode: "celulas",
      cellId: "int_3rds",
      movementPattern: "thirds_step_up_down",
      fretInstrument: isBass ? "bass_4" : "guitar_6",
      rootPc,
      bpm: 88,
      viewMode,
      melodicTransposition: detectTransposition(text),
      practiceGuide: "Ejecutá terceras diatónicas manteniendo ligado uniforme y pulso estable.",
      label: `Terceras diatónicas · ${sec.titulo}`
    };
  }
  if (/sextas\s+diat|en\s+sextas/.test(text)) {
    return {
      ...baseMeta,
      tab: "celulas",
      improTool: "celulas",
      melodicViewMode: "celulas",
      cellId: "int_6ths",
      rootPc,
      bpm: 84,
      viewMode,
      melodicTransposition: detectTransposition(text),
      practiceGuide: "Practicá los saltos de sextas diatónicas sin tensar la mano o embocadura.",
      label: `Sextas diatónicas · ${sec.titulo}`
    };
  }
  if (/grupos\s+de\s+4|cuatrillos\s+diat/.test(text)) {
    return {
      ...baseMeta,
      tab: "celulas",
      improTool: "celulas",
      melodicViewMode: "celulas",
      cellId: "coker_1235",
      rootPc,
      bpm: 92,
      viewMode,
      melodicTransposition: detectTransposition(text),
      practiceGuide: "Marcá suavemente la primera nota de cada grupo de cuatro.",
      label: `Grupos de 4 notas · ${sec.titulo}`
    };
  }
  if (/hexat|pares\s+de\s+tr[ií]adas|d\/c|f#\/c|b♭\/cm/.test(text)) {
    const cellId = /f#\/c|tritono/.test(text) ? "wp_triad_eb_db" : /b♭\/cm|d[oó]ric/.test(text) ? "wp_triad_c_dm" : "wp_triad_d_c";
    return {
      ...baseMeta,
      tab: "celulas",
      improTool: "celulas",
      melodicViewMode: "celulas",
      cellId,
      rootPc,
      bpm: 92,
      viewMode,
      melodicApproach: "arpeggios",
      melodicTransposition: detectTransposition(text),
      practiceGuide: "Alterná ambas tríadas sobre la fundamental para escuchar la hexatónica.",
      label: `Hexatónica / Par de tríadas · ${sec.titulo}`
    };
  }
  if (/bergonzi\s+vol\.\s*5|disenointervalico|salto\s+fijo/.test(text)) {
    return {
      ...baseMeta,
      tab: "celulas",
      improTool: "celulas",
      melodicViewMode: "celulas",
      cellId: "diorio_skips_4ths",
      rootPc,
      bpm: 96,
      viewMode,
      melodicApproach: "bergonzi",
      melodicTransposition: detectTransposition(text),
      practiceGuide: "Respetá la dirección interválica exacta y subí con Auto-BPM.",
      label: `Patrón interválico · ${sec.titulo}`
    };
  }
  if (/1-2-3-5|1–2–3–5|bergonzi\s+vol\.\s*1|permutaci|lefkowitz|valvula|arban/.test(text)) {
    const cellId = /2-3-5-1/.test(text) ? "bg_v1_perm_2341" : /coker/.test(text) ? "coker_1235" : "bg_v1_perm_1234";
    const melodicApproach: PracticeConfig["melodicApproach"] = /lefkowitz|valvula/.test(text)
      ? "lefkowitz"
      : /permutaci/.test(text)
      ? "permutations"
      : "bergonzi";
    return {
      ...baseMeta,
      tab: "celulas",
      improTool: "celulas",
      melodicViewMode: "celulas",
      cellId,
      rootPc,
      bpm: 96,
      viewMode,
      melodicApproach,
      melodicTransposition: detectTransposition(text),
      practiceGuide:
        melodicApproach === "lefkowitz"
          ? "Ajustá la transposición (Si♭/Mi♭/Fa/Do) y observá las digitaciones sugeridas."
          : "Invertí o permutá la célula y adaptala al II–V–I desde el selector superior.",
      label: `Célula melódica · ${sec.titulo}`
    };
  }

  // 2. Guitar / Bass direct physical routing to Diapasón (before generic Piano fallback!)
  if (isGuitar) {
    const chord = detectChordPreset(text);
    const scale = detectScalePreset(text);
    const isDropOrTriad = Boolean(chord) || /drop|tr[ií]ada|voicing|acorde|sistema\s*v|greene|comping|chord\s*melody/.test(text);
    const guitarVoicingFamily: PracticeConfig["guitarVoicingFamily"] = /sistema\s*v|greene/.test(text)
      ? "system_v"
      : /drop\s*2\+4|2\+4/.test(text)
      ? "drop24"
      : /drop\s*3/.test(text)
      ? "drop3"
      : /tr[ií]ada/.test(text)
      ? "triads"
      : "drop2";
    const guitarStringSet: PracticeConfig["guitarStringSet"] = /4-5-6/.test(text)
      ? "4-5-6"
      : /3-4-5/.test(text)
      ? "3-4-5"
      : /2-3-4/.test(text)
      ? "2-3-4"
      : /1-2-3/.test(text)
      ? isDropOrTriad && guitarVoicingFamily === "triads" ? "1-2-3" : "1-2-3-4"
      : /salto|skip|6-4-3/.test(text)
      ? "skip"
      : "1-2-3-4";
    const fretSystem: PracticeConfig["fretSystem"] = /horizontal|1\s*cuerda|2\s*cuerda/.test(text)
      ? "horiz_2"
      : /diagonal/.test(text)
      ? "diag_tl_br"
      : /set|grupo/.test(text)
      ? "set_123"
      : "pos_1";

    return {
      ...baseMeta,
      tab: "diapason",
      viewMode: "diapason",
      explorerMode: isDropOrTriad ? "acorde" : "escala",
      fretInstrument: /7\s*cuerdas/.test(text) ? "guitar_7" : /drop\s*d/.test(text) ? "drop_d" : "guitar_6",
      fretSystem,
      guitarVoicingFamily,
      guitarStringSet,
      presetId: isDropOrTriad ? (chord?.presetId ?? "maj7") : (scale?.presetId ?? "dorian"),
      rootPc,
      bpm: 88,
      practiceGuide: isDropOrTriad
        ? `Practicá ${guitarVoicingFamily.toUpperCase()} en el set ${guitarStringSet} recorriendo las inversiones.`
        : "Alterná los 4 recorridos físicos en Guitarra: Vertical, Horizontal, Sets de cuerdas y Diagonal.",
      label: `Guitarra · ${sec.titulo}`
    };
  }

  if (isBass) {
    const chord = detectChordPreset(text);
    const scale = detectScalePreset(text);
    const bassHarmonyPreset: PracticeConfig["bassHarmonyPreset"] = /walking|caminante|acercam/.test(text)
      ? "walking"
      : /d[eé]cima|10[ªa]/.test(text)
      ? "tenths"
      : /shell/.test(text)
      ? "shell_high"
      : "guide_tones";
    const bassStyle: PracticeConfig["bassStyle"] = /contrabajo|simandl|1-2-4/.test(text)
      ? "upright_simandl"
      : "electric_1fpf";

    return {
      ...baseMeta,
      tab: "diapason",
      viewMode: "diapason",
      explorerMode: chord || /d[eé]cima|shell|notas\s*gu[ií]a/.test(text) ? "acorde" : "escala",
      fretInstrument: /5\s*cuerdas/.test(text) ? "bass_5" : "bass_4",
      fretSystem: /octav/.test(text) ? "bass_octaves" : "bass_low_pos",
      bassStyle,
      bassHarmonyPreset,
      presetId: chord?.presetId ?? scale?.presetId ?? "mixolydian",
      rootPc,
      bpm: 96,
      practiceGuide:
        "Usá digitación 1-2-4 en grave o 1-2-3-4 en eléctrico; mantené limpia la armonía abierta (10ªs y shells).",
      label: `Bajo · ${sec.titulo}`
    };
  }

  // 3. Barry Harris 6th diminished scale
  if (/barry\s*harris|6[ªa]\s+disminuid/.test(text)) {
    const isMin = /menor|m6/.test(text);
    return {
      ...baseMeta,
      tab: "celulas",
      improTool: "celulas",
      melodicViewMode: "celulas",
      cellId: isMin ? "bh_6dim_min" : "bh_6dim_maj",
      explorerMode: "escala",
      rootPc,
      presetId: isMin ? "bh_min6dim" : "bh_maj6dim",
      viewMode,
      melodicApproach: "barry_harris",
      melodicTransposition: detectTransposition(text),
      practiceGuide: "Alterná los tonos del acorde 6 y del °7 observando el semitono entre 5ª y 6ª.",
      label: `Barry Harris 6ª dism. · ${sec.titulo}`
    };
  }

  // 4. Ear training
  if (/\bo[ií]do\b|\bcadencias?\b|\ban[aá]lisis\s+funcional\b|\bmovimiento\s+de\s+fundamentales\b/.test(text)) {
    const earCategory = /\bcadencias?\b/.test(text) ? "cadencias" : /\bacordes\b/.test(text) ? "acordes" : "intervalos";
    return {
      ...baseMeta,
      tab: "oido",
      oidoTool: "clasico",
      earCategory,
      earLevel: sec.nivel >= 2 ? "completo" : "basico",
      rootPc,
      practiceGuide: "Cantá primero el intervalo o la fundamental antes de responder.",
      label: `Entrenamiento auditivo (${earCategory}) · ${sec.titulo}`
    };
  }

  // 5. Progressions / Backing tracks / Rhythm-harmonic studies
  if (/ii[–-]v[–-]i|rearmon|sustituc|intercambio\s+modal|comping|turnaround|progresi|c[ií]rculo|tango|cadencia/.test(text)) {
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
      ...baseMeta,
      tab: "progresiones",
      improTool: "progresiones",
      rootPc,
      progressionId,
      bpm: /tango/.test(text) ? 116 : 112,
      practiceGuide: "Seguí el ciclo armónico en bucle enlazando notas guía (3ª → 7ª) por grado conjunto.",
      label: `Progresión · ${sec.titulo}`
    };
  }

  // 6. Specific scales / modes
  const scaleHit = detectScalePreset(text);
  if (scaleHit) {
    return {
      ...baseMeta,
      tab: isMelodic ? "celulas" : "piano",
      voicingTool: "piano88",
      explorerMode: "escala",
      rootPc,
      presetId: scaleHit.presetId,
      cellId: "bg_v1_perm_1234",
      viewMode,
      melodicTransposition: detectTransposition(text),
      pianoScaleApproach: /contrario/.test(text)
        ? "two_hands_contrary"
        : /terceras|sextas|d[eé]cimas/.test(text)
        ? "thirds_sixths_tenths"
        : "two_hands_parallel",
      practiceGuide: `Explorá la sonoridad de ${scaleHit.label} y escuchá su grado característico sobre la fundamental.`,
      label: `${scaleHit.label} · ${sec.titulo}`
    };
  }

  // 7. Chords / Voicings / Drops (Piano or Melodic broken arpeggios)
  const chordHit = detectChordPreset(text);
  if (chordHit) {
    const pianoVoicingMode: PracticeConfig["pianoVoicingMode"] = /moody|sobre\s+el\s+bajo/.test(text)
      ? "moody"
      : /drop\s*3/.test(text)
      ? "drop3"
      : /drop\s*2/.test(text)
      ? "drop2"
      : /shell|c[aá]scara/.test(text)
      ? "shell"
      : /reparto|lh\/rh/.test(text)
      ? "lh_rh_split"
      : /rootless|sin\s+fundamental/.test(text)
      ? /pos\.\s*b|\bb\b/.test(text)
        ? "rootless_b"
        : "rootless_a"
      : "drop2";

    if (isMelodic) {
      return {
        ...baseMeta,
        tab: "celulas",
        improTool: "celulas",
        melodicViewMode: "celulas",
        explorerMode: "acorde",
        presetId: chordHit.presetId,
        cellId: "coker_3457",
        melodicApproach: "arpeggios",
        melodicTransposition: detectTransposition(text),
        rootPc,
        practiceGuide: "Desplegá linealmente el acorde en arpegios y enlaces de notas guía (3ª → 7ª).",
        label: `Armonía lineal · ${sec.titulo}`
      };
    }

    return {
      ...baseMeta,
      tab: "piano",
      voicingTool: /drop|rootless|cuartal|shell/.test(text) ? "universal" : "piano88",
      explorerMode: "acorde",
      rootPc,
      presetId: chordHit.presetId,
      pianoVoicingMode,
      viewMode,
      practiceGuide: `Trabajá la disposición (${pianoVoicingMode.replace("_", " ")}) en ambas manos buscando conducción mínima.`,
      label: `${chordHit.label} · ${sec.titulo}`
    };
  }

  // 8. Melodic default (even when generic!) -> opens partiturador/células with transposition
  if (isMelodic) {
    return {
      ...baseMeta,
      tab: "celulas",
      improTool: "celulas",
      melodicViewMode: "celulas",
      cellId: "bg_v1_perm_1234",
      rootPc,
      bpm: 92,
      melodicApproach: "bergonzi",
      melodicTransposition: detectTransposition(text),
      practiceGuide: "Elegí tu transposición (Do, Si♭, Mi♭ o Fa) y ejecutá la frase cuidando articulación y afinación.",
      label: `Melódicos · ${sec.titulo}`
    };
  }

  return {
    ...baseMeta,
    tab: "piano",
    explorerMode: "escala",
    rootPc,
    presetId: "ionian",
    viewMode,
    practiceGuide: `Practicá "${sec.titulo}" combinando escucha activa y transporte por cuartas.`,
    label: sec.titulo
  };
}

export function inferPracticePresetForBlock(
  sec: FullSection,
  blockHeading: string | undefined,
  blockLines: string[],
  activeFocus: "piano" | "guitar" | "bass" | "melodic" | "theory"
): PracticeConfig {
  const blockText = `${blockHeading ?? ""} ${blockLines.join(" ")}`.toLowerCase();
  const base = inferPracticePreset(sec);
  const rootPc = detectRootPc(blockText) || base.rootPc || 0;
  const scaleHit = detectScalePreset(blockText);
  const chordHit = detectChordPreset(blockText);

  const shortTitle = blockHeading
    ? `${sec.titulo} · ${blockHeading}`
    : `${sec.titulo} · Bloque práctico`;

  const exampleSnippet =
    blockLines.find((l) => l.trim().length > 10)?.replace(/\*\*/g, "").slice(0, 140) ??
    base.practiceGuide ??
    `Practicá este apartado de "${sec.titulo}" en 12 tonalidades.`;

  // ── PRIORITY 1: Domain-driven routing (Melodía/Impro, Ritmo, Oído, Goodrick) ──
  // Never override a melodic pattern (e.g. Coker 1-2-3-5), rhythm lab, or ear training card
  // with Universal Voicing Lab just because the active instrument is Piano, Guitar, or Bass!
  const blockDomain = resolveReadingContentDomain({
    sectionId: sec.id,
    title: sec.titulo,
    author: sec.autor,
    category: sec.categoriaOriginal,
    pilar: sec.pilar,
    tags: sec.tags,
    conceptIds: sec.citations?.conceptIds,
    blockHeading,
    blockText: blockLines.join(" "),
  });

  if (blockDomain && blockDomain.domain !== "voicings") {
    return {
      ...base,
      tab: blockDomain.tab,
      improTool: blockDomain.improTool,
      melodicViewMode: blockDomain.melodicViewMode,
      melodicApproach: blockDomain.melodicApproach ?? base.melodicApproach,
      cellId: blockDomain.cellId ?? base.cellId,
      ritmoViewMode: blockDomain.ritmoViewMode,
      oidoTool: blockDomain.oidoTool,
      earCategory: blockDomain.earCategory ?? base.earCategory,
      earLevel: sec.nivel >= 2 ? "completo" : "basico",
      bpm: blockDomain.bpm ?? base.bpm ?? 94,
      rootPc,
      preserveInstrument: true,
      focusInstrument: activeFocus,
      melodicTransposition:
        detectTransposition(blockText) !== "C"
          ? detectTransposition(blockText)
          : (base.melodicTransposition ?? "C"),
      sourceSectionId: sec.id,
      sourceTitle: shortTitle,
      practiceGuide: `${blockDomain.practiceGuide} (${exampleSnippet})`,
      label: shortTitle,
    };
  }

  // If the section itself resolved to celulas / ritmo / oido / progresiones (and the block isn't explicitly a drop/voicing block)
  const mentionsDrop = /drop\s*2\+4|drop\s*3|drop\s*2|sistema\s*v|tr[ií]ada|voicing|acorde/i.test(blockText);
  if (
    !mentionsDrop &&
    (base.tab === "celulas" || base.tab === "ritmo" || base.tab === "oido" || base.tab === "progresiones")
  ) {
    return {
      ...base,
      rootPc,
      preserveInstrument: true,
      focusInstrument: activeFocus,
      sourceSectionId: sec.id,
      sourceTitle: shortTitle,
      practiceGuide: exampleSnippet,
      label: shortTitle,
    };
  }

  // ── PRIORITY 2: Harmony / Voicings / Instrument-specific physical layout ──
  const mentionsBassOctaves = /bajo.*octav|octav.*bajo|guitarra.*octav|octav.*guitarra|bordoneo/i.test(blockText);
  const mentionsTenths = /d[eé]cim|10[ªa]s|paralel.*d[eé]cim|d[eé]cimas\s+paralelas/i.test(blockText);

  if (activeFocus === "guitar" || (/guitarra|m[aá]stil|cuerdas\s*\d-\d/.test(blockText) && activeFocus === "theory")) {
    const isChord = Boolean(chordHit) || mentionsDrop;
    return {
      ...base,
      tab: "diapason",
      voicingTool: blockDomain?.voicingTool === "goodrick" ? "goodrick" : "diapason",
      viewMode: "diapason",
      preserveInstrument: true,
      focusInstrument: "guitar",
      fretInstrument: "guitar_6",
      explorerMode: isChord ? "acorde" : "escala",
      presetId: isChord ? (chordHit?.presetId ?? "maj7") : (scaleHit?.presetId ?? base.presetId ?? "dorian"),
      guitarVoicingFamily: /drop\s*3/.test(blockText)
        ? "drop3"
        : /drop\s*2\+4/.test(blockText)
        ? "drop24"
        : /sistema\s*v/.test(blockText)
        ? "system_v"
        : /tr[ií]ada/.test(blockText)
        ? "triads"
        : base.guitarVoicingFamily ?? "drop2",
      guitarStringSet: /4-5-6/.test(blockText)
        ? "4-5-6"
        : /3-4-5/.test(blockText)
        ? "3-4-5"
        : /2-3-4/.test(blockText)
        ? "2-3-4"
        : "1-2-3-4",
      fretSystem: mentionsBassOctaves
        ? "horiz_2"
        : /horizontal/.test(blockText)
        ? "horiz_1"
        : /diagonal/.test(blockText)
        ? "diag_tl_br"
        : base.fretSystem ?? "pos_1",
      rootPc,
      sourceSectionId: sec.id,
      sourceTitle: shortTitle,
      practiceGuide: `Guitarra (6 cuerdas) — ${exampleSnippet}`,
      label: shortTitle
    };
  }

  if (activeFocus === "bass" || (/bajo\s+con\s+|walking|simandl/.test(blockText) && activeFocus === "theory")) {
    return {
      ...base,
      tab: "diapason",
      voicingTool: "diapason",
      viewMode: "diapason",
      preserveInstrument: true,
      focusInstrument: "bass",
      fretInstrument: "bass_4",
      explorerMode: scaleHit && !mentionsTenths && !chordHit ? "escala" : "acorde",
      presetId: scaleHit?.presetId ?? chordHit?.presetId ?? base.presetId ?? "m7",
      fretSystem: mentionsBassOctaves ? "bass_octaves" : "bass_low_pos",
      bassStyle: /contrabajo|simandl/.test(blockText) ? "upright_simandl" : "electric_1fpf",
      bassHarmonyPreset: mentionsTenths
        ? "tenths"
        : /walking|caminant/.test(blockText)
        ? "walking"
        : /shell|agud/.test(blockText)
        ? "shell_high"
        : "guide_tones",
      rootPc,
      sourceSectionId: sec.id,
      sourceTitle: shortTitle,
      practiceGuide: `Bajo — ${exampleSnippet}`,
      label: shortTitle
    };
  }

  if (activeFocus === "melodic") {
    return {
      ...base,
      tab: "celulas",
      improTool: "celulas",
      melodicViewMode: "celulas",
      preserveInstrument: true,
      focusInstrument: "melodic",
      explorerMode: chordHit ? "acorde" : "escala",
      presetId: scaleHit?.presetId ?? chordHit?.presetId ?? base.presetId ?? "dorian",
      melodicTransposition: detectTransposition(blockText) !== "C" ? detectTransposition(blockText) : (base.melodicTransposition ?? "C"),
      melodicApproach: /lefkowitz/.test(blockText)
        ? "lefkowitz"
        : /barry\s*harris|harris/.test(blockText)
        ? "barry_harris"
        : /arpeg/.test(blockText)
        ? "arpeggios"
        : /gu[ií]a/.test(blockText)
        ? "guide_tones"
        : "bergonzi",
      cellId: /tercera|3as|3\s*a/.test(blockText)
        ? "int_3rds"
        : /arpeg/.test(blockText)
        ? "coker_3457"
        : base.cellId ?? "bg_v1_perm_1234",
      rootPc,
      sourceSectionId: sec.id,
      sourceTitle: shortTitle,
      practiceGuide: `Melódicos — ${exampleSnippet}`,
      label: shortTitle
    };
  }

  if (activeFocus === "piano") {
    const isProg = /ii\s*[–-]\s*v\s*[–-]\s*i|cadencia|turnaround|progresi[oó]n/.test(blockText);
    if (isProg && !mentionsDrop && !mentionsTenths) {
      return {
        ...base,
        tab: "progresiones",
        improTool: "progresiones",
        preserveInstrument: true,
        focusInstrument: "piano",
        progressionId: /menor|iiø/.test(blockText) ? "ii_v_i_min" : /tango/.test(blockText) ? "tango_minor" : "ii_v_i_maj",
        rootPc,
        sourceSectionId: sec.id,
        sourceTitle: shortTitle,
        practiceGuide: `Piano (Progresiones) — ${exampleSnippet}`,
        label: shortTitle
      };
    }
    const useScale = Boolean(scaleHit) && !mentionsDrop && !chordHit;
    return {
      ...base,
      tab: "piano",
      voicingTool: blockDomain?.voicingTool ?? (useScale ? "piano88" : "universal"),
      viewMode: "piano",
      preserveInstrument: true,
      focusInstrument: "piano",
      explorerMode: useScale ? "escala" : chordHit || mentionsDrop || mentionsTenths ? "acorde" : base.explorerMode ?? "escala",
      presetId: useScale
        ? scaleHit!.presetId
        : chordHit?.presetId ?? scaleHit?.presetId ?? base.presetId ?? "maj7",
      pianoVoicingMode: mentionsTenths || /sobre\s+el\s+bajo|moody/.test(blockText)
        ? "moody"
        : mentionsBassOctaves || /reparto|lh|mano\s+izquierda/.test(blockText)
        ? "lh_rh_split"
        : /drop\s*3/.test(blockText)
        ? "drop3"
        : /drop\s*2/.test(blockText)
        ? "drop2"
        : /shell|c[aá]scara/.test(blockText)
        ? "shell"
        : /rootless|sin\s+fundamental/.test(blockText)
        ? "rootless_a"
        : base.pianoVoicingMode ?? "drop2",
      pianoScaleApproach: mentionsTenths ? "thirds_sixths_tenths" : base.pianoScaleApproach ?? "two_hands_parallel",
      rootPc,
      sourceSectionId: sec.id,
      sourceTitle: shortTitle,
      practiceGuide: `Piano — ${exampleSnippet}`,
      label: shortTitle
    };
  }

  return {
    ...base,
    rootPc,
    preserveInstrument: true,
    sourceSectionId: sec.id,
    sourceTitle: shortTitle,
    practiceGuide: exampleSnippet,
    label: shortTitle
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
