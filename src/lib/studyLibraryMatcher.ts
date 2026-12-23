import type { FullSection } from './data';
import type { CoreDataModule, SourcesRawPayload } from './lazyDataLoader';
import type { PathId, StudyPath, Topic, VerifiedSourceRecord } from '../types/lab';

export interface LibraryMatchItem {
  id: string;
  author: string;
  bookTitle: string;
  chapterOrSection: string;
  pageLocator: string;
  sectionId?: string;
  sourceKind: 'section' | 'citation' | 'bibliography' | 'verified';
  score: number;
  hasVerifiedPage: boolean;
  hasFullText?: boolean;
  preview?: string;
  publisher?: string;
  year?: string;
  detail?: string;
  tags?: string[];
}

export interface BookMappedChapter {
  id: string;
  chapterOrSection: string;
  pageLocator: string;
  sectionId?: string;
  pathId: PathId;
  pathTitle: string;
  levelTitle: string;
  topicId: string;
  topicTitle: string;
  sourceKind: 'section' | 'verified' | 'topic_ref' | 'bibliography';
}

export interface BookAuthorEntry {
  key: string;
  displayLabel: string;
  author: string;
  bookTitle: string;
  isFeatured: boolean;
  isVerified: boolean;
  verifiedDetail?: string;
  verifiedPages?: string;
  chapters: BookMappedChapter[];
  pathsCovered: PathId[];
}

export const FEATURED_AUTHOR_PATTERNS: Array<{ label: string; query: string }> = [
  { label: 'Liebman', query: 'liebman' },
  { label: 'Slonimsky', query: 'slonimsky' },
  { label: 'Lateef', query: 'lateef' },
  { label: 'Coker', query: 'coker' },
  { label: 'Bergonzi', query: 'bergonzi' },
  { label: 'Levine', query: 'levine' },
  { label: 'Dobbins', query: 'dobbins' },
  { label: 'Goodrick', query: 'goodrick' },
  { label: 'Terefenko', query: 'terefenko' },
  { label: 'Felts', query: 'felts' },
  { label: 'Fascio', query: 'fascio' },
  { label: 'Colli', query: 'colli' },
  { label: 'Salgán', query: 'salgan' },
  { label: 'Gramani', query: 'gramani' },
  { label: 'Gavin Harrison', query: 'harrison' },
  { label: 'Ari Hoenig', query: 'hoenig' },
  { label: 'Barry Harris', query: 'barry harris' },
  { label: 'Soria', query: 'soria' },
  { label: 'Alchourrón', query: 'alchourron' },
];

const STOPWORDS = new Set([
  'para', 'como', 'sobre', 'entre', 'desde', 'hasta', 'esta', 'este', 'estos', 'estas',
  'unos', 'unas', 'cada', 'todo', 'todos', 'toda', 'todas', 'pero', 'más', 'mas', 'sin',
  'con', 'por', 'que', 'del', 'las', 'los', 'una', 'uno', 'sus', 'muy', 'solo', 'sólo',
  'tipo', 'nivel', 'camino', 'the', 'and', 'for', 'with', 'from', 'into', 'vol', 'cap',
  'nota', 'notas', 'tema', 'temas', 'estudio', 'practica', 'práctica', 'guia', 'guía',
  'aplicacion', 'aplicación', 'uso', 'modo', 'modos', 'forma', 'formas', 'base', 'basico',
  'básico', 'basica', 'básica', 'otros', 'otras', 'mis', 'tus', 'ese', 'esa',
]);

