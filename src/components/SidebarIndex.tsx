import { useEffect, useMemo, useState } from "react";
import {
  Check,
  ChevronDown,
  ChevronRight,
  Search,
  StickyNote,
  X
} from "lucide-react";
import { PILAR_LABELS, PILAR_ORDER, type RutaEstudio } from "../data/navMap";
import {
  ALL_SECTIONS,
  BERGONZI_CHAPTER_IDS,
  RUTAS_ESTUDIO,
  SECTION_BY_ID
} from "../lib/data";

interface SidebarIndexProps {
  open: boolean;
  onClose: () => void;
  completedIds: Set<string>;
  notesMap: Record<string, string>;
  onOpenSection: (id: string, list?: string[], route?: RutaEstudio | null) => void;
}

type IndexTab = "mapa" | "rutas" | "bergonzi";

function norm(s: string): string {
  return s
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "");
}

export function SidebarIndex({
  open,
  onClose,
  completedIds,
  notesMap,
  onOpenSection
}: SidebarIndexProps) {
  const [tab, setTab] = useState<IndexTab>("mapa");
  const [query, setQuery] = useState("");
  const [expandedGroups, setExpandedGroups] = useState<Record<string, boolean>>({
    biblioteca: true,
    vol_1: true
  });

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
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

  return (
    <div
      className="fixed inset-0 z-50 flex"
      role="dialog"
      aria-modal="true"
      aria-label="Índice lateral de la biblioteca"
    >
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-ink/35 backdrop-blur-[1px]"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Drawer panel */}
      <aside className="relative z-10 w-[min(92vw,390px)] h-full bg-surface border-r border-line shadow-2xl flex flex-col">
        {/* Header */}
        <div className="px-5 py-4 border-b border-line flex items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-lg font-semibold text-ink leading-none">
              Índice completo
            </h2>
            <p className="mt-1 text-[11px] text-muted tabular-nums">
              {ALL_SECTIONS.length} secciones · {totalDone} dominadas · {totalNotes} apuntes
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar índice"
            className="p-2 rounded-lg text-muted hover:text-ink hover:bg-subtle cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Search + tabs */}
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
                { id: "bergonzi", label: "Bergonzi 1–7" }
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

        {/* Scrollable body */}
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
                                onClose();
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
                                onClose();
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
                      <span className="text-xs font-semibold text-ink">
                        Volumen {g.vol}
                      </span>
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
                                onClose();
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
      </aside>
    </div>
  );
}
