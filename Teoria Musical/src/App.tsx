import { useEffect, useMemo, useState } from "react";
import { TopBar, type AppTab } from "./components/TopBar";
import { HomeRoutesView } from "./components/HomeRoutesView";
import { ExploreView, type ExploreFilters } from "./components/ExploreView";
import { SectionReader } from "./components/SectionReader";
import { ConceptsView } from "./components/ConceptsView";
import { PracticeStudio } from "./components/PracticeStudio";
import { SourcesView } from "./components/SourcesView";
import { QuickSearchModal } from "./components/QuickSearchModal";
import type { Pilar, RutaEstudio } from "./data/navMap";
import { ALL_SECTIONS, BIBLIOGRAPHY, GLOSSARY_LIST } from "./lib/data";
import { loadProgress, saveProgress, type EarStats, type StudyProgress } from "./lib/storage";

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
  const [activeTab, setActiveTab] = useState<AppTab>("rutas");
  const [filters, setFilters] = useState<ExploreFilters>(INITIAL_FILTERS);
  const [searchOpen, setSearchOpen] = useState(false);

  // Reader state
  const [readingId, setReadingId] = useState<string | null>(null);
  const [contextList, setContextList] = useState<string[]>(() => ALL_SECTIONS.map((s) => s.id));
  const [activeRoute, setActiveRoute] = useState<RutaEstudio | null>(null);
  const [selectedConceptId, setSelectedConceptId] = useState<string | null>(null);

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

  return (
    <div className="min-h-screen flex flex-col bg-canvas text-ink">
      <TopBar
        activeTab={activeTab}
        onNavigate={navigateTab}
        onOpenSearch={() => setSearchOpen(true)}
      />

      <main className="flex-1">
        {readingId ? (
          <SectionReader
            sectionId={readingId}
            contextList={contextList}
            activeRoute={activeRoute}
            completedIds={completedSet}
            bookmarkedIds={bookmarkedSet}
            onBack={() => setReadingId(null)}
            onToggleComplete={toggleComplete}
            onToggleBookmark={toggleBookmark}
            onOpenSection={openSection}
            onOpenConcept={openConcept}
          />
        ) : activeTab === "rutas" ? (
          <HomeRoutesView
            completedIds={completedSet}
            lastSectionId={progress.lastSectionId}
            onOpenSection={(id, route) => openSection(id, route ? route.pasos : undefined, route ?? null)}
            onExplorePilar={openExplorePilar}
            onGoExplore={() => navigateTab("explorar")}
            onGoPractice={() => navigateTab("practica")}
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
          />
        ) : activeTab === "practica" ? (
          <PracticeStudio
            earStats={progress.earStats}
            onUpdateEarStats={updateEarStats}
          />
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
          <div className="flex items-center gap-5">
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
              onClick={() => navigateTab("fuentes")}
              className="hover:text-ink cursor-pointer transition-colors"
            >
              Fuentes y export
            </button>
          </div>
        </div>
      </footer>

      <QuickSearchModal
        open={searchOpen}
        onClose={() => setSearchOpen(false)}
        onOpenSection={(id) => openSection(id, ALL_SECTIONS.map((s) => s.id), null)}
        onOpenConcept={openConcept}
      />
    </div>
  );
}