const TOPIC_EXPANSIONS: Record<string, string[]> = {
  'mel-scales-2oct': ['escala', 'escalas', 'digitacion', 'mayor', 'menor', 'modos', 'ionico', 'dorico', 'dos octavas', '2 octavas', 'tecnica', 'coker', 'hanon', 'czerny'],
  'mel-broken-intervals': ['intervalo', 'intervalos', 'quebrado', 'terceras', 'cuartas', 'quintas', 'sextas', 'septimas', 'decimas', 'salto', 'saltos', 'coker', 'terefenko'],
  'mel-coker-digital': ['coker', 'patron', 'patrones', 'digital', '1235', '1-2-3-5', 'arpegio', 'arpegios', 'secuencia', 'ii-v-i', 'improvisacion'],
  'mel-bergonzi-cells': ['bergonzi', 'celula', 'celulas', 'permutacion', 'agrupacion', 'melodic structures', 'linea', 'lineas', 'motif', 'motivo', 'improvisacion'],
  'mel-bergonzi-pentatonics': ['bergonzi', 'pentatonica', 'pentatonicas', 'superpuesta', 'hexatonica', 'modal', 'tensiones', 'colores', 'lefkowitz'],
  'mel-bop-barry-harris': ['bebop', 'bop', 'barry harris', 'semitono', 'sexta disminuida', '6a disminuida', 'cromatica', 'swing', 'encaje', 'enclosure', 'rodear'],
  'mel-slonimsky': ['slonimsky', 'thesaurus', 'simetria', 'simetrica', 'interpolacion', 'ultrapolacion', 'infrapolacion', 'tritono', 'ditono', 'sesquitono', 'tonos enteros', 'disminuida'],
  'mel-lateef': ['lateef', 'repository', 'sintetica', 'sinteticas', 'exotica', 'oriental', 'doble armonica', 'simetrica', 'modal', 'hexatonica'],
  'mel-liebman-chromatic': ['liebman', 'cromatico', 'cromatismo', 'superposicion', 'outside', 'inside', 'desplazamiento', 'alterado', 'poliacorde', 'coltrane'],
  'har-close-open-inv': ['disposicion', 'cerrada', 'abierta', 'inversion', 'inversiones', 'triada', 'triadas', 'tetrada', 'tetradas', 'voicing', 'voicings', 'enlace', 'levine'],
  'har-drops': ['drop', 'drop 2', 'drop 3', 'drop 2&4', 'drop 2 y 4', 'voicing', 'voicings', 'guitarra', 'seccion', 'arreglo', 'alchourron', 'goodrick'],
  'har-quartal-rootless': ['cuartal', 'cuartales', 'quartal', 'rootless', 'sin fundamental', 'tipo a', 'tipo b', 'bill evans', 'so what', 'mcoy', 'tyner', 'soria', 'levine', 'dobbins', 'planing'],
  'har-two-hand-upper': ['dos manos', '2 manos', 'estructura superior', 'estructuras superiores', 'upper structure', 'poliacorde', 'barra', 'slash', 'shell', 'tensiones', 'dominante', 'alterado', 'levine', 'jaffe'],
  'har-guide-tones-subs': ['tono guia', 'tonos guia', 'guide tone', 'ii-v-i', 'sustitucion', 'tritonal', 'tritono', 'coltrane', 'giant steps', 'terceras mayores', 'rearmonizacion', 'felts', 'dobbins', 'terefenko'],
  'har-unlp-chromatic-bass': ['bajo cromatico', 'bajos cromaticos', 'cromatico', 'unlp', 'ilmt', 'linea de bajo', 'cliche', 'disminuido', 'paso', 'dominante secundario', 'conduccion'],
  'har-tango': ['tango', 'marcato', 'sincopa', 'bordoneo', 'arrastre', 'yumba', 'salgan', 'piazzolla', 'rioplatense', 'milonga', 'bandoneon', 'fascio'],
  'har-folklore-ar': ['folklore', 'folclore', 'chacarera', 'zamba', 'vidala', 'gato', 'escondido', 'rasgueo', 'chasquido', 'bombo', 'leguero', '6/8', '3/4', 'argentino', 'fascio', 'colli'],
  'har-brasil': ['brasil', 'brasilena', 'samba', 'bossa', 'bossa nova', 'choro', 'baiao', 'partido alto', 'mpb', 'jobim', 'joao gilberto', 'sincopa', 'clave'],
  'rhy-scale-pulse': ['subdivision', 'subdivisiones', 'pulso', 'tresillo', 'quintillo', 'seisillo', 'septillo', 'nonillo', 'corchea', 'semicorchea', 'fusa', 'ritmo', 'escala ritmica', 'colli'],
  'rhy-amalgams': ['amalgama', 'amalgamas', 'irregular', 'irregulares', '5/8', '7/8', '9/8', 'aditivo', 'compas', 'asimetrica', 'asimetrico', 'gramani', 'hoenig'],
  'rhy-gavin-displacement': ['desplazamiento', 'desplazar', 'ritmo negativo', 'negativo', 'gavin', 'harrison', 'ilusion', 'override', 'contratiempo', 'sincopa', 'modulacion metrica'],
  'rhy-hoenig-gramani-poly': ['polimetria', 'polirritmia', 'polirritmo', 'hoenig', 'gramani', 'weidenmueller', '3:2', '4:3', '5:4', '7:4', 'ostinato', 'clave', 'modulacion'],
  'rhy-body-percussion': ['percusion corporal', 'corporal', 'cuerpo', 'palmas', 'pies', 'coordinacion', 'independencia', 'ostinato', 'rutina', 'voz'],
  'rhy-bombometro': ['bombo', 'leguero', 'bombometro', 'parche', 'aro', 'chacarera', 'zamba', 'folklore', '6/8', '3/4', 'malambo', 'gato', 'escondido'],
};

