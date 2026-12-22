import { useCallback, useEffect, useMemo, useState } from "react";
import { TopBar, type AppTab, type PrimaryPillar } from "./components/TopBar";
import { FocusModeBar } from "./components/FocusModeBar";
import { InstrumentProvider, useInstrument } from "./context/InstrumentContext";
import {
  PRACTICE_NAVIGATE_EVENT,
  PracticeProvider,
  usePractice,
} from "./context/PracticeContext";
import { GuidedRoadmapView } from "./components/GuidedRoadmapView";
import { RoutineView } from "./components/RoutineView";
import { LearnWorkspace } from "./components/LearnWorkspace";
import { SectionReader } from "./components/SectionReader";
import { BookReaderView } from "./components/BookReaderView";
import { AuthorStudyView } from "./components/AuthorStudyView";
import { PracticeStudio } from "./components/PracticeStudio";
import {
  ComponerWorkspace,
  type ComponerGroup,
} from "./components/ComponerWorkspace";
import { PedagogicalHeader } from "./components/PedagogicalHeader";
import { QuickSearchModal } from "./components/QuickSearchModal";
import {
  SidebarIndex,
  type PillarNavTarget,
  type PracticeGroupId,
} from "./components/SidebarIndex";
import {
  ConnectionsDrawer,
  type ConnectionsTarget,
} from "./components/ConnectionsDrawer";
import { CreateExerciseModal } from "./components/CreateExerciseModal";
import { CatalogQualityPanel } from "./components/CatalogQualityPanel";
import { BackupManagerModal } from "./components/BackupManagerModal";
import type { RutaEstudio } from "./data/navMap";
import type { SkillNodeDef } from "./data/skillTreeData";
import { stopAllAudio } from "./lib/audio";
import {
  ALL_SECTIONS,
  BIBLIOGRAPHY,
  GLOSSARY_LIST,
  SECTION_BY_ID,
  inferPracticePreset,
  type PracticeConfig,
} from "./lib/data";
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

