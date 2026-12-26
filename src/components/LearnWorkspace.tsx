import { Suspense, lazy, useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowRight,
  BookOpen,
  Check,
  ChevronDown,
  ChevronRight,
  Download,
  GitBranch,
  Play,
  Search,
  Upload,
  User,
  Layers,
  Sparkles
} from "lucide-react";
import {
  BERGONZI_CHAPTER_IDS,
  GLOSSARY_RICH_MAP,
  RUTAS_ESTUDIO,
  SECTION_BY_ID,
  inferPracticePreset,
  inferPracticePresetFromConcept,
  type PracticeConfig,
} from "../lib/data";
import { BOOK_CATALOG, findBookByTitleOrAuthor } from "../lib/bookCatalog";
import { NIVEL_LABELS, type RutaEstudio } from "../data/navMap";
import {
  SYLLABUS,
  DIFFICULTY_META,
  type SyllabusEntry,
} from "../data/syllabusMap";
import {
  classifySectionInstruments,
  classifySyllabusEntryInstruments,
} from "../lib/instrumentClassification";
import {
  INSTRUMENT_FOCUS_OPTIONS,
  useInstrument,
  type InstrumentFocus,
} from "../context/InstrumentContext";
import {
  todayISO,
  triggerDownloadJSON,
  type CardStudyStatus,
  type ConceptMasteryStatus,
  type CrossBookNote,
  type StudyProgress,
} from "../lib/storage";
import {
  exportUnifiedBackupJSON,
  parseAndValidateUnifiedBackup,
  restoreUnifiedBackup,
  UNIFIED_BACKUP_SCHEMA_VERSION,
} from "../lib/backupSystem";
import type { SkillNodeDef } from "../data/skillTreeData";
import type { ConnectionsTarget } from "./ConnectionsDrawer";
import { PedagogicalHeader } from "./PedagogicalHeader";
import { ViewLoadingFallback } from "./ViewLoadingFallback";
import { getCatalogBundle } from "../catalog/masterCatalog";

const ConceptsView = lazy(() =>
  import("./ConceptsView").then((m) => ({ default: m.ConceptsView }))
);
const SourcesView = lazy(() =>
  import("./SourcesView").then((m) => ({ default: m.SourcesView }))
);
const BookCombinerPanel = lazy(() =>
  import("./BookCombinerPanel").then((m) => ({ default: m.BookCombinerPanel }))
);
const SkillTreeMapPanel = lazy(() =>
  import("./SkillTreeMapPanel").then((m) => ({ default: m.SkillTreeMapPanel }))
);
const HarmonyAtlasView = lazy(() =>
  import("./HarmonyAtlasView").then((m) => ({ default: m.HarmonyAtlasView }))
);
const ConceptView = lazy(() =>
  import("./ConceptView").then((m) => ({ default: m.ConceptView }))
);
const ConceptTreeView = lazy(() =>
  import("./ConceptTreeView").then((m) => ({ default: m.ConceptTreeView }))
);
const StudyPathView = lazy(() =>
  import("./StudyPathView").then((m) => ({ default: m.StudyPathView }))
);
const MergeDedupPanel = lazy(() =>
  import("./MergeDedupPanel").then((m) => ({ default: m.MergeDedupPanel }))
);
const MechanicalPracticeView = lazy(() =>
  import("./MechanicalPracticeView").then((m) => ({ default: m.MechanicalPracticeView }))
);

export type LearnSubTab = "conceptos" | "bibliografia" | "atlas";
export type BibliaSubMode = "libros" | "autores" | "combinador" | "rutas";
export type AtlasSubMode = "mapa" | "atlas";
export type ExplorerMode =
  | "tematico"
  | "az"
  | "autores"
  | "biblioteca"
  | "practica"
  | "compartidos"
  | "arbol"
  | "camino"
  | "mecanica"
  | "merge";

interface LearnWorkspaceProps {
  initialSubTab?: LearnSubTab;
  initialBibliaMode?: BibliaSubMode;
  initialAtlasMode?: AtlasSubMode;
  initialExplorerMode?: ExplorerMode;
  initialExplorerNonce?: number;
  initialConceptId?: string | null;
  progress: StudyProgress;
  completedIds: Set<string>;
  onImportProgress: (next: StudyProgress) => void;
  onChangeConceptMastery: (conceptId: string, status: ConceptMasteryStatus) => void;
  onSaveCrossBookNote: (
    bookIdA: string,
    bookIdB: string,
    note: string,
    secIdA?: string,
    secIdB?: string
  ) => void;
  onToggleComplete: (id: string) => void;
  onOpenSection: (id: string, list?: string[], route?: RutaEstudio | null) => void;
  onOpenBook: (bookId: string, secId?: string) => void;
  onOpenAuthor: (authorIdOrName: string) => void;
  onStartPractice: (config: PracticeConfig, returnBookCtx?: { bookId: string; secId?: string }) => void;
  onOpenConnections: (target: ConnectionsTarget) => void;
  onNavigateFromSkillMap: (tab: SkillNodeDef["targetTab"]) => void;
  onOpenBackup?: () => void;
}

interface TopicSubGroup {
  id: string;
  title: string;
  entries: SyllabusEntry[];
}

