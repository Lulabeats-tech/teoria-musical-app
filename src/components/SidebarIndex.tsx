import { useEffect, useMemo, useState } from "react";
import {
  BookOpen,
  Check,
  ChevronDown,
  ChevronRight,
  Compass,
  Layers,
  Music2,
  Search,
  StickyNote,
  X,
} from "lucide-react";
import { PILAR_LABELS, PILAR_ORDER, type RutaEstudio } from "../data/navMap";
import {
  ALL_SECTIONS,
  BERGONZI_CHAPTER_IDS,
  RUTAS_ESTUDIO,
  SECTION_BY_ID,
} from "../lib/data";
import type { AppTab } from "./TopBar";
import type { ComponerGroup } from "./ComponerWorkspace";

export type PracticeGroupId = "voicings" | "impro" | "ritmo" | "oido" | "cuaderno";

export interface PillarNavTarget {
  tab: AppTab;
  practiceGroup?: PracticeGroupId;
  practiceTool?: string;
  componerGroup?: ComponerGroup;
  componerTool?: string;
  label?: string;
}

interface SidebarIndexProps {
  open: boolean;
  onClose: () => void;
  activeTab: AppTab;
  activePracticeGroup?: PracticeGroupId;
  activeComponerGroup?: ComponerGroup;
  onSelectTarget: (target: PillarNavTarget) => void;
  completedIds: Set<string>;
  notesMap: Record<string, string>;
  onOpenSection: (id: string, list?: string[], route?: RutaEstudio | null) => void;
}

type SidebarView = "pilares" | "biblioteca";
type IndexTab = "mapa" | "rutas" | "bergonzi";

function norm(s: string): string {
  return s
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "");
}

interface PillarSectionDef {
  id: "mi_ruta" | "aprender" | "practicar" | "componer";
  title: string;
  icon: typeof Compass;
  items: Array<{
    key: string;
    label: string;
    target: PillarNavTarget;
    isActive: (tab: AppTab, pg?: PracticeGroupId, cg?: ComponerGroup) => boolean;
  }>;
}

