import { useEffect, useMemo, useRef, useState } from "react";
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
import { ConceptsView } from "./ConceptsView";
import { SourcesView } from "./SourcesView";
import { BookCombinerPanel } from "./BookCombinerPanel";
import { SkillTreeMapPanel } from "./SkillTreeMapPanel";
import { HarmonyAtlasView } from "./HarmonyAtlasView";

export type LearnSubTab = "conceptos" | "bibliografia" | "atlas";
export type BibliaSubMode = "libros" | "autores" | "combinador" | "rutas";
export type AtlasSubMode = "mapa" | "atlas";

interface LearnWorkspaceProps {
  initialSubTab?: LearnSubTab;
  initialBibliaMode?: BibliaSubMode;
  initialAtlasMode?: AtlasSubMode;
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
    description:
      "Lectura, intervalos, serie armónica, técnica de instrumento, oído básico y estudio de referencia.",
  },
  {
    id: "escalas",
    number: "02",
    title: "Escalas y Modos",
    description:
      "Escalas mayores, menores, modos diatónicos, simétricas, alteradas, tetracordes y sistemas escalares.",
  },
  {
    id: "armonia",
    number: "03",
    title: "Armonía Funcional y Rearmonización",
    description:
      "Funciones tonales, cadencias, sustituciones tritonales, intercambio modal, Coltrane y ejes armónicos.",
  },
  {
    id: "voicings",
    number: "04",
    title: "Voicings y Conducción de Voces",
    description:
      "Tríadas, tétradas, Drop 2/3, block chords, cuartales, notas guía y enlace de voces.",
  },
  {
    id: "improvisacion",
    number: "05",
    title: "Improvisación y Fraseo",
    description:
      "Jerry Bergonzi (Vol. 1–7), Barry Harris, Slonimsky, lenguaje bebop, cromatismo y desarrollo motívico.",
  },
  {
    id: "ritmo",
    number: "06",
    title: "Ritmo y Métrica",
    description:
      "Subdivisión, clave, síncopa, polirritmia, desplazamiento métrico y compases compuestos.",
  },
  {
    id: "contrapunto",
    number: "07",
    title: "Contrapunto y Orquestación",
    description:
      "Especies de Fux, SATB, contrapunto invertible, familias orquestales, tesituras, big band y forma.",
  },
  {
    id: "generos",
    number: "08",
    title: "Géneros Musicales",
    description:
      "Jazz, tango, folclore argentino, flamenco, música brasileña (bossa/choro/samba), salsa y manouche.",
  },
];

function norm(s: string): string {
  return s
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "");
}

