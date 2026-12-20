import { useMemo } from "react";
import { Bookmark, Check, RotateCcw, Search, ArrowRight } from "lucide-react";
import {
  ESTILO_LABELS,
  INSTRUMENTO_LABELS,
  NIVEL_LABELS,
  PILAR_LABELS,
  PILAR_ORDER,
  type Estilo,
  type Instrumento,
  type Modo,
  type Nivel,
  type Pilar
} from "../data/navMap";
import { ALL_SECTIONS, UNIQUE_AUTHORS, type FullSection } from "../lib/data";

export type GroupBy = "pilar" | "nivel" | "instrumento" | "autor" | "none";
export type SortBy = "pedagogico" | "nivel_asc" | "nivel_desc" | "titulo" | "autor";

export interface ExploreFilters {
  query: string;
  pilar: Pilar | "todos";
  instrumento: Instrumento | "todos_inst";
  modo: Modo | "todos";
  nivel: Nivel | 0;
  estilo: Estilo | "todos";
  autor: string;
  status: "todos" | "pendientes" | "estudiadas" | "guardadas";
  groupBy: GroupBy;
  sortBy: SortBy;
}

interface ExploreViewProps {
  filters: ExploreFilters;
  onChangeFilters: (next: ExploreFilters) => void;
  completedIds: Set<string>;
  bookmarkedIds: Set<string>;
  onToggleComplete: (id: string) => void;
  onToggleBookmark: (id: string) => void;
  onOpenSection: (id: string, contextList: string[]) => void;
}

function norm(s: string): string {
  return s
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "");
}

