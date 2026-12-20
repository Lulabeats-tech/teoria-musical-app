import { useEffect, useMemo, useState } from "react";
import { TopBar, type AppTab } from "./components/TopBar";
import { RoutineView } from "./components/RoutineView";
import { HomeRoutesView } from "./components/HomeRoutesView";
import { ExploreView, type ExploreFilters } from "./components/ExploreView";
import { SectionReader } from "./components/SectionReader";
import { ConceptsView } from "./components/ConceptsView";
import { PracticeStudio } from "./components/PracticeStudio";
import { SourcesView } from "./components/SourcesView";
import { HarmonyAtlasView } from "./components/HarmonyAtlasView";
import { StyleLabsView } from "./components/StyleLabsView";
import { QuickSearchModal } from "./components/QuickSearchModal";
import { SidebarIndex } from "./components/SidebarIndex";
import type { Pilar, RutaEstudio } from "./data/navMap";
import {
  ALL_SECTIONS,
  BIBLIOGRAPHY,
  GLOSSARY_LIST,
  type PracticeConfig
} from "./lib/data";
import {
  loadProgress,
  saveProgress,
  todayISO,
  type CustomCell,
  type CustomProgression,
  type EarStats,
  type RoutineState,
  type StudyProgress
} from "./lib/storage";

const INITIAL_FILTERS: ExploreFilters = {
  query: "",
  pilar: "todos",
  instrumento: "todos_inst",
  modo: "todos",
  nivel: 0,
  estilo: "todos",
  autor: "",
  status: "todos",
  groupBy: "pilar",
  sortBy: "pedagogico"
};