function classifyTopicForEntry(entry: SyllabusEntry): { topicId: string; subTitle: string } {
  const txt = norm(`${entry.title} ${entry.subtitle} ${entry.areaId} ${entry.subAreaId}`);

  if (entry.subAreaId === "gen_rioplata") {
    return { topicId: "generos", subTitle: "Tango, Folclore Argentino y Candombe" };
  }
  if (entry.subAreaId === "gen_mundo") {
    return { topicId: "generos", subTitle: "Brasil, Flamenco, Salsa y Manouche" };
  }
  if (entry.subAreaId === "gen_ritmo") {
    return { topicId: "ritmo", subTitle: "Clave, Síncopa y Polirritmia" };
  }
  if (entry.subAreaId === "cmp_contrapunto") {
    return { topicId: "contrapunto", subTitle: "Contrapunto y Forma Musical" };
  }
  if (entry.subAreaId === "cmp_orquestacion") {
    return { topicId: "contrapunto", subTitle: "Orquestación, Metales y Maderas" };
  }
  if (entry.subAreaId === "cmp_arreglos") {
    return { topicId: "contrapunto", subTitle: "Arreglos, Cuerdas y Big Band" };
  }
  if (entry.subAreaId === "mel_bergonzi") {
    return { topicId: "improvisacion", subTitle: "Jerry Bergonzi (Vol. 1–7)" };
  }
  if (entry.subAreaId === "mel_fraseo") {
    return { topicId: "improvisacion", subTitle: "Bebop, Cromatismo y Fraseo" };
  }
  if (entry.subAreaId === "mel_harris_slon") {
    if (/escala|modo|simetri|hexaton|messiaen|tetracord|24-edo/.test(txt)) {
      return { topicId: "escalas", subTitle: "Escalas Simétricas, Exóticas y Tetracordes" };
    }
    return { topicId: "improvisacion", subTitle: "Barry Harris, Slonimsky y Líneas" };
  }
  if (entry.subAreaId === "tec_escalas") {
    return { topicId: "escalas", subTitle: "Escalas Diatónicas, Menores y Modos" };
  }
  if (entry.subAreaId === "arm_voicings") {
    return { topicId: "voicings", subTitle: "Drops, Block Chords e Inversiones" };
  }
  if (entry.subAreaId === "arm_tensiones") {
    return { topicId: "voicings", subTitle: "Tensiones, Cuartales y Notas Guía" };
  }
  if (entry.subAreaId === "arm_funciones") {
    return { topicId: "armonia", subTitle: "Funciones Tonales y Cadencias" };
  }
  if (entry.subAreaId === "rea_sustituciones") {
    return { topicId: "armonia", subTitle: "Sustituciones, Tritono e Intercambio Modal" };
  }
  if (entry.subAreaId === "rea_negativa") {
    return { topicId: "armonia", subTitle: "Armonía Negativa, Pedales y Ejes" };
  }
  if (entry.subAreaId === "tec_arpegios") {
    return { topicId: "fundamentos", subTitle: "Intervalos y Arpegios Base" };
  }
  if (entry.subAreaId === "tec_rutina") {
    return { topicId: "fundamentos", subTitle: "Mecánica y Rutinas Técnicas" };
  }
  if (entry.subAreaId === "oid_entrenamiento") {
    return { topicId: "fundamentos", subTitle: "Oído Relativo y Lectura" };
  }
  if (entry.subAreaId === "oid_acustica") {
    return { topicId: "fundamentos", subTitle: "Acústica y Serie Armónica" };
  }
  if (entry.areaId === "instrumento") {
    return { topicId: "fundamentos", subTitle: "Técnica Específica por Instrumento" };
  }

  // Fallback smart routing for complementary archive items
  if (/escala|modo|dorico|lidio|frigio|mixolid|locrio|menor/.test(txt)) {
    return { topicId: "escalas", subTitle: "Sistemas Modales y Complementos" };
  }
  if (/voicing|drop|cuartal|acorde|tríada|triada/.test(txt)) {
    return { topicId: "voicings", subTitle: "Estructuras y Disposiciones" };
  }
  if (/rearm|cadenc|dominante|sustituc|coltrane|tonal/.test(txt)) {
    return { topicId: "armonia", subTitle: "Armonía y Sustituciones" };
  }
  if (/ritm|compas|sincopa|clave|swing/.test(txt)) {
    return { topicId: "ritmo", subTitle: "Métrica y Rítmica Aplicada" };
  }
  if (/contrapunt|orquest|fuga|canon|metal|cuerda/.test(txt)) {
    return { topicId: "contrapunto", subTitle: "Escritura y Texturas" };
  }
  if (/tango|flamenco|samba|bossa|choro|folklore|jazz/.test(txt)) {
    return { topicId: "generos", subTitle: "Lenguajes y Repertorio" };
  }
  return { topicId: "fundamentos", subTitle: "Referencias y Apéndices Teóricos" };
}

