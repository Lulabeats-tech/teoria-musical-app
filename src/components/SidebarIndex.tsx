import { useEffect, useMemo, useState } from "react";
import {
  Activity,
  BookMarked,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Compass,
  Drum,
  Headphones,
  Layers,
  Library,
  Music2,
  Search,
  Sliders,
  StickyNote,
  Wrench,
  X,
} from "lucide-react";
import { PILAR_LABELS, PILAR_ORDER, type RutaEstudio } from "../data/navMap";
import studyPathsRaw from "../data/studyPaths.json";
import { readPathProgressSummary, readTopicProgress } from "../hooks/useProgress";
import {
  ALL_SECTIONS,
  BERGONZI_CHAPTER_IDS,
  RUTAS_ESTUDIO,
  SECTION_BY_ID,
} from "../lib/data";
import {
  useContentData,
  useCoreDataModule,
  useSourcesData,
} from "../lib/lazyDataLoader";
import { matchLibraryForTopic } from "../lib/studyLibraryMatcher";
import type {
  PathId,
  StudyPathsPayload,
  Topic,
  VerifiedSourceRecord,
} from "../types/lab";
import type { AppTab } from "./TopBar";
import type { ComponerGroup } from "./ComponerWorkspace";

const STUDY_PATHS_DATA = studyPathsRaw as unknown as StudyPathsPayload;

export type PracticeGroupId = "voicings" | "impro" | "ritmo" | "oido" | "cuaderno";

export interface PillarNavTarget {
  tab: AppTab;
  practiceGroup?: PracticeGroupId;
  practiceTool?: string;
  componerGroup?: ComponerGroup;
  componerTool?: string;
  label?: string;
}

interface SidebarIndexProps {
  open: boolean;
  onClose: () => void;
  activeTab: AppTab;
  activeStudyTopicId?: string | null;
  activePracticeGroup?: PracticeGroupId;
  activeComponerGroup?: ComponerGroup;
  onSelectTarget: (target: PillarNavTarget) => void;
  onSelectStudyTopic?: (pathId: PathId, topicId: string) => void;
  completedIds: Set<string>;
  notesMap: Record<string, string>;
  onOpenSection: (id: string, list?: string[], route?: RutaEstudio | null) => void;
}

type DrawerTab = "caminos" | "libros" | "cabinas";
type IndexTab = "mapa" | "rutas" | "bergonzi";

function norm(s: string): string {
  return s
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "");
}

function getPathIcon(pathId: PathId) {
  switch (pathId) {
    case "melody":
      return Music2;
    case "harmony":
      return Sliders;
    case "rhythm":
      return Drum;
    case "orchestration":
      return Layers;
    case "acoustics":
      return Activity;
    case "lutherie":
      return Wrench;
    case "production":
      return Headphones;
    case "songbook":
      return BookMarked;
    default:
      return Music2;
  }
}

const LIBRARY_QUICK_LINKS: Array<{
  key: string;
  label: string;
  subtitle: string;
  target: PillarNavTarget;
  isActive: (tab: AppTab) => boolean;
}> = [
  {
    key: "libros",
    label: "Todos los Libros y Fuentes",
    subtitle: "Biblioteca completa y lector",
    target: { tab: "libros", label: "Biblioteca · Libros" },
    isActive: (t) => t === "libros",
  },
  {
    key: "autores",
    label: "Todos los Autores y Colecciones",
    subtitle: "Arriazu, Liebman, Bergonzi, Salgán, Coker…",
    target: { tab: "autores", label: "Biblioteca · Autores" },
    isActive: (t) => t === "autores",
  },
  {
    key: "conceptos",
    label: "Explorador de Temas y Glosario",
    subtitle: "Conceptos teóricos enlazados",
    target: { tab: "conceptos", label: "Biblioteca · Temas" },
    isActive: (t) => t === "conceptos",
  },
  {
    key: "combinador",
    label: "Comparador de Libros",
    subtitle: "Cruza enfoques de distintos autores",
    target: { tab: "combinador", label: "Biblioteca · Comparador" },
    isActive: (t) => t === "combinador",
  },
  {
    key: "atlas",
    label: "Atlas Armónico",
    subtitle: "Mapa visual de progresiones y modos",
    target: { tab: "atlas", label: "Biblioteca · Atlas" },
    isActive: (t) => t === "atlas",
  },
];