const AUTHOR_KEYWORDS_BY_SOURCE_ID: Record<string, string[]> = {
  liebman_chromatic: ['liebman'],
  slonimsky_thesaurus: ['slonimsky'],
  lateef_repository: ['lateef'],
  coker_patterns_for_jazz: ['coker'],
  coker_how_to_practice_jazz: ['coker'],
  coker_teaching_of_jazz: ['coker'],
  bergonzi_inside_series: ['bergonzi'],
  barry_harris_method: ['barry harris', 'rees', 'galliano', 'kingstone'],
  unlp_croma_bajos: ['unlp', 'ilmt', 'soria', 'alchourron', 'levine', 'jaffe'],
  tradiciones_sur: ['salgan', 'fascio', 'colli', 'tango', 'folklore', 'brasil'],
  gavin_harrison_illusions: ['harrison', 'gavin'],
  hoenig_gramani_poly: ['hoenig', 'gramani', 'weidenmueller'],
};

const NORM_CACHE = new Map<string, string>();
const MAX_NORM_CACHE = 6000;

export function normalizeText(text: string): string {
  const key = text || '';
  const hit = NORM_CACHE.get(key);
  if (hit !== undefined) return hit;
  const normalized = key
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[«»"*_—–·()[\]]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (NORM_CACHE.size >= MAX_NORM_CACHE) {
    NORM_CACHE.clear();
  }
  NORM_CACHE.set(key, normalized);
  return normalized;
}

export function splitAuthorAndBook(raw: string): { author: string; bookTitle: string } {
  const cleaned = raw.trim();
  const dashIdx = cleaned.indexOf(' — ');
  if (dashIdx > 0) {
    const author = cleaned.slice(0, dashIdx).trim();
    const bookTitle = cleaned.slice(dashIdx + 3).trim();
    return {
      author: author === '—' || author === '' ? 'Varios / Apunte' : author,
      bookTitle: bookTitle || cleaned,
    };
  }
  return { author: 'Referencia / Libro', bookTitle: cleaned };
}