export function LearnWorkspace({
  initialSubTab = "conceptos",
  initialBibliaMode = "libros",
  initialAtlasMode = "mapa",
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

  // Conceptos Sub-tab A state
  const [conceptMode, setConceptMode] = useState<"indice" | "glosario">(
    initialConceptId ? "glosario" : "indice"
  );
  const [activeConceptId, setActiveConceptId] = useState<string | null>(initialConceptId ?? null);
  const [query, setQuery] = useState("");
  const [instFilter, setInstFilter] = useState<InstrumentFocus | "all">("all");
  const [selectedTopicId, setSelectedTopicId] = useState<string>("fundamentos");
  const [collapsedSubs, setCollapsedSubs] = useState<Record<string, boolean>>({});

  // Book Combiner primary selector
  const [combinerBookId, setCombinerBookId] = useState<string>(() => BOOK_CATALOG[0]?.id ?? "");

  // Backup JSON import/export in Bibliografía -> 6 Rutas
  const [backupMessage, setBackupMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setSubTab(initialSubTab);
  }, [initialSubTab]);

  useEffect(() => {
    setBibliaMode(initialBibliaMode);
  }, [initialBibliaMode]);

  useEffect(() => {
    setAtlasMode(initialAtlasMode);
  }, [initialAtlasMode]);

  useEffect(() => {
    if (initialConceptId) {
      setActiveConceptId(initialConceptId);
      setSubTab("conceptos");
      setConceptMode("glosario");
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
      if (q) {
        const hay = norm(`${entry.title} ${entry.subtitle} ${entry.refId}`);
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [allEntries, instFilter, query]);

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
      setConceptMode("glosario");
      return;
    }
    // Routine entry -> launch practice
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

  const handleConnectionsEntry = (entry: SyllabusEntry) => {
    if (entry.type === "section") {
      const sec = SECTION_BY_ID[entry.refId];
      onOpenConnections({
        type: "section",
        id: entry.refId,
        title: entry.title,
        subtitle: sec ? `${sec.autor} · Nivel ${sec.nivel}` : entry.subtitle,
        explanation: sec?.resumen ?? entry.subtitle,
        books: sec?.citations?.books.map((b) => ({
          book: b,
          author: sec.autor,
          loc: findBookByTitleOrAuthor(b)?.author ?? "",
        })),
      });
      return;
    }
    const c = GLOSSARY_RICH_MAP[entry.refId];
    onOpenConnections({
      type: "concept",
      id: entry.refId,
      title: entry.title,
      subtitle: c?.category ?? entry.subtitle,
      explanation: c?.def ?? entry.subtitle,
    });
  };

  const handleExport = () => {
    const json = exportUnifiedBackupJSON(progress);
    triggerDownloadJSON(`cuaderno-musical-backup-v${UNIFIED_BACKUP_SCHEMA_VERSION}-${todayISO()}.json`, json);
    setBackupMessage({ ok: true, text: `Backup completo (esquema v${UNIFIED_BACKUP_SCHEMA_VERSION}) descargado.` });
  };

  const handleImportFile = (file: File | undefined) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const validation = parseAndValidateUnifiedBackup(String(reader.result ?? ""));
      if (!validation.ok || !validation.payload) {
        setBackupMessage({ ok: false, text: validation.error ?? "El archivo no es un backup válido de Cuaderno Musical." });
        return;
      }
      const restored = restoreUnifiedBackup(validation.payload, {
        preserveExistingUnspecifiedModules: true,
        createSafetySnapshot: true,
        currentProgress: progress,
      });
      onImportProgress(restored);
      setBackupMessage({
        ok: true,
        text: `Progreso y módulos restaurados (esquema v${validation.schemaVersion}). Instantánea previa guardada.`,
      });
    };
    reader.readAsText(file);
  };

  return (
    <div className="max-w-[1240px] mx-auto px-5 md:px-8 py-8 space-y-6">
      {/* Header + 3 Sub-tabs */}
      <header className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-line pb-5">
        <div>
          <p className="text-xs font-medium text-accent uppercase tracking-wider">
            Aprender · Bibliografía, Libros y Conceptos
          </p>
          <h1 className="font-display text-3xl font-semibold text-ink tracking-tight mt-1">
            Índice Jerárquico, Fuentes y Atlas Armónico
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-1 p-1 bg-subtle rounded-xl self-start">
          {(
            [
              { id: "conceptos" as const, label: "Conceptos por Tema y Subtema" },
              { id: "bibliografia" as const, label: "Bibliografía, Libros y Autores" },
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

      {/* SUB-TAB A: CONCEPTOS POR TEMA Y SUBTEMA */}
      {subTab === "conceptos" && (
        <div className="space-y-6">
          <PedagogicalHeader
            title="Conceptos y Fichas por Tema y Subtema"
            goal="Recorre todo el temario teórico y práctico ordenado en 8 grandes áreas y subtemas, con buscador instantáneo, filtro instrumental y acceso directo a práctica."
            steps={[
              "Elige un Tema Principal en la columna izquierda o busca por palabra clave arriba.",
              "Despliega el Subtema deseado para abrir cada ficha con su explicación completa.",
              "Pulsa Practicar para enviar ese tema directo a tu cabina con escala/acorde precargado.",
            ]}
          />

          {/* Search + Instrument filter + Index vs A-Z Glossary toggle */}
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
                  placeholder="Buscar concepto, tema, autor o técnica..."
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
            </div>

            <div className="flex items-center gap-1 p-1 bg-subtle rounded-lg self-start lg:self-auto">
              <button
                type="button"
                onClick={() => setConceptMode("indice")}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md cursor-pointer transition-colors whitespace-nowrap ${
                  conceptMode === "indice"
                    ? "bg-surface text-accent shadow-xs"
                    : "text-muted hover:text-ink"
                }`}
              >
                Tema → Subtema ({filteredEntries.length})
              </button>
              <button
                type="button"
                onClick={() => setConceptMode("glosario")}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md cursor-pointer transition-colors whitespace-nowrap ${
                  conceptMode === "glosario"
                    ? "bg-surface text-accent shadow-xs"
                    : "text-muted hover:text-ink"
                }`}
              >
                Glosario A–Z con Audio
              </button>
            </div>
          </div>

          {conceptMode === "glosario" ? (
            <ConceptsView
              initialConceptId={activeConceptId}
              conceptMastery={progress.conceptMastery}
              onChangeConceptMastery={onChangeConceptMastery}
              onOpenSection={(id, list) => onOpenSection(id, list, null)}
              onPracticeConfig={(cfg) => onStartPractice(cfg)}
              onOpenConnections={onOpenConnections}
            />
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Left 2-level Topic Selector */}
              <aside className="lg:col-span-4 bg-surface border border-line rounded-xl p-3 space-y-1">
                <p className="px-2 py-1 text-xs font-semibold text-muted">
                  8 Temas Principales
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
                        active
                          ? "bg-accent-soft text-accent font-semibold"
                          : "text-ink hover:bg-subtle"
                      }`}
                    >
                      <span className="text-xs leading-snug">
                        <span className="font-mono text-[11px] mr-1.5 opacity-75">
                          {topic.number}.
                        </span>
                        {topic.title}
                      </span>
                      <span className="font-mono text-[11px] text-muted tabular-nums shrink-0">
                        {count}
                      </span>
                    </button>
                  );
                })}
              </aside>

              {/* Right Subtopic -> Fichas List */}
              <section className="lg:col-span-8 space-y-5">
                {selectedTopic && (
                  <>
                    <div className="bg-surface border border-line rounded-xl p-5">
                      <p className="font-mono text-xs text-accent tabular-nums">
                        Tema {selectedTopic.number} · {totalTopicCount(selectedTopic)} fichas ·{" "}
                        {selectedTopic.subtopics.length} subtemas
                      </p>
                      <h2 className="font-display text-2xl font-semibold text-ink mt-1">
                        {selectedTopic.title}
                      </h2>
                      <p className="text-sm text-muted mt-1">{selectedTopic.description}</p>
                    </div>

                    {selectedTopic.subtopics.length === 0 ? (
                      <div className="bg-surface border border-line rounded-xl p-8 text-center space-y-2">
                        <p className="text-sm font-medium text-ink">
                          No hay fichas en este tema para el filtro actual.
                        </p>
                        <button
                          type="button"
                          onClick={() => {
                            setQuery("");
                            setInstFilter("all");
                          }}
                          className="text-xs font-semibold text-accent hover:underline cursor-pointer"
                        >
                          Limpiar búsqueda y filtro de instrumento
                        </button>
                      </div>
                    ) : (
                      selectedTopic.subtopics.map((sub) => {
                        const isCollapsed = Boolean(collapsedSubs[sub.id]);
                        return (
                          <div
                            key={sub.id}
                            className="bg-surface border border-line rounded-xl overflow-hidden"
                          >
                            <button
                              type="button"
                              onClick={() =>
                                setCollapsedSubs((prev) => ({
                                  ...prev,
                                  [sub.id]: !prev[sub.id],
                                }))
                              }
                              className="w-full px-5 py-3.5 bg-canvas border-b border-line flex items-center justify-between gap-2 text-left hover:bg-subtle cursor-pointer transition-colors"
                            >
                              <span className="inline-flex items-center gap-2 min-w-0">
                                {isCollapsed ? (
                                  <ChevronRight className="w-4 h-4 text-muted shrink-0" />
                                ) : (
                                  <ChevronDown className="w-4 h-4 text-muted shrink-0" />
                                )}
                                <span className="font-display text-base font-semibold text-ink truncate">
                                  {sub.title}
                                </span>
                              </span>
                              <span className="font-mono text-xs text-muted tabular-nums shrink-0">
                                {sub.entries.length}
                              </span>
                            </button>

                            {!isCollapsed && (
                              <ul className="divide-y divide-line">
                                {sub.entries.map((entry) => {
                                  const isDone =
                                    entry.type === "section" && completedIds.has(entry.refId);
                                  const sec =
                                    entry.type === "section"
                                      ? SECTION_BY_ID[entry.refId]
                                      : undefined;
                                  const diff = DIFFICULTY_META[entry.level];
                                  return (
                                    <li
                                      key={entry.id}
                                      className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-canvas/60 transition-colors"
                                    >
                                      <div className="min-w-0 space-y-1">
                                        <p className="text-xs text-muted flex flex-wrap items-center gap-x-2">
                                          <span className="font-medium text-accent">
                                            {entry.type === "section"
                                              ? "Lectura"
                                              : entry.type === "concept"
                                              ? "Concepto"
                                              : "Rutina"}
                                          </span>
                                          <span aria-hidden="true">·</span>
                                          <span className="tabular-nums">{diff.label}</span>
                                          {sec?.autor && (
                                            <>
                                              <span aria-hidden="true">·</span>
                                              <span>{sec.autor}</span>
                                            </>
                                          )}
                                          {isDone && (
                                            <>
                                              <span aria-hidden="true">·</span>
                                              <span className="text-emerald-700 font-semibold">
                                                Dominado
                                              </span>
                                            </>
                                          )}
                                        </p>

                                        <button
                                          type="button"
                                          onClick={() => handleOpenEntry(entry)}
                                          className="text-left font-display text-base font-semibold text-ink hover:text-accent cursor-pointer transition-colors block"
                                        >
                                          {entry.title}
                                        </button>

                                        <p className="text-xs text-muted line-clamp-2 leading-relaxed">
                                          {sec?.resumen ?? entry.subtitle}
                                        </p>
                                      </div>

                                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                                        {entry.type === "section" && (
                                          <button
                                            type="button"
                                            onClick={() => onToggleComplete(entry.refId)}
                                            aria-label={
                                              isDone
                                                ? "Desmarcar como dominado"
                                                : "Marcar como dominado"
                                            }
                                            className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-lg border cursor-pointer transition-colors ${
                                              isDone
                                                ? "bg-emerald-50 border-emerald-200 text-emerald-800"
                                                : "bg-surface border-line text-muted hover:text-ink"
                                            }`}
                                          >
                                            <Check className="w-3.5 h-3.5" aria-hidden="true" />
                                            <span>{isDone ? "Hecho" : "Marcar"}</span>
                                          </button>
                                        )}

                                        <button
                                          type="button"
                                          onClick={() => handleConnectionsEntry(entry)}
                                          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-ink bg-surface border border-line hover:border-accent/50 rounded-lg cursor-pointer transition-colors"
                                        >
                                          <GitBranch className="w-3.5 h-3.5 text-accent" aria-hidden="true" />
                                          <span>Enlaces</span>
                                        </button>

                                        <button
                                          type="button"
                                          onClick={() => handleOpenEntry(entry)}
                                          className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-ink bg-subtle hover:bg-line rounded-lg cursor-pointer transition-colors"
                                        >
                                          <BookOpen className="w-3.5 h-3.5 text-accent" aria-hidden="true" />
                                          <span>Abrir</span>
                                        </button>

                                        <button
                                          type="button"
                                          onClick={() => handlePracticeEntry(entry)}
                                          className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-white bg-accent hover:bg-accent-hover rounded-lg cursor-pointer transition-colors"
                                        >
                                          <Play className="w-3.5 h-3.5" aria-hidden="true" />
                                          <span>Practicar</span>
                                        </button>
                                      </div>
                                    </li>
                                  );
                                })}
                              </ul>
                            )}
                          </div>
                        );
                      })
                    )}
                  </>
                )}
              </section>
            </div>
          )}
        </div>
      )}

      {/* SUB-TAB B: BIBLIOGRAFÍA, LIBROS Y AUTORES */}
      {subTab === "bibliografia" && (
        <div className="space-y-6">
          <PedagogicalHeader
            title="Bibliografía, Tratados y Combinador de Libros"
            goal="Consulta los 7 volúmenes de Jerry Bergonzi, todos los libros y autores de sources.json, cruza dos tratados lado a lado o recorre las 6 rutas curriculares."
            steps={[
              "Elige entre Catálogo de Libros, Autores y Tratados, Combinador o 6 Rutas.",
              "Abre cualquier libro para leer sus capítulos completos en Modo Libro con citas PDF.",
              "Usa el Combinador para comparar cómo explican un mismo tema dos autores distintos.",
            ]}
          />

          <div className="flex flex-wrap gap-1.5">
            {(
              [
                { id: "libros" as const, label: "Libros y Fuentes (sources.json)" },
                { id: "autores" as const, label: "Autores y Tratados" },
                { id: "combinador" as const, label: "Combinador de Libros" },
                { id: "rutas" as const, label: "6 Rutas Curriculares y Respaldo" },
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
          )}

          {bibliaMode === "combinador" && selectedCombinerBook && (
            <div className="space-y-4">
              <div className="bg-surface border border-line rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold text-ink">
                    Libro principal para comparar
                  </p>
                  <p className="text-xs text-muted mt-0.5">
                    Selecciona cualquier tratado del catálogo para cruzar sus capítulos con obras complementarias.
                  </p>
                </div>
                <select
                  aria-label="Libro principal"
                  value={selectedCombinerBook.id}
                  onChange={(e) => setCombinerBookId(e.target.value)}
                  className="px-3 py-2 text-xs font-semibold bg-canvas border border-line rounded-lg text-ink max-w-md cursor-pointer"
                >
                  {BOOK_CATALOG.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.title} — {b.author} ({b.chapters.length} cap.)
                    </option>
                  ))}
                </select>
              </div>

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
                  setConceptMode("glosario");
                }}
              />
            </div>
          )}

          {bibliaMode === "rutas" && (
            <div className="space-y-6">
              {/* JSON Backup Export / Import */}
              <div className="bg-surface border border-line rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <p className="text-xs text-muted max-w-xl leading-relaxed">
                  Tu progreso, rutinas y apuntes se guardan automáticamente en este navegador. Descarga una copia de seguridad o restáurala en otro equipo.
                </p>
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {onOpenBackup && (
                    <button
                      type="button"
                      onClick={onOpenBackup}
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-accent hover:bg-accent-hover rounded-lg cursor-pointer"
                    >
                      <span>Abrir gestor completo</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={handleExport}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-ink bg-canvas border border-line hover:border-ink/30 rounded-lg cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5 text-accent" aria-hidden="true" />
                    <span>Exportar backup (.json)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => (onOpenBackup ? onOpenBackup() : fileInputRef.current?.click())}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-ink bg-canvas border border-line hover:border-ink/30 rounded-lg cursor-pointer"
                  >
                    <Upload className="w-3.5 h-3.5 text-accent" aria-hidden="true" />
                    <span>Importar backup</span>
                  </button>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".json,application/json"
                    className="hidden"
                    onChange={(e) => {
                      handleImportFile(e.target.files?.[0]);
                      e.target.value = "";
                    }}
                  />
                </div>
              </div>

              {backupMessage && (
                <p
                  role="status"
                  className={`text-xs font-medium px-4 py-2.5 rounded-lg border ${
                    backupMessage.ok
                      ? "bg-emerald-50 border-emerald-200 text-emerald-800"
                      : "bg-rose-50 border-rose-200 text-rose-800"
                  }`}
                >
                  {backupMessage.text}
                </p>
              )}

              {/* 6 Study Routes Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {RUTAS_ESTUDIO.map((ruta, idx) => {
                  const instrumentSteps = ruta.pasos.filter((id) => {
                    const sec = SECTION_BY_ID[id];
                    return sec ? classifySectionInstruments(sec).includes(focus) : false;
                  });
                  const doneSteps = instrumentSteps.filter((id) => completedIds.has(id)).length;
                  const pct =
                    instrumentSteps.length > 0
                      ? Math.round((doneSteps / instrumentSteps.length) * 100)
                      : 0;
                  const nextStepId =
                    instrumentSteps.find((id) => !completedIds.has(id)) ??
                    instrumentSteps[0] ??
                    ruta.pasos[0];
                  const isBergonziRoute = ruta.id === "ruta_bergonzi_completa";

                  return (
                    <article
                      key={ruta.id}
                      className="bg-surface border border-line rounded-xl p-6 flex flex-col justify-between gap-4"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2 text-xs text-muted mb-2">
                          <span className="font-mono tabular-nums">
                            0{idx + 1} · {ruta.enfoque}
                          </span>
                          <span className="font-mono font-semibold text-accent tabular-nums">
                            {pct}%
                          </span>
                        </div>
                        <h3 className="font-display text-lg font-semibold text-ink">
                          {ruta.titulo}
                        </h3>
                        <p className="mt-1.5 text-xs text-muted leading-relaxed">
                          {ruta.descripcion}
                        </p>

                        <div className="mt-3">
                          <div className="h-1.5 w-full bg-subtle rounded-full overflow-hidden">
                            <div
                              className="h-full bg-accent transition-transform duration-300 origin-left"
                              style={{ transform: `scaleX(${pct / 100})` }}
                            />
                          </div>
                          <p className="mt-1.5 text-[11px] text-muted tabular-nums">
                            {doneSteps} de {instrumentSteps.length} pasos completados
                          </p>
                        </div>

                        {isBergonziRoute && (
                          <div className="mt-3 pt-3 border-t border-line grid grid-cols-4 gap-1.5">
                            {bergonziVols.map(([vol, ids]) => (
                              <button
                                key={vol}
                                type="button"
                                onClick={() => onOpenSection(ids[0], ruta.pasos, ruta)}
                                className="px-2 py-1 text-[11px] font-mono font-semibold bg-canvas border border-line hover:border-accent rounded text-ink cursor-pointer"
                              >
                                Vol. {vol}
                              </button>
                            ))}
                          </div>
                        )}
                      </div>

                      <div className="pt-3 border-t border-line flex items-center justify-between gap-2">
                        <span className="text-[11px] text-muted">
                          Niveles {ruta.niveles.map((n) => NIVEL_LABELS[n]).join(", ")}
                        </span>
                        {nextStepId && (
                          <button
                            type="button"
                            onClick={() => onOpenSection(nextStepId, ruta.pasos, ruta)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-white bg-accent hover:bg-accent-hover rounded-lg cursor-pointer"
                          >
                            <span>Continuar ruta</span>
                            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {/* SUB-TAB C: MAPA VISUAL Y ATLAS ARMÓNICO */}
      {subTab === "atlas" && (
        <div className="space-y-6">
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => setAtlasMode("mapa")}
              className={`px-3.5 py-2 rounded-lg text-xs font-semibold border cursor-pointer transition-colors ${
                atlasMode === "mapa"
                  ? "bg-accent text-white border-accent"
                  : "bg-surface border-line text-ink hover:border-accent"
              }`}
            >
              Mapa Progresivo de Habilidades
            </button>
            <button
              type="button"
              onClick={() => setAtlasMode("atlas")}
              className={`px-3.5 py-2 rounded-lg text-xs font-semibold border cursor-pointer transition-colors ${
                atlasMode === "atlas"
                  ? "bg-accent text-white border-accent"
                  : "bg-surface border-line text-ink hover:border-accent"
              }`}
            >
              Atlas Armónico Completo (80 Escalas, Ciclos, 24-EDO)
            </button>
          </div>

          {atlasMode === "mapa" ? (
            <div className="space-y-6">
              <PedagogicalHeader
                title="Mapa Visual de Habilidades"
                goal="Visualiza cómo se conectan las destrezas desde tríadas y oído base hasta enlaces complejos y transcripción."
                steps={[
                  "Haz clic en cualquier nodo para revisar sus requisitos previos.",
                  "Pulsa el botón del nodo para abrir directamente la herramienta práctica correspondiente.",
                  "Usa Mi Ruta diaria para ir desbloqueando cada bloque sin saltarte fundamentos.",
                ]}
              />
              <SkillTreeMapPanel onNavigateTab={onNavigateFromSkillMap} />
            </div>
          ) : (
            <HarmonyAtlasView
              onStartPractice={(cfg) => onStartPractice(cfg)}
              onOpenSection={(id) => onOpenSection(id)}
            />
          )}
        </div>
      )}
    </div>
  );
}
