import { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  ArrowLeft,
  ArrowRight,
  BookMarked,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Compass,
  Drum,
  Headphones,
  Layers,
  Library,
  ListTree,
  Music2,
  RotateCcw,
  Search,
  Sliders,
  Wrench,
  X,
} from 'lucide-react';
import studyPathsRaw from '../data/studyPaths.json';
import { usePractice } from '../context/PracticeContext';
import { useInstrument } from '../context/InstrumentContext';
import { readPathProgressSummary, readTopicProgress, useProgress } from '../hooks/useProgress';
import {
  useContentData,
  useCoreDataModule,
  useSourcesData,
  type CoreDataModule,
  type SourcesRawPayload,
} from '../lib/lazyDataLoader';
import { stopAllAudio } from '../lib/audio';
import { readStudySession, writeStudySession } from '../lib/sessionState';
import { normalizeKeyName } from '../lib/noteNames';
import {
  buildBookAuthorIndex,
  FEATURED_AUTHOR_PATTERNS,
  matchLibraryForTopic,
  normalizeText,
  type BookAuthorEntry,
  type LibraryMatchItem,
} from '../lib/studyLibraryMatcher';
import { mapTopicToCabin } from '../lib/topicToCabinMapper';
import {
  ALL_PATH_IDS,
  KEYS_CIRCLE_OF_FIFTHS,
  pcToKeyLabel,
  type PathId,
  type StudyPath,
  type StudyPathsPayload,
  type Topic,
  type VerifiedSourceRecord,
} from '../types/lab';
import { PracticeLab } from './PracticeLab';
import { AdaptiveInstrumentScore } from './AdaptiveInstrumentScore';
import {
  buildPedagogyScoreEvents,
  findPedagogyForTopic,
} from '../data/bookPedagogyEnrichment';
import { NOTE_NAMES } from '../lib/audio';

const STUDY_PATHS_DATA = studyPathsRaw as unknown as StudyPathsPayload;
export const ACTIVE_STUDY_TOPIC_STORAGE_KEY = 'cuaderno-musical:active-topic';

export interface RequestedStudyTopic {
  pathId: PathId;
  topicId: string;
  nonce: number;
}

export interface StudyPathsHubProps {
  activeKeyPc: number;
  onChangeKeyPc?: (pc: number) => void;
  onOpenRoutines?: () => void;
  onOpenLibrary?: () => void;
  onReadTheory?: (sectionId: string) => void;
  requestedTopic?: RequestedStudyTopic | null;
  onActiveTopicChange?: (topicId: string) => void;
}

type HubViewMode = 'sheet' | 'overview' | 'books';

interface FlattenedTopicEntry {
  path: StudyPath;
  levelTitle: string;
  topic: Topic;
  stepInPath: number;
  pathTotalSteps: number;
}

const ALL_TOPICS_FLAT: FlattenedTopicEntry[] = STUDY_PATHS_DATA.paths.flatMap((path) => {
  const pathTotalSteps = path.levels.reduce((acc, lvl) => acc + lvl.topics.length, 0);
  let stepCounter = 0;
  return path.levels.flatMap((lvl) =>
    lvl.topics.map((topic) => {
      stepCounter += 1;
      return {
        path,
        levelTitle: lvl.title,
        topic,
        stepInPath: stepCounter,
        pathTotalSteps,
      };
    })
  );
});

function getPathIcon(pathId: PathId) {
  switch (pathId) {
    case 'melody':
      return Music2;
    case 'harmony':
      return Sliders;
    case 'rhythm':
      return Drum;
    case 'orchestration':
      return Layers;
    case 'acoustics':
      return Activity;
    case 'lutherie':
      return Wrench;
    case 'production':
      return Headphones;
    case 'songbook':
      return BookMarked;
    default:
      return Music2;
  }
}

const PATH_SHORT_LABELS: Record<PathId, string> = {
  melody: 'Melodía',
  harmony: 'Armonía',
  rhythm: 'Ritmo',
  orchestration: 'Orquestación',
  acoustics: 'Acústica',
  lutherie: 'Luthería',
  production: 'Producción',
  songbook: 'Cancionero',
};

const PATH_BADGE_LABELS: Record<PathId, string> = {
  melody: 'Camino 1 · Melodía',
  harmony: 'Camino 2 · Armonía',
  rhythm: 'Camino 3 · Ritmo',
  orchestration: 'Camino 4 · Orquestación',
  acoustics: 'Camino 5 · Acústica',
  lutherie: 'Camino 6 · Luthería',
  production: 'Camino 7 · Producción',
  songbook: 'Camino 8 · Cancionero',
};

function getPathAccentClasses(pathId: PathId) {
  switch (pathId) {
    case 'melody':
      return {
        badge: 'bg-amber-500/12 text-amber-800 border-amber-500/30',
        iconBg: 'bg-amber-500/12 text-amber-700',
        bar: 'bg-amber-600',
      };
    case 'harmony':
      return {
        badge: 'bg-sky-500/12 text-sky-800 border-sky-500/30',
        iconBg: 'bg-sky-500/12 text-sky-700',
        bar: 'bg-sky-600',
      };
    case 'rhythm':
      return {
        badge: 'bg-emerald-500/12 text-emerald-800 border-emerald-500/30',
        iconBg: 'bg-emerald-500/12 text-emerald-700',
        bar: 'bg-emerald-600',
      };
    case 'orchestration':
      return {
        badge: 'bg-violet-500/12 text-violet-800 border-violet-500/30',
        iconBg: 'bg-violet-500/12 text-violet-700',
        bar: 'bg-violet-600',
      };
    case 'acoustics':
      return {
        badge: 'bg-cyan-500/12 text-cyan-800 border-cyan-500/30',
        iconBg: 'bg-cyan-500/12 text-cyan-700',
        bar: 'bg-cyan-600',
      };
    case 'lutherie':
      return {
        badge: 'bg-orange-500/12 text-orange-800 border-orange-500/30',
        iconBg: 'bg-orange-500/12 text-orange-700',
        bar: 'bg-orange-600',
      };
    case 'production':
      return {
        badge: 'bg-rose-500/12 text-rose-800 border-rose-500/30',
        iconBg: 'bg-rose-500/12 text-rose-700',
        bar: 'bg-rose-600',
      };
    case 'songbook':
      return {
        badge: 'bg-indigo-500/12 text-indigo-800 border-indigo-500/30',
        iconBg: 'bg-indigo-500/12 text-indigo-700',
        bar: 'bg-indigo-600',
      };
  }
}

function findFlatEntryByTopicId(topicId: string | null | undefined): FlattenedTopicEntry | null {
  if (!topicId) return null;
  return ALL_TOPICS_FLAT.find((e) => e.topic.id === topicId) ?? null;
}