const PILLAR_NAV: PillarSectionDef[] = [
  {
    id: "mi_ruta",
    title: "1. Mi Ruta",
    icon: Compass,
    items: [
      {
        key: "ruta_diaria",
        label: "Plan Diario (45 min)",
        target: { tab: "ruta", label: "Mi Ruta · Plan Diario" },
        isActive: (t) => t === "ruta",
      },
      {
        key: "rutinas_clasicas",
        label: "Rutinas y Radar 12 Tonos",
        target: { tab: "rutinas", label: "Mi Ruta · Rutinas Clásicas" },
        isActive: (t) => t === "rutinas",
      },
    ],
  },
  {
    id: "aprender",
    title: "2. Aprender",
    icon: BookOpen,
    items: [
      {
        key: "conceptos",
        label: "Conceptos por Tema y Subtema",
        target: { tab: "conceptos", label: "Aprender · Conceptos por Tema y Subtema" },
        isActive: (t) => t === "conceptos",
      },
      {
        key: "libros",
        label: "Bibliografía y Libros (sources.json)",
        target: { tab: "libros", label: "Aprender · Bibliografía y Libros" },
        isActive: (t) => t === "libros",
      },
      {
        key: "autores",
        label: "Autores y Tratados",
        target: { tab: "autores", label: "Aprender · Autores y Tratados" },
        isActive: (t) => t === "autores",
      },
      {
        key: "combinador",
        label: "Combinador de Libros",
        target: { tab: "combinador", label: "Aprender · Combinador de Libros" },
        isActive: (t) => t === "combinador",
      },
      {
        key: "rutas",
        label: "6 Rutas Curriculares y Respaldo",
        target: { tab: "rutas", label: "Aprender · 6 Rutas Curriculares" },
        isActive: (t) => t === "rutas",
      },
      {
        key: "mapa",
        label: "Mapa Visual de Habilidades",
        target: { tab: "mapa", label: "Aprender · Mapa de Habilidades" },
        isActive: (t) => t === "mapa",
      },
      {
        key: "atlas",
        label: "Atlas Armónico",
        target: { tab: "atlas", label: "Aprender · Atlas Armónico" },
        isActive: (t) => t === "atlas",
      },
    ],
  },
  {
    id: "practicar",
    title: "3. Practicar",
    icon: Music2,
    items: [
      {
        key: "voicings",
        label: "Voicings & Instrumento",
        target: {
          tab: "practicar",
          practiceGroup: "voicings",
          practiceTool: "universal",
          label: "Practicar · Voicings & Instrumento",
        },
        isActive: (t, pg) => t === "practicar" && pg === "voicings",
      },
      {
        key: "impro",
        label: "Improvisación & Repertorio",
        target: {
          tab: "practicar",
          practiceGroup: "impro",
          practiceTool: "celulas",
          label: "Practicar · Improvisación & Repertorio",
        },
        isActive: (t, pg) => t === "practicar" && pg === "impro",
      },
      {
        key: "ritmo",
        label: "Ritmo & Groove",
        target: {
          tab: "practicar",
          practiceGroup: "ritmo",
          practiceTool: "radar",
          label: "Practicar · Ritmo & Groove",
        },
        isActive: (t, pg) => t === "practicar" && pg === "ritmo",
      },
      {
        key: "oido",
        label: "Oído & Transcripción",
        target: {
          tab: "practicar",
          practiceGroup: "oido",
          practiceTool: "funcional",
          label: "Practicar · Oído & Transcripción",
        },
        isActive: (t, pg) => t === "practicar" && pg === "oido",
      },
      {
        key: "cuaderno",
        label: "Cuaderno PDF",
        target: {
          tab: "practicar",
          practiceGroup: "cuaderno",
          label: "Practicar · Cuaderno PDF",
        },
        isActive: (t, pg) => t === "practicar" && pg === "cuaderno",
      },
    ],
  },
  {
    id: "componer",
    title: "4. Componer & Arreglar",
    icon: Layers,
    items: [
      {
        key: "rearm",
        label: "Rearmonización & Teoría Moderna",
        target: {
          tab: "componer",
          componerGroup: "rearm",
          componerTool: "rearm",
          label: "Componer · Rearmonización & Teoría Moderna",
        },
        isActive: (t, _pg, cg) => t === "componer" && cg === "rearm",
      },
      {
        key: "contrapunto",
        label: "Contrapunto & Orquestación",
        target: {
          tab: "componer",
          componerGroup: "contrapunto",
          componerTool: "fux",
          label: "Componer · Contrapunto & Orquestación",
        },
        isActive: (t, _pg, cg) => t === "componer" && cg === "contrapunto",
      },
      {
        key: "generos",
        label: "Géneros & Maestros",
        target: {
          tab: "componer",
          componerGroup: "generos",
          componerTool: "brasil",
          label: "Componer · Géneros & Maestros",
        },
        isActive: (t, _pg, cg) => t === "componer" && cg === "generos",
      },
    ],
  },
];