const CABINA_GROUPS: Array<{
  title: string;
  items: Array<{
    key: string;
    label: string;
    subtitle: string;
    target: PillarNavTarget;
    isActive: (tab: AppTab, pg?: PracticeGroupId, cg?: ComponerGroup) => boolean;
  }>;
}> = [
  {
    title: "Estudio e Instrumento",
    items: [
      {
        key: "voicings",
        label: "Armonía y Voicings",
        subtitle: "Piano 88, Diapasón, Drops, Goodrick",
        target: {
          tab: "practicar",
          practiceGroup: "voicings",
          practiceTool: "universal",
          label: "Cabina · Voicings",
        },
        isActive: (t, pg) => t === "practicar" && pg === "voicings",
      },
      {
        key: "impro",
        label: "Improvisación y Repertorio",
        subtitle: "Celdas de Bergonzi y Backing Tracks",
        target: {
          tab: "practicar",
          practiceGroup: "impro",
          practiceTool: "celulas",
          label: "Cabina · Improvisación",
        },
        isActive: (t, pg) => t === "practicar" && pg === "impro",
      },
      {
        key: "oido",
        label: "Oído, Transcripción y FSRS",
        subtitle: "Entrenador funcional y loops A–B",
        target: {
          tab: "practicar",
          practiceGroup: "oido",
          practiceTool: "funcional",
          label: "Cabina · Oído",
        },
        isActive: (t, pg) => t === "practicar" && pg === "oido",
      },
    ],
  },
  {
    title: "Ritmo y Folklore",
    items: [
      {
        key: "claves",
        label: "Claves, Grooves y Polirritmos",
        subtitle: "Lab de subdivisión, Hoenig y Gramani",
        target: {
          tab: "practicar",
          practiceGroup: "ritmo",
          practiceTool: "claves",
          label: "Cabina · Ritmo",
        },
        isActive: (t, pg) => t === "practicar" && pg === "ritmo",
      },
      {
        key: "bombometro",
        label: "Bombómetro (Folklore)",
        subtitle: "Chacarera, zamba, bombo legüero",
        target: {
          tab: "practicar",
          practiceGroup: "ritmo",
          practiceTool: "bombometro",
          label: "Cabina · Bombómetro",
        },
        isActive: () => false,
      },
      {
        key: "dictado_rcs",
        label: "Dictado y Lectura RCS",
        subtitle: "Radar y lectura rítmica interactiva",
        target: {
          tab: "practicar",
          practiceGroup: "ritmo",
          practiceTool: "dictado",
          label: "Cabina · Lectura RCS",
        },
        isActive: () => false,
      },
      {
        key: "rutinas_clasicas",
        label: "Rutinas y Percusión Corporal",
        subtitle: "Radar de 12 tonos y coordinación",
        target: { tab: "rutinas", label: "Rutinas y 12 Tonos" },
        isActive: (t) => t === "rutinas",
      },
    ],
  },
  {
    title: "Composición y Material",
    items: [
      {
        key: "rearm",
        label: "Rearmonización y Composición",
        subtitle: "Antes/Después, SubV7 y géneros",
        target: {
          tab: "componer",
          componerGroup: "rearm",
          componerTool: "rearm",
          label: "Cabina · Rearmonización",
        },
        isActive: (t, _pg, cg) => t === "componer" && Boolean(cg),
      },
      {
        key: "atlas_cabina",
        label: "Atlas Armónico",
        subtitle: "Progresiones y relaciones tonales",
        target: { tab: "atlas", label: "Atlas Armónico" },
        isActive: (t) => t === "atlas",
      },
      {
        key: "cuaderno",
        label: "Cuaderno PDF",
        subtitle: "Exportar e imprimir hojas de práctica",
        target: {
          tab: "practicar",
          practiceGroup: "cuaderno",
          label: "Cabina · Cuaderno PDF",
        },
        isActive: (t, pg) => t === "practicar" && pg === "cuaderno",
      },
    ],
  },
];