export default function App() {
  const [activeTab, setActiveTab] = useState<AppTab>("hoy");
  const [filters, setFilters] = useState<ExploreFilters>(INITIAL_FILTERS);
  const [searchOpen, setSearchOpen] = useState(false);
  const [indexOpen, setIndexOpen] = useState(false);

  // Reader state
  const [readingId, setReadingId] = useState<string | null>(null);
  const [contextList, setContextList] = useState<string[]>(() => ALL_SECTIONS.map((s) => s.id));
  const [activeRoute, setActiveRoute] = useState<RutaEstudio | null>(null);
  const [selectedConceptId, setSelectedConceptId] = useState<string | null>(null);
  const [practiceConfig, setPracticeConfig] = useState<PracticeConfig | null>(null);

  // Persisted progress
  const [progress, setProgress] = useState<StudyProgress>(() => loadProgress());

  useEffect(() => {
    saveProgress(progress);
  }, [progress]);

  // Global Cmd/Ctrl+K shortcut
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
        completed: exists ? prev.completed.filter((x) => x !== id) : [...prev.completed, id]
      };
    });
  };

  const toggleBookmark = (id: string) => {
    setProgress((prev) => {
      const exists = prev.bookmarked.includes(id);
      return {
        ...prev,
        bookmarked: exists ? prev.bookmarked.filter((x) => x !== id) : [...prev.bookmarked, id]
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
      notes: { ...prev.notes, [id]: text }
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
          [materialId]: exists ? current.filter((x) => x !== pc) : [...current, pc]
        }
      };
    });
  };

  const logMinutes = (minutes: number) => {
    const key = todayISO();
    setProgress((prev) => ({
      ...prev,
      weeklyMinutes: {
        ...prev.weeklyMinutes,
        [key]: (prev.weeklyMinutes[key] ?? 0) + Math.max(1, Math.round(minutes))
      }
    }));
  };

  const addCustomCell = (cell: CustomCell) => {
    setProgress((prev) => ({
      ...prev,
      customCells: [...prev.customCells, cell]
    }));
  };

  const deleteCustomCell = (id: string) => {
    setProgress((prev) => ({
      ...prev,
      customCells: prev.customCells.filter((c) => c.id !== id)
    }));
  };

  const addCustomProgression = (prog: CustomProgression) => {
    setProgress((prev) => ({
      ...prev,
      customProgressions: [...prev.customProgressions, prog]
    }));
  };

  const deleteCustomProgression = (id: string) => {
    setProgress((prev) => ({
      ...prev,
      customProgressions: prev.customProgressions.filter((p) => p.id !== id)
    }));
  };

  const handleImportProgress = (next: StudyProgress) => {
    setProgress(next);
  };

  const navigateTab = (tab: AppTab) => {
    setReadingId(null);
    setActiveRoute(null);
    setActiveTab(tab);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const openSection = (id: string, list?: string[], route?: RutaEstudio | null) => {
    setReadingId(id);
    if (list) setContextList(list);
    setActiveRoute(route ?? null);
    setProgress((prev) => ({ ...prev, lastSectionId: id }));
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const openExplorePilar = (pilar: Pilar) => {
    setFilters({ ...INITIAL_FILTERS, pilar, groupBy: "nivel", sortBy: "nivel_asc" });
    navigateTab("explorar");
  };

  const openConcept = (conceptId: string) => {
    setSelectedConceptId(conceptId);
    setReadingId(null);
    setActiveRoute(null);
    setActiveTab("conceptos");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const openPracticeWithConfig = (config?: PracticeConfig) => {
    setPracticeConfig(
      config
        ? { ...config, viewMode: config.viewMode ?? "ambos" }
        : { rootPc: 0, tab: "piano", explorerMode: "escala", presetId: "ionian", viewMode: "ambos" }
    );
    setReadingId(null);
    setActiveRoute(null);
    setActiveTab("practica");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <div className="min-h-screen flex flex-col bg-canvas text-ink">
      <TopBar
        activeTab={activeTab}
        onNavigate={navigateTab}
        onOpenSearch={() => setSearchOpen(true)}
        onOpenIndex={() => setIndexOpen(true)}
      />

      <main className="flex-1">
        {readingId ? (
          <SectionReader
            sectionId={readingId}
            contextList={contextList}
            activeRoute={activeRoute}
            completedIds={completedSet}
            bookmarkedIds={bookmarkedSet}
            noteValue={progress.notes[readingId] ?? ""}
            onChangeNote={updateNote}
            onBack={() => setReadingId(null)}
            onToggleComplete={toggleComplete}
            onToggleBookmark={toggleBookmark}
            onOpenSection={openSection}
            onOpenConcept={openConcept}
            onStartPractice={openPracticeWithConfig}
          />
        ) : activeTab === "hoy" ? (
          <RoutineView
            progress={progress}
            onUpdateRoutine={updateRoutine}
            onImportProgress={handleImportProgress}
            onOpenPractice={openPracticeWithConfig}
            onOpenConcept={openConcept}
            onOpenSection={(id) => openSection(id, ALL_SECTIONS.map((s) => s.id), null)}
            onToggleKeyMastery={toggleKeyMastery}
            onLogMinutes={logMinutes}
          />
        ) : activeTab === "rutas" ? (
          <HomeRoutesView
            progress={progress}
            completedIds={completedSet}
            lastSectionId={progress.lastSectionId}
            onImportProgress={handleImportProgress}
            onOpenSection={(id, route) => openSection(id, route ? route.pasos : undefined, route ?? null)}
            onExplorePilar={openExplorePilar}
            onGoExplore={() => navigateTab("explorar")}
            onGoPractice={openPracticeWithConfig}
          />
        ) : activeTab === "explorar" ? (
          <ExploreView
            filters={filters}
            onChangeFilters={setFilters}
            completedIds={completedSet}
            bookmarkedIds={bookmarkedSet}
            onToggleComplete={toggleComplete}
            onToggleBookmark={toggleBookmark}
            onOpenSection={(id, list) => openSection(id, list, null)}
          />
        ) : activeTab === "conceptos" ? (
          <ConceptsView
            initialConceptId={selectedConceptId}
            onOpenSection={(id, list) => openSection(id, list, null)}
            onPracticeConfig={openPracticeWithConfig}
          />
        ) : activeTab === "practica" ? (
          <PracticeStudio
            earStats={progress.earStats}
            onUpdateEarStats={updateEarStats}
            initialConfig={practiceConfig}
            onConsumeConfig={() => setPracticeConfig(null)}
            customCells={progress.customCells}
            onAddCustomCell={addCustomCell}
            onDeleteCustomCell={deleteCustomCell}
            customProgressions={progress.customProgressions}
            onAddCustomProgression={addCustomProgression}
            onDeleteCustomProgression={deleteCustomProgression}
            onLogMinutes={logMinutes}
          />
        ) : activeTab === "atlas" ? (
          <HarmonyAtlasView
            onStartPractice={openPracticeWithConfig}
            onOpenSection={(id) => openSection(id, ALL_SECTIONS.map((s) => s.id), null)}
          />
        ) : activeTab === "labs" ? (
          <StyleLabsView onStartPractice={openPracticeWithConfig} />
        ) : (
          <SourcesView
            onOpenSection={(id) => openSection(id, ALL_SECTIONS.map((s) => s.id), null)}
          />
        )}
      </main>

      <footer className="border-t border-line bg-surface">
        <div className="max-w-[1280px] mx-auto px-5 md:px-8 py-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs text-muted">
          <p>
            Teoría Musical · {ALL_SECTIONS.length} secciones · {GLOSSARY_LIST.length} conceptos · {BIBLIOGRAPHY.length} fuentes
          </p>
          <div className="flex flex-wrap items-center gap-5">
            <button
              type="button"
              onClick={() => navigateTab("hoy")}
              className="hover:text-ink cursor-pointer transition-colors"
            >
              Hoy · Rutinas
            </button>
            <button
              type="button"
              onClick={() => navigateTab("rutas")}
              className="hover:text-ink cursor-pointer transition-colors"
            >
              Rutas
            </button>
            <button
              type="button"
              onClick={() => navigateTab("explorar")}
              className="hover:text-ink cursor-pointer transition-colors"
            >
              Explorar
            </button>
            <button
              type="button"
              onClick={() => navigateTab("atlas")}
              className="hover:text-ink cursor-pointer transition-colors"
            >
              Atlas Armónico
            </button>
            <button
              type="button"
              onClick={() => navigateTab("labs")}
              className="hover:text-ink cursor-pointer transition-colors"
            >
              Labs y VexFlow
            </button>
            <button
              type="button"
              onClick={() => navigateTab("fuentes")}
              className="hover:text-ink cursor-pointer transition-colors"
            >
              Fuentes y export
            </button>
          </div>
        </div>
      </footer>

      <SidebarIndex
        open={indexOpen}
        onClose={() => setIndexOpen(false)}
        completedIds={completedSet}
        notesMap={progress.notes}
        onOpenSection={openSection}
      />

      <QuickSearchModal
        open={searchOpen}
        onClose={() => setSearchOpen(false)}
        onOpenSection={(id) => openSection(id, ALL_SECTIONS.map((s) => s.id), null)}
        onOpenConcept={openConcept}
      />
    </div>
  );
}