function readInitialTopicId(): string {
  const sessionTopicId = readStudySession()?.topicId;
  if (sessionTopicId && findFlatEntryByTopicId(sessionTopicId)) {
    return sessionTopicId;
  }
  if (typeof window !== 'undefined') {
    try {
      const saved = window.localStorage.getItem(ACTIVE_STUDY_TOPIC_STORAGE_KEY);
      if (saved && findFlatEntryByTopicId(saved)) {
        return saved;
      }
    } catch {
      // ignore storage errors
    }
  }
  return ALL_TOPICS_FLAT[0]?.topic.id ?? '';
}

function saveActiveTopicId(topicId: string): void {
  if (typeof window === 'undefined' || !topicId) return;
  try {
    window.localStorage.setItem(ACTIVE_STUDY_TOPIC_STORAGE_KEY, topicId);
  } catch {
    // ignore storage errors
  }
  const found = findFlatEntryByTopicId(topicId);
  writeStudySession({
    topicId,
    ...(found ? { pathId: found.path.id } : {}),
  });
}

function TopicTheoryBlock({
  topic,
  activeKeyPc,
  verifiedSources,
  sourcesData,
  contentData,
  coreData,
  loadingLibrary,
  onOpenSection,
  onOpenLibrary,
  onPracticeTopic,
}: {
  topic: Topic;
  activeKeyPc: number;
  verifiedSources: Record<string, VerifiedSourceRecord>;
  sourcesData: SourcesRawPayload | null;
  contentData: Record<string, string> | null;
  coreData: CoreDataModule | null;
  loadingLibrary: boolean;
  onOpenSection: (sectionId: string) => void;
  onOpenLibrary: () => void;
  onPracticeTopic: (topic: Topic) => void;
}) {
  const [libraryExpanded, setLibraryExpanded] = useState(false);
  const [filterText, setFilterText] = useState('');
  const [selectedBibItem, setSelectedBibItem] = useState<LibraryMatchItem | null>(null);

  useEffect(() => {
    setFilterText('');
    setSelectedBibItem(null);
  }, [topic.id]);

  useEffect(() => {
    if (!selectedBibItem) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSelectedBibItem(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [selectedBibItem]);

  const libraryMatches = useMemo(
    () => matchLibraryForTopic(topic, sourcesData, contentData, coreData, 80),
    [topic, sourcesData, contentData, coreData]
  );

  const filteredMatches = useMemo(() => {
    const q = normalizeText(filterText);
    if (!q) return libraryMatches;
    return libraryMatches.filter((m) =>
      normalizeText(`${m.author} ${m.bookTitle} ${m.chapterOrSection} ${m.pageLocator}`).includes(q)
    );
  }, [libraryMatches, filterText]);

  const directReadableCount = useMemo(
    () => libraryMatches.filter((m) => Boolean(m.sectionId)).length,
    [libraryMatches]
  );

  return (
    <section
      aria-labelledby={`step-1-${topic.id}`}
      className="bg-surface border border-line rounded-xl p-5 sm:p-7 space-y-5"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-line pb-3">
        <h2
          id={`step-1-${topic.id}`}
          className="font-display text-lg sm:text-xl font-semibold text-ink"
        >
          1. Teoría y Libros de referencia
        </h2>
        <span className="text-[11px] font-mono text-muted">
          {loadingLibrary
            ? 'Cargando bibliografía…'
            : `${topic.sourceRefs.length} base · ${libraryMatches.length} en tu biblioteca`}
        </span>
      </div>

      <p className="text-sm text-muted leading-relaxed">{topic.summary}</p>

      {/* Enriched Author Pedagogy + Step-by-Step Formulas + Live 4/4 Playable Score */}
      {(() => {
        const pedEntries = findPedagogyForTopic(topic.id, topic.title);
        const primaryPed = pedEntries[0];
        if (!primaryPed) return null;
        const pedEvents = buildPedagogyScoreEvents(primaryPed, activeKeyPc);
        return (
          <div className="rounded-xl border border-accent/25 bg-accent-soft/25 p-4 sm:p-5 space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-2 border-b border-line pb-2.5">
              <div>
                <p className="text-[11px] font-mono font-semibold text-accent uppercase tracking-wide">
                  Guía pedagógica completa · {primaryPed.author}
                </p>
                <h3 className="font-display text-base sm:text-lg font-semibold text-ink">
                  {primaryPed.workTitle}
                </h3>
              </div>
              <span className="px-2 py-0.5 rounded-md font-mono text-[11px] bg-surface border border-line text-ink">
                Tonalidad: {NOTE_NAMES[activeKeyPc]}
              </span>
            </div>

            <p className="text-xs sm:text-sm text-ink/90 leading-relaxed">
              {primaryPed.explanation}
            </p>
            <p className="text-xs text-muted leading-relaxed">
              <strong className="text-ink">Cuándo usarlo:</strong> {primaryPed.whenToUse}
            </p>

            <div className="space-y-1.5">
              <h4 className="text-[11px] font-mono uppercase tracking-wide text-accent font-semibold">
                Fórmulas prácticas paso a paso
              </h4>
              <ul className="space-y-1.5">
                {primaryPed.formulas.map((f, fi) => (
                  <li
                    key={fi}
                    className="flex items-start gap-2 text-xs text-ink bg-surface border border-line rounded-lg px-3 py-2"
                  >
                    <span className="font-mono font-bold text-accent shrink-0">{fi + 1}.</span>
                    <span>{f}</span>
                  </li>
                ))}
              </ul>
            </div>

            <AdaptiveInstrumentScore
              events={pedEvents}
              concertRootPc={activeKeyPc}
              timeSignature={primaryPed.timeSignature}
              barsPerSystem={2}
              defaultBpm={topic.lab?.bpmDefault ?? 96}
              showInteractiveInstrument={false}
              title={`Ejemplo en vivo · ${primaryPed.author} (${NOTE_NAMES[activeKeyPc]})`}
              subtitle="Partitura real en compases de 4/4 adaptada a tu instrumento · Usá ▶ Escuchar, BPM y Loop o hacé clic en cualquier nota"
            />
          </div>
        );
      })()}

      <div className="space-y-2">
        <h3 className="text-xs font-mono uppercase tracking-wide text-muted">Objetivos de estudio</h3>
        <ul className="space-y-2">
          {topic.objectives.map((obj, idx) => (
            <li
              key={idx}
              className="flex items-start gap-2.5 p-3 rounded-xl bg-subtle/60 border border-line text-sm text-ink"
            >
              <span className="w-5 h-5 rounded-full bg-accent-soft text-accent font-mono text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                {idx + 1}
              </span>
              <span>{obj}</span>
            </li>
          ))}
        </ul>
      </div>

      {topic.sourceRefs.length > 0 && (
        <div className="space-y-2">
          <h3 className="text-xs font-mono uppercase tracking-wide text-muted flex items-center gap-1.5">
            <BookOpen className="w-3.5 h-3.5 text-accent" />
            <span>Referencias principales del tema</span>
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
            {topic.sourceRefs.map((ref, idx) => {
              const rec = verifiedSources[ref.sourceId];
              return (
                <div
                  key={`${ref.sourceId}-${idx}`}
                  className="p-3.5 rounded-xl bg-canvas border border-line space-y-1"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="text-sm font-semibold text-ink">
                      {rec ? rec.title : ref.sourceId}
                    </div>
                    <span
                      className={`px-2 py-0.5 rounded-md font-mono text-[11px] border ${
                        rec?.locatorStatus === 'known'
                          ? 'bg-emerald-500/10 text-emerald-800 border-emerald-500/30'
                          : 'bg-subtle text-muted border-line'
                      }`}
                    >
                      {ref.locator ?? rec?.pages ?? 'Integrada'}
                    </span>
                  </div>
                  {rec && (
                    <p className="text-xs text-muted">
                      {rec.author}
                      {rec.year ? ` (${rec.year})` : ''}
                      {rec.publisher ? ` · ${rec.publisher}` : ''}
                    </p>
                  )}
                  {(ref.note || rec?.detail) && (
                    <p className="text-xs text-muted/90 leading-relaxed">
                      {ref.note ?? rec?.detail}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Desplegable: TODOS los libros y apuntes de la biblioteca sobre este tema */}
      <div className="rounded-xl border border-line bg-canvas overflow-hidden">
        <button
          type="button"
          onClick={() => setLibraryExpanded((v) => !v)}
          aria-expanded={libraryExpanded}
          className="w-full px-4 sm:px-5 py-3.5 flex items-center justify-between gap-3 text-left hover:bg-subtle/60 transition-colors cursor-pointer"
        >
          <div className="min-w-0 space-y-0.5">
            <h3 className="font-display text-sm sm:text-base font-semibold text-ink">
              📚 Todos los libros y apuntes de tu biblioteca sobre este tema
            </h3>
            <p className="text-xs text-muted">
              {loadingLibrary
                ? 'Cruzando sources.json y content.json…'
                : `${libraryMatches.length} coincidencias · ${directReadableCount} con lectura directa`}
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-accent shrink-0">
            <span>{libraryExpanded ? 'Ocultar' : 'Desplegar'}</span>
            {libraryExpanded ? (
              <ChevronUp className="w-4 h-4" />
            ) : (
              <ChevronDown className="w-4 h-4" />
            )}
          </span>
        </button>

        {libraryExpanded && (
          <div className="border-t border-line p-4 space-y-3.5 bg-surface">
            <div className="relative">
              <Search className="w-4 h-4 text-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={filterText}
                onChange={(e) => setFilterText(e.target.value)}
                placeholder="Filtrar por autor, libro, capítulo o página..."
                className="w-full pl-9 pr-3 py-2 rounded-xl bg-canvas border border-line text-xs sm:text-sm text-ink placeholder:text-muted focus:border-accent focus:outline-none"
              />
            </div>

            {loadingLibrary ? (
              <p className="text-xs text-muted py-4 text-center">
                Cargando biblioteca completa (sources.json y content.json)…
              </p>
            ) : filteredMatches.length === 0 ? (
              <p className="text-xs text-muted py-4 text-center">
                No se encontraron coincidencias para ese filtro.
              </p>
            ) : (
              <div className="space-y-2 max-h-[420px] overflow-y-auto pr-1">
                {filteredMatches.map((item) => (
                  <div
                    key={item.id}
                    className="p-3.5 rounded-xl bg-canvas border border-line flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-1.5 text-xs">
                        <span className="font-semibold text-ink">{item.author}</span>
                        <span className="text-muted">·</span>
                        <span className="font-medium text-accent">{item.bookTitle}</span>
                      </div>
                      <p className="text-sm font-semibold text-ink leading-snug">
                        {item.chapterOrSection}
                      </p>
                      <span
                        className={`inline-block px-2 py-0.5 rounded-md font-mono text-[11px] border ${
                          item.hasVerifiedPage
                            ? 'bg-emerald-500/10 text-emerald-800 border-emerald-500/30'
                            : 'bg-subtle text-muted border-line'
                        }`}
                      >
                        {item.pageLocator}
                      </span>
                    </div>

                    {item.sectionId && item.hasFullText !== false ? (
                      <button
                        type="button"
                        onClick={() => onOpenSection(item.sectionId!)}
                        className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg bg-accent text-white text-xs font-semibold hover:bg-accent-hover cursor-pointer shrink-0 whitespace-nowrap"
                      >
                        <BookOpen className="w-3.5 h-3.5" />
                        <span>Abrir lectura</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setSelectedBibItem(item)}
                        className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-line bg-surface text-ink hover:border-accent/50 text-xs font-semibold cursor-pointer shrink-0 whitespace-nowrap"
                      >
                        <Library className="w-3.5 h-3.5 text-accent" />
                        <span>Ver ficha bibliográfica</span>
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Modal de Ficha Bibliográfica Rica (obras sin texto embebido) */}
      {selectedBibItem && (
        <div
          className="fixed inset-0 z-[65] flex items-center justify-center p-4 bg-ink/50 backdrop-blur-[2px]"
          onClick={() => setSelectedBibItem(null)}
          role="dialog"
          aria-modal="true"
          aria-label={`Ficha bibliográfica: ${selectedBibItem.bookTitle}`}
        >
          <div
            className="w-full max-w-lg bg-surface border border-line rounded-xl shadow-2xl p-6 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3 border-b border-line pb-3">
              <div className="space-y-1 min-w-0">
                <span className="inline-block px-2 py-0.5 rounded-md font-mono text-[10px] font-semibold bg-accent-soft text-accent">
                  Ficha bibliográfica de referencia
                </span>
                <h3 className="font-display text-xl font-semibold text-ink leading-snug">
                  {selectedBibItem.bookTitle}
                </h3>
                <p className="text-sm text-muted">
                  {selectedBibItem.author}
                  {selectedBibItem.year ? ` (${selectedBibItem.year})` : ''}
                  {selectedBibItem.publisher ? ` · ${selectedBibItem.publisher}` : ''}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedBibItem(null)}
                aria-label="Cerrar ficha bibliográfica"
                className="p-1.5 rounded-lg text-muted hover:text-ink hover:bg-subtle cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2.5 text-sm">
              <div>
                <p className="text-[11px] font-mono uppercase text-muted">Capítulo / Sección</p>
                <p className="font-semibold text-ink">{selectedBibItem.chapterOrSection}</p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`inline-block px-2.5 py-0.5 rounded-md font-mono text-xs border ${
                    selectedBibItem.hasVerifiedPage
                      ? 'bg-emerald-500/10 text-emerald-800 border-emerald-500/30'
                      : 'bg-subtle text-muted border-line'
                  }`}
                >
                  {selectedBibItem.pageLocator}
                </span>
                <span className="text-[11px] text-muted">
                  Obra referenciada (texto completo en tu biblioteca externa / PDF)
                </span>
              </div>

              {(selectedBibItem.detail || selectedBibItem.preview) && (
                <div className="p-3.5 rounded-xl bg-canvas border border-line text-xs text-ink/90 leading-relaxed">
                  {selectedBibItem.detail || selectedBibItem.preview}
                </div>
              )}

              {selectedBibItem.tags && selectedBibItem.tags.length > 0 && (
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {selectedBibItem.tags.slice(0, 8).map((tag) => (
                    <span
                      key={tag}
                      className="px-2 py-0.5 rounded-full bg-subtle border border-line text-[11px] text-muted"
                    >
                      #{tag}
                    </span>
                  ))}
                </div>
              )}
            </div>

            <div className="pt-3 border-t border-line flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                {selectedBibItem.sectionId && (
                  <button
                    type="button"
                    onClick={() => {
                      const id = selectedBibItem.sectionId!;
                      setSelectedBibItem(null);
                      onOpenSection(id);
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-line bg-canvas text-xs font-semibold text-ink hover:border-accent/50 cursor-pointer"
                  >
                    <BookOpen className="w-3.5 h-3.5 text-accent" />
                    <span>Abrir nota vinculada</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setSelectedBibItem(null);
                    onOpenLibrary();
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-line bg-canvas text-xs font-semibold text-ink hover:border-accent/50 cursor-pointer"
                >
                  <Library className="w-3.5 h-3.5 text-accent" />
                  <span>Ir a Biblioteca</span>
                </button>
              </div>
              <button
                type="button"
                onClick={() => {
                  setSelectedBibItem(null);
                  onPracticeTopic(topic);
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-accent hover:bg-accent-hover text-white text-xs font-semibold cursor-pointer"
              >
                <span>Practicar este tema en la Cabina</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

function TopicProgressBlock({
  topic,
  nextEntry,
  onCompleteAndNext,
  onProgressMutated,
}: {
  topic: Topic;
  nextEntry: FlattenedTopicEntry | null;
  onCompleteAndNext: () => void;
  onProgressMutated: () => void;
}) {
  const { keys, notes, completed, toggleKey, setNotes, toggleCompleted, reset } = useProgress(
    topic.id
  );
  const progressPct = Math.round((keys.length / 12) * 100);

  const handleToggleKey = (keyLabel: string) => {
    toggleKey(keyLabel);
    onProgressMutated();
  };

  const handleCompleteNext = () => {
    if (!completed) {
      toggleCompleted();
    }
    onProgressMutated();
    onCompleteAndNext();
  };

  return (
    <section
      aria-labelledby={`step-3-${topic.id}`}
      className="bg-surface border border-line rounded-xl p-5 sm:p-7 space-y-5"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-line pb-3">
        <h2
          id={`step-3-${topic.id}`}
          className="font-display text-lg sm:text-xl font-semibold text-ink"
        >
          3. Dominio en 12 tonalidades y cierre
        </h2>
        <span className="font-mono text-xs text-muted tabular-nums">
          {keys.length}/12 tonalidades ({progressPct}%)
        </span>
      </div>

      <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
        {KEYS_CIRCLE_OF_FIFTHS.map((k) => {
          const checked = keys.includes(k);
          return (
            <button
              key={k}
              type="button"
              onClick={() => handleToggleKey(k)}
              aria-pressed={checked}
              className={`py-2.5 px-3 rounded-xl border font-mono text-sm font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                checked
                  ? 'bg-accent text-white border-accent'
                  : 'bg-canvas text-ink border-line hover:border-accent/40'
              }`}
            >
              {checked && <Check className="w-3.5 h-3.5" />}
              <span>{k}</span>
            </button>
          );
        })}
      </div>

      <div className="space-y-1.5">
        <label htmlFor={`notes-${topic.id}`} className="block text-xs font-semibold text-ink">
          Notas personales de práctica
        </label>
        <textarea
          id={`notes-${topic.id}`}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          rows={3}
          placeholder="Ej: Hoy salió fluido hasta 104 BPM en F y B♭; falta afianzar el enlace en G♭..."
          className="w-full rounded-xl bg-canvas border border-line p-3 text-sm text-ink placeholder:text-muted focus:border-accent focus:outline-none"
        />
        <p className="text-[11px] text-muted">
          Guardado automático e incluido en tu Respaldo (v5).
        </p>
      </div>

      <div className="pt-3 border-t border-line flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              toggleCompleted();
              onProgressMutated();
            }}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold border cursor-pointer transition-colors ${
              completed
                ? 'bg-emerald-600 text-white border-emerald-600'
                : 'bg-canvas text-ink border-line hover:border-emerald-600/50'
            }`}
          >
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>{completed ? 'Completado' : 'Marcar completado'}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              reset();
              onProgressMutated();
            }}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs text-muted hover:text-ink border border-line bg-canvas cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reiniciar</span>
          </button>
        </div>

        <button
          type="button"
          onClick={handleCompleteNext}
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-accent hover:bg-accent-hover text-white text-sm font-semibold transition-colors cursor-pointer shrink-0"
        >
          <Check className="w-4 h-4" />
          <span>
            {nextEntry ? 'Completar y pasar al siguiente' : 'Completar tema'}
          </span>
          {nextEntry && <ArrowRight className="w-4 h-4" />}
        </button>
      </div>

      {nextEntry && (
        <p className="text-[11px] text-muted text-right">
          Siguiente: <strong className="text-ink">{nextEntry.topic.title}</strong> ({nextEntry.path.title})
        </p>
      )}
    </section>
  );
}

function BookAuthorBrowser({
  entries,
  loading,
  onOpenTopic,
  onOpenSection,
  onOpenLibrary,
}: {
  entries: BookAuthorEntry[];
  loading: boolean;
  onOpenTopic: (pathId: PathId, topicId: string) => void;
  onOpenSection: (sectionId: string) => void;
  onOpenLibrary: () => void;
}) {
  const [searchQuery, setSearchQuery] = useState('');
  const [activeAuthorFilter, setActiveAuthorFilter] = useState<string>('');
  const [selectedBookKey, setSelectedBookKey] = useState<string>('');

  const filteredBooks = useMemo(() => {
    const q = normalizeText(searchQuery || activeAuthorFilter);
    if (!q) return entries;
    return entries.filter((b) =>
      normalizeText(`${b.author} ${b.bookTitle} ${b.chapters.map((c) => c.chapterOrSection).join(' ')}`).includes(q)
    );
  }, [entries, searchQuery, activeAuthorFilter]);

  const activeBook = useMemo(() => {
    if (selectedBookKey) {
      const found = filteredBooks.find((b) => b.key === selectedBookKey);
      if (found) return found;
    }
    return filteredBooks[0] ?? null;
  }, [filteredBooks, selectedBookKey]);

  const chaptersByPath = useMemo(() => {
    const groups: Record<PathId, BookAuthorEntry['chapters']> = {
      melody: [],
      harmony: [],
      rhythm: [],
      orchestration: [],
      acoustics: [],
      lutherie: [],
      production: [],
      songbook: [],
    };
    if (!activeBook) return groups;
    for (const ch of activeBook.chapters) {
      groups[ch.pathId].push(ch);
    }
    return groups;
  }, [activeBook]);

  if (loading && entries.length === 0) {
    return (
      <div className="bg-surface border border-line rounded-xl p-8 text-center text-sm text-muted">
        Cargando índice completo de libros y autores desde sources.json…
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="bg-surface border border-line rounded-xl p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setActiveAuthorFilter('');
                setSelectedBookKey('');
              }}
              placeholder="Buscar libros o autores (Liebman, Levine, Dobbins, Salgán, Gramani…)"
              className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-canvas border border-line text-sm text-ink placeholder:text-muted focus:border-accent focus:outline-none"
            />
          </div>
          <div className="text-xs font-mono text-muted shrink-0">
            {filteredBooks.length} de {entries.length} obras
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => {
              setActiveAuthorFilter('');
              setSearchQuery('');
              setSelectedBookKey('');
            }}
            className={`px-2.5 py-1 rounded-lg text-xs font-semibold border cursor-pointer transition-colors ${
              !activeAuthorFilter && !searchQuery
                ? 'bg-accent text-white border-accent'
                : 'bg-subtle text-muted hover:text-ink border-line'
            }`}
          >
            Todos
          </button>
          {FEATURED_AUTHOR_PATTERNS.map((author) => {
            const active = activeAuthorFilter === author.query;
            return (
              <button
                key={author.query}
                type="button"
                onClick={() => {
                  setActiveAuthorFilter(active ? '' : author.query);
                  setSearchQuery('');
                  setSelectedBookKey('');
                }}
                className={`px-2.5 py-1 rounded-lg text-xs font-semibold border cursor-pointer transition-colors ${
                  active
                    ? 'bg-accent-soft text-accent border-accent/40'
                    : 'bg-surface text-muted hover:text-ink border-line'
                }`}
              >
                {author.label}
              </button>
            );
          })}
        </div>

        <div>
          <label
            htmlFor="book-selector"
            className="block text-[11px] font-mono uppercase text-muted mb-1.5"
          >
            Seleccionar obra ({filteredBooks.length} disponibles)
          </label>
          <select
            id="book-selector"
            value={activeBook?.key ?? ''}
            onChange={(e) => setSelectedBookKey(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl bg-canvas border border-line text-sm font-medium text-ink focus:border-accent focus:outline-none"
          >
            {filteredBooks.map((b) => (
              <option key={b.key} value={b.key}>
                {b.displayLabel} ({b.chapters.length}{' '}
                {b.chapters.length === 1 ? 'capítulo' : 'capítulos'})
              </option>
            ))}
          </select>
        </div>
      </div>

      {activeBook ? (
        <div className="bg-surface border border-line rounded-xl p-6 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 border-b border-line pb-5">
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                {activeBook.pathsCovered.map((pid) => {
                  const accent = getPathAccentClasses(pid);
                  const label = PATH_SHORT_LABELS[pid] ?? pid;
                  return (
                    <span
                      key={pid}
                      className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${accent.badge}`}
                    >
                      {label}
                    </span>
                  );
                })}
                {activeBook.isVerified && (
                  <span className="px-2 py-0.5 rounded-md font-mono text-[11px] bg-emerald-500/10 text-emerald-800 border border-emerald-500/30">
                    Página verificada
                  </span>
                )}
              </div>
              <h2 className="font-display text-2xl font-semibold text-ink">
                {activeBook.bookTitle}
              </h2>
              <p className="text-sm text-muted">{activeBook.author}</p>
              {activeBook.verifiedPages && (
                <p className="text-xs font-mono text-accent">{activeBook.verifiedPages}</p>
              )}
              {activeBook.verifiedDetail && (
                <p className="text-xs text-muted leading-relaxed max-w-2xl">
                  {activeBook.verifiedDetail}
                </p>
              )}
            </div>

            <button
              type="button"
              onClick={onOpenLibrary}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-line bg-canvas text-xs font-semibold text-ink hover:border-accent/50 cursor-pointer shrink-0"
            >
              <Library className="w-3.5 h-3.5 text-accent" />
              <span>Abrir en Biblioteca</span>
            </button>
          </div>

          <div className="space-y-5">
            {ALL_PATH_IDS.map((pid) => {
              const items = chaptersByPath[pid];
              if (items.length === 0) return null;
              const accent = getPathAccentClasses(pid);
              const pathLabel = PATH_BADGE_LABELS[pid];
              return (
                <div key={pid} className="space-y-2.5">
                  <div className="flex items-center gap-2">
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${accent.badge}`}
                    >
                      {pathLabel}
                    </span>
                    <span className="text-xs text-muted font-mono">
                      {items.length} {items.length === 1 ? 'entrada' : 'entradas'}
                    </span>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {items.map((chap) => (
                      <div
                        key={chap.id}
                        className="p-4 rounded-xl bg-canvas border border-line flex flex-col justify-between gap-3"
                      >
                        <div className="space-y-1">
                          <div className="text-[11px] font-mono text-muted">{chap.levelTitle}</div>
                          <h3 className="text-sm font-semibold text-ink leading-snug">
                            {chap.chapterOrSection}
                          </h3>
                          <p className="text-xs text-muted">
                            Tema:{' '}
                            <strong className="text-ink font-medium">{chap.topicTitle}</strong>
                          </p>
                          <span className="inline-block px-2 py-0.5 rounded-md font-mono text-[11px] bg-subtle text-muted border border-line">
                            {chap.pageLocator}
                          </span>
                        </div>
                        <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-line/70">
                          <button
                            type="button"
                            onClick={() => onOpenTopic(chap.pathId, chap.topicId)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-line bg-surface text-xs font-semibold text-ink hover:border-accent/50 cursor-pointer"
                          >
                            <span>Ir al tema</span>
                            <ArrowRight className="w-3 h-3" />
                          </button>
                          {chap.sectionId && (
                            <button
                              type="button"
                              onClick={() => onOpenSection(chap.sectionId!)}
                              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-accent text-white text-xs font-semibold hover:bg-accent-hover cursor-pointer"
                            >
                              <BookOpen className="w-3 h-3" />
                              <span>Abrir lectura</span>
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="bg-surface border border-line rounded-xl p-8 text-center text-sm text-muted">
          No hay libros que coincidan con tu búsqueda.
        </div>
      )}
    </div>
  );
}

export function StudyPathsHub({
  activeKeyPc,
  onOpenRoutines,
  onOpenLibrary,
  onReadTheory,
  requestedTopic,
  onActiveTopicChange,
}: StudyPathsHubProps) {
  const { navigateToTool } = usePractice();
  const { instrumentProfile } = useInstrument();
  const { data: sourcesData, loading: loadingSources } = useSourcesData();
  const { data: contentData, loading: loadingContent } = useContentData();
  const { data: coreData, loading: loadingCore } = useCoreDataModule();

  const [viewMode, setViewMode] = useState<HubViewMode>('sheet');
  const [selectedOverviewPath, setSelectedOverviewPath] = useState<'all' | PathId>('all');
  const [activeTopicId, setActiveTopicId] = useState<string>(readInitialTopicId);
  const [plannerMinutes, setPlannerMinutes] = useState<60 | 120 | 240>(60);
  const [localKeyLabel, setLocalKeyLabel] = useState<string>(() => pcToKeyLabel(activeKeyPc));
  const [progressTick, setProgressTick] = useState(0);

  // Sync local key label when topbar key changes
  useEffect(() => {
    const canonical = pcToKeyLabel(activeKeyPc);
    setLocalKeyLabel(canonical);
    writeStudySession({ rootKey: normalizeKeyName(canonical) });
  }, [activeKeyPc]);

  // React to topic selections coming from the slide-over drawer
  useEffect(() => {
    if (!requestedTopic) return;
    const found = findFlatEntryByTopicId(requestedTopic.topicId);
    if (!found) return;
    stopAllAudio();
    setActiveTopicId(found.topic.id);
    setViewMode('sheet');
    saveActiveTopicId(found.topic.id);
  }, [requestedTopic]);

  // Notify parent of current active topic ID (for highlighting in drawer)
  useEffect(() => {
    onActiveTopicChange?.(activeTopicId);
  }, [activeTopicId, onActiveTopicChange]);

  const loadingLibrary = loadingSources || loadingContent || loadingCore;

  const verifiedSources = useMemo<Record<string, VerifiedSourceRecord>>(() => {
    const raw = (sourcesData as { verifiedSources?: Record<string, VerifiedSourceRecord> } | null)
      ?.verifiedSources;
    return raw ?? {};
  }, [sourcesData]);

  const bookAuthorEntries = useMemo(
    () => buildBookAuthorIndex(STUDY_PATHS_DATA.paths, sourcesData, coreData),
    [sourcesData, coreData]
  );

  const activeEntry = useMemo(
    () => findFlatEntryByTopicId(activeTopicId) ?? ALL_TOPICS_FLAT[0],
    [activeTopicId]
  );

  const activeIndex = useMemo(
    () => ALL_TOPICS_FLAT.findIndex((e) => e.topic.id === activeEntry?.topic.id),
    [activeEntry]
  );

  const prevEntry = activeIndex > 0 ? ALL_TOPICS_FLAT[activeIndex - 1] : null;
  const nextEntry =
    activeIndex >= 0 && activeIndex < ALL_TOPICS_FLAT.length - 1
      ? ALL_TOPICS_FLAT[activeIndex + 1]
      : null;

  const activePlan = useMemo(
    () =>
      STUDY_PATHS_DATA.dailyPlanner.find((p) => p.totalMinutes === plannerMinutes) ??
      STUDY_PATHS_DATA.dailyPlanner[0],
    [plannerMinutes]
  );

  const handleOpenLibrary = () => {
    stopAllAudio();
    if (onOpenLibrary) {
      onOpenLibrary();
      return;
    }
    navigateToTool({ pillar: 'aprender', nonce: Date.now() });
  };

  const handleOpenSection = (sectionId: string) => {
    stopAllAudio();
    if (onReadTheory) {
      onReadTheory(sectionId);
      return;
    }
    navigateToTool({ pillar: 'aprender', sectionId, nonce: Date.now() });
  };

  const handlePracticeTopic = (topic: Topic) => {
    stopAllAudio();
    const mapped = mapTopicToCabin(topic);
    navigateToTool({
      pillar: mapped.pillar,
      subTab: mapped.subTab,
      toolId: mapped.toolId,
      explorerMode: mapped.explorerMode,
      presetId: mapped.presetId,
      genreLab: mapped.genreLab,
      rootKey: activeKeyPc,
      bpm: mapped.bpm,
      instrument: instrumentProfile,
      returnToStudyTopic: mapped.returnToStudyTopic,
      nonce: Date.now(),
    });
  };

  const selectTopic = (topicId: string) => {
    stopAllAudio();
    setActiveTopicId(topicId);
    setViewMode('sheet');
    saveActiveTopicId(topicId);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const jumpToPath = (pathId: PathId) => {
    const firstInPath = ALL_TOPICS_FLAT.find((e) => e.path.id === pathId);
    if (!firstInPath) return;
    // Prefer first incomplete topic in that path
    const firstPending = ALL_TOPICS_FLAT.find((e) => {
      if (e.path.id !== pathId) return false;
      const rec = readTopicProgress(e.topic.id);
      return !rec.completed && rec.keys.length < 12;
    });
    selectTopic((firstPending ?? firstInPath).topic.id);
  };

  const handleCompleteAndNext = () => {
    if (nextEntry) {
      selectTopic(nextEntry.topic.id);
    } else {
      setProgressTick((n) => n + 1);
    }
  };

  // Sub-view: Ver por Libro / Autor
  if (viewMode === 'books') {
    return (
      <section className="space-y-6" aria-label="Explorador por Libro y Autor">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => setViewMode('sheet')}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted hover:text-ink cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Volver a la hoja de estudio</span>
          </button>

          <button
            type="button"
            onClick={() => setViewMode('overview')}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-line bg-surface text-xs font-semibold text-ink hover:border-accent/50 cursor-pointer"
          >
            <ListTree className="w-3.5 h-3.5 text-accent" />
            <span>Ver mapa de 8 Caminos</span>
          </button>
        </div>

        <BookAuthorBrowser
          entries={bookAuthorEntries}
          loading={loadingLibrary}
          onOpenTopic={(_pathId, topicId) => selectTopic(topicId)}
          onOpenSection={handleOpenSection}
          onOpenLibrary={handleOpenLibrary}
        />
      </section>
    );
  }

  // Sub-view: Overview of the 8 Paths + Jerry Coker Daily Planner
  if (viewMode === 'overview') {
    return (
      <section
        className="space-y-7"
        aria-label="Mapa de Los 8 Caminos"
        data-tick={progressTick}
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => setViewMode('sheet')}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted hover:text-ink cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Volver a la hoja de estudio</span>
          </button>

          <button
            type="button"
            onClick={() => setViewMode('books')}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-line bg-surface text-xs font-semibold text-ink hover:border-accent/50 cursor-pointer"
          >
            <BookOpen className="w-3.5 h-3.5 text-accent" />
            <span>
              Ver por Libro / Autor
              {bookAuthorEntries.length > 0 ? ` (${bookAuthorEntries.length})` : ''}
            </span>
          </button>
        </div>

        {/* Barra superior de selección rápida de los 8 Caminos */}
        <div
          className="w-full overflow-x-auto pb-1 -mb-1"
          role="tablist"
          aria-label="Filtro rápido de los 8 Caminos"
        >
          <div className="inline-flex flex-nowrap items-center gap-1 p-1 bg-subtle rounded-xl border border-line/60 min-w-max">
            <button
              type="button"
              role="tab"
              aria-selected={selectedOverviewPath === 'all'}
              onClick={() => setSelectedOverviewPath('all')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                selectedOverviewPath === 'all'
                  ? 'bg-surface text-accent shadow-xs'
                  : 'text-muted hover:text-ink'
              }`}
            >
              Todos los 8 Caminos ({ALL_TOPICS_FLAT.length})
            </button>
            {STUDY_PATHS_DATA.paths.map((p, idx) => {
              const PIcon = getPathIcon(p.id);
              const isSelected = selectedOverviewPath === p.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => setSelectedOverviewPath(p.id)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    isSelected
                      ? 'bg-surface text-accent shadow-xs'
                      : 'text-muted hover:text-ink'
                  }`}
                >
                  <PIcon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span className="font-mono text-[10px] opacity-65">{idx + 1}</span>
                  <span>{p.shortTitle || p.title}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div
          className={
            selectedOverviewPath === 'all'
              ? 'grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4 items-start'
              : 'grid grid-cols-1 gap-4 items-start'
          }
        >
          {STUDY_PATHS_DATA.paths
            .filter((p) => selectedOverviewPath === 'all' || p.id === selectedOverviewPath)
            .map((path) => {
              const Icon = getPathIcon(path.id);
              const accent = getPathAccentClasses(path.id);
              const summary = readPathProgressSummary(path);
              let pathStepNum = 0;
              return (
                <div
                  key={path.id}
                  className="bg-surface border border-line rounded-xl p-4 sm:p-5 flex flex-col justify-start gap-3"
                >
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`w-9 h-9 rounded-xl flex items-center justify-center ${accent.iconBg}`}
                      >
                        <Icon className="w-4.5 h-4.5" />
                      </span>
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${accent.badge}`}
                      >
                        {summary.completedTopics}/{summary.totalTopics} · {summary.percent}%
                      </span>
                    </div>
                    <div className="space-y-1">
                      <h2 className="font-display text-lg font-semibold text-ink leading-snug">
                        {path.title}
                      </h2>
                      <p className="text-xs text-muted leading-relaxed">{path.description}</p>
                    </div>
                    <div className="h-1.5 rounded-full bg-subtle overflow-hidden">
                      <div
                        className={`h-full transition-all ${accent.bar}`}
                        style={{ width: `${summary.percent}%` }}
                      />
                    </div>
                  </div>

                  <div className="space-y-2 pt-2 border-t border-line/70">
                    {path.levels.map((lvl) => (
                      <div key={lvl.id} className="space-y-0.5">
                        <div className="text-[10px] font-mono uppercase tracking-wide text-muted pt-1 pb-0.5">
                          {lvl.title}
                        </div>
                        {lvl.topics.map((t) => {
                          pathStepNum += 1;
                          const stepNum = pathStepNum;
                          const rec = readTopicProgress(t.id);
                          const done = rec.completed || rec.keys.length >= 12;
                          return (
                            <button
                              key={t.id}
                              type="button"
                              onClick={() => selectTopic(t.id)}
                              className="w-full px-2 py-1.5 rounded-lg text-left text-xs flex items-center justify-between gap-2 hover:bg-subtle cursor-pointer transition-colors"
                            >
                              <span className="flex items-center gap-1.5 min-w-0">
                                <span className="font-mono text-[10px] text-muted/85 shrink-0 tabular-nums">
                                  Paso {stepNum}
                                </span>
                                <span
                                  className={
                                    done
                                      ? 'text-emerald-800 font-medium truncate'
                                      : 'text-ink truncate'
                                  }
                                >
                                  {t.title}
                                </span>
                              </span>
                              <span className="font-mono text-[10px] text-muted shrink-0 tabular-nums">
                                {done ? '✓' : `${rec.keys.length}/12`}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
        </div>

        {/* Planificador Diario de Jerry Coker */}
        <div className="bg-surface border border-line rounded-xl p-5 sm:p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <h2 className="font-display text-lg font-semibold text-ink">
                Planificador Diario de Jerry Coker
              </h2>
              <p className="text-xs text-muted">{activePlan.citation}</p>
            </div>
            <div className="inline-flex p-1 bg-subtle rounded-xl w-fit">
              {([60, 120, 240] as const).map((min) => (
                <button
                  key={min}
                  type="button"
                  onClick={() => setPlannerMinutes(min)}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-mono font-bold transition-colors cursor-pointer ${
                    plannerMinutes === min
                      ? 'bg-surface text-accent shadow-xs'
                      : 'text-muted hover:text-ink'
                  }`}
                >
                  {min} min
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {activePlan.blocks.map((block) => {
              const accent = getPathAccentClasses(block.suggestedPathId);
              return (
                <div
                  key={block.id}
                  className="p-4 rounded-xl bg-canvas border border-line flex flex-col justify-between gap-4"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`px-2 py-0.5 rounded-md text-[11px] font-mono font-bold border ${accent.badge}`}
                      >
                        {block.phase}
                      </span>
                      <span className="font-mono text-xs font-semibold text-ink">
                        {block.minutes} min
                      </span>
                    </div>
                    <h3 className="font-display text-sm font-semibold text-ink">{block.label}</h3>
                    <ul className="space-y-1 text-xs text-muted">
                      {block.activities.map((act, i) => (
                        <li key={i} className="leading-snug">
                          • {act}
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="pt-2 border-t border-line/70 flex items-center justify-between gap-2">
                    <span className="text-[10px] font-mono text-muted truncate">
                      {block.sourceRef.locator}
                    </span>
                    <button
                      type="button"
                      onClick={() => selectTopic(block.suggestedTopicId)}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-accent hover:underline cursor-pointer shrink-0"
                    >
                      <span>Iniciar</span>
                      <ArrowRight className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>
    );
  }

  // Default Home View: Vertical Study Sheet of the Active Topic
  const { path: activePath, levelTitle, topic: activeTopic } = activeEntry;
  const accent = getPathAccentClasses(activePath.id);

  return (
    <article
      className="space-y-6"
      aria-label={`Hoja de estudio: ${activeTopic.title}`}
      data-tick={progressTick}
    >
      {/* Clean Header & Quick Switchers */}
      <header className="space-y-4">
        <div className="flex flex-col gap-3">
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <div className="text-[11px] font-mono uppercase tracking-wide text-muted">
              Los 8 Caminos de Estudio · {ALL_TOPICS_FLAT.length} temas
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setViewMode('overview')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-line bg-surface text-xs font-semibold text-ink hover:border-accent/50 cursor-pointer transition-colors"
              >
                <Compass className="w-3.5 h-3.5 text-accent" />
                <span>Mapa 8 Caminos y Plan diario</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode('books')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-line bg-surface text-xs font-semibold text-ink hover:border-accent/50 cursor-pointer transition-colors"
              >
                <BookOpen className="w-3.5 h-3.5 text-accent" />
                <span>
                  Por Libro / Autor
                  {bookAuthorEntries.length > 0 ? ` (${bookAuthorEntries.length})` : ''}
                </span>
              </button>
            </div>
          </div>

          <div
            className="w-full overflow-x-auto pb-1 -mb-1"
            role="tablist"
            aria-label="Selector de los 8 Caminos de estudio"
          >
            <div className="inline-flex flex-nowrap items-center gap-0.5 p-1 bg-subtle rounded-xl border border-line/60 min-w-max">
              {STUDY_PATHS_DATA.paths.map((p, idx) => {
                const Icon = getPathIcon(p.id);
                const isCurrentPath = p.id === activePath.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    role="tab"
                    aria-selected={isCurrentPath}
                    onClick={() => jumpToPath(p.id)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                      isCurrentPath
                        ? 'bg-surface text-accent shadow-xs'
                        : 'text-muted hover:text-ink'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span className="font-mono text-[10px] opacity-65">{idx + 1}</span>
                    <span>{p.shortTitle || p.title}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <div className="bg-surface border border-line rounded-xl p-5 sm:p-7 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${accent.badge}`}
              >
                {activePath.badgeLabel}
              </span>
              <span className="font-mono text-[11px] font-semibold text-ink tabular-nums">
                Paso {activeEntry.stepInPath} de {activeEntry.pathTotalSteps}
              </span>
              <span className="text-muted text-xs" aria-hidden="true">
                ·
              </span>
              <span className="text-xs text-muted">{levelTitle}</span>
              <span className="text-muted text-xs" aria-hidden="true">
                ·
              </span>
              <span className="inline-flex items-center gap-1 text-xs text-muted">
                <Clock className="w-3.5 h-3.5" />
                {activeTopic.durationMin} min
              </span>
            </div>

            <div className="flex items-center gap-1.5 text-[11px] font-mono text-muted">
              {prevEntry && (
                <button
                  type="button"
                  onClick={() => selectTopic(prevEntry.topic.id)}
                  title={`Anterior: ${prevEntry.topic.title}`}
                  className="px-2 py-1 rounded-md border border-line bg-canvas hover:border-accent/50 hover:text-ink cursor-pointer"
                >
                  ← Anterior
                </button>
              )}
              <span className="px-1.5 tabular-nums">
                {activeIndex + 1}/{ALL_TOPICS_FLAT.length}
              </span>
              {nextEntry && (
                <button
                  type="button"
                  onClick={() => selectTopic(nextEntry.topic.id)}
                  title={`Siguiente: ${nextEntry.topic.title}`}
                  className="px-2 py-1 rounded-md border border-line bg-canvas hover:border-accent/50 hover:text-ink cursor-pointer"
                >
                  Siguiente →
                </button>
              )}
            </div>
          </div>

          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-ink tracking-tight leading-tight">
            {activeTopic.title}
          </h1>
          <p className="text-sm sm:text-base text-muted">{activeTopic.subtitle}</p>
        </div>
      </header>

      {/* Bloque 1: Teoría y Libros completos desplegables */}
      <TopicTheoryBlock
        topic={activeTopic}
        activeKeyPc={activeKeyPc}
        verifiedSources={verifiedSources}
        sourcesData={sourcesData}
        contentData={contentData}
        coreData={coreData}
        loadingLibrary={loadingLibrary}
        onOpenSection={handleOpenSection}
        onOpenLibrary={handleOpenLibrary}
        onPracticeTopic={handlePracticeTopic}
      />

      {/* Bloque 2: Práctica directa en el instrumento */}
      <section
        aria-labelledby={`step-2-${activeTopic.id}`}
        className="bg-surface border border-line rounded-xl p-5 sm:p-7 space-y-5"
      >
        <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-line pb-3">
          <h2
            id={`step-2-${activeTopic.id}`}
            className="font-display text-lg sm:text-xl font-semibold text-ink"
          >
            2. Práctica directa en el instrumento
          </h2>
          <span className="text-[11px] font-mono text-muted">
            Tonalidad activa: {localKeyLabel}
          </span>
        </div>

        <PracticeLab
          topic={activeTopic}
          activeKeyLabel={localKeyLabel}
          onChangeKeyLabel={(nextKey) => {
            const canonical = normalizeKeyName(nextKey);
            setLocalKeyLabel(canonical);
            writeStudySession({ rootKey: canonical });
          }}
          onOpenRoutines={onOpenRoutines}
          onOpenLibrary={handleOpenLibrary}
        />
      </section>

      {/* Bloque 3: Grilla de 12 tonalidades, notas y botón "Completar y pasar al siguiente" */}
      <TopicProgressBlock
        topic={activeTopic}
        nextEntry={nextEntry}
        onCompleteAndNext={handleCompleteAndNext}
        onProgressMutated={() => setProgressTick((n) => n + 1)}
      />
    </article>
  );
}
