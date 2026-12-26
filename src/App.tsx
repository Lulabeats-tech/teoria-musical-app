import { Suspense, lazy, useCallback, useEffect, useMemo, useState } from "react";
import { TopBar, type AppTab, type PrimaryPillar } from "./components/TopBar";
import { FocusModeBar } from "./components/FocusModeBar";
import { InstrumentProvider, useInstrument } from "./context/InstrumentContext";
import {
  PRACTICE_NAVIGATE_EVENT,
  PracticeProvider,
  usePractice,
} from "./context/PracticeContext";
import { PedagogicalHeader } from "./components/PedagogicalHeader";
import { ViewLoadingFallback } from "./components/ViewLoadingFallback";
import { ErrorBoundary } from "./components/ErrorBoundary";
import type { ComponerGroup } from "./components/ComponerWorkspace";
import type { ExplorerMode } from "./components/LearnWorkspace";
import type { LabSubTab } from "./components/genres/genreTraditionsData";
import type { PillarNavTarget, PracticeGroupId } from "./components/SidebarIndex";
import type { RequestedStudyTopic } from "./components/StudyPathsHub";
import type { PathId } from "./types/lab";
import type { ConnectionsTarget } from "./components/ConnectionsDrawer";
import type { RutaEstudio } from "./data/navMap";
import type { SkillNodeDef } from "./data/skillTreeData";
import type { KeyName } from "./types/concepts";
import { stopAllAudio } from "./lib/audio";
import { writeStudySession } from "./lib/sessionState";
import type { PracticeConfig } from "./lib/data";
import { derivePracticeFocusFromConfig } from "./lib/topicToCabinMapper";
import {
  getCachedLazyData,
  loadCoreDataModule,
  type CoreDataModule,
} from "./lib/lazyDataLoader";
import {
  getCrossBookNoteKey,
  loadProgress,
  saveProgress,
  todayISO,
  type CardStudyStatus,
  type ConceptMasteryStatus,
  type CustomCell,
  type CustomExercise,
  type CustomProgression,
  type EarStats,
  type RoutineState,
  type StudyProgress,
} from "./lib/storage";

const GuidedRoadmapView = lazy(() =>
  import("./components/GuidedRoadmapView").then((m) => ({ default: m.GuidedRoadmapView }))
);
const RoutineView = lazy(() =>
  import("./components/RoutineView").then((m) => ({ default: m.RoutineView }))
);
const LearnWorkspace = lazy(() =>
  import("./components/LearnWorkspace").then((m) => ({ default: m.LearnWorkspace }))
);
const SectionReader = lazy(() =>
  import("./components/SectionReader").then((m) => ({ default: m.SectionReader }))
);
const BookReaderView = lazy(() =>
  import("./components/BookReaderView").then((m) => ({ default: m.BookReaderView }))
);
const AuthorStudyView = lazy(() =>
  import("./components/AuthorStudyView").then((m) => ({ default: m.AuthorStudyView }))
);
const PracticeStudio = lazy(() =>
  import("./components/PracticeStudio").then((m) => ({ default: m.PracticeStudio }))
);
const ComponerWorkspace = lazy(() =>
  import("./components/ComponerWorkspace").then((m) => ({ default: m.ComponerWorkspace }))
);
const SidebarIndex = lazy(() =>
  import("./components/SidebarIndex").then((m) => ({ default: m.SidebarIndex }))
);
const QuickSearchModal = lazy(() =>
  import("./components/QuickSearchModal").then((m) => ({ default: m.QuickSearchModal }))
);
const ConnectionsDrawer = lazy(() =>
  import("./components/ConnectionsDrawer").then((m) => ({ default: m.ConnectionsDrawer }))
);
const CreateExerciseModal = lazy(() =>
  import("./components/CreateExerciseModal").then((m) => ({ default: m.CreateExerciseModal }))
);
const CatalogQualityPanel = lazy(() =>
  import("./components/CatalogQualityPanel").then((m) => ({ default: m.CatalogQualityPanel }))
);
const BackupManagerModal = lazy(() =>
  import("./components/BackupManagerModal").then((m) => ({ default: m.BackupManagerModal }))
);
const MechanicalPracticeView = lazy(() =>
  import("./components/MechanicalPracticeView").then((m) => ({ default: m.MechanicalPracticeView }))
);
const MasterCurriculumHub = lazy(() =>
  import("./components/MasterCurriculumHub").then((m) => ({ default: m.MasterCurriculumHub }))
);