function AppContent() {
  const { focus, setActiveKeyPc, setInstrumentProfile } = useInstrument();
  const { navigationTarget, clearNavigationTarget } = usePractice();

  const [activeTab, setActiveTab] = useState<AppTab>("ruta");
  const [practiceFocus, setPracticeFocus] = useState<{
    group: PracticeGroupId;
    tool?: string;
    nonce: number;
  } | null>({ group: "voicings", tool: "universal", nonce: 0 });
  const [componerFocus, setComponerFocus] = useState<{
    group: ComponerGroup;
    tool?: string;
    nonce: number;
  }>({ group: "rearm", tool: "rearm", nonce: 0 });

  const [searchOpen, setSearchOpen] = useState(false);
  const [qaModalOpen, setQaModalOpen] = useState(false);
  const [backupModalOpen, setBackupModalOpen] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState<boolean>(false);

  // Global right-side Connections Drawer & Create Exercise Modal
  const [connectionsTarget, setConnectionsTarget] = useState<ConnectionsTarget | null>(null);
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [createPrefill, setCreatePrefill] = useState<Partial<CustomExercise> | null>(null);

  // Reader state
  const [readingId, setReadingId] = useState<string | null>(null);
  const [readingBook, setReadingBook] = useState<{ bookId: string; secId?: string } | null>(null);
  const [readingAuthor, setReadingAuthor] = useState<string | null>(null);
  const [returnBookContext, setReturnBookContext] = useState<{ bookId: string; secId?: string } | null>(null);
  const [contextList, setContextList] = useState<string[]>(() => ALL_SECTIONS.map((s) => s.id));
  const [activeRoute, setActiveRoute] = useState<RutaEstudio | null>(null);
  const [selectedConceptId, setSelectedConceptId] = useState<string | null>(null);
  const [practiceConfig, setPracticeConfig] = useState<PracticeConfig | null>(null);

  // Persisted progress
  const [progress, setProgress] = useState<StudyProgress>(() => loadProgress());

  useEffect(() => {
    saveProgress(progress);
  }, [progress]);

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

  const openSection = (id: string, list?: string[], route?: RutaEstudio | null) => {
    stopAllAudio();
    setReadingBook(null);
    setReadingAuthor(null);
    setReturnBookContext(null);
    setReadingId(id);
    setSidebarOpen(false);
    if (list) setContextList(list);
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
    setReadingId(null);
    setReadingBook(null);
    setReadingAuthor(null);
    setActiveRoute(null);
    setActiveTab("conceptos");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const openPracticeWithConfig = (
    config?: PracticeConfig,
    bookCtx?: { bookId: string; secId?: string }
  ) => {
    stopAllAudio();
    setReturnBookContext(bookCtx ?? null);
    if (typeof config?.rootPc === "number") {
      setActiveKeyPc(config.rootPc);
    }
    setPracticeConfig(
      config
        ? {
            ...config,
            viewMode: config.viewMode ?? (config.tab === "diapason" ? "diapason" : "ambos"),
          }
        : { rootPc: 0, tab: "piano", explorerMode: "escala", presetId: "ionian", viewMode: "ambos" }
    );
    setReadingId(null);
    setReadingBook(null);
    setReadingAuthor(null);
    setActiveRoute(null);
    setSidebarOpen(false);
    setActiveTab("practicar");
    window.scrollTo({ top: 0, behavior: "smooth" });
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
        openSection(navigationTarget.sectionId, ALL_SECTIONS.map((s) => s.id), null);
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
        navigationTarget.presetId ||
        navigationTarget.explorerMode ||
        typeof navigationTarget.rootKey === "number"
      ) {
        setPracticeConfig({
          rootPc: navigationTarget.rootKey ?? 0,
          tab: navigationTarget.toolId === "diapason" ? "diapason" : "piano",
          explorerMode: navigationTarget.explorerMode ?? "escala",
          presetId: navigationTarget.presetId ?? "ionian",
          viewMode: navigationTarget.toolId === "diapason" ? "diapason" : "ambos",
        });
      }
      navigateTab("practicar", "Practicar · Misión Activa");
      // Note: PracticeStudio consumes navigationTarget before clearing or App passes target through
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

  const activeReadingSection = readingId ? SECTION_BY_ID[readingId] : null;
  const activeReadingDone = readingId ? completedSet.has(readingId) : false;

  return (
    <div className="min-h-screen flex flex-col bg-canvas text-ink">
      <TopBar
        activeTab={activeTab}
        activePillar={activePillar}
        sidebarOpen={sidebarOpen}
        onToggleSidebar={() => setSidebarOpen((v) => !v)}
        onSelectPillar={handleSelectPillar}
        onNavigateHome={() => navigateTab("ruta")}
        onOpenSearch={() => setSearchOpen(true)}
        onOpenQA={() => setQaModalOpen(true)}
        onOpenBackup={() => setBackupModalOpen(true)}
      />

      <div className="flex-1 flex min-w-0">
        <SidebarIndex
          open={sidebarOpen}
          onClose={() => setSidebarOpen(false)}
          activeTab={activeTab}
          activePracticeGroup={practiceFocus?.group}
          activeComponerGroup={componerFocus.group}
          onSelectTarget={handleSelectSidebarTarget}
          completedIds={completedSet}
          notesMap={progress.notes}
          onOpenSection={openSection}
        />

        <main className="flex-1 min-w-0">
          {readingBook ? (
            <>
              <FocusModeBar
                activeStep={1}
                contextTitle="Lectura de obra"
                onBackToMap={() => navigateTab("ruta")}
                onGoStep1Theory={() => {}}
                onGoStep2Practice={() => {
                  const sec = readingBook.secId ? SECTION_BY_ID[readingBook.secId] : null;
                  openPracticeWithConfig(
                    sec ? { ...inferPracticePreset(sec), focusInstrument: focus } : undefined,
                    readingBook
                  );
                }}
                onGoStep3Record={
                  readingBook.secId ? () => toggleComplete(readingBook.secId!) : undefined
                }
                step3Label="Marcar leída"
                step3Done={Boolean(readingBook.secId && completedSet.has(readingBook.secId))}
              />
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
                  openPracticeWithConfig(cfg, retBookId ? { bookId: retBookId, secId: retSecId } : undefined)
                }
                onOpenConcept={openConcept}
                onOpenAuthor={openAuthor}
                onBack={() => setReadingBook(null)}
              />
            </>
          ) : readingAuthor ? (
            <>
              <FocusModeBar
                activeStep={1}
                contextTitle="Dossier de autor"
                onBackToMap={() => navigateTab("ruta")}
                onGoStep1Theory={() => {}}
                onGoStep2Practice={() => navigateTab("practicar")}
              />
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
                  openPracticeWithConfig(cfg, retBookId ? { bookId: retBookId, secId: retSecId } : undefined)
                }
                onOpenConcept={openConcept}
                onBack={() => setReadingAuthor(null)}
              />
            </>
          ) : readingId ? (
            <>
              <FocusModeBar
                activeStep={1}
                contextTitle={activeReadingSection?.titulo}
                onBackToMap={() => navigateTab("ruta")}
                onGoStep1Theory={() => {}}
                onGoStep2Practice={() => {
                  if (activeReadingSection) {
                    openPracticeWithConfig({
                      ...inferPracticePreset(activeReadingSection),
                      focusInstrument: focus,
                    });
                  } else {
                    navigateTab("practicar");
                  }
                }}
                onGoStep3Record={() => toggleComplete(readingId)}
                step3Label="Marcar lección"
                step3Done={activeReadingDone}
              />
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
                onBack={() => setReadingId(null)}
                onToggleComplete={toggleComplete}
                onToggleBookmark={toggleBookmark}
                onOpenSection={openSection}
                onOpenConcept={openConcept}
                onStartPractice={(cfg) => openPracticeWithConfig(cfg)}
                onOpenBook={openBook}
                onOpenAuthor={openAuthor}
                onOpenConnections={(target) => setConnectionsTarget(target)}
              />
            </>
          ) : activeTab === "ruta" ? (
            <GuidedRoadmapView
              progress={progress}
              onLogMinutes={logMinutes}
              onReadTheory={(secId) => openSection(secId, ALL_SECTIONS.map((s) => s.id), null)}
              onPracticeSkillNode={handlePracticeSkillNode}
              onNavigateFromSkillMap={handleNavigateFromSkillMap}
              onOpenRoutines={() => navigateTab("rutinas")}
            />
          ) : activeTab === "rutinas" ? (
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
              <RoutineView
                progress={progress}
                onUpdateRoutine={updateRoutine}
                onImportProgress={handleImportProgress}
                onOpenPractice={(cfg) => openPracticeWithConfig(cfg)}
                onOpenConcept={openConcept}
                onOpenSection={(id) => openSection(id, ALL_SECTIONS.map((s) => s.id), null)}
                onToggleKeyMastery={toggleKeyMastery}
                onLogMinutes={logMinutes}
              />
            </div>
          ) : isLearnTab ? (
            <LearnWorkspace
              initialSubTab={learnSubTab}
              initialBibliaMode={learnBibliaMode}
              initialAtlasMode={learnAtlasMode}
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
          ) : activeTab === "practicar" ? (
            <>
              <FocusModeBar
                activeStep={2}
                contextTitle="Cabina Libre"
                onBackToMap={() => navigateTab("ruta")}
                onGoStep1Theory={() => {
                  if (progress.lastSectionId && SECTION_BY_ID[progress.lastSectionId]) {
                    openSection(progress.lastSectionId, ALL_SECTIONS.map((s) => s.id), null);
                  } else {
                    navigateTab("conceptos");
                  }
                }}
                onGoStep2Practice={() => {}}
                onGoStep3Record={() => navigateTab("rutinas")}
                step3Label="Registrar tono/nivel"
              />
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
                    openSection(secId, ALL_SECTIONS.map((s) => s.id), null);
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
            </>
          ) : (
            <>
              <FocusModeBar
                activeStep={2}
                contextTitle="Composición y Arreglo"
                onBackToMap={() => navigateTab("ruta")}
                onGoStep1Theory={() => navigateTab("conceptos")}
                onGoStep2Practice={() => {}}
                onGoStep3Record={() => navigateTab("rutinas")}
                step3Label="Registrar tono/nivel"
              />
              <ComponerWorkspace
                initialGroup={componerFocus.group}
                initialTool={componerFocus.tool}
                onStartPractice={(cfg) => openPracticeWithConfig(cfg)}
                onOpenConnections={(target) => setConnectionsTarget(target)}
              />
            </>
          )}
        </main>
      </div>

      <footer className="border-t border-line bg-surface print:hidden">
        <div className="max-w-[1440px] mx-auto px-4 md:px-6 lg:px-8 py-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs text-muted">
          <p className="tabular-nums">
            Cuaderno Musical · {ALL_SECTIONS.length} textos · {GLOSSARY_LIST.length} conceptos ·{" "}
            {BIBLIOGRAPHY.length} fuentes
          </p>
          <div className="flex flex-wrap items-center gap-5">
            <button type="button" onClick={() => navigateTab("ruta")} className="hover:text-ink cursor-pointer">
              Mi Mapa y Hoy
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

      <QuickSearchModal
        open={searchOpen}
        onClose={() => {
          stopAllAudio();
          setSearchOpen(false);
        }}
        onOpenSection={(id) => openSection(id, ALL_SECTIONS.map((s) => s.id), null)}
        onOpenConcept={openConcept}
      />

      <ConnectionsDrawer
        target={connectionsTarget}
        onClose={() => {
          stopAllAudio();
          setConnectionsTarget(null);
        }}
        onOpenSection={(id) => openSection(id, ALL_SECTIONS.map((s) => s.id), null)}
        onOpenConcept={openConcept}
        onOpenCreateExercise={openCreateExercise}
        onApproveDeduced={approveDeducedExercise}
        approvedDeducedIds={progress.approvedDeducedIds}
        onOpenPractice={openPracticeWithConfig}
      />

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

      <BackupManagerModal
        open={backupModalOpen}
        onClose={() => setBackupModalOpen(false)}
        progress={progress}
        onRestoreProgress={handleImportProgress}
      />

      {qaModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="w-full max-w-4xl max-h-[90vh] overflow-y-auto bg-surface rounded-xl shadow-2xl border border-line">
            <CatalogQualityPanel
              onClose={() => {
                stopAllAudio();
                setQaModalOpen(false);
              }}
            />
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