interface MainTopicNode {
  id: string;
  number: string;
  title: string;
  description: string;
  subtopics: TopicSubGroup[];
}

const TOPIC_DEFINITIONS: Array<{
  id: string;
  number: string;
  title: string;
  description: string;
}> = [
  {
    id: "fundamentos",
    number: "01",
    title: "Fundamentos e Intervalos",
    description: "Lectura, intervalos, serie armónica, técnica de instrumento, oído básico y estudio de referencia.",
  },
  {
    id: "escalas",
    number: "02",
    title: "Escalas y Modos",
    description: "Escalas mayores, menores, modos diatónicos, simétricas, alteradas, tetracordes y sistemas escalares.",
  },
  {
    id: "armonia",
    number: "03",
    title: "Armonía Funcional y Rearmonización",
    description: "Funciones tonales, cadencias, sustituciones tritonales, intercambio modal, Coltrane y ejes armónicos.",
  },
  {
    id: "voicings",
    number: "04",
    title: "Voicings y Conducción de Voces",
    description: "Tríadas, tétradas, Drop 2/3, block chords, cuartales, notas guía y enlace de voces.",
  },
  {
    id: "improvisacion",
    number: "05",
    title: "Improvisación y Fraseo",
    description: "Jerry Bergonzi (Vol. 1–7), Barry Harris, Slonimsky, lenguaje bebop, cromatismo y desarrollo motívico.",
  },
  {
    id: "ritmo",
    number: "06",
    title: "Ritmo y Métrica",
    description: "Subdivisión, clave, síncopa, polirritmia, desplazamiento métrico y compases compuestos.",
  },
  {
    id: "contrapunto",
    number: "07",
    title: "Contrapunto y Orquestación",
    description: "Especies de Fux, SATB, contrapunto invertible, familias orquestales, tesituras, big band y forma.",
  },
  {
    id: "generos",
    number: "08",
    title: "Géneros Musicales",
    description: "Jazz, tango, folclore argentino, flamenco, música brasileña (bossa/choro/samba), salsa y manouche.",
  },
];

function norm(s: string): string {
  return (s || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "");
}

function classifyTopicForEntry(entry: SyllabusEntry): { topicId: string; subTitle: string } {
  const txt = norm(`${entry.title} ${entry.subtitle} ${entry.areaId} ${entry.subAreaId}`);
  if (entry.subAreaId === "gen_rioplata") return { topicId: "generos", subTitle: "Tango, Folclore Argentino y Candombe" };
  if (entry.subAreaId === "gen_mundo") return { topicId: "generos", subTitle: "Brasil, Flamenco, Salsa y Manouche" };
  if (entry.subAreaId === "gen_ritmo") return { topicId: "ritmo", subTitle: "Clave, Síncopa y Polirritmia" };
  if (entry.subAreaId === "cmp_contrapunto") return { topicId: "contrapunto", subTitle: "Contrapunto y Forma Musical" };
  if (entry.subAreaId === "cmp_orquestacion") return { topicId: "contrapunto", subTitle: "Orquestación, Metales y Maderas" };
  if (entry.subAreaId === "cmp_arreglos") return { topicId: "contrapunto", subTitle: "Arreglos, Cuerdas y Big Band" };
  if (entry.subAreaId === "mel_bergonzi") return { topicId: "improvisacion", subTitle: "Jerry Bergonzi (Vol. 1–7)" };
  if (entry.subAreaId === "mel_fraseo") return { topicId: "improvisacion", subTitle: "Bebop, Cromatismo y Fraseo" };
  if (entry.subAreaId === "mel_harris_slon") {
    if (/escala|modo|simetri|hexaton|messiaen|tetracord|24-edo/.test(txt)) {
      return { topicId: "escalas", subTitle: "Escalas Simétricas, Exóticas y Tetracordes" };
    }
    return { topicId: "improvisacion", subTitle: "Barry Harris, Slonimsky y Líneas" };
  }
  if (entry.subAreaId === "tec_escalas") return { topicId: "escalas", subTitle: "Escalas Diatónicas, Menores y Modos" };
  if (entry.subAreaId === "arm_voicings") return { topicId: "voicings", subTitle: "Drops, Block Chords e Inversiones" };
  if (entry.subAreaId === "arm_tensiones") return { topicId: "voicings", subTitle: "Tensiones, Cuartales y Notas Guía" };
  if (entry.subAreaId === "arm_funciones") return { topicId: "armonia", subTitle: "Funciones Tonales y Cadencias" };
  if (entry.subAreaId === "rea_sustituciones") return { topicId: "armonia", subTitle: "Sustituciones, Tritono e Intercambio Modal" };
  if (entry.subAreaId === "rea_negativa") return { topicId: "armonia", subTitle: "Armonía Negativa, Pedales y Ejes" };
  if (entry.subAreaId === "tec_arpegios") return { topicId: "fundamentos", subTitle: "Intervalos y Arpegios Base" };
  if (entry.subAreaId === "tec_rutina") return { topicId: "fundamentos", subTitle: "Mecánica y Rutinas Técnicas" };
  if (entry.subAreaId === "oid_entrenamiento") return { topicId: "fundamentos", subTitle: "Oído Relativo y Lectura" };
  if (entry.subAreaId === "oid_acustica") return { topicId: "fundamentos", subTitle: "Acústica y Serie Armónica" };
  if (entry.areaId === "instrumento") return { topicId: "fundamentos", subTitle: "Técnica Específica por Instrumento" };
  return { topicId: "fundamentos", subTitle: "Referencias y Apéndices Teóricos" };
}