export function parseCitationString(raw: string): {
  chapterOrSection: string;
  author: string;
  bookTitle: string;
  pageLocator: string;
  hasVerifiedPage: boolean;
} {
  let working = raw.trim();
  // Strip trailing [conceptId]
  working = working.replace(/\s*\[[^\]]+\]\s*$/, '').trim();

  // Extract section title «...»
  let chapterOrSection = '';
  const secMatch = working.match(/^«([^»]+)»\s*—\s*/);
  if (secMatch) {
    chapterOrSection = secMatch[1].trim();
    working = working.slice(secMatch[0].length).trim();
  }
  if (chapterOrSection.includes('coincide con patrón dinámico')) {
    chapterOrSection = 'Sección relacionada';
  }

  // Extract author, *Book Title* and trailing (locator) robustly even when author has parentheses like "(pról. ...)"
  let author = 'Varios';
  let bookTitle = '';
  let pageLocator = '';

  const italicLocatorMatch = working.match(/^(.*?),\s*\*([^*]+)\*\s*(?:\((.+)\))?\s*$/);
  if (italicLocatorMatch) {
    author = italicLocatorMatch[1].trim() || 'Varios';
    bookTitle = italicLocatorMatch[2].trim();
    pageLocator = (italicLocatorMatch[3] ?? '').trim();
  } else {
    const lastParenIdx = working.lastIndexOf(' (');
    if (lastParenIdx > 0 && working.endsWith(')')) {
      pageLocator = working.slice(lastParenIdx + 2, -1).trim();
      working = working.slice(0, lastParenIdx).trim();
    }
    const parts = splitAuthorAndBook(working);
    author = parts.author;
    bookTitle = parts.bookTitle.replace(/\*/g, '').trim();
  }

  const hasVerifiedPage = /\b(pp?\.\s*\d+|pág|impresa?\s+p\.|cap\.\s*\d+|clases?\s*\d+|lección\s*\d+|sección)/i.test(
    pageLocator
  );

  return {
    chapterOrSection: chapterOrSection || 'Referencia',
    author,
    bookTitle: bookTitle || raw.slice(0, 80),
    pageLocator: pageLocator || 'Ver ficha en Biblioteca',
    hasVerifiedPage,
  };
}

function extractTopicKeywords(topic: Topic): { strong: string[]; normal: string[] } {
  const strongSet = new Set<string>();
  const normalSet = new Set<string>();

  for (const exp of TOPIC_EXPANSIONS[topic.id] ?? []) {
    strongSet.add(normalizeText(exp));
  }
  for (const ref of topic.sourceRefs) {
    for (const kw of AUTHOR_KEYWORDS_BY_SOURCE_ID[ref.sourceId] ?? []) {
      strongSet.add(normalizeText(kw));
    }
  }
  for (const tag of topic.tags) {
    const n = normalizeText(tag);
    if (n.length >= 3 && !STOPWORDS.has(n)) strongSet.add(n);
  }

  const rawWords = normalizeText(`${topic.title} ${topic.subtitle} ${topic.summary}`).split(' ');
  for (const w of rawWords) {
    if (w.length >= 4 && !STOPWORDS.has(w)) {
      normalSet.add(w);
    }
  }

  return {
    strong: Array.from(strongSet).filter(Boolean),
    normal: Array.from(normalSet).filter((w) => !strongSet.has(w)),
  };
}

function inferPathForSection(sec: FullSection): PathId {
  const text = normalizeText(
    `${sec.pilar ?? ''} ${sec.categoriaOriginal ?? ''} ${sec.titulo ?? ''} ${(sec.tags ?? []).join(' ')}`
  );
  if (
    /ritm|polim|polirr|subdiv|compas|clave|bombo|percusion|groov|amalg|chacarera|zamba|sincop|desplaz|modulacion metrica|gramani|hoenig|harrison/.test(
      text
    )
  ) {
    return 'rhythm';
  }
  if (
    /melod|impro|escala|bergonzi|bebop|bop|pentaton|celul|interval|slonimsky|lateef|liebman|frase|linea|enclos|arpeg|solo|coker|hexaton/.test(
      text
    ) &&
    !/voicing|drop|cuartal|rootless|acordes con barra|upper structure|inversion/.test(text)
  ) {
    return 'melody';
  }
  return 'harmony';
}

function scoreText(text: string, strong: string[], normal: string[]): number {
  if (!text) return 0;
  let score = 0;
  for (const kw of strong) {
    if (kw && text.includes(kw)) score += 6;
  }
  for (const kw of normal) {
    if (kw && text.includes(kw)) score += 2;
  }
  return score;
}

interface MatchCacheEntry {
  sourcesRef: SourcesRawPayload | null;
  contentRef: Record<string, string> | null;
  coreRef: CoreDataModule | null;
  results: LibraryMatchItem[];
}

const TOPIC_MATCH_CACHE = new Map<string, MatchCacheEntry>();