function AppContent() {
  const { focus, setActiveKeyPc, setInstrumentProfile } = useInstrument();
  const {
    navigationTarget,
    clearNavigationTarget,
    activeReturnToStudyTopic,
    clearReturnToStudyTopic,
  } = usePractice();

  const [activeTab, setActiveTab] = useState<AppTab>("curriculum");
  const [learnExplorerReq, setLearnExplorerReq] = useState<{
    mode?: ExplorerMode;
    nonce: number;
  }>({ nonce: 0 });
  const [mechanicalInit, setMechanicalInit] = useState<{
    conceptId?: string | null;
    exerciseId?: string | null;
    key?: KeyName;
    stage?: "mecanica" | "improvisar" | "tocar";
    nonce: number;
  }>({ nonce: 0 });
  const [practiceFocus, setPracticeFocus] = useState<{
    group: PracticeGroupId;
    tool?: string;
    nonce: number;
  } | null>({ group: "voicings", tool: "universal", nonce: 0 });
  const [componerFocus, setComponerFocus] = useState<{
    group: ComponerGroup;
    tool?: string;
    genreLab?: LabSubTab;
    presetId?: string;
    nonce: number;
  }>({ group: "rearm", tool: "rearm", nonce: 0 });

  const [searchOpen, setSearchOpen] = useState(false);
  const [qaModalOpen, setQaModalOpen] = useState(false);
  const [backupModalOpen, setBackupModalOpen] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState<boolean>(false);
  const [activeStudyTopicId, setActiveStudyTopicId] = useState<string | null>(null);
  const [requestedStudyTopic, setRequestedStudyTopic] = useState<RequestedStudyTopic | null>(null);
  const [openedFromQuickNav, setOpenedFromQuickNav] = useState<boolean>(false);

  // Global right-side Connections Drawer & Create Exercise Modal
  const [connectionsTarget, setConnectionsTarget] = useState<ConnectionsTarget | null>(null);
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [createPrefill, setCreatePrefill] = useState<Partial<CustomExercise> | null>(null);

  // Reader state
  const [readingId, setReadingId] = useState<string | null>(null);
  const [readingTitle, setReadingTitle] = useState<string | undefined>(undefined);
  const [readingBook, setReadingBook] = useState<{ bookId: string; secId?: string } | null>(null);
  const [readingAuthor, setReadingAuthor] = useState<string | null>(null);
  const [returnBookContext, setReturnBookContext] = useState<{ bookId: string; secId?: string } | null>(null);
  const [contextList, setContextList] = useState<string[]>([]);
  const [activeRoute, setActiveRoute] = useState<RutaEstudio | null>(null);
  const [selectedConceptId, setSelectedConceptId] = useState<string | null>(null);
  const [practiceConfig, setPracticeConfig] = useState<PracticeConfig | null>(null);

  // Persisted progress
  const [progress, setProgress] = useState<StudyProgress>(() => loadProgress());

  useEffect(() => {
    saveProgress(progress);
  }, [progress]);

  useEffect(() => {
    writeStudySession({ activeTab });
  }, [activeTab]);

  useEffect(() => {
    if (!readingId) {
      setReadingTitle(undefined);
      return;
    }
    const cached = getCachedLazyData<CoreDataModule>("coreData");
    if (cached) {
      setReadingTitle(cached.SECTION_BY_ID[readingId]?.titulo);
      return;
    }
    let cancelled = false;
    void loadCoreDataModule().then((mod) => {
      if (!cancelled) {
        setReadingTitle(mod.SECTION_BY_ID[readingId]?.titulo);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [readingId]);

  const handleNavigateToPractice = useCallback(() => {
    stopAllAudio();
    setReadingId(null);
    setReadingBook(null);
    setReadingAuthor(null);
    setActiveRoute(null);
    setSidebarOpen(false);
    setActiveTab("practicar");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, []);

  useEffect(() => {
    const onPracticeNavigate = () => handleNavigateToPractice();
    window.addEventListener(PRACTICE_NAVIGATE_EVENT, onPracticeNavigate);
    return () => window.removeEventListener(PRACTICE_NAVIGATE_EVENT, onPracticeNavigate);
  }, [handleNavigateToPractice]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchOpen((v) => !v);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const completedSet = useMemo(() => new Set(progress.completed), [progress.completed]);
  const bookmarkedSet = useMemo(() => new Set(progress.bookmarked), [progress.bookmarked]);

  const toggleComplete = (id: string) => {
    setProgress((prev) => {
      const exists = prev.completed.includes(id);
      return {
        ...prev,
        completed: exists ? prev.completed.filter((x) => x !== id) : [...prev.completed, id],
      };
    });
  };

  const toggleBookmark = (id: string) => {
    setProgress((prev) => {
      const exists = prev.bookmarked.includes(id);
      return {
        ...prev,
        bookmarked: exists ? prev.bookmarked.filter((x) => x !== id) : [...prev.bookmarked, id],
      };
    });
  };

  const updateEarStats = (next: EarStats) => {
    setProgress((prev) => ({ ...prev, earStats: next }));
  };

  const updateRoutine = (updater: (prev: RoutineState) => RoutineState) => {
    setProgress((prev) => ({ ...prev, routineState: updater(prev.routineState) }));
  };

  const updateNote = (id: string, text: string) => {
    setProgress((prev) => ({
      ...prev,
      notes: { ...prev.notes, [id]: text },
    }));
  };

  const saveCrossBookNote = (
    bookIdA: string,
    bookIdB: string,
    note: string,
    secIdA?: string,
    secIdB?: string
  ) => {
    const key = getCrossBookNoteKey(bookIdA, bookIdB);
    const [sortedA, sortedB] = bookIdA <= bookIdB ? [bookIdA, bookIdB] : [bookIdB, bookIdA];
    const [sortedSecA, sortedSecB] = bookIdA <= bookIdB ? [secIdA, secIdB] : [secIdB, secIdA];
    setProgress((prev) => ({
      ...prev,
      crossBookNotes: {
        ...prev.crossBookNotes,
        [key]: {
          id: key,
          bookIdA: sortedA,
          bookIdB: sortedB,
          secIdA: sortedSecA,
          secIdB: sortedSecB,
          note,
          updatedAt: new Date().toISOString(),
        },
      },
    }));
  };

  const toggleKeyMastery = (materialId: string, pc: number) => {
    setProgress((prev) => {
      const current = prev.keyMastery[materialId] ?? [];
      const exists = current.includes(pc);
      return {
        ...prev,
        keyMastery: {
          ...prev.keyMastery,
          [materialId]: exists ? current.filter((x) => x !== pc) : [...current, pc],
        },
      };
    });
  };

  const updateConceptMastery = (conceptId: string, status: ConceptMasteryStatus) => {
    setProgress((prev) => ({
      ...prev,
      conceptMastery: {
        ...prev.conceptMastery,
        [conceptId]: status,
      },
    }));
  };

  const updateCardStatus = (id: string, status: CardStudyStatus) => {
    setProgress((prev) => {
      const nextCompleted =
        status === "dominado"
          ? prev.completed.includes(id)
            ? prev.completed
            : [...prev.completed, id]
          : prev.completed.filter((x) => x !== id);
      return {
        ...prev,
        completed: nextCompleted,
        cardStatus: {
          ...prev.cardStatus,
          [id]: status,
        },
      };
    });
  };

  const logMinutes = (minutes: number) => {
    const key = todayISO();
    setProgress((prev) => ({
      ...prev,
      weeklyMinutes: {
        ...prev.weeklyMinutes,
        [key]: (prev.weeklyMinutes[key] ?? 0) + Math.max(1, Math.round(minutes)),
      },
    }));
  };

  const addCustomCell = (cell: CustomCell) => {
    setProgress((prev) => ({
      ...prev,
      customCells: [...prev.customCells, cell],
    }));
  };

  const deleteCustomCell = (id: string) => {
    setProgress((prev) => ({
      ...prev,
      customCells: prev.customCells.filter((c) => c.id !== id),
    }));
  };

  const addCustomProgression = (prog: CustomProgression) => {
    setProgress((prev) => ({
      ...prev,
      customProgressions: [...prev.customProgressions, prog],
    }));
  };

  const deleteCustomProgression = (id: string) => {
    setProgress((prev) => ({
      ...prev,
      customProgressions: prev.customProgressions.filter((p) => p.id !== id),
    }));
  };

  const togglePinToday = (syllabusId: string) => {
    setProgress((prev) => {
      const exists = prev.todayPinnedIds.includes(syllabusId);
      return {
        ...prev,
        todayPinnedIds: exists
          ? prev.todayPinnedIds.filter((x) => x !== syllabusId)
          : [syllabusId, ...prev.todayPinnedIds].slice(0, 120),
      };
    });
  };

  const saveCustomExercise = (ex: CustomExercise) => {
    setProgress((prev) => {
      const filtered = prev.customExercises.filter((x) => x.id !== ex.id);
      return {
        ...prev,
        customExercises: [ex, ...filtered].slice(0, 120),
      };
    });
  };

  const approveDeducedExercise = (ex: CustomExercise) => {
    setProgress((prev) => {
      const alreadyApproved = prev.approvedDeducedIds.includes(ex.id);
      const alreadySaved = prev.customExercises.some((x) => x.id === ex.id);
      return {
        ...prev,
        approvedDeducedIds: alreadyApproved
          ? prev.approvedDeducedIds
          : [...prev.approvedDeducedIds, ex.id],
        customExercises: alreadySaved
          ? prev.customExercises
          : [ex, ...prev.customExercises].slice(0, 120),
      };
    });
  };

  const importCustomExercises = (exs: CustomExercise[]) => {
    setProgress((prev) => {
      const byId = new Map<string, CustomExercise>();
      for (const e of prev.customExercises) byId.set(e.id, e);
      for (const e of exs) byId.set(e.id, e);
      return {
        ...prev,
        customExercises: Array.from(byId.values()).slice(0, 120),
      };
    });
  };

  const handleImportProgress = (next: StudyProgress) => {
    setProgress(next);
  };

  const navigateTab = (tab: AppTab, _subtitle?: string) => {
    stopAllAudio();
    setReadingId(null);
    setReadingBook(null);
    setReadingAuthor(null);
    setActiveRoute(null);
    if (tab === "practicar" || tab === "componer") {
      setSidebarOpen(false);
    }
    if (tab === "ruta") {
      clearReturnToStudyTopic();
      setOpenedFromQuickNav(false);
    }
    setActiveTab(tab);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleSelectPillar = (pillar: PrimaryPillar) => {
    if (pillar === "mapa") {
      navigateTab("ruta");
    } else if (pillar === "biblioteca") {
      navigateTab("conceptos");
    } else {
      navigateTab("practicar");
    }
  };

  const handleSelectSidebarTarget = (target: PillarNavTarget) => {
    setOpenedFromQuickNav(target.tab !== "ruta");
    if (target.practiceGroup) {
      setPracticeFocus({
        group: target.practiceGroup,
        tool: target.practiceTool,
        nonce: Date.now(),
      });
    }
    if (target.componerGroup) {
      setComponerFocus({
        group: target.componerGroup,
        tool: target.componerTool,
        nonce: Date.now(),
      });
    }
    navigateTab(target.tab, target.label);
  };

  const handleSelectStudyTopic = (pathId: PathId, topicId: string) => {
    setRequestedStudyTopic({ pathId, topicId, nonce: Date.now() });
    setActiveStudyTopicId(topicId);
    navigateTab("ruta", "Los 3 Caminos");
  };

  const openSection = (id: string, list?: string[], route?: RutaEstudio | null) => {
    stopAllAudio();
    setReadingBook(null);
    setReadingAuthor(null);
    setReturnBookContext(null);
    setReadingId(id);
    setSidebarOpen(false);
    setContextList(list ?? []);
    setActiveRoute(route ?? null);
    setProgress((prev) => ({ ...prev, lastSectionId: id }));
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const openBook = (bookId: string, secId?: string) => {
    stopAllAudio();
    setReadingId(null);
    setReadingAuthor(null);
    setActiveRoute(null);
    setReadingBook({ bookId, secId });
    setSidebarOpen(false);
    setActiveTab("libros");
    if (secId) {
      setProgress((prev) => ({ ...prev, lastSectionId: secId }));
    }
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const openAuthor = (authorIdOrName: string) => {
    stopAllAudio();
    setReadingId(null);
    setReadingBook(null);
    setActiveRoute(null);
    setReadingAuthor(authorIdOrName);
    setSidebarOpen(false);
    setActiveTab("autores");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const openConcept = (conceptId: string) => {
    stopAllAudio();
    setSelectedConceptId(conceptId);
    setLearnExplorerReq({ mode: "compartidos", nonce: Date.now() });
    setReadingId(null);
    setReadingBook(null);
    setReadingAuthor(null);
    setActiveRoute(null);
    setActiveTab("conceptos");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const openLearnExplorer = (mode: ExplorerMode) => {
    stopAllAudio();
    setLearnExplorerReq({ mode, nonce: Date.now() });
    setReadingId(null);
    setReadingBook(null);
    setReadingAuthor(null);
    setActiveRoute(null);
    setActiveTab("conceptos");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const openMechanicalPractice = (
    conceptId?: string,
    stage: "mecanica" | "improvisar" | "tocar" = "mecanica",
    exerciseId?: string | null,
    key: KeyName = "C"
  ) => {
    stopAllAudio();
    if (conceptId) setSelectedConceptId(conceptId);
    setMechanicalInit({
      conceptId: conceptId ?? selectedConceptId,
      exerciseId: exerciseId ?? null,
      key,
      stage,
      nonce: Date.now(),
    });
    setReadingId(null);
    setReadingBook(null);
    setReadingAuthor(null);
    setActiveRoute(null);
    setSidebarOpen(false);
    setActiveTab("mecanica");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const openPracticeWithConfig = (
    config?: PracticeConfig,
    bookCtx?: { bookId: string; secId?: string },
    sectionId?: string
  ) => {
    stopAllAudio();
    setReturnBookContext(bookCtx ?? null);
    if (typeof config?.rootPc === "number") {
      setActiveKeyPc(config.rootPc);
    }
    const derivedFocus = derivePracticeFocusFromConfig(
      config,
      sectionId ?? config?.sourceSectionId ?? bookCtx?.secId
    );
    setPracticeFocus({
      group: derivedFocus.group,
      tool: derivedFocus.tool,
      nonce: Date.now(),
    });
    setPracticeConfig(
      config
        ? {
            ...config,
            group: config.group ?? derivedFocus.group,
            viewMode: config.viewMode ?? (config.tab === "diapason" ? "diapason" : "ambos"),
          }
        : {
            rootPc: 0,
            tab: "piano",
            group: derivedFocus.group,
            explorerMode: "escala",
            presetId: "ionian",
            viewMode: "ambos",
          }
    );
    setReadingId(null);
    setReadingBook(null);
    setReadingAuthor(null);
    setActiveRoute(null);
    setSidebarOpen(false);
    setActiveTab("practicar");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const openPracticeFromSectionId = (
    secId?: string | null,
    bookCtx?: { bookId: string; secId?: string }
  ) => {
    if (!secId) {
      openPracticeWithConfig(undefined, bookCtx);
      return;
    }
    const cached = getCachedLazyData<CoreDataModule>("coreData");
    if (cached) {
      const sec = cached.SECTION_BY_ID[secId];
      openPracticeWithConfig(
        sec ? { ...cached.inferPracticePreset(sec), focusInstrument: focus, preserveInstrument: true } : undefined,
        bookCtx,
        secId
      );
      return;
    }
    void loadCoreDataModule().then((mod) => {
      const sec = mod.SECTION_BY_ID[secId];
      openPracticeWithConfig(
        sec ? { ...mod.inferPracticePreset(sec), focusInstrument: focus, preserveInstrument: true } : undefined,
        bookCtx,
        secId
      );
    });
  };

  useEffect(() => {
    if (!navigationTarget) return;
    if (typeof navigationTarget.rootKey === "number") {
      setActiveKeyPc(navigationTarget.rootKey);
    }
    if (navigationTarget.instrument) {
      setInstrumentProfile(navigationTarget.instrument);
    }
    if (navigationTarget.pillar === "aprender") {
      if (navigationTarget.sectionId) {
        openSection(navigationTarget.sectionId, undefined, null);
      } else {
        navigateTab("conceptos", "Aprender · Bibliografía y Conceptos");
      }
      clearNavigationTarget();
      return;
    }
    if (navigationTarget.pillar === "componer") {
      const grp = (navigationTarget.subTab as ComponerGroup | undefined) ?? "rearm";
      setComponerFocus({
        group: grp,
        tool: navigationTarget.toolId,
        genreLab: navigationTarget.genreLab,
        presetId: navigationTarget.presetId,
        nonce: navigationTarget.nonce ?? Date.now(),
      });
      navigateTab("componer", "Componer & Arreglar");
      clearNavigationTarget();
      return;
    }
    if (navigationTarget.pillar === "practicar") {
      const pGroup = (navigationTarget.subTab as PracticeGroupId | undefined) ?? "voicings";
      setPracticeFocus({
        group: pGroup,
        tool: navigationTarget.toolId,
        nonce: navigationTarget.nonce ?? Date.now(),
      });
      if (
        pGroup === "voicings" &&
        (navigationTarget.presetId || navigationTarget.explorerMode)
      ) {
        setPracticeConfig({
          rootPc: navigationTarget.rootKey ?? 0,
          tab: navigationTarget.toolId === "diapason" ? "diapason" : "piano",
          explorerMode: navigationTarget.explorerMode ?? "escala",
          presetId: navigationTarget.presetId ?? "ionian",
          viewMode: navigationTarget.toolId === "diapason" ? "diapason" : "ambos",
          ...(typeof navigationTarget.bpm === "number" ? { bpm: navigationTarget.bpm } : {}),
        });
      }
      navigateTab("practicar", "Practicar · Misión Activa");
      return;
    }
    if (navigationTarget.pillar === "ruta") {
      navigateTab("ruta");
      clearNavigationTarget();
    }
  }, [navigationTarget, clearNavigationTarget, setActiveKeyPc, setInstrumentProfile]);

  const handleNavigateFromSkillMap = (skillTab: SkillNodeDef["targetTab"]) => {
    const map: Record<SkillNodeDef["targetTab"], { group: PracticeGroupId; tool?: string }> = {
      piano: { group: "voicings", tool: "piano88" },
      diapason: { group: "voicings", tool: "diapason" },
      progresiones: { group: "impro", tool: "progresiones" },
      celulas: { group: "impro", tool: "celulas" },
      ritmo: { group: "ritmo", tool: "radar" },
      oido: { group: "oido", tool: "funcional" },
      transcribir: { group: "oido", tool: "transcribir" },
      en_vivo: { group: "oido", tool: "en_vivo" },
    };
    const next = map[skillTab] ?? { group: "voicings", tool: "universal" };
    setPracticeFocus({ ...next, nonce: Date.now() });
    navigateTab("practicar", "Practicar · Desde Mapa de Habilidades");
  };

  const handlePracticeSkillNode = (node: SkillNodeDef, keyPc: number) => {
    stopAllAudio();
    setActiveKeyPc(keyPc);
    const group: PracticeGroupId = node.targetSubTab ?? "voicings";
    const tool = node.targetToolId ?? "universal";
    setPracticeFocus({ group, tool, nonce: Date.now() });
    setPracticeConfig({
      rootPc: keyPc,
      tab: node.targetTab === "diapason" ? "diapason" : "piano",
      explorerMode: "escala",
      presetId: "ionian",
      viewMode: node.targetTab === "diapason" ? "diapason" : "ambos",
      sourceTitle: node.title,
      practiceGuide: node.summary,
    });
    setReturnBookContext(null);
    setReadingId(null);
    setReadingBook(null);
    setReadingAuthor(null);
    setSidebarOpen(false);
    setActiveTab("practicar");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const openCreateExercise = (prefill?: Partial<CustomExercise>) => {
    setCreatePrefill(prefill ?? null);
    setCreateModalOpen(true);
  };

  const isLearnTab =
    activeTab === "conceptos" ||
    activeTab === "libros" ||
    activeTab === "autores" ||
    activeTab === "combinador" ||
    activeTab === "rutas" ||
    activeTab === "mapa" ||
    activeTab === "atlas";

  const activePillar: PrimaryPillar =
    readingBook || readingAuthor || readingId || isLearnTab
      ? "biblioteca"
      : activeTab === "practicar" || activeTab === "componer"
      ? "cabina"
      : "mapa";

  const learnSubTab =
    activeTab === "conceptos"
      ? "conceptos"
      : activeTab === "mapa" || activeTab === "atlas"
      ? "atlas"
      : "bibliografia";

  const learnBibliaMode =
    activeTab === "autores"
      ? "autores"
      : activeTab === "combinador"
      ? "combinador"
      : activeTab === "rutas"
      ? "rutas"
      : "libros";

  const learnAtlasMode = activeTab === "atlas" ? "atlas" : "mapa";

  const activeReadingDone = readingId ? completedSet.has(readingId) : false;

  const handleBackFromFocusBar = () => {
    if (activeReturnToStudyTopic) {
      setRequestedStudyTopic({
        pathId: activeReturnToStudyTopic.pathId,
        topicId: activeReturnToStudyTopic.topicId,
        nonce: Date.now(),
      });
      setActiveStudyTopicId(activeReturnToStudyTopic.topicId);
      clearReturnToStudyTopic();
    }
    setOpenedFromQuickNav(false);
    navigateTab("ruta");
  };

  const quickNavBackLabel = activeReturnToStudyTopic
    ? `Volver a «${activeReturnToStudyTopic.title}»`
    : "Volver a mi hoja de estudio";

  const cachedCoreData = getCachedLazyData<CoreDataModule>("coreData");
  const footerCounts = {
    sections: cachedCoreData?.ALL_SECTIONS.length ?? 362,
    concepts: cachedCoreData?.GLOSSARY_LIST.length ?? 176,
    sources: cachedCoreData?.BIBLIOGRAPHY.length ?? 411,
  };

  return (
    <div className="min-h-screen flex flex-col bg-canvas text-ink">
      <TopBar
        activeTab={activeTab}
        activePillar={activePillar}
        sidebarOpen={sidebarOpen}
        onToggleSidebar={() => setSidebarOpen((v) => !v)}
        onSelectPillar={handleSelectPillar}
        onNavigateHome={() => navigateTab("curriculum")}
        onOpenMechanical={() => openMechanicalPractice(undefined, "mecanica")}
        onOpenSearch={() => setSearchOpen(true)}
        onOpenQA={() => setQaModalOpen(true)}
        onOpenBackup={() => setBackupModalOpen(true)}
      />

      <div className="flex-1 flex min-w-0">
        {sidebarOpen && (
          <Suspense fallback={null}>
            <SidebarIndex
              open={sidebarOpen}
              onClose={() => setSidebarOpen(false)}
              activeTab={activeTab}
              activeStudyTopicId={activeStudyTopicId}
              activePracticeGroup={practiceFocus?.group}
              activeComponerGroup={componerFocus.group}
              onSelectTarget={handleSelectSidebarTarget}
              onSelectStudyTopic={handleSelectStudyTopic}
              completedIds={completedSet}
              notesMap={progress.notes}
              onOpenSection={openSection}
            />
          </Suspense>
        )}

        <main className="flex-1 min-w-0 pb-24">
          {readingBook ? (
            <>
              <FocusModeBar
                activeStep={1}
                contextTitle="Lectura de obra"
                backLabel={quickNavBackLabel}
                onBackToMap={handleBackFromFocusBar}
                onGoStep2Practice={() => openPracticeFromSectionId(readingBook.secId, readingBook)}
                onGoStep3Record={
                  readingBook.secId ? () => toggleComplete(readingBook.secId!) : undefined
                }
                step3Label="Marcar leída"
                step3Done={Boolean(readingBook.secId && completedSet.has(readingBook.secId))}
              />
              <ErrorBoundary panelTitle="Lector de Libros">
              <Suspense fallback={<ViewLoadingFallback label="Cargando Lector de Libros..." />}>
                <BookReaderView
                  bookId={readingBook.bookId}
                  initialSectionId={readingBook.secId}
                  completedIds={completedSet}
                  pinnedTodayIds={new Set(progress.todayPinnedIds)}
                  cardStatusMap={progress.cardStatus}
                  notesMap={progress.notes}
                  crossBookNotes={progress.crossBookNotes}
                  onChangeNote={updateNote}
                  onSaveCrossBookNote={saveCrossBookNote}
                  onChangeCardStatus={updateCardStatus}
                  onToggleComplete={toggleComplete}
                  onTogglePinToday={togglePinToday}
                  onSelectBook={(nextBookId, nextSecId) => openBook(nextBookId, nextSecId)}
                  onSwitchToCardView={(secId, bookChapterIds) => openSection(secId, bookChapterIds, null)}
                  onStartPractice={(cfg, retBookId, retSecId) =>
                    openPracticeWithConfig(
                      cfg,
                      retBookId ? { bookId: retBookId, secId: retSecId } : undefined,
                      retSecId
                    )
                  }
                  onOpenConcept={openConcept}
                  onOpenAuthor={openAuthor}
                  onBack={() => {
                    stopAllAudio();
                    setReadingBook(null);
                  }}
                />
              </Suspense>
              </ErrorBoundary>
            </>
          ) : readingAuthor ? (
            <>
              <FocusModeBar
                activeStep={1}
                contextTitle="Dossier de autor"
                backLabel={quickNavBackLabel}
                onBackToMap={handleBackFromFocusBar}
                onGoStep2Practice={() => navigateTab("practicar")}
              />
              <ErrorBoundary panelTitle="Dossier de Autor">
              <Suspense fallback={<ViewLoadingFallback label="Cargando Dossier de Autor..." />}>
                <AuthorStudyView
                  authorIdOrName={readingAuthor}
                  completedIds={completedSet}
                  cardStatusMap={progress.cardStatus}
                  keyMasteryMap={progress.keyMastery}
                  crossBookNotes={progress.crossBookNotes}
                  onSaveCrossBookNote={saveCrossBookNote}
                  onOpenBook={openBook}
                  onOpenSection={(secId, list) => openSection(secId, list, null)}
                  onStartPractice={(cfg, retBookId, retSecId) =>
                    openPracticeWithConfig(
                      cfg,
                      retBookId ? { bookId: retBookId, secId: retSecId } : undefined,
                      retSecId
                    )
                  }
                  onOpenConcept={openConcept}
                  onBack={() => {
                    stopAllAudio();
                    setReadingAuthor(null);
                  }}
                />
              </Suspense>
              </ErrorBoundary>
            </>
          ) : readingId ? (
            <>
              <FocusModeBar
                activeStep={1}
                contextTitle={readingTitle}
                backLabel={quickNavBackLabel}
                onBackToMap={handleBackFromFocusBar}
                onGoStep2Practice={() => openPracticeFromSectionId(readingId)}
                onGoStep3Record={() => toggleComplete(readingId)}
                step3Label="Marcar lección"
                step3Done={activeReadingDone}
              />
              <ErrorBoundary panelTitle="Lector de Sección">
              <Suspense fallback={<ViewLoadingFallback label="Cargando texto de estudio..." />}>
                <SectionReader
                  sectionId={readingId}
                  contextList={contextList}
                  activeRoute={activeRoute}
                  completedIds={completedSet}
                  bookmarkedIds={bookmarkedSet}
                  masteredKeys={progress.keyMastery[readingId] ?? []}
                  cardStatus={
                    progress.cardStatus[readingId] ??
                    (completedSet.has(readingId) ? "dominado" : "en_practica")
                  }
                  noteValue={progress.notes[readingId] ?? ""}
                  onChangeNote={updateNote}
                  onToggleKeyMastery={toggleKeyMastery}
                  onChangeCardStatus={updateCardStatus}
                  onBack={() => {
                    stopAllAudio();
                    setReadingId(null);
                  }}
                  onToggleComplete={toggleComplete}
                  onToggleBookmark={toggleBookmark}
                  onOpenSection={openSection}
                  onOpenConcept={openConcept}
                  onStartPractice={(cfg) => openPracticeWithConfig(cfg, undefined, readingId)}
                  onOpenBook={openBook}
                  onOpenAuthor={openAuthor}
                  onOpenConnections={(target) => setConnectionsTarget(target)}
                />
              </Suspense>
              </ErrorBoundary>
            </>
          ) : activeTab === "curriculum" ? (
            <ErrorBoundary panelTitle="Ruta Maestra Curricular (10 Áreas × 48 Subcategorías)">
              <Suspense fallback={<ViewLoadingFallback label="Cargando Ruta Maestra Curricular (177 pasos)..." />}>
                <MasterCurriculumHub
                  progress={progress}
                  onChangeConceptMastery={updateConceptMastery}
                  onOpenMechanical={(conceptId, stage, exerciseId, key) =>
                    openMechanicalPractice(conceptId, stage, exerciseId, key)
                  }
                  onOpenConcept={(cid) => openConcept(cid)}
                  onOpenBook={(bookId, secId) => openBook(bookId, secId)}
                  onOpenSection={(secId) => openSection(secId, undefined, null)}
                  onOpenConceptTree={() => openLearnExplorer("arbol")}
                  onOpenStudyPath={() => openLearnExplorer("camino")}
                  onOpenClassicPaths={() => navigateTab("ruta")}
                  onOpenPracticeCabin={() => navigateTab("practicar")}
                  onOpenLibrary={() => navigateTab("libros")}
                />
              </Suspense>
            </ErrorBoundary>
          ) : activeTab === "ruta" ? (
            <ErrorBoundary panelTitle="Mi Mapa y Plan Diario">
            <Suspense fallback={<ViewLoadingFallback label="Cargando Mi Mapa y Plan Diario..." />}>
              <GuidedRoadmapView
                progress={progress}
                onLogMinutes={logMinutes}
                onReadTheory={(secId) => openSection(secId, undefined, null)}
                onPracticeSkillNode={handlePracticeSkillNode}
                onNavigateFromSkillMap={handleNavigateFromSkillMap}
                onOpenRoutines={() => navigateTab("rutinas")}
                onOpenLibrary={() => navigateTab("libros")}
                requestedStudyTopic={requestedStudyTopic}
                onActiveStudyTopicChange={setActiveStudyTopicId}
              />
            </Suspense>
            </ErrorBoundary>
          ) : activeTab === "rutinas" ? (
            <>
              {openedFromQuickNav && (
                <FocusModeBar
                  activeStep={3}
                  contextTitle="Rutinas y Radar de 12 Tonalidades"
                  backLabel={quickNavBackLabel}
                  onBackToMap={handleBackFromFocusBar}
                  onGoStep1Theory={() => navigateTab("conceptos")}
                  onGoStep2Practice={() => navigateTab("practicar")}
                />
              )}
              <div className="max-w-[1240px] mx-auto px-5 md:px-8 py-8 space-y-6">
                <PedagogicalHeader
                  title="Rutinas Clásicas y Radar de 12 Tonalidades"
                  goal="Controla qué materiales técnicos y armónicos ya dominas en cada una de las 12 tonalidades y alterna rutinas de 20 o 60 minutos."
                  steps={[
                    "Elige una pista de rutina (Escalas, Voicings, Improvisación o Ritmo).",
                    "Marca cada tonalidad que ya dominas en el radar de 12 centros.",
                    "Lanza la práctica directa en Cabina o Modo Atril.",
                  ]}
                />
                <ErrorBoundary panelTitle="Rutinas y Radar de 12 Tonalidades">
                <Suspense fallback={<ViewLoadingFallback label="Cargando Rutinas y Radar de 12 Tonalidades..." compact />}>
                  <RoutineView
                    progress={progress}
                    onUpdateRoutine={updateRoutine}
                    onImportProgress={handleImportProgress}
                    onOpenPractice={(cfg) => openPracticeWithConfig(cfg)}
                    onOpenConcept={openConcept}
                    onOpenSection={(id) => openSection(id, undefined, null)}
                    onToggleKeyMastery={toggleKeyMastery}
                    onLogMinutes={logMinutes}
                  />
                </Suspense>
                </ErrorBoundary>
              </div>
            </>
          ) : isLearnTab ? (
            <>
              {openedFromQuickNav && (
                <FocusModeBar
                  activeStep={1}
                  contextTitle="Biblioteca y Conceptos"
                  backLabel={quickNavBackLabel}
                  onBackToMap={handleBackFromFocusBar}
                  onGoStep2Practice={() => navigateTab("practicar")}
                  onGoStep3Record={() => navigateTab("rutinas")}
                  step3Label="Registrar tono/nivel"
                />
              )}
              <ErrorBoundary panelTitle="Biblioteca, Autores y Atlas">
              <Suspense fallback={<ViewLoadingFallback label="Cargando Biblioteca, Autores y Atlas..." />}>
                <LearnWorkspace
                  initialSubTab={learnSubTab}
                  initialBibliaMode={learnBibliaMode}
                  initialAtlasMode={learnAtlasMode}
                  initialExplorerMode={learnExplorerReq.mode}
                  initialExplorerNonce={learnExplorerReq.nonce}
                  initialConceptId={selectedConceptId}
                  progress={progress}
                  completedIds={completedSet}
                  onImportProgress={handleImportProgress}
                  onChangeConceptMastery={updateConceptMastery}
                  onSaveCrossBookNote={saveCrossBookNote}
                  onToggleComplete={toggleComplete}
                  onOpenSection={openSection}
                  onOpenBook={openBook}
                  onOpenAuthor={openAuthor}
                  onStartPractice={openPracticeWithConfig}
                  onOpenConnections={(target) => setConnectionsTarget(target)}
                  onNavigateFromSkillMap={handleNavigateFromSkillMap}
                  onOpenBackup={() => setBackupModalOpen(true)}
                />
              </Suspense>
              </ErrorBoundary>
            </>
          ) : activeTab === "practicar" ? (
            <>
              <FocusModeBar
                activeStep={2}
                contextTitle={activeReturnToStudyTopic ? activeReturnToStudyTopic.title : "Cabina Libre"}
                backLabel={
                  activeReturnToStudyTopic
                    ? `Volver a «${activeReturnToStudyTopic.title}»`
                    : "Volver al Mapa"
                }
                onBackToMap={handleBackFromFocusBar}
                onGoStep1Theory={() => {
                  if (progress.lastSectionId) {
                    openSection(progress.lastSectionId, undefined, null);
                  } else {
                    navigateTab("conceptos");
                  }
                }}
                onGoStep3Record={() => navigateTab("rutinas")}
                step3Label="Registrar tono/nivel"
              />
              <ErrorBoundary panelTitle="Cabina de Práctica">
              <Suspense fallback={<ViewLoadingFallback label="Cargando Cabina de Práctica e Instrumentos..." />}>
                <PracticeStudio
                  earStats={progress.earStats}
                  onUpdateEarStats={updateEarStats}
                  initialConfig={practiceConfig}
                  onConsumeConfig={() => setPracticeConfig(null)}
                  onReturnToSection={(secId) => {
                    if (returnBookContext) {
                      openBook(returnBookContext.bookId, returnBookContext.secId ?? secId);
                      setReturnBookContext(null);
                    } else {
                      openSection(secId, undefined, null);
                    }
                  }}
                  customCells={progress.customCells}
                  onAddCustomCell={addCustomCell}
                  onDeleteCustomCell={deleteCustomCell}
                  customProgressions={progress.customProgressions}
                  onAddCustomProgression={addCustomProgression}
                  onDeleteCustomProgression={deleteCustomProgression}
                  onLogMinutes={logMinutes}
                  externalFocus={practiceFocus}
                />
              </Suspense>
              </ErrorBoundary>
            </>
          ) : activeTab === "mecanica" ? (
            <div className="max-w-[1280px] mx-auto px-4 sm:px-6 md:px-8 py-6">
              <ErrorBoundary panelTitle="Modo Mecánica, Improvisar y Tocar">
                <Suspense fallback={<ViewLoadingFallback label="Cargando Modo Mecánica..." />}>
                  <MechanicalPracticeView
                    key={`mech-${mechanicalInit.nonce}`}
                    initialConceptId={mechanicalInit.conceptId ?? selectedConceptId}
                    initialExerciseId={mechanicalInit.exerciseId}
                    initialKey={mechanicalInit.key ?? "C"}
                    initialStage={mechanicalInit.stage}
                    onBack={() => navigateTab("curriculum")}
                    onOpenConcept={(cid) => openConcept(cid)}
                    onLogMinutes={logMinutes}
                  />
                </Suspense>
              </ErrorBoundary>
            </div>
          ) : (
            <>
              <FocusModeBar
                activeStep={2}
                contextTitle={activeReturnToStudyTopic ? activeReturnToStudyTopic.title : "Composición y Arreglo"}
                backLabel={
                  activeReturnToStudyTopic
                    ? `Volver a «${activeReturnToStudyTopic.title}»`
                    : "Volver al Mapa"
                }
                onBackToMap={handleBackFromFocusBar}
                onGoStep1Theory={() => navigateTab("conceptos")}
                onGoStep3Record={() => navigateTab("rutinas")}
                step3Label="Registrar tono/nivel"
              />
              <ErrorBoundary panelTitle="Taller de Composición y Géneros">
              <Suspense fallback={<ViewLoadingFallback label="Cargando Taller de Composición y Géneros..." />}>
                <ComponerWorkspace
                  initialGroup={componerFocus.group}
                  initialTool={componerFocus.tool}
                  initialGenreLab={componerFocus.genreLab}
                  initialPresetId={componerFocus.presetId}
                  initialNonce={componerFocus.nonce}
                  onStartPractice={(cfg) => openPracticeWithConfig(cfg)}
                  onOpenConnections={(target) => setConnectionsTarget(target)}
                />
              </Suspense>
              </ErrorBoundary>
            </>
          )}
        </main>
      </div>

      <footer className="border-t border-line bg-surface print:hidden">
        <div className="max-w-[1440px] mx-auto px-4 md:px-6 lg:px-8 py-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs text-muted">
          <p className="tabular-nums">
            Cuaderno Musical · {footerCounts.sections} textos · {footerCounts.concepts} conceptos ·{" "}
            {footerCounts.sources} fuentes
          </p>
          <div className="flex flex-wrap items-center gap-5">
            <button type="button" onClick={() => navigateTab("curriculum")} className="hover:text-ink cursor-pointer">
              Ruta Maestra (1–177)
            </button>
            <button type="button" onClick={() => navigateTab("ruta")} className="hover:text-ink cursor-pointer">
              8 Caminos y Hoy
            </button>
            <button type="button" onClick={() => navigateTab("conceptos")} className="hover:text-ink cursor-pointer">
              Biblioteca y Autores
            </button>
            <button type="button" onClick={() => navigateTab("practicar")} className="hover:text-ink cursor-pointer">
              Cabina Libre
            </button>
          </div>
        </div>
      </footer>

      {searchOpen && (
        <Suspense fallback={null}>
          <QuickSearchModal
            open={searchOpen}
            onClose={() => {
              stopAllAudio();
              setSearchOpen(false);
            }}
            onOpenSection={(id) => {
              setOpenedFromQuickNav(true);
              openSection(id, undefined, null);
            }}
            onOpenConcept={(conceptId) => {
              setOpenedFromQuickNav(true);
              openConcept(conceptId);
            }}
            onOpenAuthor={(author) => {
              setOpenedFromQuickNav(true);
              openAuthor(author);
            }}
            onOpenBook={(bookId, secId) => {
              setOpenedFromQuickNav(true);
              openBook(bookId, secId);
            }}
          />
        </Suspense>
      )}

      {connectionsTarget && (
        <Suspense fallback={null}>
          <ConnectionsDrawer
            target={connectionsTarget}
            onClose={() => {
              stopAllAudio();
              setConnectionsTarget(null);
            }}
            onOpenSection={(id) => openSection(id, undefined, null)}
            onOpenConcept={openConcept}
            onOpenCreateExercise={openCreateExercise}
            onApproveDeduced={approveDeducedExercise}
            approvedDeducedIds={progress.approvedDeducedIds}
            onOpenPractice={openPracticeWithConfig}
          />
        </Suspense>
      )}

      {createModalOpen && (
        <Suspense fallback={null}>
          <CreateExerciseModal
            open={createModalOpen}
            prefill={createPrefill}
            existingExercises={progress.customExercises}
            onClose={() => {
              stopAllAudio();
              setCreateModalOpen(false);
            }}
            onSave={saveCustomExercise}
            onImportExercises={importCustomExercises}
          />
        </Suspense>
      )}

      {backupModalOpen && (
        <Suspense fallback={null}>
          <BackupManagerModal
            open={backupModalOpen}
            onClose={() => setBackupModalOpen(false)}
            progress={progress}
            onRestoreProgress={handleImportProgress}
          />
        </Suspense>
      )}

      {qaModalOpen && (
        <div className="fixed inset-0 z-[65] flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="w-full max-w-4xl max-h-[90vh] overflow-y-auto bg-surface rounded-xl shadow-2xl border border-line">
            <Suspense fallback={<ViewLoadingFallback label="Auditando Catálogo Canónico..." compact />}>
              <CatalogQualityPanel
                onClose={() => {
                  stopAllAudio();
                  setQaModalOpen(false);
                }}
              />
            </Suspense>
          </div>
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <InstrumentProvider>
      <PracticeProvider>
        <AppContent />
      </PracticeProvider>
    </InstrumentProvider>
  );
}