export function LearnWorkspace({
  initialSubTab = "conceptos",
  initialBibliaMode = "libros",
  initialAtlasMode = "mapa",
  initialExplorerMode,
  initialExplorerNonce,
  initialConceptId,
  progress,
  completedIds,
  onImportProgress,
  onChangeConceptMastery,
  onSaveCrossBookNote,
  onToggleComplete,
  onOpenSection,
  onOpenBook,
  onOpenAuthor,
  onStartPractice,
  onOpenConnections,
  onNavigateFromSkillMap,
  onOpenBackup,
}: LearnWorkspaceProps) {
  const { focus, setFocus } = useInstrument();

  const [subTab, setSubTab] = useState<LearnSubTab>(initialSubTab);
  const [bibliaMode, setBibliaMode] = useState<BibliaSubMode>(initialBibliaMode);
  const [atlasMode, setAtlasMode] = useState<AtlasSubMode>(initialAtlasMode);
  const [explorerMode, setExplorerMode] = useState<ExplorerMode>(
    initialExplorerMode ?? "tematico"
  );

  useEffect(() => {
    if (initialExplorerMode) {
      setSubTab("conceptos");
      setExplorerMode(initialExplorerMode);
    }
  }, [initialExplorerMode, initialExplorerNonce]);

  useEffect(() => {
    if (initialConceptId) {
      setActiveConceptId(initialConceptId);
    }
  }, [initialConceptId, initialExplorerNonce]);

  // Facets
  const [query, setQuery] = useState("");
  const [instFilter, setInstFilter] = useState<InstrumentFocus | "all">("all");
  const [levelFilter, setLevelFilter] = useState<number | "all">("all");
  const [quickChip, setQuickChip] = useState<string | null>(null);

  const [activeConceptId, setActiveConceptId] = useState<string | null>(initialConceptId ?? null);
  const [mechanicalCtx, setMechanicalCtx] = useState<{
    conceptId: string;
    exerciseId?: string;
    key?: "C" | "Db" | "D" | "Eb" | "E" | "F" | "F#" | "G" | "Ab" | "A" | "Bb" | "B";
  } | null>(null);
  const [selectedTopicId, setSelectedTopicId] = useState<string>("fundamentos");
  const [collapsedSubs, setCollapsedSubs] = useState<Record<string, boolean>>({});
  const [combinerBookId, setCombinerBookId] = useState<string>(() => BOOK_CATALOG[0]?.id ?? "");
  const [backupMessage, setBackupMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const bundle = useMemo(() => getCatalogBundle(), []);

  useEffect(() => {
    setSubTab(initialSubTab);
  }, [initialSubTab]);

  useEffect(() => {
    if (initialConceptId) {
      setActiveConceptId(initialConceptId);
      setSubTab("conceptos");
    }
  }, [initialConceptId]);

  const allEntries = useMemo<SyllabusEntry[]>(() => {
    return SYLLABUS.areas.flatMap((area) => area.subAreas.flatMap((sub) => sub.entries));
  }, []);

  const filteredEntries = useMemo(() => {
    const q = norm(query.trim());
    return allEntries.filter((entry) => {
      if (instFilter !== "all") {
        if (!classifySyllabusEntryInstruments(entry).includes(instFilter)) return false;
      }
      if (levelFilter !== "all" && entry.level !== levelFilter) {
        return false;
      }
      if (quickChip === "pendientes" && entry.type === "section" && completedIds.has(entry.refId)) {
        return false;
      }
      if (q) {
        const hay = norm(`${entry.title} ${entry.subtitle} ${entry.refId}`);
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [allEntries, instFilter, levelFilter, quickChip, query, completedIds]);

  const topicTree = useMemo<MainTopicNode[]>(() => {
    const topicMap = new Map<string, Map<string, SyllabusEntry[]>>();
    for (const td of TOPIC_DEFINITIONS) {
      topicMap.set(td.id, new Map());
    }

    for (const entry of filteredEntries) {
      const { topicId, subTitle } = classifyTopicForEntry(entry);
      const subMap = topicMap.get(topicId) ?? topicMap.get("fundamentos")!;
      const arr = subMap.get(subTitle) ?? [];
      arr.push(entry);
      subMap.set(subTitle, arr);
    }

    return TOPIC_DEFINITIONS.map((td) => {
      const subMap = topicMap.get(td.id)!;
      const subtopics: TopicSubGroup[] = Array.from(subMap.entries())
        .map(([title, entries]) => ({
          id: `${td.id}_${norm(title).replace(/\s+/g, "_")}`,
          title,
          entries,
        }))
        .sort((a, b) => a.title.localeCompare(b.title, "es"));

      return {
        ...td,
        subtopics,
      };
    });
  }, [filteredEntries]);

  const selectedTopic = useMemo(() => {
    return topicTree.find((t) => t.id === selectedTopicId) ?? topicTree[0];
  }, [topicTree, selectedTopicId]);

  const totalTopicCount = (topic: MainTopicNode) =>
    topic.subtopics.reduce((acc, s) => acc + s.entries.length, 0);

  const selectedCombinerBook = useMemo(
    () => BOOK_CATALOG.find((b) => b.id === combinerBookId) ?? BOOK_CATALOG[0],
    [combinerBookId]
  );

  const bergonziVols = useMemo(() => {
    const map = new Map<number, string[]>();
    for (const id of BERGONZI_CHAPTER_IDS) {
      const s = SECTION_BY_ID[id];
      if (!s || !s.vol) continue;
      const arr = map.get(s.vol) ?? [];
      arr.push(id);
      map.set(s.vol, arr);
    }
    return Array.from(map.entries()).sort((a, b) => a[0] - b[0]);
  }, []);

  const handleOpenEntry = (entry: SyllabusEntry) => {
    if (entry.type === "section") {
      const secIds = filteredEntries.filter((e) => e.type === "section").map((e) => e.refId);
      onOpenSection(entry.refId, secIds.length > 0 ? secIds : undefined, null);
      return;
    }
    if (entry.type === "concept") {
      setActiveConceptId(entry.refId);
      return;
    }
    const sec = SECTION_BY_ID[entry.refId];
    if (sec) {
      onStartPractice(inferPracticePreset(sec));
    } else {
      onStartPractice({
        rootPc: 0,
        tab: "piano",
        explorerMode: "escala",
        presetId: "ionian",
        sourceTitle: entry.title,
      });
    }
  };

  const handlePracticeEntry = (entry: SyllabusEntry) => {
    if (entry.type === "section") {
      const sec = SECTION_BY_ID[entry.refId];
      if (sec) {
        onStartPractice(inferPracticePreset(sec));
        return;
      }
    }
    if (entry.type === "concept") {
      const c = GLOSSARY_RICH_MAP[entry.refId];
      if (c) {
        onStartPractice(inferPracticePresetFromConcept(c));
        return;
      }
    }
    onStartPractice({
      rootPc: 0,
      tab: entry.instrument === "guitar_6" || entry.instrument === "bass_4" ? "diapason" : "piano",
      explorerMode: "escala",
      presetId: "ionian",
      sourceTitle: entry.title,
    });
  };

  return (
    <div className="max-w-[1240px] mx-auto px-5 md:px-8 py-8 space-y-6">
      {/* Header + 3 Sub-tabs */}
      <header className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-line pb-5">
        <div>
          <p className="text-xs font-medium text-accent uppercase tracking-wider">
            Aprender · Catálogo Canónico Unificado
          </p>
          <h1 className="font-display text-3xl font-semibold text-ink tracking-tight mt-1">
            Explorador Único y Tratados Pedagógicos
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-1 p-1 bg-subtle rounded-xl self-start">
          {(
            [
              { id: "conceptos" as const, label: "Explorador de Contenidos" },
              { id: "bibliografia" as const, label: "Bibliografía y Combinador" },
              { id: "atlas" as const, label: "Mapa Visual y Atlas Armónico" },
            ]
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setSubTab(t.id)}
              className={`px-3.5 py-2 text-xs font-semibold rounded-lg cursor-pointer transition-colors whitespace-nowrap shrink-0 ${
                subTab === t.id ? "bg-surface text-accent shadow-xs" : "text-muted hover:text-ink"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </header>

      {/* SUB-TAB A: EXPLORADOR ÚNICO (5 Modos + Facetas Combinables) */}
      {subTab === "conceptos" && (
        <div className="space-y-6">
          <PedagogicalHeader
            title="Explorador Único del Catálogo Canónico"
            goal="Navega entre Temas Curriculares, Índice A–Z, Directorio de Autores, Jerarquía Bibliográfica y Vista Práctica con filtros combinables."
            steps={[
              "Elige uno de los 5 modos superiores de navegación según tu objetivo de estudio.",
              "Filtra instantáneamente por instrumento, nivel pedagógico o chips rápidos.",
              "Haz clic en cualquier nodo para abrir su ficha detallada o iniciar práctica guiada.",
            ]}
          />

          {/* Navigation Modes (5 classic + 4 v2.0 ConceptGraph views) */}
          <div className="flex flex-wrap items-center gap-1.5 p-1.5 bg-surface border border-line rounded-xl">
            {(
              [
                { id: "tematico" as const, label: "Temático (Árbol)" },
                { id: "compartidos" as const, label: "★ Conceptos Compartidos" },
                { id: "arbol" as const, label: "Árbol DAG / Radial" },
                { id: "camino" as const, label: "Camino Ramificado" },
                { id: "mecanica" as const, label: "⚙ Mecánica / Impro / Tocar" },
                { id: "merge" as const, label: "Merge / Dedup" },
                { id: "az" as const, label: "Índice A–Z" },
                { id: "autores" as const, label: "Autores y Maestros" },
                { id: "biblioteca" as const, label: "Biblioteca Bibliográfica" },
                { id: "practica" as const, label: "Práctica y Estado" },
              ]
            ).map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setExplorerMode(m.id)}
                className={`px-3.5 py-2 text-xs font-semibold rounded-lg cursor-pointer transition-colors whitespace-nowrap ${
                  explorerMode === m.id
                    ? "bg-accent text-white shadow-xs"
                    : "bg-subtle text-muted hover:text-ink hover:bg-subtle/80"
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>

          {/* Combinable Persistent Facets (shown for classic explorer modes) */}
          {!["compartidos", "arbol", "camino", "mecanica", "merge"].includes(explorerMode) && (
          <div className="bg-surface border border-line rounded-xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="flex flex-1 flex-wrap items-center gap-3">
              <div className="relative flex-1 min-w-[220px]">
                <Search
                  className="w-4 h-4 text-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Buscar entre conceptos, secciones o autores..."
                  className="w-full pl-9 pr-3 py-2 text-sm bg-canvas border border-line rounded-lg text-ink placeholder:text-muted focus:border-accent focus:outline-none"
                />
              </div>

              <select
                aria-label="Filtrar por instrumento"
                value={instFilter}
                onChange={(e) => {
                  const val = e.target.value as InstrumentFocus | "all";
                  setInstFilter(val);
                  if (val !== "all") setFocus(val);
                }}
                className="px-3 py-2 text-xs font-semibold bg-canvas border border-line rounded-lg text-ink cursor-pointer"
              >
                <option value="all">Instrumento: Todos</option>
                {INSTRUMENT_FOCUS_OPTIONS.map((opt) => (
                  <option key={opt.id} value={opt.id}>
                    {opt.label}
                  </option>
                ))}
              </select>

              <select
                aria-label="Filtrar por nivel pedagógico"
                value={levelFilter}
                onChange={(e) => setLevelFilter(e.target.value === "all" ? "all" : Number(e.target.value))}
                className="px-3 py-2 text-xs font-semibold bg-canvas border border-line rounded-lg text-ink cursor-pointer"
              >
                <option value="all">Nivel: Todos</option>
                <option value={1}>Nivel 1 (Iniciación)</option>
                <option value={2}>Nivel 2 (Desarrollo)</option>
                <option value={3}>Nivel 3 (Dominio)</option>
              </select>
            </div>

            {/* Quick Chips */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 lg:pb-0">
              {[
                { id: null, label: "Todos" },
                { id: "pendientes", label: "Pendientes" },
                { id: "tecnica", label: "Técnicas" },
              ].map((chip) => (
                <button
                  key={String(chip.id)}
                  type="button"
                  onClick={() => setQuickChip(chip.id)}
                  className={`px-3 py-1.5 rounded-full text-xs font-medium cursor-pointer whitespace-nowrap transition-colors ${
                    quickChip === chip.id
                      ? "bg-accent-soft text-accent border border-accent/40"
                      : "bg-subtle text-muted hover:text-ink"
                  }`}
                >
                  {chip.label}
                </button>
              ))}
            </div>
          </div>
          )}

          {/* MODE 1: TEMÁTICO */}
          {explorerMode === "tematico" && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              <aside className="lg:col-span-4 bg-surface border border-line rounded-xl p-3 space-y-1">
                <p className="px-2 py-1 text-xs font-semibold text-muted">
                  Áreas Curriculares (Temático)
                </p>
                {topicTree.map((topic) => {
                  const count = totalTopicCount(topic);
                  const active = selectedTopic?.id === topic.id;
                  return (
                    <button
                      key={topic.id}
                      type="button"
                      onClick={() => setSelectedTopicId(topic.id)}
                      className={`w-full px-3 py-2.5 rounded-lg text-left transition-colors cursor-pointer flex items-baseline justify-between gap-2 ${
                        active ? "bg-accent-soft text-accent font-semibold" : "text-ink hover:bg-subtle"
                      }`}
                    >
                      <span className="text-xs leading-snug">
                        <span className="font-mono text-[11px] mr-1.5 opacity-75">{topic.number}.</span>
                        {topic.title}
                      </span>
                      <span className="font-mono text-[11px] text-muted tabular-nums shrink-0">{count}</span>
                    </button>
                  );
                })}
              </aside>

              <section className="lg:col-span-8 space-y-5">
                {selectedTopic && (
                  <div className="bg-surface border border-line rounded-xl p-5">
                    <p className="font-mono text-xs text-accent tabular-nums">
                      Tema {selectedTopic.number} · {totalTopicCount(selectedTopic)} fichas
                    </p>
                    <h2 className="font-display text-2xl font-semibold text-ink mt-1">
                      {selectedTopic.title}
                    </h2>
                    <p className="text-sm text-muted mt-1">{selectedTopic.description}</p>
                  </div>
                )}

                {selectedTopic?.subtopics.map((sub) => {
                  const isCollapsed = Boolean(collapsedSubs[sub.id]);
                  return (
                    <div key={sub.id} className="bg-surface border border-line rounded-xl overflow-hidden">
                      <button
                        type="button"
                        onClick={() =>
                          setCollapsedSubs((prev) => ({ ...prev, [sub.id]: !prev[sub.id] }))
                        }
                        className="w-full px-5 py-3.5 bg-canvas border-b border-line flex items-center justify-between gap-2 text-left hover:bg-subtle cursor-pointer"
                      >
                        <span className="inline-flex items-center gap-2">
                          {isCollapsed ? <ChevronRight className="w-4 h-4 text-muted" /> : <ChevronDown className="w-4 h-4 text-muted" />}
                          <span className="font-display text-base font-semibold text-ink">{sub.title}</span>
                        </span>
                        <span className="font-mono text-xs text-muted tabular-nums">{sub.entries.length}</span>
                      </button>

                      {!isCollapsed && (
                        <ul className="divide-y divide-line">
                          {sub.entries.map((entry) => {
                            const isDone = entry.type === "section" && completedIds.has(entry.refId);
                            const sec = entry.type === "section" ? SECTION_BY_ID[entry.refId] : undefined;
                            return (
                              <li key={entry.id} className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                                <div className="min-w-0 space-y-1">
                                  <p className="text-xs text-muted flex items-center gap-2">
                                    <span className="text-accent font-medium">{entry.type}</span>
                                    <span>·</span>
                                    <span>Nivel {entry.level}</span>
                                    {isDone && <span className="text-emerald-700 font-semibold">· Dominado</span>}
                                  </p>
                                  <button
                                    type="button"
                                    onClick={() => handleOpenEntry(entry)}
                                    className="text-left font-display text-base font-semibold text-ink hover:text-accent cursor-pointer"
                                  >
                                    {entry.title}
                                  </button>
                                  <p className="text-xs text-muted line-clamp-2">{sec?.resumen ?? entry.subtitle}</p>
                                </div>
                                <div className="flex items-center gap-2 shrink-0">
                                  <button
                                    type="button"
                                    onClick={() => handleOpenEntry(entry)}
                                    className="px-3 py-1.5 text-xs font-semibold text-ink bg-subtle hover:bg-line rounded-lg cursor-pointer"
                                  >
                                    Abrir
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handlePracticeEntry(entry)}
                                    className="px-3 py-1.5 text-xs font-semibold text-white bg-accent hover:bg-accent-hover rounded-lg cursor-pointer"
                                  >
                                    Practicar
                                  </button>
                                </div>
                              </li>
                            );
                          })}
                        </ul>
                      )}
                    </div>
                  );
                })}
              </section>
            </div>
          )}

          {/* MODE 2: A–Z */}
          {explorerMode === "az" && (
            <div className="bg-surface border border-line rounded-xl p-6">
              <Suspense fallback={<ViewLoadingFallback label="Cargando glosario de conceptos..." compact />}>
                <ConceptsView
                  initialConceptId={activeConceptId}
                  conceptMastery={progress.conceptMastery}
                  onChangeConceptMastery={onChangeConceptMastery}
                  onOpenSection={(id, list) => onOpenSection(id, list, null)}
                  onPracticeConfig={(cfg) => onStartPractice(cfg)}
                  onOpenConnections={onOpenConnections}
                />
              </Suspense>
            </div>
          )}

          {/* MODE 3: AUTORES */}
          {explorerMode === "autores" && (
            <div className="bg-surface border border-line rounded-xl p-6">
              <Suspense fallback={<ViewLoadingFallback label="Cargando catálogo de autores..." compact />}>
                <SourcesView
                  initialTab="autores"
                  completedIds={completedIds}
                  cardStatusMap={progress.cardStatus as Record<string, CardStudyStatus>}
                  onOpenSection={(id) => onOpenSection(id)}
                  onOpenBook={onOpenBook}
                  onOpenAuthor={onOpenAuthor}
                  onOpenConnections={(b, a) => onOpenConnections({ type: "book", id: b, title: b, subtitle: a })}
                />
              </Suspense>
            </div>
          )}

          {/* MODE 4: BIBLIOTECA */}
          {explorerMode === "biblioteca" && (
            <div className="bg-surface border border-line rounded-xl p-6">
              <Suspense fallback={<ViewLoadingFallback label="Cargando biblioteca y fuentes..." compact />}>
                <SourcesView
                  initialTab="estanteria"
                  completedIds={completedIds}
                  cardStatusMap={progress.cardStatus as Record<string, CardStudyStatus>}
                  onOpenSection={(id) => onOpenSection(id)}
                  onOpenBook={onOpenBook}
                  onOpenAuthor={onOpenAuthor}
                  onOpenConnections={(b, a) => onOpenConnections({ type: "book", id: b, title: b, subtitle: a })}
                />
              </Suspense>
            </div>
          )}

          {/* MODE 5: PRÁCTICA */}
          {explorerMode === "practica" && (
            <div className="bg-surface border border-line rounded-xl p-6 space-y-4">
              <h2 className="font-display text-xl font-semibold text-ink flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-accent" />
                <span>Contenidos de Práctica Activa y Estado de Dominio</span>
              </h2>
              <p className="text-sm text-muted">
                Filtro directo de secciones con modo de práctica, rutinas y ejercicios en curso.
              </p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {allEntries.filter((e) => e.type === "section").slice(0, 16).map((entry) => (
                  <div key={entry.id} className="p-4 bg-canvas border border-line rounded-xl flex items-center justify-between gap-3">
                    <div>
                      <p className="text-xs font-semibold text-accent">{entry.title}</p>
                      <p className="text-xs text-muted mt-0.5">{entry.subtitle}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handlePracticeEntry(entry)}
                      className="px-3 py-1.5 text-xs font-semibold text-white bg-accent hover:bg-accent-hover rounded-lg cursor-pointer shrink-0"
                    >
                      Iniciar Práctica
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* V2.0 MODE: CONCEPTOS COMPARTIDOS */}
          {explorerMode === "compartidos" && (
            <Suspense fallback={<ViewLoadingFallback label="Cargando concepto compartido..." compact />}>
              <ConceptView
                conceptId={activeConceptId}
                onSelectConcept={(cid) => setActiveConceptId(cid)}
                onOpenInTree={(cid) => {
                  setActiveConceptId(cid);
                  setExplorerMode("arbol");
                }}
                onOpenSection={(sid) => onOpenSection(sid)}
                onPracticeConcept={(concept, keyPc) => {
                  const richEntry = GLOSSARY_RICH_MAP[concept.id] ?? {
                    id: concept.id,
                    label: concept.title,
                    def: concept.description,
                    category: "Melodía e Improvisación" as const,
                    example: concept.sourceExercises[0]?.notesText || "",
                    sectionIds: concept.sectionIds ?? [],
                  };
                  const preset = inferPracticePresetFromConcept(richEntry);
                  onStartPractice({ ...preset, rootPc: keyPc });
                }}
                onPracticeMechanical={(cid, exId, k) => {
                  setActiveConceptId(cid);
                  setMechanicalCtx({ conceptId: cid, exerciseId: exId, key: k });
                  setExplorerMode("mecanica");
                }}
              />
            </Suspense>
          )}

          {/* V2.0 MODE: ÁRBOL DE CONCEPTOS (DAG + RADIAL) */}
          {explorerMode === "arbol" && (
            <Suspense fallback={<ViewLoadingFallback label="Cargando árbol de conceptos..." compact />}>
              <ConceptTreeView
                initialConceptId={activeConceptId}
                progress={progress}
                onOpenConcept={(cid) => {
                  setActiveConceptId(cid);
                  setExplorerMode("compartidos");
                }}
              />
            </Suspense>
          )}

          {/* V2.0 MODE: CAMINO RAMIFICADO */}
          {explorerMode === "camino" && (
            <Suspense fallback={<ViewLoadingFallback label="Cargando camino ramificado..." compact />}>
              <StudyPathView
                onOpenConcept={(cid) => {
                  setActiveConceptId(cid);
                  setExplorerMode("compartidos");
                }}
                onPracticeMechanical={(cid, exId, k) => {
                  setActiveConceptId(cid);
                  setMechanicalCtx({ conceptId: cid, exerciseId: exId, key: k });
                  setExplorerMode("mecanica");
                }}
              />
            </Suspense>
          )}

          {/* V2.0 MODE: MECÁNICA -> IMPROVISAR -> TOCAR */}
          {explorerMode === "mecanica" && (
            <Suspense fallback={<ViewLoadingFallback label="Cargando Modo Mecánica..." compact />}>
              <MechanicalPracticeView
                initialConceptId={mechanicalCtx?.conceptId ?? activeConceptId}
                initialExerciseId={mechanicalCtx?.exerciseId}
                initialKey={mechanicalCtx?.key ?? "F"}
                onBack={() => setExplorerMode("compartidos")}
                onOpenConcept={(cid) => {
                  setActiveConceptId(cid);
                  setExplorerMode("compartidos");
                }}
              />
            </Suspense>
          )}

          {/* V2.0 MODE: MERGE / DEDUP */}
          {explorerMode === "merge" && (
            <Suspense fallback={<ViewLoadingFallback label="Cargando panel de Merge / Dedup..." compact />}>
              <div className="bg-surface border border-line rounded-2xl p-6">
                <MergeDedupPanel
                  onOpenConcept={(cid) => {
                    setActiveConceptId(cid);
                    setExplorerMode("compartidos");
                  }}
                />
              </div>
            </Suspense>
          )}
        </div>
      )}

      {/* SUB-TAB B: BIBLIOGRAFÍA, LIBROS Y AUTORES */}
      {subTab === "bibliografia" && (
        <div className="space-y-6">
          <PedagogicalHeader
            title="Bibliografía, Tratados y Combinador de Libros"
            goal="Consulta los volúmenes de Jerry Bergonzi, Ian Guest, Mark Levine y cruza dos tratados lado a lado."
            steps={[
              "Elige entre Catálogo de Libros, Autores y Tratados, Combinador o Rutas.",
              "Usa el Combinador para comparar cómo explican un mismo tema dos autores distintos.",
            ]}
          />

          <div className="flex flex-wrap gap-1.5">
            {(
              [
                { id: "libros" as const, label: "Libros y Fuentes" },
                { id: "autores" as const, label: "Autores y Tratados" },
                { id: "combinador" as const, label: "Combinador de Libros" },
                { id: "rutas" as const, label: "Rutas y Respaldo" },
              ]
            ).map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setBibliaMode(m.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer transition-colors ${
                  bibliaMode === m.id
                    ? "bg-accent text-white border-accent"
                    : "bg-surface border-line text-ink hover:border-accent"
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>

          {(bibliaMode === "libros" || bibliaMode === "autores") && (
            <Suspense fallback={<ViewLoadingFallback label="Cargando biblioteca y fuentes..." compact />}>
              <SourcesView
                initialTab={bibliaMode === "autores" ? "autores" : "estanteria"}
                completedIds={completedIds}
                cardStatusMap={progress.cardStatus as Record<string, CardStudyStatus>}
                onOpenSection={(id) => onOpenSection(id)}
                onOpenBook={onOpenBook}
                onOpenAuthor={onOpenAuthor}
                onOpenConnections={(book, author) =>
                  onOpenConnections({
                    type: "book",
                    id: book,
                    title: book,
                    subtitle: author,
                    books: [{ book, author, loc: "Portada y citas ordenadas por PDF" }],
                  })
                }
              />
            </Suspense>
          )}

          {bibliaMode === "combinador" && selectedCombinerBook && (
            <Suspense fallback={<ViewLoadingFallback label="Cargando combinador de libros..." compact />}>
              <BookCombinerPanel
                primaryBook={selectedCombinerBook}
                primarySectionId={selectedCombinerBook.chapters[0]?.secId}
                crossBookNotes={progress.crossBookNotes as Record<string, CrossBookNote>}
                onSaveCrossBookNote={onSaveCrossBookNote}
                onOpenBook={onOpenBook}
                onStartPractice={(cfg, retBookId, retSecId) =>
                  onStartPractice(cfg, retBookId ? { bookId: retBookId, secId: retSecId } : undefined)
                }
                onOpenConcept={(cid) => {
                  setActiveConceptId(cid);
                  setSubTab("conceptos");
                }}
              />
            </Suspense>
          )}

          {bibliaMode === "rutas" && (
            <div className="space-y-6">
              <div className="bg-surface border border-line rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <p className="text-xs text-muted max-w-xl leading-relaxed">
                  Tu progreso, rutinas y apuntes se guardan automáticamente. Descarga una copia de seguridad o restáurala en otro equipo.
                </p>
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {onOpenBackup && (
                    <button
                      type="button"
                      onClick={onOpenBackup}
                      className="px-3.5 py-1.5 text-xs font-semibold text-white bg-accent hover:bg-accent-hover rounded-lg cursor-pointer"
                    >
                      Abrir gestor completo
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      const json = exportUnifiedBackupJSON(progress);
                      triggerDownloadJSON(`cuaderno-musical-backup-v${UNIFIED_BACKUP_SCHEMA_VERSION}-${todayISO()}.json`, json);
                      setBackupMessage({ ok: true, text: "Backup descargado." });
                    }}
                    className="px-3 py-1.5 text-xs font-semibold text-ink bg-canvas border border-line hover:border-ink/30 rounded-lg cursor-pointer"
                  >
                    Exportar backup
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {RUTAS_ESTUDIO.map((ruta, idx) => (
                  <article key={ruta.id} className="bg-surface border border-line rounded-xl p-6 space-y-4">
                    <p className="font-mono text-xs text-accent">0{idx + 1} · {ruta.enfoque}</p>
                    <h3 className="font-display text-lg font-semibold text-ink">{ruta.titulo}</h3>
                    <p className="text-xs text-muted leading-relaxed">{ruta.descripcion}</p>
                    <button
                      type="button"
                      onClick={() => onOpenSection(ruta.pasos[0], ruta.pasos, ruta)}
                      className="w-full py-2 text-xs font-semibold text-accent bg-accent-soft hover:bg-accent hover:text-white rounded-lg cursor-pointer transition-colors"
                    >
                      Iniciar Ruta →
                    </button>
                  </article>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* SUB-TAB C: MAPA VISUAL Y ATLAS ARMÓNICO */}
      {subTab === "atlas" && (
        <div className="space-y-6">
          <div className="flex items-center gap-1 p-1 bg-subtle rounded-xl self-start">
            <button
              type="button"
              onClick={() => setAtlasMode("mapa")}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg cursor-pointer ${
                atlasMode === "mapa" ? "bg-surface text-accent shadow-xs" : "text-muted hover:text-ink"
              }`}
            >
              Árbol de Habilidades
            </button>
            <button
              type="button"
              onClick={() => setAtlasMode("atlas")}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg cursor-pointer ${
                atlasMode === "atlas" ? "bg-surface text-accent shadow-xs" : "text-muted hover:text-ink"
              }`}
            >
              Atlas Armónico Interactivo
            </button>
          </div>

          <Suspense fallback={<ViewLoadingFallback label="Cargando Atlas Armónico y Mapa..." compact />}>
            {atlasMode === "mapa" ? (
              <SkillTreeMapPanel onNavigateTab={onNavigateFromSkillMap} />
            ) : (
              <HarmonyAtlasView
                onOpenSection={(id) => onOpenSection(id)}
                onStartPractice={(cfg) => onStartPractice(cfg)}
              />
            )}
          </Suspense>
        </div>
      )}
    </div>
  );
}