const DEFAULT_FILTERS: ExploreFilters = {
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

export function ExploreView({
  filters,
  onChangeFilters,
  completedIds,
  bookmarkedIds,
  onToggleComplete,
  onToggleBookmark,
  onOpenSection
}: ExploreViewProps) {
  const update = <K extends keyof ExploreFilters>(key: K, value: ExploreFilters[K]) => {
    onChangeFilters({ ...filters, [key]: value });
  };

  const hasActiveFilter =
    filters.query.trim() !== "" ||
    filters.pilar !== "todos" ||
    filters.instrumento !== "todos_inst" ||
    filters.modo !== "todos" ||
    filters.nivel !== 0 ||
    filters.estilo !== "todos" ||
    filters.autor !== "" ||
    filters.status !== "todos";

  const filtered = useMemo(() => {
    const q = norm(filters.query.trim());
    const list = ALL_SECTIONS.filter((s) => {
      if (filters.pilar !== "todos" && s.pilar !== filters.pilar) return false;
      if (filters.instrumento !== "todos_inst") {
        if (filters.instrumento === "todos") {
          if (!s.instrumento.includes("todos")) return false;
        } else if (!s.instrumento.includes(filters.instrumento) && !s.instrumento.includes("todos")) {
          return false;
        }
      }
      if (filters.modo !== "todos" && s.modo !== filters.modo) return false;
      if (filters.nivel !== 0 && s.nivel !== filters.nivel) return false;
      if (filters.estilo !== "todos" && !s.estilo.includes(filters.estilo)) return false;
      if (filters.autor !== "" && s.autor !== filters.autor) return false;
      if (filters.status === "pendientes" && completedIds.has(s.id)) return false;
      if (filters.status === "estudiadas" && !completedIds.has(s.id)) return false;
      if (filters.status === "guardadas" && !bookmarkedIds.has(s.id)) return false;
      if (q) {
        const hay = norm(`${s.titulo} ${s.id} ${s.resumen} ${s.autor} ${s.tags.join(" ")} ${s.categoriaOriginal}`);
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    const sorted = [...list];
    sorted.sort((a, b) => {
      if (filters.sortBy === "nivel_asc") {
        return a.nivel - b.nivel || a.titulo.localeCompare(b.titulo, "es");
      }
      if (filters.sortBy === "nivel_desc") {
        return b.nivel - a.nivel || a.titulo.localeCompare(b.titulo, "es");
      }
      if (filters.sortBy === "titulo") {
        return a.titulo.localeCompare(b.titulo, "es");
      }
      if (filters.sortBy === "autor") {
        return a.autor.localeCompare(b.autor, "es") || a.titulo.localeCompare(b.titulo, "es");
      }
      return a.orderIndex - b.orderIndex;
    });
    return sorted;
  }, [filters, completedIds, bookmarkedIds]);

  const orderedIds = useMemo(() => filtered.map((s) => s.id), [filtered]);

  const groups = useMemo(() => {
    if (filters.groupBy === "none") {
      return [{ key: "all", label: "Todas las secciones", desc: "", items: filtered }];
    }

    const map = new Map<string, { key: string; label: string; desc: string; items: FullSection[] }>();

    if (filters.groupBy === "pilar") {
      for (const p of PILAR_ORDER) {
        map.set(p, { key: p, label: PILAR_LABELS[p].label, desc: PILAR_LABELS[p].desc, items: [] });
      }
      for (const s of filtered) map.get(s.pilar)?.items.push(s);
      return Array.from(map.values()).filter((g) => g.items.length > 0);
    }

    if (filters.groupBy === "nivel") {
      const levels: Nivel[] = [1, 2, 3];
      for (const lv of levels) {
        map.set(String(lv), {
          key: String(lv),
          label: `Nivel ${lv} · ${NIVEL_LABELS[lv]}`,
          desc: "",
          items: []
        });
      }
      for (const s of filtered) map.get(String(s.nivel))?.items.push(s);
      return Array.from(map.values()).filter((g) => g.items.length > 0);
    }

    if (filters.groupBy === "instrumento") {
      const order: Instrumento[] = ["piano", "guitarra", "bajo", "vientos", "cuerdas", "percusion", "todos"];
      for (const inst of order) {
        map.set(inst, {
          key: inst,
          label: inst === "todos" ? "Transversal / Todos los instrumentos" : INSTRUMENTO_LABELS[inst],
          desc: "",
          items: []
        });
      }
      for (const s of filtered) {
        const primary = s.instrumento[0];
        map.get(primary)?.items.push(s);
      }
      return Array.from(map.values()).filter((g) => g.items.length > 0);
    }

    // Group by author
    for (const s of filtered) {
      if (!map.has(s.autor)) {
        map.set(s.autor, { key: s.autor, label: s.autor, desc: "", items: [] });
      }
      map.get(s.autor)?.items.push(s);
    }
    return Array.from(map.values()).sort((a, b) => a.label.localeCompare(b.label, "es"));
  }, [filtered, filters.groupBy]);

  return (
    <div className="max-w-[1280px] mx-auto px-5 md:px-8 pt-10 pb-20">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-line">
        <div>
          <h1 className="font-display text-3xl md:text-4xl font-semibold tracking-tight text-ink">
            Explorar biblioteca
          </h1>
          <p className="mt-2 text-sm md:text-[15px] text-muted">
            Las {ALL_SECTIONS.length} secciones clasificadas (incluyendo los 7 volúmenes de Bergonzi), filtrables y ordenables por pilar, instrumento, nivel, modo, estilo o autor.
          </p>
        </div>
        <p className="text-sm text-muted tabular-nums whitespace-nowrap shrink-0">
          Mostrando <strong className="text-ink font-semibold">{filtered.length}</strong> de {ALL_SECTIONS.length}
        </p>
      </div>

      {/* Interactive Filter Controls */}
      <div className="py-5 space-y-4 border-b border-line">
        {/* Row 1: Search + Pilar tabs */}
        <div className="flex flex-col lg:flex-row lg:items-center gap-4">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
            <input
              type="text"
              value={filters.query}
              onChange={(e) => update("query", e.target.value)}
              placeholder="Filtrar por título, autor, concepto o ID…"
              className="w-full pl-9 pr-3 py-2 text-sm bg-surface border border-line rounded-lg text-ink placeholder:text-muted focus:border-accent focus:outline-none"
            />
          </div>

          <div className="flex items-center gap-1 p-1 bg-subtle rounded-lg overflow-x-auto no-scrollbar">
            <button
              type="button"
              onClick={() => update("pilar", "todos")}
              className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                filters.pilar === "todos"
                  ? "bg-surface text-ink shadow-xs"
                  : "text-muted hover:text-ink"
              }`}
            >
              Todos
            </button>
            {PILAR_ORDER.map((p) => {
              const shortLabel = PILAR_LABELS[p].label.split(" ")[0];
              return (
                <button
                  key={p}
                  type="button"
                  onClick={() => update("pilar", p)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                    filters.pilar === p
                      ? "bg-surface text-accent font-semibold shadow-xs"
                      : "text-muted hover:text-ink"
                  }`}
                >
                  {shortLabel}
                </button>
              );
            })}
          </div>
        </div>

        {/* Row 2: Facet dropdowns + Mode segmented toggle + Grouping & Sort */}
        <div className="flex flex-wrap items-center gap-3">
          <label className="sr-only" htmlFor="filter-inst">Instrumento</label>
          <select
            id="filter-inst"
            value={filters.instrumento}
            onChange={(e) => update("instrumento", e.target.value as ExploreFilters["instrumento"])}
            className="px-3 py-2 text-xs font-medium bg-surface border border-line rounded-lg text-ink cursor-pointer"
          >
            <option value="todos_inst">Instrumento: Todos</option>
            <option value="piano">Piano</option>
            <option value="guitarra">Guitarra</option>
            <option value="bajo">Bajo</option>
            <option value="vientos">Vientos</option>
            <option value="cuerdas">Cuerdas</option>
            <option value="percusion">Percusión</option>
            <option value="todos">Solo transversales</option>
          </select>

          <label className="sr-only" htmlFor="filter-nivel">Nivel</label>
          <select
            id="filter-nivel"
            value={filters.nivel}
            onChange={(e) => update("nivel", Number(e.target.value) as Nivel | 0)}
            className="px-3 py-2 text-xs font-medium bg-surface border border-line rounded-lg text-ink cursor-pointer"
          >
            <option value={0}>Nivel: Todos</option>
            <option value={1}>1 · Básico</option>
            <option value={2}>2 · Intermedio</option>
            <option value={3}>3 · Avanzado</option>
          </select>

          <label className="sr-only" htmlFor="filter-estilo">Estilo</label>
          <select
            id="filter-estilo"
            value={filters.estilo}
            onChange={(e) => update("estilo", e.target.value as Estilo | "todos")}
            className="px-3 py-2 text-xs font-medium bg-surface border border-line rounded-lg text-ink cursor-pointer"
          >
            <option value="todos">Estilo: Todos</option>
            {(Object.keys(ESTILO_LABELS) as Estilo[]).map((es) => (
              <option key={es} value={es}>
                {ESTILO_LABELS[es]}
              </option>
            ))}
          </select>

          <label className="sr-only" htmlFor="filter-autor">Autor</label>
          <select
            id="filter-autor"
            value={filters.autor}
            onChange={(e) => update("autor", e.target.value)}
            className="px-3 py-2 text-xs font-medium bg-surface border border-line rounded-lg text-ink cursor-pointer max-w-[180px]"
          >
            <option value="">Autor: Todos</option>
            {UNIQUE_AUTHORS.map((a) => (
              <option key={a} value={a}>
                {a}
              </option>
            ))}
          </select>

          {/* Modo segmented */}
          <div className="flex items-center gap-0.5 p-0.5 bg-subtle rounded-lg">
            {(["todos", "practica", "lectura"] as const).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => update("modo", m)}
                className={`px-2.5 py-1.5 text-xs font-medium rounded-md whitespace-nowrap cursor-pointer transition-colors ${
                  filters.modo === m
                    ? "bg-surface text-ink shadow-xs"
                    : "text-muted hover:text-ink"
                }`}
              >
                {m === "todos" ? "Ambos modos" : m === "practica" ? "Práctica" : "Lectura"}
              </button>
            ))}
          </div>

          <label className="sr-only" htmlFor="filter-status">Progreso</label>
          <select
            id="filter-status"
            value={filters.status}
            onChange={(e) => update("status", e.target.value as ExploreFilters["status"])}
            className="px-3 py-2 text-xs font-medium bg-surface border border-line rounded-lg text-ink cursor-pointer"
          >
            <option value="todos">Estado: Todas</option>
            <option value="pendientes">Pendientes</option>
            <option value="estudiadas">Estudiadas</option>
            <option value="guardadas">Guardadas</option>
          </select>

          <div className="lg:ml-auto flex flex-wrap items-center gap-2">
            <label className="sr-only" htmlFor="group-by">Agrupar por</label>
            <select
              id="group-by"
              value={filters.groupBy}
              onChange={(e) => update("groupBy", e.target.value as GroupBy)}
              className="px-3 py-2 text-xs font-medium bg-surface border border-line rounded-lg text-ink cursor-pointer"
            >
              <option value="pilar">Agrupar: Pilar</option>
              <option value="nivel">Agrupar: Nivel</option>
              <option value="instrumento">Agrupar: Instrumento</option>
              <option value="autor">Agrupar: Autor</option>
              <option value="none">Sin agrupar</option>
            </select>

            <label className="sr-only" htmlFor="sort-by">Ordenar por</label>
            <select
              id="sort-by"
              value={filters.sortBy}
              onChange={(e) => update("sortBy", e.target.value as SortBy)}
              className="px-3 py-2 text-xs font-medium bg-surface border border-line rounded-lg text-ink cursor-pointer"
            >
              <option value="pedagogico">Orden: Pedagógico</option>
              <option value="nivel_asc">Orden: Nivel 1 → 3</option>
              <option value="nivel_desc">Orden: Nivel 3 → 1</option>
              <option value="titulo">Orden: Título A–Z</option>
              <option value="autor">Orden: Autor A–Z</option>
            </select>

            {hasActiveFilter && (
              <button
                type="button"
                onClick={() => onChangeFilters({ ...DEFAULT_FILTERS, groupBy: filters.groupBy, sortBy: filters.sortBy })}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-accent hover:bg-accent-soft rounded-lg transition-colors whitespace-nowrap cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Limpiar</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Results list */}
      {filtered.length === 0 ? (
        <div className="py-20 text-center">
          <p className="font-display text-xl text-ink">Sin secciones para estos filtros</p>
          <p className="mt-2 text-sm text-muted">Probá quitar algún filtro o buscar otro término.</p>
          <button
            type="button"
            onClick={() => onChangeFilters(DEFAULT_FILTERS)}
            className="mt-5 px-4 py-2 text-xs font-semibold text-white bg-accent hover:bg-accent-hover rounded-lg cursor-pointer"
          >
            Mostrar las {ALL_SECTIONS.length} secciones
          </button>
        </div>
      ) : (
        <div className="mt-8 space-y-12">
          {groups.map((group) => (
            <section key={group.key}>
              <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-1 pb-3 border-b border-ink/15">
                <div>
                  <h2 className="font-display text-xl md:text-2xl font-semibold text-ink">
                    {group.label}
                  </h2>
                  {group.desc && <p className="text-xs md:text-sm text-muted mt-0.5">{group.desc}</p>}
                </div>
                <span className="font-mono text-xs text-muted tabular-nums shrink-0">
                  {group.items.length} {group.items.length === 1 ? "sección" : "secciones"}
                </span>
              </div>

              <div className="divide-y divide-line">
                {group.items.map((sec) => {
                  const isDone = completedIds.has(sec.id);
                  const isSaved = bookmarkedIds.has(sec.id);
                  const instText = sec.instrumento.map((i) => INSTRUMENTO_LABELS[i]).join(", ");

                  return (
                    <div
                      key={sec.id}
                      className="py-4 px-2 -mx-2 rounded-lg hover:bg-surface transition-colors flex items-start justify-between gap-4 group"
                    >
                      <button
                        type="button"
                        onClick={() => onOpenSection(sec.id, orderedIds)}
                        className="flex-1 min-w-0 text-left cursor-pointer"
                      >
                        <div className="flex items-baseline gap-2.5">
                          <h3
                            className={`text-[15px] font-semibold leading-snug group-hover:text-accent transition-colors ${
                              isDone ? "text-muted" : "text-ink"
                            }`}
                          >
                            {sec.titulo}
                          </h3>
                        </div>
                        <p className="mt-1 text-sm text-muted leading-relaxed">
                          {sec.resumen}
                        </p>
                        {/* Clean unboxed metadata (zero pills) */}
                        <p className="mt-1.5 text-xs text-muted flex flex-wrap items-center gap-x-2 gap-y-0.5">
                          <span className={sec.nivel === 3 ? "text-ink font-medium" : ""}>
                            {NIVEL_LABELS[sec.nivel]}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>{sec.modo === "practica" ? "Práctica" : "Lectura"}</span>
                          <span aria-hidden="true">·</span>
                          <span>{instText}</span>
                          <span aria-hidden="true">·</span>
                          <span>{sec.autor}</span>
                          {sec.vol && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="text-accent font-medium">Vol. {sec.vol}</span>
                            </>
                          )}
                          <span aria-hidden="true">·</span>
                          <span className="font-mono text-[11px]">{sec.id}</span>
                        </p>
                      </button>

                      <div className="flex items-center gap-1 shrink-0 pt-0.5">
                        <button
                          type="button"
                          onClick={() => onToggleComplete(sec.id)}
                          aria-label={isDone ? `Desmarcar ${sec.titulo} como estudiada` : `Marcar ${sec.titulo} como estudiada`}
                          title={isDone ? "Estudiada" : "Marcar como estudiada"}
                          className={`w-9 h-9 inline-flex items-center justify-center rounded-lg transition-colors cursor-pointer ${
                            isDone
                              ? "text-accent bg-accent-soft"
                              : "text-muted hover:text-ink hover:bg-subtle"
                          }`}
                        >
                          <Check className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onToggleBookmark(sec.id)}
                          aria-label={isSaved ? `Quitar ${sec.titulo} de guardados` : `Guardar ${sec.titulo}`}
                          title={isSaved ? "Guardada" : "Guardar"}
                          className={`w-9 h-9 inline-flex items-center justify-center rounded-lg transition-colors cursor-pointer ${
                            isSaved
                              ? "text-accent bg-accent-soft"
                              : "text-muted hover:text-ink hover:bg-subtle"
                          }`}
                        >
                          <Bookmark className="w-4 h-4" fill={isSaved ? "currentColor" : "none"} />
                        </button>
                        <button
                          type="button"
                          onClick={() => onOpenSection(sec.id, orderedIds)}
                          aria-label={`Abrir ${sec.titulo}`}
                          className="hidden sm:inline-flex w-9 h-9 items-center justify-center rounded-lg text-muted hover:text-accent hover:bg-subtle transition-colors cursor-pointer"
                        >
                          <ArrowRight className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