export function matchLibraryForTopic(
  topic: Topic,
  sourcesData: SourcesRawPayload | null,
  contentData: Record<string, string> | null,
  coreData: CoreDataModule | null,
  maxItems = 60
): LibraryMatchItem[] {
  if (!sourcesData && !coreData && !contentData) return [];

  const cacheKey = `${topic.id}::${maxItems}`;
  const cached = TOPIC_MATCH_CACHE.get(cacheKey);
  if (
    cached &&
    cached.sourcesRef === sourcesData &&
    cached.contentRef === contentData &&
    cached.coreRef === coreData
  ) {
    return cached.results;
  }

  const { strong, normal } = extractTopicKeywords(topic);
  const results: LibraryMatchItem[] = [];
  const seenKeys = new Set<string>();

  const citationsBySection = (sourcesData?.citationsBySection ?? {}) as Record<
    string,
    { books?: string[]; citas?: string[]; conceptIds?: string[] }
  >;

  const verifiedSources = (
    (sourcesData as { verifiedSources?: Record<string, VerifiedSourceRecord> } | null)
      ?.verifiedSources ?? {}
  );

  // 1. Check ALL sections from coreData + citationsBySection + content.json
  const sections: FullSection[] = coreData?.ALL_SECTIONS ?? [];
  for (const sec of sections) {
    const cit = citationsBySection[sec.id] ?? sec.citations;
    const rawBody = contentData?.[sec.id] ?? sec.content ?? '';
    const titleNorm = normalizeText(sec.titulo ?? '');
    const tagsNorm = normalizeText((sec.tags ?? []).join(' '));
    const authorNorm = normalizeText(sec.autor ?? '');
    const catNorm = normalizeText(sec.categoriaOriginal ?? '');
    const resNorm = normalizeText(sec.resumen ?? '');
    const booksNorm = normalizeText((cit?.books ?? []).join(' '));
    const citasNorm = normalizeText((cit?.citas ?? []).join(' '));
    const bodyNorm = normalizeText(rawBody.slice(0, 1200));

    let score = 0;
    score += scoreText(titleNorm, strong, normal) * 2.5;
    score += scoreText(tagsNorm, strong, normal) * 2.0;
    score += scoreText(booksNorm, strong, normal) * 1.5;
    score += scoreText(authorNorm, strong, normal) * 1.5;
    score += scoreText(citasNorm, strong, normal) * 1.1;
    score += scoreText(catNorm, strong, normal) * 0.9;
    score += scoreText(resNorm, strong, normal) * 1.0;
    score += Math.min(8, scoreText(bodyNorm, strong, normal) * 0.25);

    if (score < 8) continue;

    // Emit parsed citation rows for this section (up to 2 best citations) or fallback to section metadata
    const citasList = cit?.citas ?? [];
    if (citasList.length > 0) {
      let emitted = 0;
      for (const rawCita of citasList) {
        if (emitted >= 2) break;
        const parsed = parseCitationString(rawCita);
        const dedupKey = normalizeText(
          `${sec.id}::${parsed.bookTitle}::${parsed.pageLocator.slice(0, 40)}`
        );
        if (seenKeys.has(dedupKey)) continue;
        seenKeys.add(dedupKey);
        results.push({
          id: `sec-cit-${sec.id}-${emitted}`,
          author: parsed.author,
          bookTitle: parsed.bookTitle,
          chapterOrSection: sec.titulo || parsed.chapterOrSection,
          pageLocator: parsed.pageLocator,
          sectionId: sec.id,
          sourceKind: 'section',
          score: Math.round(score + (parsed.hasVerifiedPage ? 4 : 0)),
          hasVerifiedPage: parsed.hasVerifiedPage,
          hasFullText: rawBody.trim().length > 40,
          preview: sec.resumen,
          tags: sec.tags,
        });
        emitted += 1;
      }
    } else {
      const firstBook = cit?.books?.[0];
      const bookParsed = firstBook
        ? splitAuthorAndBook(firstBook)
        : { author: sec.autor || 'Apunte integrado', bookTitle: sec.categoriaOriginal || 'Cuaderno Musical' };
      const dedupKey = normalizeText(`${sec.id}::${bookParsed.bookTitle}`);
      if (!seenKeys.has(dedupKey)) {
        seenKeys.add(dedupKey);
        results.push({
          id: `sec-${sec.id}`,
          author: bookParsed.author,
          bookTitle: bookParsed.bookTitle,
          chapterOrSection: sec.titulo,
          pageLocator: sec.categoriaOriginal || 'Lectura integrada',
          sectionId: sec.id,
          sourceKind: 'section',
          score: Math.round(score),
          hasVerifiedPage: false,
          hasFullText: rawBody.trim().length > 40,
          preview: sec.resumen,
          tags: sec.tags,
        });
      }
    }
  }

  // 2. Check ALL bibliography strings in sources.json (411 books/apuntes)
  const bibliography = sourcesData?.bibliography ?? [];
  const representedBooks = new Set(results.map((r) => normalizeText(r.bookTitle)));
  for (let i = 0; i < bibliography.length; i++) {
    const raw = bibliography[i];
    const norm = normalizeText(raw);
    const sc = scoreText(norm, strong, normal);
    if (sc < 6) continue;
    const { author, bookTitle } = splitAuthorAndBook(raw);
    const bookNorm = normalizeText(bookTitle);
    if (representedBooks.has(bookNorm)) continue;
    const dedupKey = `bib::${bookNorm}`;
    if (seenKeys.has(dedupKey)) continue;
    seenKeys.add(dedupKey);
    results.push({
      id: `bib-${i}`,
      author,
      bookTitle,
      chapterOrSection: 'Obra en bibliografía completa',
      pageLocator: 'Ver en Biblioteca / Autores',
      sourceKind: 'bibliography',
      score: Math.round(sc),
      hasVerifiedPage: false,
    });
  }

  // 3. Also include relevant verifiedSources not already pinned directly on topic.sourceRefs
  const pinnedIds = new Set(topic.sourceRefs.map((r) => r.sourceId));
  for (const vs of Object.values(verifiedSources)) {
    if (pinnedIds.has(vs.id)) continue;
    const norm = normalizeText(`${vs.author} ${vs.title} ${vs.detail}`);
    const sc = scoreText(norm, strong, normal);
    if (sc < 6) continue;
    const dedupKey = `ver::${normalizeText(vs.title)}`;
    if (seenKeys.has(dedupKey)) continue;
    seenKeys.add(dedupKey);
    results.push({
      id: `ver-${vs.id}`,
      author: vs.author,
      bookTitle: vs.title,
      chapterOrSection: 'Referencia verificada',
      pageLocator: vs.pages,
      sourceKind: 'verified',
      score: Math.round(sc + (vs.locatorStatus === 'known' ? 5 : 0)),
      hasVerifiedPage: vs.locatorStatus === 'known',
      hasFullText: false,
      preview: vs.detail,
      detail: vs.detail,
      publisher: vs.publisher,
      year: vs.year ? String(vs.year) : undefined,
      tags: topic.tags,
    });
  }

  results.sort((a, b) => {
    if (Boolean(a.sectionId) !== Boolean(b.sectionId)) {
      return a.sectionId ? -1 : 1;
    }
    if (b.score !== a.score) return b.score - a.score;
    if (a.hasVerifiedPage !== b.hasVerifiedPage) return a.hasVerifiedPage ? -1 : 1;
    return a.bookTitle.localeCompare(b.bookTitle, 'es');
  });

  const sliced = results.slice(0, maxItems);
  TOPIC_MATCH_CACHE.set(cacheKey, {
    sourcesRef: sourcesData,
    contentRef: contentData,
    coreRef: coreData,
    results: sliced,
  });
  return sliced;
}

