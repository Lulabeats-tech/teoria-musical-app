import { useEffect, useRef, useState } from "react";
import {
  Compass,
  Database,
  Menu,
  Search,
  Settings,
  ShieldCheck,
  VolumeX,
} from "lucide-react";
import { NOTE_NAMES, stopAllAudio } from "../lib/audio";
import {
  INSTRUMENT_PROFILE_OPTIONS,
  useInstrument,
  type InstrumentProfile,
} from "../context/InstrumentContext";

export type AppTab =
  | "curriculum"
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
  | "mecanica"
  | "componer";

export type PrimaryPillar = "mapa" | "biblioteca" | "cabina";

interface TopBarProps {
  activeTab?: AppTab;
  activePillar?: PrimaryPillar;
  sidebarOpen: boolean;
  onToggleSidebar: () => void;
  onSelectPillar?: (pillar: PrimaryPillar) => void;
  onNavigateHome: () => void;
  onOpenMechanical?: () => void;
  onOpenSearch: () => void;
  onOpenQA?: () => void;
  onOpenBackup?: () => void;
}

export function TopBar({
  activeTab,
  sidebarOpen,
  onToggleSidebar,
  onNavigateHome,
  onOpenMechanical,
  onOpenSearch,
  onOpenQA,
  onOpenBackup,
}: TopBarProps) {
  const {
    instrumentProfile,
    setInstrumentProfile,
    activeKeyPc,
    setActiveKeyPc,
    dailyKeys,
  } = useInstrument();
  const dailySet = new Set(dailyKeys);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!settingsOpen) return;
    const onOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setSettingsOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSettingsOpen(false);
    };
    window.addEventListener("mousedown", onOutside);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("mousedown", onOutside);
      window.removeEventListener("keydown", onKey);
    };
  }, [settingsOpen]);

  return (
    <header className="sticky top-0 z-40 bg-surface/95 backdrop-blur-sm border-b border-line print:hidden">
      <div className="w-full px-3 sm:px-5 h-12 flex items-center justify-between gap-2 sm:gap-4">
        {/* Izquierda: Menú desplegable "Temario y Libros" */}
        <div className="flex items-center gap-2 shrink-0 min-w-0">
          <button
            type="button"
            onClick={onToggleSidebar}
            aria-expanded={sidebarOpen}
            aria-label={sidebarOpen ? "Cerrar Temario y Libros" : "Abrir Temario y Libros"}
            className="inline-flex items-center gap-2 h-8 px-2.5 sm:px-3 rounded-lg bg-canvas border border-line hover:border-accent/50 hover:bg-subtle text-ink text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Menu className="w-4 h-4 text-accent shrink-0" aria-hidden="true" />
            <span className="hidden xs:inline sm:inline">Temario y Libros</span>
          </button>

          <button
            type="button"
            onClick={onNavigateHome}
            title="Inicio · Ruta Maestra Curricular (Pasos 1–177)"
            className={`hidden md:inline-flex items-center gap-1.5 font-display text-sm font-semibold tracking-tight whitespace-nowrap cursor-pointer transition-colors shrink-0 ${
              activeTab === "curriculum"
                ? "text-accent"
                : "text-muted hover:text-ink"
            }`}
          >
            Cuaderno Musical
          </button>
        </div>

        {/* Centro: Selectores compactos de Instrumento y Tonalidad */}
        <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
          <label className="sr-only" htmlFor="topbar-instrument">
            Instrumento principal
          </label>
          <select
            id="topbar-instrument"
            value={instrumentProfile}
            onChange={(e) => setInstrumentProfile(e.target.value as InstrumentProfile)}
            className="h-8 px-2 sm:px-2.5 text-xs font-medium bg-canvas border border-line rounded-lg text-ink cursor-pointer hover:border-accent/50 max-w-[116px] sm:max-w-[140px]"
          >
            {INSTRUMENT_PROFILE_OPTIONS.map((opt) => (
              <option key={opt.id} value={opt.id}>
                {opt.shortLabel}
              </option>
            ))}
          </select>

          <label className="sr-only" htmlFor="topbar-active-key">
            Tonalidad activa
          </label>
          <select
            id="topbar-active-key"
            value={activeKeyPc}
            onChange={(e) => setActiveKeyPc(Number(e.target.value))}
            title="Tonalidad activa global (★ = tonalidades del día)"
            className="h-8 px-2 text-xs font-semibold bg-canvas border border-line rounded-lg text-ink cursor-pointer hover:border-accent/50"
          >
            {NOTE_NAMES.map((name, pc) => (
              <option key={name} value={pc}>
                {name}
                {dailySet.has(pc) ? " ★" : ""}
              </option>
            ))}
          </select>
        </div>

        {/* Derecha: Mecánica, Buscar (Ctrl+K), Silenciar, y Ajustes (Respaldo/QA) */}
        <div className="flex items-center gap-1.5 shrink-0">
          {onOpenMechanical && (
            <button
              type="button"
              onClick={onOpenMechanical}
              title="Modo Mecánica (C fijo) → Improvisar → Tocar Standards"
              className={`inline-flex items-center justify-center gap-1.5 h-8 px-2.5 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === "mecanica"
                  ? "bg-ink text-white border-ink"
                  : "bg-canvas text-ink border-line hover:border-accent hover:text-accent"
              }`}
            >
              <Compass className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Mecánica</span>
            </button>
          )}
          <button
            type="button"
            onClick={onOpenSearch}
            aria-label="Buscar (Ctrl+K)"
            title="Buscar (Ctrl+K)"
            className="inline-flex items-center justify-center gap-1.5 h-8 px-2.5 text-xs font-semibold text-white bg-accent hover:bg-accent-hover rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Search className="w-3.5 h-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">Buscar</span>
          </button>

          <button
            type="button"
            onClick={() => stopAllAudio()}
            className="inline-flex items-center justify-center gap-1.5 h-8 px-2 sm:px-2.5 text-xs font-semibold text-ink bg-canvas hover:bg-rose-50 hover:text-rose-700 hover:border-rose-200 border border-line rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            title="Silenciar todo el audio, metrónomos y loops"
            aria-label="Silenciar todo el audio"
          >
            <VolumeX className="w-3.5 h-3.5" aria-hidden="true" />
            <span className="hidden lg:inline">Silenciar</span>
          </button>

          {(onOpenBackup || onOpenQA) && (
            <div className="relative" ref={menuRef}>
              <button
                type="button"
                onClick={() => setSettingsOpen((v) => !v)}
                aria-expanded={settingsOpen}
                aria-haspopup="menu"
                aria-label="Respaldo y calidad del catálogo"
                title="Respaldo y calidad del catálogo"
                className="inline-flex items-center justify-center w-8 h-8 text-ink bg-canvas hover:bg-subtle border border-line rounded-lg transition-colors shrink-0 cursor-pointer"
              >
                <Settings className="w-3.5 h-3.5 text-muted" aria-hidden="true" />
              </button>

              {settingsOpen && (
                <div
                  role="menu"
                  className="absolute right-0 mt-1.5 w-56 bg-surface border border-line rounded-xl shadow-lg py-1.5 z-50"
                >
                  {onOpenBackup && (
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setSettingsOpen(false);
                        onOpenBackup();
                      }}
                      className="w-full px-3.5 py-2 text-left text-xs font-medium text-ink hover:bg-subtle flex items-center gap-2.5 cursor-pointer"
                    >
                      <Database className="w-3.5 h-3.5 text-accent shrink-0" aria-hidden="true" />
                      <span>Respaldo y datos (v5)</span>
                    </button>
                  )}
                  {onOpenQA && (
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setSettingsOpen(false);
                        onOpenQA();
                      }}
                      className="w-full px-3.5 py-2 text-left text-xs font-medium text-ink hover:bg-subtle flex items-center gap-2.5 cursor-pointer"
                    >
                      <ShieldCheck className="w-3.5 h-3.5 text-accent shrink-0" aria-hidden="true" />
                      <span>QA del catálogo</span>
                    </button>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
