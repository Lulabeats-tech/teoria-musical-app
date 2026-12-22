import { useEffect, useRef, useState } from "react";
import {
  ChevronDown,
  Database,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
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

export type PrimaryPillar = "mapa" | "biblioteca" | "cabina";

interface TopBarProps {
  activeTab: AppTab;
  activePillar: PrimaryPillar;
  sidebarOpen: boolean;
  onToggleSidebar: () => void;
  onSelectPillar: (pillar: PrimaryPillar) => void;
  onNavigateHome: () => void;
  onOpenSearch: () => void;
  onOpenQA?: () => void;
  onOpenBackup?: () => void;
}

const PILLAR_ITEMS: Array<{ id: PrimaryPillar; label: string }> = [
  { id: "mapa", label: "Mi Mapa y Hoy" },
  { id: "biblioteca", label: "Biblioteca y Autores" },
  { id: "cabina", label: "Cabina Libre" },
];

export function TopBar({
  activePillar,
  sidebarOpen,
  onToggleSidebar,
  onSelectPillar,
  onNavigateHome,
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
  const [toolsOpen, setToolsOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!toolsOpen) return;
    const onOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setToolsOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setToolsOpen(false);
    };
    window.addEventListener("mousedown", onOutside);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("mousedown", onOutside);
      window.removeEventListener("keydown", onKey);
    };
  }, [toolsOpen]);

  return (
    <header className="sticky top-0 z-40 bg-surface/95 backdrop-blur-sm border-b border-line print:hidden">
      <div className="w-full px-4 md:px-6 h-16 flex items-center justify-between gap-4">
        {/* Zone 1: Menu toggle + Single-element Brand Wordmark */}
        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onToggleSidebar}
            className="inline-flex items-center justify-center w-9 h-9 text-ink hover:bg-subtle rounded-lg transition-colors cursor-pointer shrink-0"
            aria-label={sidebarOpen ? "Ocultar menú lateral" : "Mostrar menú lateral"}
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
            className="font-display text-base md:text-lg font-semibold tracking-tight text-ink whitespace-nowrap cursor-pointer hover:text-accent transition-colors shrink-0"
          >
            Cuaderno Musical
          </button>
        </div>

        {/* Zone 2: 3 Clear Main Pillars */}
        <nav
          aria-label="Navegación principal"
          className="hidden lg:flex items-center gap-6"
        >
          {PILLAR_ITEMS.map((item) => {
            const active = activePillar === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectPillar(item.id)}
                className={`py-1.5 text-sm whitespace-nowrap shrink-0 transition-colors cursor-pointer border-b-2 ${
                  active
                    ? "text-accent font-semibold border-accent"
                    : "text-muted font-medium border-transparent hover:text-ink"
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Essential Controls (Instrument, Key, Search, Mute, Backup/QA menu) */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <label className="sr-only" htmlFor="topbar-instrument">
            Instrumento principal
          </label>
          <select
            id="topbar-instrument"
            value={instrumentProfile}
            onChange={(e) => setInstrumentProfile(e.target.value as InstrumentProfile)}
            className="hidden sm:block px-2.5 py-1.5 text-xs font-medium bg-canvas border border-line rounded-lg text-ink cursor-pointer hover:border-accent/50 max-w-[130px]"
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
            className="px-2 py-1.5 text-xs font-semibold bg-canvas border border-line rounded-lg text-ink cursor-pointer hover:border-accent/50"
          >
            {NOTE_NAMES.map((name, pc) => (
              <option key={name} value={pc}>
                {name}
                {dailySet.has(pc) ? " ★" : ""}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => stopAllAudio()}
            className="inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold text-ink bg-canvas hover:bg-rose-50 hover:text-rose-700 hover:border-rose-200 border border-line rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            title="Detener todo el audio, loops, metrónomos y voz"
            aria-label="Silenciar todo el audio"
          >
            <VolumeX className="w-3.5 h-3.5" aria-hidden="true" />
            <span className="hidden xl:inline">Silenciar</span>
          </button>

          {(onOpenBackup || onOpenQA) && (
            <div className="relative" ref={menuRef}>
              <button
                type="button"
                onClick={() => setToolsOpen((v) => !v)}
                aria-expanded={toolsOpen}
                aria-haspopup="menu"
                aria-label="Herramientas de respaldo y calidad"
                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-ink bg-canvas hover:bg-subtle border border-line rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span className="hidden md:inline">Herramientas</span>
                <ChevronDown className="w-3.5 h-3.5 text-muted" aria-hidden="true" />
              </button>

              {toolsOpen && (
                <div
                  role="menu"
                  className="absolute right-0 mt-1.5 w-52 bg-surface border border-line rounded-xl shadow-lg py-1.5 z-50"
                >
                  {onOpenBackup && (
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setToolsOpen(false);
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
                        setToolsOpen(false);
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

          <button
            type="button"
            onClick={onOpenSearch}
            aria-label="Buscar (Ctrl+K)"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-accent hover:bg-accent-hover rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Search className="w-3.5 h-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">Buscar</span>
          </button>
        </div>
      </div>
    </header>
  );
}
