// src/lib/bookCatalog.ts
// Catálogo estructurado de libros, volúmenes, capítulos, páginas PDF exactas,
// Ficha de Método del Autor y estándares recomendados por sección.

import { HTML_ARCHIVE } from "../data/htmlArchive";
import type { InstrumentFocus } from "../context/InstrumentContext";
import {
  ALL_SECTIONS,
  BIBLIOGRAPHY,
  GLOSSARY_RICH_MAP,
  SECTION_BY_ID,
  type FullSection,
  type RichGlossaryEntry
} from "./data";
import { classifySectionInstruments, classifySourceInstruments } from "./instrumentClassification";

export interface AuthorMethodSheet {
  problemSolved: string;
  howToPractice: string;
  prerequisites: string[];
  prerequisiteConceptIds: string[];
}

export interface BookChapter {
  secId: string;
  chapterNumberLabel: string;
  chapterSortKey: number;
  pdfPageLabel: string;
  pageNum: number;
  title: string;
  baseConceptLabel: string;
  tags: string[];
  author: string;
  instrumentFocuses: InstrumentFocus[];
}

export interface VolumeLink {
  bookId: string;
  volumeNumber: number;
  label: string;
  continuityNote?: string;
}

export interface BookWork {
  id: string;
  title: string;
  author: string;
  seriesId?: string;
  seriesTitle?: string;
  volumeNumber?: number;
  volumes?: VolumeLink[];
  chapters: BookChapter[];
  methodSheet: AuthorMethodSheet;
  instrumentFocuses: InstrumentFocus[];
}

export interface SectionSourceMeta {
  baseConcept: RichGlossaryEntry | null;
  baseConceptLabel: string;
  exactChapter: string;
  exactPdfPage: string;
  primaryBookId: string | null;
  primaryBookTitle: string;
  standards: Array<{
    title: string;
    progressionHint: string;
    progressionId?: string;
  }>;
}

function norm(s: string): string {
  return s
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "");
}

function slugId(s: string): string {
  return norm(s)
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 64);
}

function parsePdfPage(loc: string): { label: string; pageNum: number } {
  const mRange = loc.match(/(?:pdf\s*)?p{1,2}\.?\s*(\d{1,4}(?:\s*[-–]\s*\d{1,4})?)/i);
  if (mRange) {
    const first = parseInt(mRange[1].split(/[-–]/)[0], 10);
    return { label: `pp. ${mRange[1].replace(/\s+/g, "")} PDF`, pageNum: Number.isFinite(first) ? first : 9999 };
  }
  const num = loc.match(/\b(\d{1,4})\b/);
  if (num) {
    return { label: `p. ${num[1]} PDF`, pageNum: parseInt(num[1], 10) };
  }
  return { label: loc.trim() || "Referencia de sección", pageNum: 9999 };
}

