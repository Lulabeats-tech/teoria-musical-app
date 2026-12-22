import { useEffect, useMemo, useState } from "react";
import {
  BookOpen,
  Check,
  ChevronDown,
  ChevronRight,
  Compass,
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
  id: "mapa_hoy" | "biblioteca" | "cabina";
  title: string;
  subtitle: string;
  icon: typeof Compass;
  items: Array<{
    key: string;
    label: string;
    target: PillarNavTarget;
    isActive: (tab: AppTab, pg?: PracticeGroupId, cg?: ComponerGroup) => boolean;
  }>;
}

const THREE_PILLARS: PillarSectionDef[] = [
  {
    id: "mapa_hoy",
    title: "Mi Mapa y Hoy",
    subtitle: "Inicio rápido, ramas y avance",
    icon: Compass,
    items: [
      {
        key: "inicio_mapa",
        label: "Inicio y Mapa de Rutas",
        target: { tab: "ruta", label: "Mi Mapa y Hoy" },
        isActive: (t) => t === "ruta" || t === "mapa",
      },
      {
        key: "rutinas_clasicas",
        label: "Rutinas y Radar 12 Tonos",
        target: { tab: "rutinas", label: "Rutinas y 12 Tonos" },
        isActive: (t) => t === "rutinas",
      },
    ],
  },
  {
    id: "biblioteca",
    title: "Biblioteca y Autores",
    subtitle: "Temas, libros y comparador",
    icon: BookOpen,
    items: [
      {
        key: "conceptos",
        label: "Explorador de Temas",
        target: { tab: "conceptos", label: "Biblioteca · Temas" },
        isActive: (t) => t === "conceptos",
      },
      {
        key: "libros",
        label: "Libros y Fuentes",
        target: { tab: "libros", label: "Biblioteca · Libros" },
        isActive: (t) => t === "libros",
      },
      {
        key: "autores",
        label: "Autores y Colecciones",
        target: { tab: "autores", label: "Biblioteca · Autores" },
        isActive: (t) => t === "autores",
      },
      {
        key: "combinador",
        label: "Comparador de Libros",
        target: { tab: "combinador", label: "Biblioteca · Comparador" },
        isActive: (t) => t === "combinador",
      },
      {
        key: "atlas",
        label: "Atlas Armónico",
        target: { tab: "atlas", label: "Biblioteca · Atlas" },
        isActive: (t) => t === "atlas",
      },
    ],
  },
  {
    id: "cabina",
    title: "Cabina Libre",
    subtitle: "Ritmo, oído, armonía y composición",
    icon: Music2,
    items: [
      {
        key: "ritmo",
        label: "Ritmo, Claves y Polirritmos",
        target: {
          tab: "practicar",
          practiceGroup: "ritmo",
          practiceTool: "claves",
          label: "Cabina · Ritmo",
        },
        isActive: (t, pg) => t === "practicar" && pg === "ritmo",
      },
      {
        key: "bombometro",
        label: "Bombómetro (Folklore)",
        target: {
          tab: "practicar",
          practiceGroup: "ritmo",
          practiceTool: "bombometro",
          label: "Cabina · Bombómetro",
        },
        isActive: () => false,
      },
      {
        key: "dictado_rcs",
        label: "Dictado y Lectura RCS",
        target: {
          tab: "practicar",
          practiceGroup: "ritmo",
          practiceTool: "dictado",
          label: "Cabina · Lectura RCS",
        },
        isActive: () => false,
      },
      {
        key: "oido",
        label: "Oído, Transcripción y FSRS",
        target: {
          tab: "practicar",
          practiceGroup: "oido",
          practiceTool: "funcional",
          label: "Cabina · Oído",
        },
        isActive: (t, pg) => t === "practicar" && pg === "oido",
      },
      {
        key: "voicings",
        label: "Armonía y Voicings",
        target: {
          tab: "practicar",
          practiceGroup: "voicings",
          practiceTool: "universal",
          label: "Cabina · Voicings",
        },
        isActive: (t, pg) => t === "practicar" && pg === "voicings",
      },
      {
        key: "impro",
        label: "Improvisación y Repertorio",
        target: {
          tab: "practicar",
          practiceGroup: "impro",
          practiceTool: "celulas",
          label: "Cabina · Improvisación",
        },
        isActive: (t, pg) => t === "practicar" && pg === "impro",
      },
      {
        key: "componer",
        label: "Composición y Arreglo",
        target: {
          tab: "componer",
          componerGroup: "rearm",
          componerTool: "rearm",
          label: "Cabina · Composición",
        },
        isActive: (t, _pg, cg) => t === "componer" && Boolean(cg),
      },
      {
        key: "cuaderno",
        label: "Cuaderno PDF",
        target: {
          tab: "practicar",
          practiceGroup: "cuaderno",
          label: "Cabina · Cuaderno PDF",
        },
        isActive: (t, pg) => t === "practicar" && pg === "cuaderno",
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
  const [expandedGroups, setExpandedGroups] = useState<Record<string, boolean>>({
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
            3 Pilares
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
            Índice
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
        <nav aria-label="Navegación de 3 pilares" className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
          {THREE_PILLARS.map((pillar) => {
            const Icon = pillar.icon;
            return (
              <div key={pillar.id} className="space-y-1.5">
                <div className="px-2.5 space-y-0.5">
                  <div className="inline-flex items-center gap-2 text-xs font-semibold text-ink">
                    <Icon className="w-3.5 h-3.5 text-accent shrink-0" aria-hidden="true" />
                    <span>{pillar.title}</span>
                  </div>
                  <p className="text-[11px] text-muted pl-5">{pillar.subtitle}</p>
                </div>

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
                  { id: "mapa", label: `Temas` },
                  { id: "rutas", label: "6 Rutas" },
                  { id: "bergonzi", label: "Bergonzi" },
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
        className="hidden lg:block w-64 shrink-0 sticky top-16 h-[calc(100vh-4rem)] print:hidden"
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
