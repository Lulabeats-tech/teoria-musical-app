import { Search, Menu, X } from "lucide-react";
import { useState } from "react";

export type AppTab =
  | "hoy"
  | "rutas"
  | "explorar"
  | "atlas"
  | "labs"
  | "conceptos"
  | "practica"
  | "fuentes";

export type MainSection = "hoy" | "estudio" | "atlas" | "labs" | "practica";

interface TopBarProps {
  activeTab: AppTab;
  onNavigate: (tab: AppTab) => void;
  onOpenSearch: () => void;
  onOpenIndex: () => void;
}

const MAIN_ITEMS: Array<{ id: MainSection; label: string; defaultTab: AppTab }> = [
  { id: "hoy", label: "Hoy", defaultTab: "hoy" },
  { id: "estudio", label: "Estudio", defaultTab: "rutas" },
  { id: "atlas", label: "Atlas", defaultTab: "atlas" },
  { id: "labs", label: "Labs", defaultTab: "labs" },
  { id: "practica", label: "Práctica", defaultTab: "practica" }
];

const ESTUDIO_SUB_ITEMS: Array<{ id: AppTab; label: string }> = [
  { id: "rutas", label: "Rutas (6)" },
  { id: "explorar", label: "Biblioteca (362)" },
  { id: "conceptos", label: "Conceptos (176)" },
  { id: "fuentes", label: "Fuentes (639)" }
];

function getMainSection(tab: AppTab): MainSection {
  if (tab === "hoy") return "hoy";
  if (tab === "rutas" || tab === "explorar" || tab === "conceptos" || tab === "fuentes") {
    return "estudio";
  }
  if (tab === "atlas") return "atlas";
  if (tab === "labs") return "labs";
  return "practica";
}

export function TopBar({ activeTab, onNavigate, onOpenSearch, onOpenIndex }: TopBarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const currentMain = getMainSection(activeTab);

  const handleSelect = (tab: AppTab) => {
    onNavigate(tab);
    setMobileOpen(false);
  };

  return (
    <header className="sticky top-0 z-40 bg-surface/95 backdrop-blur-sm border-b border-line">
      <div className="max-w-[1280px] mx-auto px-4 md:px-8 h-16 flex items-center justify-between gap-4">
        {/* Left: Collapsible Index button + Brand wordmark */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onOpenIndex}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-ink bg-subtle hover:bg-line rounded-lg transition-colors whitespace-nowrap cursor-pointer"
            aria-label="Abrir índice lateral"
          >
            <Menu className="w-4 h-4" aria-hidden="true" />
            <span className="hidden sm:inline">Índice</span>
          </button>

          <button
            type="button"
            onClick={() => handleSelect("hoy")}
            className="font-display text-lg md:text-xl font-semibold tracking-tight text-ink whitespace-nowrap shrink-0 cursor-pointer hover:text-accent transition-colors"
          >
            Teoría Musical
          </button>
        </div>

        {/* Center: 5 clean main navigation tabs */}
        <nav aria-label="Navegación principal" className="hidden md:flex items-center gap-7">
          {MAIN_ITEMS.map((item) => {
            const isActive = currentMain === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelect(item.defaultTab)}
                className={`relative py-1 text-sm whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  isActive
                    ? "text-accent font-semibold"
                    : "text-muted font-medium hover:text-ink"
                }`}
              >
                {item.label}
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute left-0 right-0 -bottom-[21px] h-[2px] bg-accent"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Right: Search + mobile nav toggle */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenSearch}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-white bg-accent hover:bg-accent-hover rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Search className="w-3.5 h-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">Buscar</span>
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label={mobileOpen ? "Cerrar menú" : "Abrir menú"}
            aria-expanded={mobileOpen}
            className="md:hidden inline-flex items-center justify-center w-9 h-9 rounded-lg text-ink hover:bg-subtle transition-colors cursor-pointer"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Contextual secondary bar for Estudio */}
      {currentMain === "estudio" && (
        <div className="border-t border-line bg-canvas/90">
          <div className="max-w-[1280px] mx-auto px-4 md:px-8 h-11 flex items-center gap-2 overflow-x-auto no-scrollbar">
            {ESTUDIO_SUB_ITEMS.map((sub) => {
              const active = activeTab === sub.id;
              return (
                <button
                  key={sub.id}
                  type="button"
                  onClick={() => handleSelect(sub.id)}
                  className={`px-3 py-1 text-xs font-semibold rounded-md whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                    active
                      ? "bg-accent text-white"
                      : "text-muted hover:text-ink hover:bg-subtle"
                  }`}
                >
                  {sub.label}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Mobile navigation drawer */}
      {mobileOpen && (
        <nav
          aria-label="Navegación móvil"
          className="md:hidden border-t border-line bg-surface px-5 py-3 flex flex-col gap-1"
        >
          {MAIN_ITEMS.map((item) => {
            const isActive = currentMain === item.id;
            return (
              <div key={item.id} className="flex flex-col">
                <button
                  type="button"
                  onClick={() => handleSelect(item.defaultTab)}
                  className={`text-left px-3 py-2.5 rounded-lg text-sm cursor-pointer transition-colors ${
                    isActive
                      ? "bg-accent-soft text-accent font-semibold"
                      : "text-ink hover:bg-subtle font-medium"
                  }`}
                >
                  {item.label}
                </button>
                {item.id === "estudio" && (
                  <div className="pl-4 py-1 flex flex-wrap gap-1.5">
                    {ESTUDIO_SUB_ITEMS.map((sub) => (
                      <button
                        key={sub.id}
                        type="button"
                        onClick={() => handleSelect(sub.id)}
                        className={`px-2.5 py-1 text-xs rounded-md cursor-pointer ${
                          activeTab === sub.id
                            ? "bg-accent text-white font-semibold"
                            : "bg-subtle text-ink"
                        }`}
                      >
                        {sub.label}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </nav>
      )}
    </header>
  );
}