export function SidebarIndex({
  open,
  onClose,
  activeTab,
  activePracticeGroup,
  activeComponerGroup,
  onSelectTarget,
  completedIds,
  notesMap,
  onOpenSection,
}: SidebarIndexProps) {
  const [sidebarView, setSidebarView] = useState<SidebarView>("pilares");
  const [tab, setTab] = useState<IndexTab>("mapa");
  const [query, setQuery] = useState("");
  const [openPillars, setOpenPillars] = useState<Record<string, boolean>>({
    mi_ruta: true,
    aprender: true,
    practicar: true,
    componer: true,
  });
  const [expandedGroups, setExpandedGroups] = useState<Record<string, boolean>>({
    biblioteca: true,
    vol_1: true,
  });

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && open && window.innerWidth < 1024) {
        onClose();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  const toggleGroup = (key: string) => {
    setExpandedGroups((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const togglePillar = (id: string) => {
    setOpenPillars((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const hasNote = (id: string): boolean => Boolean(notesMap[id] && notesMap[id].trim().length > 0);
  const q = norm(query.trim());

  const pillarGroups = useMemo(() => {
    return PILAR_ORDER.map((pilar) => {
      const items = ALL_SECTIONS.filter((s) => s.pilar === pilar).filter((s) =>
        q ? norm(`${s.titulo} ${s.id} ${s.autor}`).includes(q) : true
      );
      return { pilar, label: PILAR_LABELS[pilar].label, items };
    }).filter((g) => g.items.length > 0);
  }, [q]);

  const bergonziGroups = useMemo(() => {
    const vols = [1, 2, 3, 4, 5, 6, 7];
    return vols
      .map((vol) => {
        const items = BERGONZI_CHAPTER_IDS.map((id) => SECTION_BY_ID[id])
          .filter((s): s is NonNullable<typeof s> => Boolean(s && s.vol === vol))
          .filter((s) => (q ? norm(`${s.titulo} ${s.id}`).includes(q) : true));
        return { vol, items };
      })
      .filter((g) => g.items.length > 0);
  }, [q]);

  if (!open) return null;

  const totalDone = ALL_SECTIONS.filter((s) => completedIds.has(s.id)).length;
  const totalNotes = Object.values(notesMap).filter((v) => v && v.trim().length > 0).length;

  const handleSelectNav = (target: PillarNavTarget) => {
    onSelectTarget(target);
    if (typeof window !== "undefined" && window.innerWidth < 1024) {
      onClose();
    }
  };

  const content = (
    <div className="flex flex-col h-full bg-surface border-r border-line">
      <div className="px-4 py-3 border-b border-line flex items-center justify-between gap-2 bg-canvas">
        <div className="flex-1 grid grid-cols-2 gap-1 p-0.5 bg-subtle rounded-lg">
          <button
            type="button"
            onClick={() => setSidebarView("pilares")}
            className={`py-1.5 text-xs font-semibold rounded-md cursor-pointer transition-colors ${
              sidebarView === "pilares"
                ? "bg-surface text-accent shadow-xs"
                : "text-muted hover:text-ink"
            }`}
          >
            4 Pilares
          </button>
          <button
            type="button"
            onClick={() => setSidebarView("biblioteca")}
            className={`py-1.5 text-xs font-semibold rounded-md cursor-pointer transition-colors ${
              sidebarView === "biblioteca"
                ? "bg-surface text-accent shadow-xs"
                : "text-muted hover:text-ink"
            }`}
          >
            Índice ({ALL_SECTIONS.length})
          </button>
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="Cerrar panel lateral"
          className="lg:hidden p-1.5 rounded-lg text-muted hover:text-ink hover:bg-subtle cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {sidebarView === "pilares" ? (
        <nav aria-label="Pilares de estudio" className="flex-1 overflow-y-auto px-3 py-4 space-y-3">
          {PILLAR_NAV.map((pillar) => {
            const Icon = pillar.icon;
            const isExpanded = Boolean(openPillars[pillar.id]);
            return (
              <div key={pillar.id} className="space-y-1">
                <button
                  type="button"
                  onClick={() => togglePillar(pillar.id)}
                  className="w-full px-2.5 py-2 flex items-center justify-between gap-2 text-left rounded-lg hover:bg-subtle cursor-pointer transition-colors"
                >
                  <span className="inline-flex items-center gap-2 min-w-0">
                    <Icon className="w-4 h-4 text-accent shrink-0" aria-hidden="true" />
                    <span className="text-xs font-bold tracking-wide text-ink uppercase">
                      {pillar.title}
                    </span>
                  </span>
                  {isExpanded ? (
                    <ChevronDown className="w-3.5 h-3.5 text-muted shrink-0" />
                  ) : (
                    <ChevronRight className="w-3.5 h-3.5 text-muted shrink-0" />
                  )}
                </button>

                {isExpanded && (
                  <ul className="pl-2 space-y-0.5">
                    {pillar.items.map((item) => {
                      const active = item.isActive(activeTab, activePracticeGroup, activeComponerGroup);
                      return (
                        <li key={item.key}>
                          <button
                            type="button"
                            onClick={() => handleSelectNav(item.target)}
                            className={`w-full px-3 py-2 text-left text-xs rounded-lg transition-colors cursor-pointer ${
                              active
                                ? "bg-accent-soft text-accent font-semibold"
                                : "text-ink/85 hover:bg-subtle hover:text-ink font-medium"
                            }`}
                          >
                            {item.label}
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            );
          })}

          <div className="pt-4 mt-4 border-t border-line px-2.5 text-[11px] text-muted tabular-nums">
            {totalDone} de {ALL_SECTIONS.length} textos dominados · {totalNotes} apuntes
          </div>
        </nav>
      ) : (
        <>
          <div className="px-4 py-3 border-b border-line space-y-2.5 bg-canvas">
            <div className="relative">
              <Search
                className="w-3.5 h-3.5 text-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Filtrar sección, autor o ID…"
                className="w-full pl-8 pr-3 py-1.5 text-xs bg-surface border border-line rounded-lg text-ink placeholder:text-muted focus:border-accent focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-3 gap-1 p-0.5 bg-subtle rounded-lg">
              {(
                [
                  { id: "mapa", label: `Mapa (${ALL_SECTIONS.length})` },
                  { id: "rutas", label: "6 Rutas" },
                  { id: "bergonzi", label: "Bergonzi 1–7" },
                ] as Array<{ id: IndexTab; label: string }>
              ).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTab(t.id)}
                  className={`py-1.5 text-[11px] font-semibold rounded-md cursor-pointer transition-colors ${
                    tab === t.id ? "bg-surface text-accent shadow-xs" : "text-muted hover:text-ink"
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex-1 overflow-y-auto px-3 py-3 space-y-2">
            {tab === "mapa" &&
              pillarGroups.map((g) => {
                const isOpen = Boolean(q) || Boolean(expandedGroups[g.pilar]);
                const doneInGroup = g.items.filter((s) => completedIds.has(s.id)).length;
                return (
                  <div key={g.pilar} className="border border-line rounded-lg overflow-hidden">
                    <button
                      type="button"
                      onClick={() => toggleGroup(g.pilar)}
                      className="w-full px-3 py-2.5 bg-canvas hover:bg-subtle flex items-center justify-between gap-2 text-left cursor-pointer"
                    >
                      <span className="inline-flex items-center gap-1.5 min-w-0">
                        {isOpen ? (
                          <ChevronDown className="w-3.5 h-3.5 text-muted shrink-0" />
                        ) : (
                          <ChevronRight className="w-3.5 h-3.5 text-muted shrink-0" />
                        )}
                        <span className="text-xs font-semibold text-ink truncate">{g.label}</span>
                      </span>
                      <span className="font-mono text-[10px] text-muted tabular-nums shrink-0">
                        {doneInGroup}/{g.items.length}
                      </span>
                    </button>
                    {isOpen && (
                      <ul className="divide-y divide-line bg-surface">
                        {g.items.map((sec) => {
                          const done = completedIds.has(sec.id);
                          const noted = hasNote(sec.id);
                          return (
                            <li key={sec.id}>
                              <button
                                type="button"
                                onClick={() => {
                                  onOpenSection(
                                    sec.id,
                                    g.items.map((x) => x.id),
                                    null
                                  );
                                  if (window.innerWidth < 1024) onClose();
                                }}
                                className="w-full px-3 py-2 flex items-center justify-between gap-2 text-left hover:bg-accent-soft/50 cursor-pointer"
                              >
                                <span
                                  className={`text-xs truncate ${
                                    done ? "text-emerald-800 font-medium" : "text-ink"
                                  }`}
                                >
                                  {sec.titulo}
                                </span>
                                <span className="flex items-center gap-1 shrink-0">
                                  {noted && (
                                    <StickyNote
                                      className="w-3 h-3 text-amber-600"
                                      aria-label="Tiene apuntes"
                                    />
                                  )}
                                  {done && (
                                    <Check
                                      className="w-3.5 h-3.5 text-emerald-600"
                                      aria-label="Dominado"
                                    />
                                  )}
                                </span>
                              </button>
                            </li>
                          );
                        })}
                      </ul>
                    )}
                  </div>
                );
              })}

            {tab === "rutas" &&
              RUTAS_ESTUDIO.map((ruta) => {
                const items = ruta.pasos
                  .map((id) => SECTION_BY_ID[id])
                  .filter((s): s is NonNullable<typeof s> => Boolean(s))
                  .filter((s) => (q ? norm(`${s.titulo} ${s.id}`).includes(q) : true));
                if (q && items.length === 0) return null;
                const done = ruta.pasos.filter((id) => completedIds.has(id)).length;
                const key = `ruta_${ruta.id}`;
                const isOpen = Boolean(q) || Boolean(expandedGroups[key]);
                return (
                  <div key={ruta.id} className="border border-line rounded-lg overflow-hidden">
                    <button
                      type="button"
                      onClick={() => toggleGroup(key)}
                      className="w-full px-3 py-2.5 bg-canvas hover:bg-subtle flex items-center justify-between gap-2 text-left cursor-pointer"
                    >
                      <span className="inline-flex items-center gap-1.5 min-w-0">
                        {isOpen ? (
                          <ChevronDown className="w-3.5 h-3.5 text-muted shrink-0" />
                        ) : (
                          <ChevronRight className="w-3.5 h-3.5 text-muted shrink-0" />
                        )}
                        <span className="text-xs font-semibold text-ink truncate">{ruta.titulo}</span>
                      </span>
                      <span className="font-mono text-[10px] text-muted tabular-nums shrink-0">
                        {done}/{ruta.pasos.length}
                      </span>
                    </button>
                    {isOpen && (
                      <ul className="divide-y divide-line bg-surface">
                        {items.map((sec, idx) => {
                          const isDone = completedIds.has(sec.id);
                          const noted = hasNote(sec.id);
                          return (
                            <li key={sec.id}>
                              <button
                                type="button"
                                onClick={() => {
                                  onOpenSection(sec.id, ruta.pasos, ruta);
                                  if (window.innerWidth < 1024) onClose();
                                }}
                                className="w-full px-3 py-2 flex items-center justify-between gap-2 text-left hover:bg-accent-soft/50 cursor-pointer"
                              >
                                <span className="text-xs truncate text-ink">
                                  <span className="font-mono text-[10px] text-muted mr-1.5">
                                    {idx + 1}.
                                  </span>
                                  {sec.titulo.replace(/^Bergonzi Vol\. \d+ · /, "")}
                                </span>
                                <span className="flex items-center gap-1 shrink-0">
                                  {noted && (
                                    <StickyNote className="w-3 h-3 text-amber-600" aria-label="Tiene apuntes" />
                                  )}
                                  {isDone && (
                                    <Check className="w-3.5 h-3.5 text-emerald-600" aria-label="Dominado" />
                                  )}
                                </span>
                              </button>
                            </li>
                          );
                        })}
                      </ul>
                    )}
                  </div>
                );
              })}

            {tab === "bergonzi" &&
              bergonziGroups.map((g) => {
                const key = `vol_${g.vol}`;
                const isOpen = Boolean(q) || Boolean(expandedGroups[key]);
                const done = g.items.filter((s) => completedIds.has(s.id)).length;
                return (
                  <div key={key} className="border border-line rounded-lg overflow-hidden">
                    <button
                      type="button"
                      onClick={() => toggleGroup(key)}
                      className="w-full px-3 py-2.5 bg-canvas hover:bg-subtle flex items-center justify-between gap-2 text-left cursor-pointer"
                    >
                      <span className="inline-flex items-center gap-1.5">
                        {isOpen ? (
                          <ChevronDown className="w-3.5 h-3.5 text-muted" />
                        ) : (
                          <ChevronRight className="w-3.5 h-3.5 text-muted" />
                        )}
                        <span className="text-xs font-semibold text-ink">Volumen {g.vol}</span>
                      </span>
                      <span className="font-mono text-[10px] text-muted tabular-nums">
                        {done}/{g.items.length}
                      </span>
                    </button>
                    {isOpen && (
                      <ul className="divide-y divide-line bg-surface">
                        {g.items.map((sec) => {
                          const isDone = completedIds.has(sec.id);
                          const noted = hasNote(sec.id);
                          return (
                            <li key={sec.id}>
                              <button
                                type="button"
                                onClick={() => {
                                  onOpenSection(
                                    sec.id,
                                    BERGONZI_CHAPTER_IDS,
                                    RUTAS_ESTUDIO[0]
                                  );
                                  if (window.innerWidth < 1024) onClose();
                                }}
                                className="w-full px-3 py-2 flex items-center justify-between gap-2 text-left hover:bg-accent-soft/50 cursor-pointer"
                              >
                                <span className="text-xs truncate text-ink">
                                  {sec.titulo.replace(/^Bergonzi Vol\. \d+ · /, "")}
                                </span>
                                <span className="flex items-center gap-1 shrink-0">
                                  {noted && (
                                    <StickyNote className="w-3 h-3 text-amber-600" aria-label="Tiene apuntes" />
                                  )}
                                  {isDone && (
                                    <Check className="w-3.5 h-3.5 text-emerald-600" aria-label="Dominado" />
                                  )}
                                </span>
                              </button>
                            </li>
                          );
                        })}
                      </ul>
                    )}
                  </div>
                );
              })}
          </div>
        </>
      )}
    </div>
  );

  return (
    <>
      <aside
        aria-label="Panel lateral de navegación"
        className="hidden lg:block w-68 shrink-0 sticky top-16 h-[calc(100vh-4rem)] print:hidden"
      >
        {content}
      </aside>

      <div
        className="lg:hidden fixed inset-0 z-50 flex print:hidden"
        role="dialog"
        aria-modal="true"
        aria-label="Navegación lateral"
      >
        <div
          className="fixed inset-0 bg-ink/35 backdrop-blur-[1px]"
          onClick={onClose}
          aria-hidden="true"
        />
        <aside className="relative z-10 w-[min(88vw,320px)] h-full shadow-2xl">
          {content}
        </aside>
      </div>
    </>
  );
}
