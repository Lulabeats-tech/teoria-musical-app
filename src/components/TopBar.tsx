import { Menu, PanelLeftClose, PanelLeftOpen, Search, ShieldAlert, VolumeX } from "lucide-react";
import { NOTE_NAMES, stopAllAudio } from "../lib/audio";
import {
  INSTRUMENT_PROFILE_OPTIONS,
  useInstrument,
  type InstrumentProfile,
} from "../context/InstrumentContext";

export type AppTab =
  | "ruta"
  | "rutinas"
  | "conceptos"
  | "libros"
  | "autores"
  | "combinador"
  | "rutas"
  | "mapa"
  | "atlas"
  | "practicar"
  | "componer";

interface TopBarProps {
  activeTab: AppTab;
  sectionSubtitle?: string;
  sidebarOpen: boolean;
  onToggleSidebar: () => void;
  onNavigateHome: () => void;
  onOpenSearch: () => void;
  onOpenQA?: () => void;
}

const TAB_TITLES: Record<AppTab, string> = {
  ruta: "Mi Ruta · Plan Diario",
  rutinas: "Mi Ruta · Rutinas Clásicas y 12 Tonos",
  conceptos: "Aprender · Conceptos por Tema y Subtema",
  libros: "Aprender · Bibliografía y Libros",
  autores: "Aprender · Autores y Tratados",
  combinador: "Aprender · Combinador de Libros",
  rutas: "Aprender · 6 Rutas Curriculares",
  mapa: "Aprender · Mapa Visual de Habilidades",
  atlas: "Aprender · Atlas Armónico",
  practicar: "Practicar · Cabina Activa",
  componer: "Componer & Arreglar",
};

export function TopBar({
  activeTab,
  sectionSubtitle,
  sidebarOpen,
  onToggleSidebar,
  onNavigateHome,
  onOpenSearch,
  onOpenQA,
}: TopBarProps) {
  const {
    instrumentProfile,
    setInstrumentProfile,
    activeKeyPc,
    setActiveKeyPc,
    dailyKeys,
  } = useInstrument();
  const dailySet = new Set(dailyKeys);
  const currentTitle = sectionSubtitle ?? TAB_TITLES[activeTab];

  return (
    <header className="sticky top-0 z-40 bg-surface/95 backdrop-blur-sm border-b border-line print:hidden">
      <div className="w-full px-4 md:px-6 min-h-16 py-2.5 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0 flex-1">
          <button
            type="button"
            onClick={onToggleSidebar}
            className="inline-flex items-center justify-center w-9 h-9 text-ink hover:bg-subtle rounded-lg transition-colors cursor-pointer shrink-0"
            aria-label={sidebarOpen ? "Ocultar panel lateral" : "Mostrar panel lateral"}
            title={sidebarOpen ? "Ocultar menú lateral" : "Mostrar menú lateral"}
          >
            <span className="hidden lg:inline-flex">
              {sidebarOpen ? (
                <PanelLeftClose className="w-4 h-4" aria-hidden="true" />
              ) : (
                <PanelLeftOpen className="w-4 h-4" aria-hidden="true" />
              )}
            </span>
            <span className="lg:hidden inline-flex">
              <Menu className="w-4 h-4" aria-hidden="true" />
            </span>
          </button>

          <button
            type="button"
            onClick={onNavigateHome}
            className="font-display text-base md:text-lg font-semibold tracking-tight text-ink whitespace-nowrap cursor-pointer hover:text-accent transition-colors shrink-0 leading-snug"
          >
            Cuaderno Musical
          </button>

          <span className="hidden sm:inline text-muted/60 select-none shrink-0" aria-hidden="true">
            ·
          </span>

          <span className="hidden sm:inline text-sm font-medium text-muted truncate leading-snug">
            {currentTitle}
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <label className="sr-only" htmlFor="topbar-active-key">
            Tonalidad activa
          </label>
          <select
            id="topbar-active-key"
            value={activeKeyPc}
            onChange={(e) => setActiveKeyPc(Number(e.target.value))}
            title="Tonalidad activa global (★ = tonalidades del día)"
            className="px-2.5 py-1.5 text-xs font-semibold bg-canvas border border-line rounded-lg text-ink cursor-pointer hover:border-accent/50"
          >
            {NOTE_NAMES.map((name, pc) => {
              const isToday = dailySet.has(pc);
              return (
                <option key={name} value={pc}>
                  Tono: {name}
                  {isToday ? " ★" : ""}
                </option>
              );
            })}
          </select>

          <label className="sr-only" htmlFor="topbar-instrument">
            Instrumento principal
          </label>
          <select
            id="topbar-instrument"
            value={instrumentProfile}
            onChange={(e) => setInstrumentProfile(e.target.value as InstrumentProfile)}
            className="px-2.5 py-1.5 text-xs font-medium bg-canvas border border-line rounded-lg text-ink cursor-pointer hover:border-accent/50"
          >
            {INSTRUMENT_PROFILE_OPTIONS.map((opt) => (
              <option key={opt.id} value={opt.id}>
                {opt.shortLabel}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => stopAllAudio()}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold text-ink bg-subtle hover:bg-rose-50 hover:text-rose-700 hover:border-rose-200 border border-line rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            title="Detener todo el audio, loops, metrónomos y voz"
            aria-label="Silenciar todo el audio"
          >
            <VolumeX className="w-3.5 h-3.5" aria-hidden="true" />
            <span className="hidden md:inline">Silenciar</span>
          </button>

          {onOpenQA && (
            <button
              type="button"
              onClick={onOpenQA}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-ink bg-subtle hover:bg-line border border-line rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              title="Abrir panel de auditoría y calidad del catálogo"
            >
              <ShieldAlert className="w-3.5 h-3.5 text-accent" aria-hidden="true" />
              <span className="hidden sm:inline">QA Catálogo</span>
            </button>
          )}

          <button
            type="button"
            onClick={onOpenSearch}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-accent hover:bg-accent-hover rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Search className="w-3.5 h-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">Buscar</span>
          </button>
        </div>
      </div>
    </header>
  );
}