function parseChapterLabel(text: string, fallbackIdx: number): { label: string; sortKey: number } {
  const capMatch = text.match(/\b(?:cap[ií]tulo|cap\.?|lecci[oó]n|parte|secci[oó]n|unit|lesson|vol\.?\s*\d+\s*·)\s*([0-9IVX]+|[«"][^»"]+[»"])/i);
  if (capMatch) {
    const token = capMatch[1].replace(/[«»"]/g, "").trim();
    const num = parseInt(token, 10);
    if (Number.isFinite(num)) return { label: `Cap. ${num}`, sortKey: num };
    const romanMap: Record<string, number> = { i: 1, ii: 2, iii: 3, iv: 4, v: 5, vi: 6, vii: 7, viii: 8, ix: 9, x: 10 };
    const r = romanMap[token.toLowerCase()];
    if (r) return { label: `Cap. ${r}`, sortKey: r };
    return { label: token.slice(0, 32), sortKey: 500 + fallbackIdx };
  }
  if (/introducci[oó]n|preface|foreword/i.test(text)) {
    return { label: "Intro", sortKey: 0 };
  }
  return { label: `Ap. ${fallbackIdx + 1}`, sortKey: 600 + fallbackIdx };
}

// Curated Author Method Sheets ("Qué problema resuelve, cómo practicarlo y requisitos previos")
const CURATED_AUTHOR_METHODS: Array<{
  match: RegExp;
  sheet: Omit<AuthorMethodSheet, "prerequisiteConceptIds"> & { prereqIds: string[] };
}> = [
  {
    match: /bergonzi|inside improvisation/i,
    sheet: {
      problemSolved:
        "Sistematiza la improvisación melódica paso a paso: desde combinaciones de 4 notas (1-2-3-5), pentatónicas, lenguaje bebop y ritmo melódico hasta diseños interválicos y pares de tríadas/hexatónicas.",
      howToPractice:
        "Trabajá 1 célula o permutación por sesión sobre progresiones reales (II–V–I y standards), cantando antes la línea y subiendo gradualmente de 60 a 140+ BPM sin sacrificar articulación.",
      prerequisites: ["Intervalos diatónicos y cromáticos", "Tríadas y arpegios 1-3-5-7", "II–V–I en ciclo de cuartas"],
      prereqIds: ["arpegioacorde", "celulamotivica", "pardostriadas"]
    }
  },
  {
    match: /guest|harmonia, m[eé]todo pr[aá]tico|arranjo, m[eé]todo pr[aá]tico/i,
    sheet: {
      problemSolved:
        "Conecta la armonía funcional popular (brasileña y jazz) con el arreglo práctico: preparación de dominantes, tono menor en 14 acordes, disminuidos, cortina armónica y planificación del chorus.",
      howToPractice:
        "Leé cada función sobre ejemplos reales de MPB/jazz, analizá las flechas de resolución antes de tocar y trasladá los enlaces a todas las tonalidades en tu instrumento armónico o arreglo.",
      prerequisites: ["Análisis funcional T/SD/D", "Dominantes secundarios", "Inversiones básicas"],
      prereqIds: ["analisisfuncional", "domsecundario", "tonomenor"]
    }
  },
  {
    match: /ted greene|chord chemistry/i,
    sheet: {
      problemSolved:
        "Abre el diapasón de 6 cuerdas para dominar voicings de 4 notas (Drop 2, Drop 3, Sistema V), conducciones suaves de voces internas y movimiento paralelo/contrario sin saltos mecánicos.",
      howToPractice:
        "Aislá un set de 4 cuerdas a la vez, tocá todas las inversiones en una tonalidad buscando movimiento mínimo de dedos y enlazá II–V–I usando notas guía en voces internas.",
      prerequisites: ["Sets de cuerdas en guitarra", "Drops y notas guía (3ª–7ª)", "Inversiones en el mástil"],
      prereqIds: ["drop2", "guidetone", "gtstriada"]
    }
  },
  {
    match: /levine|the jazz piano book|the jazz theory book/i,
    sheet: {
      problemSolved:
        "Reúne el vocabulario completo de voicings modernos en el teclado (shell, sin fundamental A/B, So What cuartal, slash chords), escalas de 4 notas, intercambio modal y rearmonización melódica.",
      howToPractice:
        "Estudiá cada voicing en las dos manos repartiendo 3ª y 7ª como eje, practicando en el ciclo de cuartas y cantando siempre la nota superior de la melodía.",
      prerequisites: ["Posiciones A/B sin fundamental", "Notas guía", "Escala menor melódica"],
      prereqIds: ["tensiones", "cuartal", "acordesbarra"]
    }
  },
  {
    match: /ligon|connecting chords|comprehensive technique|jazz theory resources/i,
    sheet: {
      problemSolved:
        "Explica cómo conectar acordes con líneas continuas usando tres 'outlines' fundamentales (1-2-3, 1-3-5, arpegios descendentes), líneas de bajo con notas de aproximación y turnarounds.",
      howToPractice:
        "Tocá los outlines puros en corcheas continuas sobre los 12 centros tonales y recién después adornalos con notas de paso cromáticas, encierros y desplazamientos rítmicos.",
      prerequisites: ["Outlines melódicos", "Notas de aproximación", "Turnarounds y ciclos"],
      prereqIds: ["outlinemelodico", "aproximaciones", "generosiiv"]
    }
  },
  {
    match: /barry harris/i,
    sheet: {
      problemSolved:
        "Unifica armonía y melodía mediante las escalas de 6ª disminuida (mayor y menor) y reglas del semitono: todo acorde se vuelve una puerta simétrica de movimiento en bloque.",
      howToPractice:
        "Alterná acordes de 6ª y disminuidos grado por grado en el instrumento, aplicá la regla del semitono en bajadas bebop y practicá las 4 estructuras de origen sobre el dominante.",
      prerequisites: ["Acorde de 6ª y °7 simétrico", "Escala bebop", "Block chords"],
      prereqIds: ["barryharris", "blockchord", "disminuidopreparacion"]
    }
  },
  {
    match: /lefkowitz|50 major|modern jazz trumpet/i,
    sheet: {
      problemSolved:
        "Traduce el fraseo moderno de vientos sobre II–V–I en 5 familias graduadas (diatónica, aproximación, bebop, sustituciones y ultra-moderno) con control de registro, digitación y transposición.",
      howToPractice:
        "Transponé cada célula a tu instrumento (Do, Si♭, Mi♭ o Fa), comenzá lento cuidando la articulación de lengua/arco y automatizá las 12 tonalidades.",
      prerequisites: ["Transposición de instrumentos", "Notas de aproximación", "Escala bebop"],
      prereqIds: ["patronesjazz", "aproximaciones", "tecnicaviento"]
    }
  },
  {
    match: /friedland|simandl|willis|del puerto|contrabaixo|bass|bajo/i,
    sheet: {
      problemSolved:
        "Construye líneas de bajo sólidas en tiempo, digitación ergonómica (Simandl 1-2-4 o 1-2-3-4), conducción por fundamentales y notas guía, décimas en el mástil y lenguaje de género.",
      howToPractice:
        "Mantené el pulso estable con metrónomo en 2 y 4, resolvé las aproximaciones cromáticas en tiempo 1 del acorde siguiente y alterná posiciones graves con conducción a la octava aguda.",
      prerequisites: ["Digitación de contrabajo/eléctrico", "Notas guía (3ª–7ª)", "Aproximaciones al bajo"],
      prereqIds: ["digitacionbajo", "bajoacerc", "bajoelectrico"]
    }
  },
  {
    match: /dobbins|arranging|composing/i,
    sheet: {
      problemSolved:
        "Detalla cómo escribir arreglos lineales profesionales: armonización melódica (paralelismo diatónico/cromático, tonicización), notación de la sección rítmica y escritura a 2–5 voces.",
      howToPractice:
        "Tomá una melodía de 8 compases y armonizala con las tres técnicas en secuencia antes de orquestarla para metales o sección rítmica.",
      prerequisites: ["Escritura a voces", "Base rítmica (piano/bajo/batería)", "Armonización de melodía"],
      prereqIds: ["armonizacionmelodia", "base-arreglo", "escrituravoces"]
    }
  },
  {
    match: /graciano|martin vidal|p[uú]a reyes|tango/i,
    sheet: {
      problemSolved:
        "Codifica el lenguaje idiomático del tango en guitarra y piano: marcato en 4, 3-3-2, bordoneos, intercambio modal (IVm/Vm), sextas aumentadas y fraseo cerrado/abierto.",
      howToPractice:
        "Tocá los patrones rítmicos sobre bases de tangos clásicos priorizando la acentuación (pesante, síncopa, bordoneo en tiempo 4) antes de agregar variaciones armónicas.",
      prerequisites: ["Ritmo 3-3-2 y marcato", "Intercambio modal", "Bordoneos y bajos invertidos"],
      prereqIds: ["ritmotango", "guitarratango", "armoniatango"]
    }
  },
  {
    match: /coker|elements of the jazz|patterns for jazz|how to practice/i,
    sheet: {
      problemSolved:
        "Estructura la rutina diaria en hábitos medibles (18 actividades de Coker) y automatiza patrones digitales, saltos 3→♭9 y resoluciones 7→3 en todas las tonalidades.",
      howToPractice:
        "Dividí tu tiempo diario entre oído, patrones por el ciclo, transcripción y repertorio real usando temporizador y registro de tonalidades dominadas.",
      prerequisites: ["Rutina estructurada", "Patrones digitales", "Resolución 7ª→3ª"],
      prereqIds: ["rutinapractica", "patronesjazz", "guidetone"]
    }
  },
  {
    match: /brent|modalogy|miller|modal jazz/i,
    sheet: {
      problemSolved:
        "Organiza el pensamiento modal: fuerza cadencial de cada grado, notas características, tetracordios descriptivos, contornos armónicos y pentatónicas derivadas por eliminación.",
      howToPractice:
        "Tocá sobre un vamp de un solo acorde escuchando la nota característica del modo y trazando curvas de reposo hacia clímax antes de volver a la tónica modal.",
      prerequisites: ["Modos de la escala mayor", "Tetracordios", "Cadencia modal"],
      prereqIds: ["modosmayor", "tetracordios", "cadenciamodal"]
    }
  },
  {
    match: /felts|techniques of reharmonization|baker/i,
    sheet: {
      problemSolved:
        "Sistematiza la rearmonización paso a paso (sustituciones funcionales, tritonos, °7 como V7♭9, intercambio modal) y los recursos dramáticos del solista.",
      howToPractice:
        "Reescribe un estándar de 16 compases aplicando una sola técnica de rearmonización por pasada y tocando ambos acordes para comparar la tensión melódica.",
      prerequisites: ["Análisis funcional", "Sustitución armónica", "Acordes disminuidos"],
      prereqIds: ["sustitucion", "disminuidopreparacion", "analisisfuncional"]
    }
  },
  {
    match: /rimsky|adler|piston|blatter|pagliaro|alchourr/i,
    sheet: {
      problemSolved:
        "Explica cómo balancear timbres, tesituras y acústica real entre familias de cuerdas, maderas, metales y percusión para lograr claridad textural.",
      howToPractice:
        "Analizá partituras orquestales reduciendo la textura a sus líneas funcionales (melodía, bajo, relleno) y comprobando las equivalencias dinámicas entre secciones.",
      prerequisites: ["Balance orquestal", "Textura funcional", "Acústica de familias"],
      prereqIds: ["balanceorquestal", "texturafuncional", "orquestacion"]
    }
  }
];

function buildFallbackMethodSheet(bookTitle: string, author: string, chapters: BookChapter[]): AuthorMethodSheet {
  const uniqueTags = Array.from(new Set(chapters.flatMap((c) => c.tags))).filter((t) => Boolean(GLOSSARY_RICH_MAP[t]));
  const prereqEntries = uniqueTags.slice(0, 3).map((t) => GLOSSARY_RICH_MAP[t]);
  const topTopics = prereqEntries.map((e) => e.label).join(", ");
  return {
    problemSolved: topTopics
      ? `${bookTitle} (${author || "referencia pedagógica"}) desarrolla en detalle ${topTopics} a través de ${chapters.length || 1} unidades progresivas.`
      : `${bookTitle} (${author || "referencia pedagógica"}) sistematiza el estudio aplicado de armonía, técnica o repertorio para su traslado directo al instrumento.`,
    howToPractice:
      "Seguí el índice capítulo a capítulo sin saltear los ejercicios base: probá cada concepto en la Cabina en 3 tonalidades del ciclo de cuartas y anotá tus hallazgos.",
    prerequisites:
      prereqEntries.length > 0
        ? prereqEntries.map((e) => e.label)
        : ["Lectura rítmica básica", "Tríadas mayores y menores", "Reconocimiento auditivo de intervalos"],
    prerequisiteConceptIds: prereqEntries.map((e) => e.id)
  };
}

function getMethodSheet(bookTitle: string, author: string, chapters: BookChapter[]): AuthorMethodSheet {
  const hay = `${bookTitle} ${author}`;
  for (const rule of CURATED_AUTHOR_METHODS) {
    if (rule.match.test(hay)) {
      return {
        problemSolved: rule.sheet.problemSolved,
        howToPractice: rule.sheet.howToPractice,
        prerequisites: rule.sheet.prerequisites,
        prerequisiteConceptIds: rule.sheet.prereqIds.filter((id) => Boolean(GLOSSARY_RICH_MAP[id]))
      };
    }
  }
  return buildFallbackMethodSheet(bookTitle, author, chapters);
}

// Series definitions so multi-volume books get clean Vol. 1 | Vol. 2 | Vol. 3 tabs
function detectSeriesInfo(bookTitle: string): {
  seriesId?: string;
  seriesTitle?: string;
  volumeNumber?: number;
} {
  const n = norm(bookTitle);
  const bgMatch = n.match(/(?:inside improvisation(?:\s*series)?|bergonzi)\s*,?\s*vol\.?\s*(\d)/);
  if (bgMatch) {
    return {
      seriesId: "series_bergonzi",
      seriesTitle: "Inside Improvisation Series (Jerry Bergonzi)",
      volumeNumber: parseInt(bgMatch[1], 10)
    };
  }
  const harmGuest = n.match(/harmonia,\s*metodo\s*pratico\s*vol\.?\s*(\d)/);
  if (harmGuest) {
    return {
      seriesId: "series_guest_harmonia",
      seriesTitle: "Harmonia, método prático (Ian Guest)",
      volumeNumber: parseInt(harmGuest[1], 10)
    };
  }
  const arrGuest = n.match(/arranjo,\s*metodo\s*pratico\s*vol\.?\s*(\d)/);
  if (arrGuest) {
    return {
      seriesId: "series_guest_arranjo",
      seriesTitle: "Arranjo, método prático (Ian Guest)",
      volumeNumber: parseInt(arrGuest[1], 10)
    };
  }
  const bebopBaker = n.match(/how to play bebop,?\s*vol\.?\s*(\d)/);
  if (bebopBaker) {
    return {
      seriesId: "series_baker_bebop",
      seriesTitle: "How to Play Bebop (David Baker)",
      volumeNumber: parseInt(bebopBaker[1], 10)
    };
  }
  const millerModal = n.match(/modal jazz composition and harmony,?\s*vol\.?\s*(\d)/);
  if (millerModal) {
    return {
      seriesId: "series_miller_modal",
      seriesTitle: "Modal Jazz Composition and Harmony (Ron Miller)",
      volumeNumber: parseInt(millerModal[1], 10)
    };
  }
  const mehegan = n.match(/jazz improvisation\s*(\d)\s*:/);
  if (mehegan) {
    return {
      seriesId: "series_mehegan",
      seriesTitle: "Jazz Improvisation (John Mehegan)",
      volumeNumber: parseInt(mehegan[1], 10)
    };
  }
  const volGen = n.match(/^(.*?)\s*(?:vol\.?|book|tomo)\s*(\d+)\b/);
  if (volGen && volGen[1].trim().length > 5) {
    const base = volGen[1].trim().replace(/[,-]+$/, "").trim();
    return {
      seriesId: `series_${slugId(base)}`,
      seriesTitle: base.replace(/^\w/, (c) => c.toUpperCase()),
      volumeNumber: parseInt(volGen[2], 10)
    };
  }
  return {};
}

const BERGONZI_VOL_TITLES: Record<number, string> = {
  1: "Inside Improvisation Vol. 1: Melodic Structures",
  2: "Inside Improvisation Vol. 2: Pentatonics",
  3: "Inside Improvisation Vol. 3: Jazz Line",
  4: "Inside Improvisation Vol. 4: Melodic Rhythms",
  5: "Inside Improvisation Vol. 5: Thesaurus of Intervallic Melodies",
  6: "Inside Improvisation Vol. 6: Developing a Jazz Language",
  7: "Inside Improvisation Vol. 7: Hexatonics"
};

function canonicalizeBookTitle(rawTitle: string): string {
  const clean = rawTitle.trim();
  const n = norm(clean);
  if (/^(?:inside improvisation(?:\s*series)?|bergonzi)\b/.test(n)) {
    const vm = n.match(/\bvol\.?\s*(\d)\b/);
    if (vm) {
      const vol = parseInt(vm[1], 10);
      if (BERGONZI_VOL_TITLES[vol]) return BERGONZI_VOL_TITLES[vol];
    }
  }
  if (/^harmonia,?\s*m[eé]todo\s*pr[aá]tico/.test(n)) {
    const vm = n.match(/\bvol\.?\s*(\d)\b/);
    if (vm) return `Harmonia, método prático Vol. ${vm[1]}`;
  }
  if (/^arranjo,?\s*m[eé]todo\s*pr[aá]tico/.test(n)) {
    const vm = n.match(/\bvol\.?\s*(\d)\b/);
    if (vm) return `Arranjo, método prático Vol. ${vm[1]}`;
  }
  return clean;
}

function buildCatalog(): {
  books: BookWork[];
  bookById: Record<string, BookWork>;
  secToPrimaryBookId: Record<string, string>;
} {
  const map = new Map<
    string,
    {
      title: string;
      author: string;
      chapterMap: Map<string, BookChapter>;
      explicitFocuses: Set<InstrumentFocus>;
    }
  >();

  const ensureBook = (rawTitle: string, rawAuthor: string) => {
    const title = canonicalizeBookTitle(rawTitle);
    const key = norm(title);
    let rec = map.get(key);
    if (!rec) {
      rec = {
        title,
        author: rawAuthor.trim() || "Bibliografía de referencia",
        chapterMap: new Map(),
        explicitFocuses: new Set()
      };
      map.set(key, rec);
    } else if (rawAuthor && rec.author === "Bibliografía de referencia") {
      rec.author = rawAuthor.trim();
    }
    return rec;
  };

  // 1. Add all Bergonzi Vol. 1–7 sections grouped faithfully by volume
  for (const sec of ALL_SECTIONS) {
    if (typeof sec.vol === "number") {
      const volTitle = BERGONZI_VOL_TITLES[sec.vol] ?? `Inside Improvisation Vol. ${sec.vol}`;
      const rec = ensureBook(volTitle, "Jerry Bergonzi");
      const firstTag = sec.tags.find((t) => GLOSSARY_RICH_MAP[t]);
      const baseConceptLabel = firstTag ? GLOSSARY_RICH_MAP[firstTag].label : "Improvisación melódica";
      const chInfo = parseChapterLabel(sec.titulo, rec.chapterMap.size);
      const citaText = sec.citations?.citas?.[0] ?? "";
      const pageInfo = parsePdfPage(citaText || `Vol. ${sec.vol}`);
      rec.chapterMap.set(sec.id, {
        secId: sec.id,
        chapterNumberLabel: chInfo.label,
        chapterSortKey: sec.orderIndex,
        pdfPageLabel: pageInfo.label !== "Referencia de sección" ? pageInfo.label : `Vol. ${sec.vol} · ${chInfo.label}`,
        pageNum: pageInfo.pageNum,
        title: sec.titulo.replace(/^Bergonzi Vol\. \d+ · /, ""),
        baseConceptLabel,
        tags: sec.tags,
        author: sec.autor,
        instrumentFocuses: classifySectionInstruments(sec)
      });
    }
  }

  // 2. Populate chapters from HTML_ARCHIVE.cardMeta (contains exact PDF pages & chapters!)
  for (const m of HTML_ARCHIVE.cardMeta) {
    const rawBook = (m.book || "").trim();
    if (!rawBook || rawBook === "Sin libro" || rawBook.startsWith("(")) continue;
    if (/bergonzi/i.test(rawBook) && /vol\.?\s*\d/i.test(rawBook)) {
      // Match to canonical Bergonzi Vol title if applicable
      const vm = rawBook.match(/vol\.?\s*(\d)/i);
      const canonical = vm ? BERGONZI_VOL_TITLES[parseInt(vm[1], 10)] ?? rawBook : rawBook;
      const rec = ensureBook(canonical, m.author || "Jerry Bergonzi");
      const sec = SECTION_BY_ID[m.secId];
      if (sec && !rec.chapterMap.has(sec.id)) {
        const pageInfo = parsePdfPage(m.loc || "");
        const chInfo = parseChapterLabel(m.loc || m.title, rec.chapterMap.size);
        const firstTag = (m.tags ?? []).find((t) => GLOSSARY_RICH_MAP[t]) ?? sec.tags.find((t) => GLOSSARY_RICH_MAP[t]);
        rec.chapterMap.set(sec.id, {
          secId: sec.id,
          chapterNumberLabel: chInfo.label,
          chapterSortKey: chInfo.sortKey,
          pdfPageLabel: pageInfo.label,
          pageNum: pageInfo.pageNum,
          title: sec.titulo,
          baseConceptLabel: firstTag ? GLOSSARY_RICH_MAP[firstTag].label : sec.categoriaOriginal,
          tags: Array.from(new Set([...(m.tags ?? []), ...sec.tags])),
          author: sec.autor,
          instrumentFocuses: classifySectionInstruments(sec)
        });
      }
      continue;
    }

    const rec = ensureBook(rawBook, m.author || "Varios autores");
    const sec = SECTION_BY_ID[m.secId];
    if (!sec) continue;
    const pageInfo = parsePdfPage(m.loc || "");
    const chInfo = parseChapterLabel(m.loc || m.title, rec.chapterMap.size);
    const firstTag = (m.tags ?? []).find((t) => GLOSSARY_RICH_MAP[t]) ?? sec.tags.find((t) => GLOSSARY_RICH_MAP[t]);
    const existing = rec.chapterMap.get(sec.id);
    if (!existing || pageInfo.pageNum < existing.pageNum) {
      rec.chapterMap.set(sec.id, {
        secId: sec.id,
        chapterNumberLabel: chInfo.label,
        chapterSortKey: chInfo.sortKey,
        pdfPageLabel: pageInfo.label,
        pageNum: pageInfo.pageNum,
        title: sec.titulo,
        baseConceptLabel: firstTag ? GLOSSARY_RICH_MAP[firstTag].label : sec.categoriaOriginal,
        tags: Array.from(new Set([...(m.tags ?? []), ...sec.tags])),
        author: sec.autor,
        instrumentFocuses: classifySectionInstruments(sec)
      });
    }
  }

  // 3. Supplement chapters from sec.citations.books so every cited book has its real chapters
  for (const sec of ALL_SECTIONS) {
    if (!sec.citations?.books?.length) continue;
    for (const fullBookRef of sec.citations.books) {
      const dashSplit = fullBookRef.split(/\s+—\s+/);
      const authorPart = dashSplit.length > 1 ? dashSplit[0].trim() : sec.autor;
      const titlePart = (dashSplit.length > 1 ? dashSplit.slice(1).join(" — ") : fullBookRef).trim();
      if (!titlePart || titlePart.length < 4) continue;
      if (/bergonzi/i.test(titlePart) && typeof sec.vol === "number") continue;

      const rec = ensureBook(titlePart, authorPart);
      if (!rec.chapterMap.has(sec.id)) {
        const matchingCita = (sec.citations.citas ?? []).find((c) => norm(c).includes(norm(titlePart.slice(0, 18)))) ?? sec.citations.citas?.[0] ?? "";
        const pageInfo = parsePdfPage(matchingCita);
        const chInfo = parseChapterLabel(matchingCita || sec.titulo, rec.chapterMap.size);
        const firstTag = sec.tags.find((t) => GLOSSARY_RICH_MAP[t]);
        rec.chapterMap.set(sec.id, {
          secId: sec.id,
          chapterNumberLabel: chInfo.label,
          chapterSortKey: chInfo.sortKey,
          pdfPageLabel: pageInfo.label,
          pageNum: pageInfo.pageNum,
          title: sec.titulo,
          baseConceptLabel: firstTag ? GLOSSARY_RICH_MAP[firstTag].label : sec.categoriaOriginal,
          tags: sec.tags,
          author: sec.autor,
          instrumentFocuses: classifySectionInstruments(sec)
        });
      }
    }
  }

  // 4. Add remaining entries from BIBLIOGRAPHY if they aren't represented yet
  for (const bibEntry of BIBLIOGRAPHY) {
    const dashSplit = bibEntry.split(/\s+—\s+/);
    const authorPart = dashSplit.length > 1 ? dashSplit[0].trim() : "Bibliografía de referencia";
    const titlePart = (dashSplit.length > 1 ? dashSplit.slice(1).join(" — ") : bibEntry).trim();
    if (!titlePart) continue;
    const key = norm(titlePart);
    if (!map.has(key)) {
      ensureBook(titlePart, authorPart);
    }
  }

  // Construct final BookWork objects
  const rawBooks: BookWork[] = [];
  const usedIds = new Set<string>();

  for (const rec of map.values()) {
    let baseId = `book_${slugId(rec.title)}`;
    let finalId = baseId;
    let suffix = 2;
    while (usedIds.has(finalId)) {
      finalId = `${baseId}_${suffix++}`;
    }
    usedIds.add(finalId);

    const chapters = Array.from(rec.chapterMap.values()).sort((a, b) => {
      if (a.pageNum !== b.pageNum) return a.pageNum - b.pageNum;
      if (a.chapterSortKey !== b.chapterSortKey) return a.chapterSortKey - b.chapterSortKey;
      return a.title.localeCompare(b.title, "es");
    });

    const secIds = chapters.map((c) => c.secId);
    const instFocuses = classifySourceInstruments(`${rec.title} ${rec.author}`, secIds, SECTION_BY_ID);
    const series = detectSeriesInfo(rec.title);

    rawBooks.push({
      id: finalId,
      title: rec.title,
      author: rec.author,
      seriesId: series.seriesId,
      seriesTitle: series.seriesTitle,
      volumeNumber: series.volumeNumber,
      chapters,
      methodSheet: getMethodSheet(rec.title, rec.author, chapters),
      instrumentFocuses: instFocuses
    });
  }

  // Connect multi-volume series and annotate "Continúa en Vol. X — Cap. Y"
  const bySeries = new Map<string, BookWork[]>();
  for (const b of rawBooks) {
    if (b.seriesId && typeof b.volumeNumber === "number") {
      const arr = bySeries.get(b.seriesId) ?? [];
      arr.push(b);
      bySeries.set(b.seriesId, arr);
    }
  }

  for (const group of bySeries.values()) {
    if (group.length < 2) continue;
    // Deduplicate same volumeNumber keeping the one with most chapters
    const bestPerVol = new Map<number, BookWork>();
    for (const b of group) {
      const v = b.volumeNumber!;
      const cur = bestPerVol.get(v);
      if (!cur || b.chapters.length > cur.chapters.length) {
        bestPerVol.set(v, b);
      }
    }
    const orderedVols = Array.from(bestPerVol.entries()).sort((a, b) => a[0] - b[0]);
    const volumeLinks: VolumeLink[] = orderedVols.map(([volNum, book], idx) => {
      const nextPair = orderedVols[idx + 1];
      const nextFirstCap = nextPair?.[1].chapters[0]?.chapterNumberLabel || "Cap. 1";
      return {
        bookId: book.id,
        volumeNumber: volNum,
        label: `Vol. ${volNum}`,
        continuityNote: nextPair
          ? `Continúa en Vol. ${nextPair[0]} — ${nextFirstCap}`
          : "Último volumen de la serie"
      };
    });
    for (const [, book] of orderedVols) {
      book.volumes = volumeLinks;
    }
  }

  // Sort books so rich books with most chapters appear first
  const books = rawBooks.sort((a, b) => b.chapters.length - a.chapters.length || a.title.localeCompare(b.title, "es"));
  const bookById: Record<string, BookWork> = Object.fromEntries(books.map((b) => [b.id, b]));
  const secToPrimaryBookId: Record<string, string> = {};
  for (const b of books) {
    for (const ch of b.chapters) {
      if (!secToPrimaryBookId[ch.secId]) {
        secToPrimaryBookId[ch.secId] = b.id;
      }
    }
  }

  return { books, bookById, secToPrimaryBookId };
}

const CATALOG_DATA = buildCatalog();

export const BOOK_CATALOG: BookWork[] = CATALOG_DATA.books;
export const BOOK_BY_ID: Record<string, BookWork> = CATALOG_DATA.bookById;

export function getBookById(bookId: string): BookWork | null {
  return BOOK_BY_ID[bookId] ?? null;
}

export function findBookByTitleOrAuthor(queryTitle: string): BookWork | null {
  const n = norm(queryTitle.trim());
  const exact = BOOK_CATALOG.find((b) => norm(b.title) === n);
  if (exact) return exact;
  return (
    BOOK_CATALOG.find((b) => norm(b.title).includes(n) || n.includes(norm(b.title))) ?? null
  );
}

export function getBookForSection(secId: string): BookWork | null {
  const bookId = CATALOG_DATA.secToPrimaryBookId[secId];
  return bookId ? BOOK_BY_ID[bookId] ?? null : null;
}

// Determine 2-3 real jazz standards or harmonic progressions for "Aplicar en repertorio"
export function getRepertoireForSection(sec: FullSection): Array<{
  title: string;
  progressionHint: string;
  progressionId?: string;
}> {
  const hay = norm(`${sec.titulo} ${sec.resumen} ${sec.tags.join(" ")} ${sec.estilo.join(" ")}`);

  if (hay.includes("tango") || sec.estilo.includes("tango")) {
    return [
      { title: "La Cumparsita", progressionHint: "Cadencia menor típica I–IVm–V7–I con 3-3-2 y marcato", progressionId: "tango_minor" },
      { title: "Los Mareados", progressionHint: "Intercambio modal y bordoneo cromático sobre dominantes" },
      { title: "Libertango (Piazzolla)", progressionHint: "Acento 3-3-2 sobre pedal menor y descenso cromático" }
    ];
  }
  if (hay.includes("folklore") || hay.includes("zamba") || hay.includes("chacarera") || hay.includes("brasil") || hay.includes("salsa")) {
    return [
      { title: "Garota de Ipanema", progressionHint: "II–V sustituido por ♭II7 e intercambio modal", progressionId: "turnaround" },
      { title: "Zamba de mi Esperanza", progressionHint: "Contracanto pasivo y rearmonización diatónica" },
      { title: "Blue Bossa", progressionHint: "Cruce de II–V menor + modulación a ♭II mayor (D♭maj7)", progressionId: "ii_v_i_min" }
    ];
  }
  if (hay.includes("modal") || hay.includes("cuartal") || hay.includes("dorico") || hay.includes("lidi")) {
    return [
      { title: "So What (Miles Davis)", progressionHint: "Vamp en Dm7 dórico con voicings cuartales paralelos", progressionId: "modal_dorian" },
      { title: "Maiden Voyage", progressionHint: "Acordes sus4 independientes sin resolución funcional" },
      { title: "Impressions (Coltrane)", progressionHint: "Forma AABA modal Dm7 – E♭m7 – Dm7" }
    ];
  }
  if (hay.includes("minor") || hay.includes("menor") || hay.includes("m7b5") || hay.includes("armonica") || hay.includes("melodica")) {
    return [
      { title: "Autumn Leaves", progressionHint: "II–V–I mayor seguido de IIø–V7♭9–Im menor", progressionId: "ii_v_i_min" },
      { title: "Blue Bossa", progressionHint: "Cambio entre Cm7 dórico y Dø–G7alt–Cm", progressionId: "ii_v_i_min" },
      { title: "Softly, as in a Morning Sunrise", progressionHint: "Vuelta rápida Im–IIø–V7 sobre forma AABA" }
    ];
  }
  if (hay.includes("rhythm changes") || hay.includes("bebop") || hay.includes("turnaround") || hay.includes("parker") || hay.includes("harris")) {
    return [
      { title: "Oleo / I Got Rhythm", progressionHint: "I–VI7–II7–V7 y puente de dominantes por cuartas", progressionId: "rhythm_changes" },
      { title: "Confirmation (Charlie Parker)", progressionHint: "Cadenas II–V encadenadas con aproximaciones bebop", progressionId: "ii_v_i_maj" },
      { title: "There Will Never Be Another You", progressionHint: "Turnarounds y resoluciones 7ª → 3ª" }
    ];
  }
  if (hay.includes("coltrane") || hay.includes("simetr") || hay.includes("aumentad") || hay.includes("disminuid") || hay.includes("sustituc") || hay.includes("tritono")) {
    return [
      { title: "Giant Steps", progressionHint: "Ciclo de terceras mayores (Ciclo de Coltrane)", progressionId: "coltrane_steps" },
      { title: "Stella by Starlight", progressionHint: "IIø–V7alt, dominantes secundarios y sustitución tritonal", progressionId: "ii_v_i_min" },
      { title: "All the Things You Are", progressionHint: "Ciclo de cuartas con modulaciones por 3ª mayor" }
    ];
  }
  if (hay.includes("blues") || hay.includes("boogie")) {
    return [
      { title: "Billie's Bounce / Now's the Time", progressionHint: "Blues de jazz de 12 compases con II–V en c. 9–10", progressionId: "blues_12" },
      { title: "Tenor Madness", progressionHint: "Turnaround rápido y dominantes de paso en c. 6" },
      { title: "C Jam Blues", progressionHint: "Motivos de 2–4 notas y notas guía en 12 compases" }
    ];
  }

  return [
    { title: "Autumn Leaves", progressionHint: "Ideal para practicar notas guía y II–V–I mayor/menor", progressionId: "ii_v_i_maj" },
    { title: "All the Things You Are", progressionHint: "Recorrido completo por 5 centros tonales conectados", progressionId: "turnaround" },
    { title: "Blue Bossa", progressionHint: "Forma breve de 16 compases en 12 tonalidades", progressionId: "ii_v_i_min" }
  ];
}

export function getSectionSourceMeta(sec: FullSection): SectionSourceMeta {
  const firstTag = [...sec.tags, ...(sec.citations?.conceptIds ?? [])].find((t) =>
    Boolean(GLOSSARY_RICH_MAP[t])
  );
  const baseConcept = firstTag ? GLOSSARY_RICH_MAP[firstTag] : null;
  const baseConceptLabel = baseConcept?.label ?? sec.categoriaOriginal ?? "Concepto armónico-melódico";

  // Check HTML_ARCHIVE.cardMeta for exact chapter + PDF page
  const metaMatch = HTML_ARCHIVE.cardMeta.find((m) => m.secId === sec.id);
  const citaRaw = sec.citations?.citas?.[0] ?? "";
  const rawLoc = metaMatch?.loc || citaRaw;

  const pageInfo = parsePdfPage(rawLoc || "");
  const chapterMatch = rawLoc.match(/(?:cap[ií]tulo|cap\.?|lecci[oó]n|parte|secci[oó]n)\s*[^,);]+/i);
  const bergCapMatch = sec.titulo.match(/(?:Introducción|Cap[ií]tulo\s+[IVX0-9]+|Parte\s+[IVX]+|Secci[oó]n\s+\d+)/i);

  const exactChapter = chapterMatch
    ? chapterMatch[0].trim()
    : bergCapMatch
    ? bergCapMatch[0].trim()
    : metaMatch?.title || sec.titulo;

  const exactPdfPage =
    pageInfo.label !== "Referencia de sección"
      ? pageInfo.label
      : typeof sec.vol === "number"
      ? `Vol. ${sec.vol} (archivo íntegro)`
      : sec.citations?.books?.[0]
      ? "Sección indexada"
      : "Síntesis curada";

  const book = getBookForSection(sec.id);

  return {
    baseConcept,
    baseConceptLabel,
    exactChapter,
    exactPdfPage,
    primaryBookId: book?.id ?? null,
    primaryBookTitle: book?.title ?? sec.citations?.books?.[0] ?? sec.autor,
    standards: getRepertoireForSection(sec)
  };
}