function TopicDrawerBooks({
  topic,
  verifiedSources,
  onOpenSection,
  onSelectTopic,
  pathId,
}: {
  topic: Topic;
  verifiedSources: Record<string, VerifiedSourceRecord>;
  onOpenSection: (id: string) => void;
  onSelectTopic: (pathId: PathId, topicId: string) => void;
  pathId: PathId;
}) {
  const { data: sourcesData, loading: loadingSources } = useSourcesData();
  const { data: contentData, loading: loadingContent } = useContentData();
  const { data: coreData, loading: loadingCore } = useCoreDataModule();

  const matches = useMemo(
    () => matchLibraryForTopic(topic, sourcesData, contentData, coreData, 6),
    [topic, sourcesData, contentData, coreData]
  );

  const loading = loadingSources || loadingContent || loadingCore;

  return (
    <div className="px-3 pb-2.5 pt-1.5 bg-canvas/70 border-t border-line/60 space-y-2">
      {topic.sourceRefs.length > 0 && (
        <div className="space-y-1">
          <div className="text-[10px] font-mono uppercase tracking-wide text-muted">
            Referencias base
          </div>
          {topic.sourceRefs.map((ref, idx) => {
            const rec = verifiedSources[ref.sourceId];
            return (
              <div
                key={`${ref.sourceId}-${idx}`}
                className="text-[11px] leading-snug text-ink/85 flex items-baseline justify-between gap-2"
              >
                <span className="truncate">{rec ? rec.title : ref.sourceId}</span>
                <span className="font-mono text-[10px] text-muted shrink-0">
                  {ref.locator ?? rec?.pages ?? ""}
                </span>
              </div>
            );
          })}
        </div>
      )}

      <div className="space-y-1">
        <div className="text-[10px] font-mono uppercase tracking-wide text-muted">
          Libros y apuntes vinculados
        </div>
        {loading ? (
          <p className="text-[11px] text-muted">Cargando referencias…</p>
        ) : matches.length === 0 ? (
          <p className="text-[11px] text-muted">Sin coincidencias adicionales.</p>
        ) : (
          <ul className="space-y-1">
            {matches.map((m) => (
              <li key={m.id}>
                {m.sectionId ? (
                  <button
                    type="button"
                    onClick={() => onOpenSection(m.sectionId!)}
                    className="w-full text-left px-2 py-1.5 rounded-md bg-surface border border-line hover:border-accent/50 transition-colors cursor-pointer space-y-0.5"
                  >
                    <div className="text-[11px] font-medium text-ink truncate">
                      {m.chapterOrSection}
                    </div>
                    <div className="flex items-center justify-between gap-2 text-[10px] text-muted">
                      <span className="truncate">
                        {m.author} · {m.bookTitle}
                      </span>
                      <span className="font-mono text-accent shrink-0">{m.pageLocator}</span>
                    </div>
                  </button>
                ) : (
                  <div className="px-2 py-1 rounded-md bg-surface/60 border border-line/70 space-y-0.5">
                    <div className="text-[11px] font-medium text-ink/90 truncate">
                      {m.bookTitle}
                    </div>
                    <div className="flex items-center justify-between gap-2 text-[10px] text-muted">
                      <span className="truncate">{m.author}</span>
                      <span className="font-mono shrink-0">{m.pageLocator}</span>
                    </div>
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>

      <button
        type="button"
        onClick={() => onSelectTopic(pathId, topic.id)}
        className="w-full py-1.5 rounded-md bg-accent text-white text-[11px] font-semibold hover:bg-accent-hover cursor-pointer transition-colors"
      >
        Abrir hoja de estudio
      </button>
    </div>
  );
}

export function SidebarIndex({
  open,
  onClose,
  activeTab,
  activeStudyTopicId,
  activePracticeGroup,
  activeComponerGroup,
  onSelectTarget,
  onSelectStudyTopic,
  completedIds,
  notesMap,
  onOpenSection,
}: SidebarIndexProps) {
  const [drawerTab, setDrawerTab] = useState<DrawerTab>("caminos");
  const [indexTab, setIndexTab] = useState<IndexTab>("mapa");
  const [query, setQuery] = useState("");
  const [expandedPaths, setExpandedPaths] = useState<Record<PathId, boolean>>({
    melody: true,
    harmony: false,
    rhythm: false,
    orchestration: false,
    acoustics: false,
    lutherie: false,
    production: false,
    songbook: false,
  });
  const [expandedBooksTopicId, setExpandedBooksTopicId] = useState<string | null>(null);
  const [expandedGroups, setExpandedGroups] = useState<Record<string, boolean>>({
    vol_1: true,
  });

  const { data: sourcesData } = useSourcesData();
  const verifiedSources = useMemo<Record<string, VerifiedSourceRecord>>(() => {
    const raw = (sourcesData as { verifiedSources?: Record<string, VerifiedSourceRecord> } | null)
      ?.verifiedSources;
    return raw ?? {};
  }, [sourcesData]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  const toggleGroup = (key: string) => {
    setExpandedGroups((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const hasNote = (id: string): boolean => Boolean(notesMap[id] && notesMap[id].trim().length > 0);
  const q = norm(query.trim());

  const pillarGroups = useMemo(() => {
    return PILAR_ORDER.map((pilar) => {
      const items = ALL_SECTIONS.filter((s) => s.pilar === pilar).filter((s) =>
        q ? norm(`${s.titulo} ${s.id} ${s.autor}`).includes(q) : true
      );
      return { pilar, label: PILAR_LABELS[pilar].label, items };
    }).filter((g) => g.items.length > 0);
  }, [q]);

  const bergonziGroups = useMemo(() => {
    const vols = [1, 2, 3, 4, 5, 6, 7];
    return vols
      .map((vol) => {
        const items = BERGONZI_CHAPTER_IDS.map((id) => SECTION_BY_ID[id])
          .filter((s): s is NonNullable<typeof s> => Boolean(s && s.vol === vol))
          .filter((s) => (q ? norm(`${s.titulo} ${s.id}`).includes(q) : true));
        return { vol, items };
      })
      .filter((g) => g.items.length > 0);
  }, [q]);

  if (!open) return null;

  const totalDone = ALL_SECTIONS.filter((s) => completedIds.has(s.id)).length;
  const totalNotes = Object.values(notesMap).filter((v) => v && v.trim().length > 0).length;

  const handleSelectNav = (target: PillarNavTarget) => {
    onSelectTarget(target);
    onClose();
  };

  const handleSelectTopic = (pathId: PathId, topicId: string) => {
    if (onSelectStudyTopic) {
      onSelectStudyTopic(pathId, topicId);
    } else {
      onSelectTarget({ tab: "ruta", label: "Los 8 Caminos" });
    }
    onClose();
  };

  const handleOpenSectionAndClose = (
    id: string,
    list?: string[],
    route?: RutaEstudio | null
  ) => {
    onOpenSection(id, list, route);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-[60] flex print:hidden"
      role="dialog"
      aria-modal="true"
      aria-label="Temario y Libros"
    >
      <div
        className="fixed inset-0 bg-ink/35 backdrop-blur-[1px]"
        onClick={onClose}
        aria-hidden="true"
      />
      <aside className="relative z-10 w-[min(92vw,360px)] h-full shadow-2xl flex flex-col bg-surface border-r border-line">
        {/* Drawer Header */}
        <div className="px-4 h-12 border-b border-line flex items-center justify-between gap-2 bg-canvas shrink-0">
          <div className="inline-flex items-center gap-2 min-w-0">
            <Compass className="w-4 h-4 text-accent shrink-0" aria-hidden="true" />
            <span className="font-display text-sm font-semibold text-ink truncate">
              Temario y Libros
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar Temario y Libros"
            className="p-1.5 rounded-lg text-muted hover:text-ink hover:bg-subtle cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* 3 Clear Drawer Sections */}
        <div className="px-3 py-2.5 border-b border-line bg-canvas shrink-0">
          <div className="grid grid-cols-3 gap-1 p-0.5 bg-subtle rounded-lg" role="tablist">
            {(
              [
                { id: "caminos", label: "8 Caminos" },
                { id: "libros", label: "Libros" },
                { id: "cabinas", label: "Cabinas" },
              ] as Array<{ id: DrawerTab; label: string }>
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={drawerTab === item.id}
                onClick={() => setDrawerTab(item.id)}
                className={`py-1.5 text-xs font-semibold rounded-md cursor-pointer transition-colors ${
                  drawerTab === item.id
                    ? "bg-surface text-accent shadow-xs"
                    : "text-muted hover:text-ink"
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        {/* Tab 1: Los 8 Caminos con libros y páginas dentro de cada tema */}
        {drawerTab === "caminos" && (
          <nav
            aria-label="Los 8 Caminos"
            className="flex-1 overflow-y-auto px-3 py-3 space-y-2.5"
          >
            {STUDY_PATHS_DATA.paths.map((path) => {
              const Icon = getPathIcon(path.id);
              const isOpen = Boolean(expandedPaths[path.id]);
              const summary = readPathProgressSummary(path);

              return (
                <div key={path.id} className="border border-line rounded-xl overflow-hidden bg-surface">
                  <button
                    type="button"
                    onClick={() =>
                      setExpandedPaths((prev) => ({ ...prev, [path.id]: !prev[path.id] }))
                    }
                    className="w-full px-3.5 py-2.5 bg-canvas hover:bg-subtle flex items-center justify-between gap-2 text-left cursor-pointer"
                  >
                    <span className="inline-flex items-center gap-2 min-w-0">
                      <Icon className="w-4 h-4 text-accent shrink-0" aria-hidden="true" />
                      <span className="text-xs font-semibold text-ink truncate">
                        {path.title}
                      </span>
                    </span>
                    <span className="inline-flex items-center gap-1.5 shrink-0">
                      <span className="font-mono text-[10px] text-muted tabular-nums">
                        {summary.completedTopics}/{summary.totalTopics}
                      </span>
                      {isOpen ? (
                        <ChevronDown className="w-3.5 h-3.5 text-muted" />
                      ) : (
                        <ChevronRight className="w-3.5 h-3.5 text-muted" />
                      )}
                    </span>
                  </button>

                  {isOpen && (() => {
                    let pathStepNum = 0;
                    return (
                    <div className="divide-y divide-line">
                      {path.levels.map((level) => (
                        <div key={level.id} className="p-2 space-y-1">
                          <div className="px-2 pt-1 pb-0.5 text-[10px] font-mono uppercase tracking-wide text-muted">
                            {level.title}
                          </div>
                          {level.topics.map((topic) => {
                            pathStepNum += 1;
                            const stepNum = pathStepNum;
                            const rec = readTopicProgress(topic.id);
                            const done = rec.completed || rec.keys.length >= 12;
                            const isCurrent = activeTab === "ruta" && activeStudyTopicId === topic.id;
                            const booksOpen = expandedBooksTopicId === topic.id;

                            return (
                              <div
                                key={topic.id}
                                className={`rounded-lg border overflow-hidden ${
                                  isCurrent
                                    ? "border-accent/50 bg-accent-soft/40"
                                    : "border-transparent hover:border-line"
                                }`}
                              >
                                <div className="flex items-stretch gap-1">
                                  <button
                                    type="button"
                                    onClick={() => handleSelectTopic(path.id, topic.id)}
                                    className="flex-1 min-w-0 px-2.5 py-2 text-left flex items-center justify-between gap-2 cursor-pointer"
                                  >
                                    <span className="min-w-0">
                                      <span
                                        className={`block text-xs truncate ${
                                          isCurrent
                                            ? "font-semibold text-accent"
                                            : done
                                              ? "font-medium text-emerald-800"
                                              : "font-medium text-ink"
                                        }`}
                                      >
                                        <span className="font-mono text-[10px] opacity-70 mr-1.5 tabular-nums">
                                          Paso {stepNum}
                                        </span>
                                        {topic.title}
                                      </span>
                                      <span className="block text-[10px] font-mono text-muted">
                                        {topic.durationMin} min · {rec.keys.length}/12 tonos
                                      </span>
                                    </span>
                                    {done && (
                                      <CheckCircle2
                                        className="w-3.5 h-3.5 text-emerald-600 shrink-0"
                                        aria-label="Completado"
                                      />
                                    )}
                                  </button>

                                  <button
                                    type="button"
                                    onClick={() =>
                                      setExpandedBooksTopicId((prev) =>
                                        prev === topic.id ? null : topic.id
                                      )
                                    }
                                    title="Ver libros y páginas de este tema"
                                    aria-label={`Ver libros y páginas de ${topic.title}`}
                                    aria-expanded={booksOpen}
                                    className={`px-2 flex items-center justify-center rounded-md cursor-pointer transition-colors shrink-0 ${
                                      booksOpen
                                        ? "bg-accent-soft text-accent"
                                        : "text-muted hover:text-ink hover:bg-subtle"
                                    }`}
                                  >
                                    <BookOpen className="w-3.5 h-3.5" />
                                  </button>
                                </div>

                                {booksOpen && (
                                  <TopicDrawerBooks
                                    topic={topic}
                                    verifiedSources={verifiedSources}
                                    onOpenSection={(secId) => handleOpenSectionAndClose(secId)}
                                    onSelectTopic={handleSelectTopic}
                                    pathId={path.id}
                                  />
                                )}
                              </div>
                            );
                          })}
                        </div>
                      ))}
                    </div>
                    );
                  })()}
                </div>
              );
            })}

            <div className="pt-2 px-1 text-[11px] text-muted leading-relaxed">
              Tocá un tema para abrir su hoja de estudio, o el ícono{" "}
              <BookOpen className="inline w-3 h-3 text-accent align-text-bottom" /> para ver sus
              libros y páginas verificadas.
            </div>
          </nav>
        )}

        {/* Tab 2: Todos los Autores y Libros + Índice buscable */}
        {drawerTab === "libros" && (
          <div className="flex-1 overflow-y-auto flex flex-col min-h-0">
            <div className="p-3 border-b border-line space-y-1 bg-canvas shrink-0">
              {LIBRARY_QUICK_LINKS.map((item) => {
                const active = item.isActive(activeTab);
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => handleSelectNav(item.target)}
                    className={`w-full px-3 py-2 text-left rounded-lg transition-colors cursor-pointer ${
                      active
                        ? "bg-accent-soft text-accent"
                        : "hover:bg-subtle text-ink"
                    }`}
                  >
                    <div className="text-xs font-semibold flex items-center gap-1.5">
                      <Library className="w-3.5 h-3.5 shrink-0 text-accent" aria-hidden="true" />
                      <span>{item.label}</span>
                    </div>
                    <div className="text-[10px] text-muted pl-5">{item.subtitle}</div>
                  </button>
                );
              })}
            </div>

            <div className="px-3 py-2.5 border-b border-line space-y-2 bg-surface shrink-0">
              <div className="relative">
                <Search
                  className="w-3.5 h-3.5 text-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Filtrar sección, autor o ID…"
                  className="w-full pl-8 pr-3 py-1.5 text-xs bg-canvas border border-line rounded-lg text-ink placeholder:text-muted focus:border-accent focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-3 gap-1 p-0.5 bg-subtle rounded-lg">
                {(
                  [
                    { id: "mapa", label: "Temas" },
                    { id: "rutas", label: "6 Rutas" },
                    { id: "bergonzi", label: "Bergonzi" },
                  ] as Array<{ id: IndexTab; label: string }>
                ).map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setIndexTab(t.id)}
                    className={`py-1.5 text-[11px] font-semibold rounded-md cursor-pointer transition-colors ${
                      indexTab === t.id ? "bg-surface text-accent shadow-xs" : "text-muted hover:text-ink"
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex-1 overflow-y-auto px-3 py-3 space-y-2">
              {indexTab === "mapa" &&
                pillarGroups.map((g) => {
                  const isOpen = Boolean(q) || Boolean(expandedGroups[g.pilar]);
                  const doneInGroup = g.items.filter((s) => completedIds.has(s.id)).length;
                  return (
                    <div key={g.pilar} className="border border-line rounded-lg overflow-hidden">
                      <button
                        type="button"
                        onClick={() => toggleGroup(g.pilar)}
                        className="w-full px-3 py-2 bg-canvas hover:bg-subtle flex items-center justify-between gap-2 text-left cursor-pointer"
                      >
                        <span className="inline-flex items-center gap-1.5 min-w-0">
                          {isOpen ? (
                            <ChevronDown className="w-3.5 h-3.5 text-muted shrink-0" />
                          ) : (
                            <ChevronRight className="w-3.5 h-3.5 text-muted shrink-0" />
                          )}
                          <span className="text-xs font-semibold text-ink truncate">{g.label}</span>
                        </span>
                        <span className="font-mono text-[10px] text-muted tabular-nums shrink-0">
                          {doneInGroup}/{g.items.length}
                        </span>
                      </button>
                      {isOpen && (
                        <ul className="divide-y divide-line bg-surface">
                          {g.items.map((sec) => {
                            const done = completedIds.has(sec.id);
                            const noted = hasNote(sec.id);
                            return (
                              <li key={sec.id}>
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleOpenSectionAndClose(
                                      sec.id,
                                      g.items.map((x) => x.id),
                                      null
                                    )
                                  }
                                  className="w-full px-3 py-2 flex items-center justify-between gap-2 text-left hover:bg-accent-soft/50 cursor-pointer"
                                >
                                  <span
                                    className={`text-xs truncate ${
                                      done ? "text-emerald-800 font-medium" : "text-ink"
                                    }`}
                                  >
                                    {sec.titulo}
                                  </span>
                                  <span className="flex items-center gap-1 shrink-0">
                                    {noted && (
                                      <StickyNote
                                        className="w-3 h-3 text-amber-600"
                                        aria-label="Tiene apuntes"
                                      />
                                    )}
                                    {done && (
                                      <Check
                                        className="w-3.5 h-3.5 text-emerald-600"
                                        aria-label="Dominado"
                                      />
                                    )}
                                  </span>
                                </button>
                              </li>
                            );
                          })}
                        </ul>
                      )}
                    </div>
                  );
                })}

              {indexTab === "rutas" &&
                RUTAS_ESTUDIO.map((ruta) => {
                  const items = ruta.pasos
                    .map((id) => SECTION_BY_ID[id])
                    .filter((s): s is NonNullable<typeof s> => Boolean(s))
                    .filter((s) => (q ? norm(`${s.titulo} ${s.id}`).includes(q) : true));
                  if (q && items.length === 0) return null;
                  const done = ruta.pasos.filter((id) => completedIds.has(id)).length;
                  const key = `ruta_${ruta.id}`;
                  const isOpen = Boolean(q) || Boolean(expandedGroups[key]);
                  return (
                    <div key={ruta.id} className="border border-line rounded-lg overflow-hidden">
                      <button
                        type="button"
                        onClick={() => toggleGroup(key)}
                        className="w-full px-3 py-2 bg-canvas hover:bg-subtle flex items-center justify-between gap-2 text-left cursor-pointer"
                      >
                        <span className="inline-flex items-center gap-1.5 min-w-0">
                          {isOpen ? (
                            <ChevronDown className="w-3.5 h-3.5 text-muted shrink-0" />
                          ) : (
                            <ChevronRight className="w-3.5 h-3.5 text-muted shrink-0" />
                          )}
                          <span className="text-xs font-semibold text-ink truncate">
                            {ruta.titulo}
                          </span>
                        </span>
                        <span className="font-mono text-[10px] text-muted tabular-nums shrink-0">
                          {done}/{ruta.pasos.length}
                        </span>
                      </button>
                      {isOpen && (
                        <ul className="divide-y divide-line bg-surface">
                          {items.map((sec, idx) => {
                            const isDone = completedIds.has(sec.id);
                            const noted = hasNote(sec.id);
                            return (
                              <li key={sec.id}>
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleOpenSectionAndClose(sec.id, ruta.pasos, ruta)
                                  }
                                  className="w-full px-3 py-2 flex items-center justify-between gap-2 text-left hover:bg-accent-soft/50 cursor-pointer"
                                >
                                  <span className="text-xs truncate text-ink">
                                    <span className="font-mono text-[10px] text-muted mr-1.5">
                                      {idx + 1}.
                                    </span>
                                    {sec.titulo.replace(/^Bergonzi Vol\. \d+ · /, "")}
                                  </span>
                                  <span className="flex items-center gap-1 shrink-0">
                                    {noted && (
                                      <StickyNote
                                        className="w-3 h-3 text-amber-600"
                                        aria-label="Tiene apuntes"
                                      />
                                    )}
                                    {isDone && (
                                      <Check
                                        className="w-3.5 h-3.5 text-emerald-600"
                                        aria-label="Dominado"
                                      />
                                    )}
                                  </span>
                                </button>
                              </li>
                            );
                          })}
                        </ul>
                      )}
                    </div>
                  );
                })}

              {indexTab === "bergonzi" &&
                bergonziGroups.map((g) => {
                  const key = `vol_${g.vol}`;
                  const isOpen = Boolean(q) || Boolean(expandedGroups[key]);
                  const done = g.items.filter((s) => completedIds.has(s.id)).length;
                  return (
                    <div key={key} className="border border-line rounded-lg overflow-hidden">
                      <button
                        type="button"
                        onClick={() => toggleGroup(key)}
                        className="w-full px-3 py-2 bg-canvas hover:bg-subtle flex items-center justify-between gap-2 text-left cursor-pointer"
                      >
                        <span className="inline-flex items-center gap-1.5">
                          {isOpen ? (
                            <ChevronDown className="w-3.5 h-3.5 text-muted" />
                          ) : (
                            <ChevronRight className="w-3.5 h-3.5 text-muted" />
                          )}
                          <span className="text-xs font-semibold text-ink">Volumen {g.vol}</span>
                        </span>
                        <span className="font-mono text-[10px] text-muted tabular-nums">
                          {done}/{g.items.length}
                        </span>
                      </button>
                      {isOpen && (
                        <ul className="divide-y divide-line bg-surface">
                          {g.items.map((sec) => {
                            const isDone = completedIds.has(sec.id);
                            const noted = hasNote(sec.id);
                            return (
                              <li key={sec.id}>
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleOpenSectionAndClose(
                                      sec.id,
                                      BERGONZI_CHAPTER_IDS,
                                      RUTAS_ESTUDIO[0]
                                    )
                                  }
                                  className="w-full px-3 py-2 flex items-center justify-between gap-2 text-left hover:bg-accent-soft/50 cursor-pointer"
                                >
                                  <span className="text-xs truncate text-ink">
                                    {sec.titulo.replace(/^Bergonzi Vol\. \d+ · /, "")}
                                  </span>
                                  <span className="flex items-center gap-1 shrink-0">
                                    {noted && (
                                      <StickyNote
                                        className="w-3 h-3 text-amber-600"
                                        aria-label="Tiene apuntes"
                                      />
                                    )}
                                    {isDone && (
                                      <Check
                                        className="w-3.5 h-3.5 text-emerald-600"
                                        aria-label="Dominado"
                                      />
                                    )}
                                  </span>
                                </button>
                              </li>
                            );
                          })}
                        </ul>
                      )}
                    </div>
                  );
                })}
            </div>
          </div>
        )}

        {/* Tab 3: Cabinas Especializadas */}
        {drawerTab === "cabinas" && (
          <nav
            aria-label="Cabinas especializadas"
            className="flex-1 overflow-y-auto px-3 py-3 space-y-5"
          >
            {CABINA_GROUPS.map((group) => (
              <div key={group.title} className="space-y-1.5">
                <div className="px-2.5 text-[10px] font-mono uppercase tracking-wide text-muted">
                  {group.title}
                </div>
                <ul className="space-y-1">
                  {group.items.map((item) => {
                    const active = item.isActive(
                      activeTab,
                      activePracticeGroup,
                      activeComponerGroup
                    );
                    return (
                      <li key={item.key}>
                        <button
                          type="button"
                          onClick={() => handleSelectNav(item.target)}
                          className={`w-full px-3 py-2.5 text-left rounded-xl transition-colors cursor-pointer ${
                            active
                              ? "bg-accent-soft text-accent"
                              : "hover:bg-subtle text-ink"
                          }`}
                        >
                          <div className="text-xs font-semibold">{item.label}</div>
                          <div className="text-[10px] text-muted mt-0.5">{item.subtitle}</div>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
          </nav>
        )}

        {/* Drawer Footer */}
        <div className="px-4 py-2.5 border-t border-line bg-canvas text-[11px] text-muted tabular-nums shrink-0">
          {totalDone} de {ALL_SECTIONS.length} textos dominados · {totalNotes} apuntes
        </div>
      </aside>
    </div>
  );
}