export function buildBookAuthorIndex(
  paths: StudyPath[],
  sourcesData: SourcesRawPayload | null,
  coreData: CoreDataModule | null
): BookAuthorEntry[] {
  const byKey = new Map<string, BookAuthorEntry>();
  const defaultTopicByPath = new Map<PathId, { path: StudyPath; levelTitle: string; topic: Topic }>();
  const topicById = new Map<string, { path: StudyPath; levelTitle: string; topic: Topic }>();
  const allTopics: Array<{ path: StudyPath; levelTitle: string; topic: Topic; keywords: { strong: string[]; normal: string[] } }> = [];

  for (const path of paths) {
    for (const lvl of path.levels) {
      for (const topic of lvl.topics) {
        const info = { path, levelTitle: lvl.title, topic };
        topicById.set(topic.id, info);
        if (!defaultTopicByPath.has(path.id)) {
          defaultTopicByPath.set(path.id, info);
        }
        allTopics.push({ ...info, keywords: extractTopicKeywords(topic) });
      }
    }
  }

  const pickBestTopic = (pathId: PathId, hintText: string) => {
    const norm = normalizeText(hintText);
    let best = defaultTopicByPath.get(pathId) ?? allTopics[0];
    let bestScore = -1;
    for (const item of allTopics) {
      let sc = scoreText(norm, item.keywords.strong, item.keywords.normal);
      if (item.path.id === pathId) sc += 3;
      if (sc > bestScore) {
        bestScore = sc;
        best = item;
      }
    }
    return best;
  };

  const ensureEntry = (author: string, bookTitle: string, isVerified = false): BookAuthorEntry => {
    const cleanTitle = bookTitle.replace(/\*/g, '').trim();
    const cleanAuthor = author.trim() || 'Varios / Apunte';
    const key = normalizeText(cleanTitle).slice(0, 72) || normalizeText(cleanAuthor);
    const existing = byKey.get(key);
    if (existing) {
      if (existing.author === 'Referencia / Libro' && cleanAuthor !== 'Referencia / Libro') {
        existing.author = cleanAuthor;
        existing.displayLabel = `${cleanAuthor} — ${existing.bookTitle}`;
      }
      if (isVerified) existing.isVerified = true;
      return existing;
    }
    const combinedNorm = normalizeText(`${cleanAuthor} ${cleanTitle}`);
    const isFeatured = FEATURED_AUTHOR_PATTERNS.some((p) => combinedNorm.includes(p.query));
    const entry: BookAuthorEntry = {
      key,
      displayLabel:
        cleanAuthor && cleanAuthor !== 'Referencia / Libro'
          ? `${cleanAuthor} — ${cleanTitle}`
          : cleanTitle,
      author: cleanAuthor,
      bookTitle: cleanTitle,
      isFeatured,
      isVerified,
      chapters: [],
      pathsCovered: [],
    };
    byKey.set(key, entry);
    return entry;
  };

  const addChapter = (entry: BookAuthorEntry, chap: BookMappedChapter) => {
    const dup = entry.chapters.some(
      (c) =>
        c.sectionId &&
        chap.sectionId &&
        c.sectionId === chap.sectionId &&
        c.topicId === chap.topicId
    );
    if (dup) return;
    if (entry.chapters.some((c) => c.chapterOrSection === chap.chapterOrSection && c.topicId === chap.topicId)) {
      return;
    }
    entry.chapters.push(chap);
    if (!entry.pathsCovered.includes(chap.pathId)) {
      entry.pathsCovered.push(chap.pathId);
    }
  };

  // 1. Seed with verifiedSources (ensures Liebman, Slonimsky, Lateef, Coker x3, etc. appear!)
  const verifiedSources = (
    (sourcesData as { verifiedSources?: Record<string, VerifiedSourceRecord> } | null)
      ?.verifiedSources ?? {}
  );
  for (const vs of Object.values(verifiedSources)) {
    const entry = ensureEntry(vs.author, vs.title, vs.locatorStatus === 'known');
    entry.verifiedDetail = vs.detail;
    entry.verifiedPages = vs.pages;

    for (const path of paths) {
      for (const lvl of path.levels) {
        for (const topic of lvl.topics) {
          for (const ref of topic.sourceRefs) {
            if (ref.sourceId === vs.id) {
              addChapter(entry, {
                id: `vs-${vs.id}-${topic.id}`,
                chapterOrSection: topic.title,
                pageLocator: ref.locator ?? vs.pages,
                pathId: path.id,
                pathTitle: path.title,
                levelTitle: lvl.title,
                topicId: topic.id,
                topicTitle: topic.title,
                sourceKind: 'verified',
              });
            }
          }
        }
      }
    }
  }

  // 2. Seed ALL 411 bibliography books from sources.json
  for (const raw of sourcesData?.bibliography ?? []) {
    const { author, bookTitle } = splitAuthorAndBook(raw);
    ensureEntry(author, bookTitle, false);
  }

  // 3. Map ALL sections and citationsBySection chapters to their Path/Level/Topic
  const citationsBySection = (sourcesData?.citationsBySection ?? {}) as Record<
    string,
    { books?: string[]; citas?: string[]; conceptIds?: string[] }
  >;

  for (const sec of coreData?.ALL_SECTIONS ?? []) {
    const cit = citationsBySection[sec.id] ?? sec.citations;
    const pathId = inferPathForSection(sec);
    const matched = pickBestTopic(
      pathId,
      `${sec.titulo} ${(sec.tags ?? []).join(' ')} ${sec.resumen ?? ''} ${sec.categoriaOriginal ?? ''} ${(cit?.books ?? []).join(' ')}`
    );

    const citasList = cit?.citas ?? [];
    if (citasList.length > 0) {
      for (let i = 0; i < citasList.length; i++) {
        const parsed = parseCitationString(citasList[i]);
        const entry = ensureEntry(parsed.author, parsed.bookTitle, parsed.hasVerifiedPage);
        addChapter(entry, {
          id: `map-${sec.id}-${i}`,
          chapterOrSection: sec.titulo || parsed.chapterOrSection,
          pageLocator: parsed.pageLocator,
          sectionId: sec.id,
          pathId: matched.path.id,
          pathTitle: matched.path.title,
          levelTitle: matched.levelTitle,
          topicId: matched.topic.id,
          topicTitle: matched.topic.title,
          sourceKind: 'section',
        });
      }
    } else if ((cit?.books ?? []).length > 0) {
      for (const b of cit!.books!) {
        const { author, bookTitle } = splitAuthorAndBook(b);
        const entry = ensureEntry(author, bookTitle, false);
        addChapter(entry, {
          id: `map-b-${sec.id}`,
          chapterOrSection: sec.titulo,
          pageLocator: sec.categoriaOriginal || 'Ver en Biblioteca',
          sectionId: sec.id,
          pathId: matched.path.id,
          pathTitle: matched.path.title,
          levelTitle: matched.levelTitle,
          topicId: matched.topic.id,
          topicTitle: matched.topic.title,
          sourceKind: 'section',
        });
      }
    }
  }

  // 4. For any bibliography book that still has 0 mapped chapters, infer its best Path/Level/Topic
  for (const entry of byKey.values()) {
    if (entry.chapters.length === 0) {
      const hint = `${entry.author} ${entry.bookTitle}`;
      const norm = normalizeText(hint);
      const inferredPath: PathId =
        /ritm|polirr|polim|drum|bater|perc|groov|gramani|hoenig|harrison|bombo|clave|sincop/.test(norm)
          ? 'rhythm'
          : /melod|impro|escala|scale|pattern|bergonzi|slonimsky|lateef|liebman|coker|bebop|bop|linea|solo|arpeg|etude|exercise/.test(norm)
            ? 'melody'
            : 'harmony';
      const target = pickBestTopic(inferredPath, hint);
      const tInfo = topicById.get(target.topic.id) ?? target;
      addChapter(entry, {
        id: `bib-map-${entry.key}`,
        chapterOrSection: `Consulta sugerida en ${tInfo.topic.title}`,
        pageLocator: entry.verifiedPages ?? 'Obra completa en Biblioteca',
        pathId: tInfo.path.id,
        pathTitle: tInfo.path.title,
        levelTitle: tInfo.levelTitle,
        topicId: tInfo.topic.id,
        topicTitle: tInfo.topic.title,
        sourceKind: 'bibliography',
      });
    }
  }

  return Array.from(byKey.values()).sort((a, b) => {
    const aWithSec = a.chapters.some((c) => Boolean(c.sectionId));
    const bWithSec = b.chapters.some((c) => Boolean(c.sectionId));
    if (a.isFeatured !== b.isFeatured) return a.isFeatured ? -1 : 1;
    if (aWithSec !== bWithSec) return aWithSec ? -1 : 1;
    if (b.chapters.length !== a.chapters.length) return b.chapters.length - a.chapters.length;
    return a.displayLabel.localeCompare(b.displayLabel, 'es');
  });
}
