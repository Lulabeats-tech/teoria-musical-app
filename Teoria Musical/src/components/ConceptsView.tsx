import { useEffect, useMemo, useState } from "react";
import { Search, ArrowRight } from "lucide-react";
import { NIVEL_LABELS } from "../data/navMap";
import { GLOSSARY_LIST, SECTION_BY_ID, SECTIONS_BY_CONCEPT } from "../lib/data";

interface ConceptsViewProps {
  initialConceptId?: string | null;
  onOpenSection: (id: string, list: string[]) => void;
}

function norm(s: string): string {
  return s
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "");
}

export function ConceptsView({ initialConceptId, onOpenSection }: ConceptsViewProps) {
  const [query, setQuery] = useState("");
  const [onlyMulti, setOnlyMulti] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(initialConceptId ?? null);

  useEffect(() => {
    if (initialConceptId) {
      setSelectedId(initialConceptId);
      setQuery("");
      setOnlyMulti(false);
    }
  }, [initialConceptId]);

  const enriched = useMemo(() => {
    const q = norm(query.trim());
    return GLOSSARY_LIST.map((g) => ({
      ...g,
      sectionIds: SECTIONS_BY_CONCEPT[g.id] ?? []
    }))
      .filter((g) => {
        if (onlyMulti && g.sectionIds.length < 2) return false;
        if (q && !norm(`${g.id} ${g.def}`).includes(q)) return false;
        return true;
      })
      .sort((a, b) => a.id.localeCompare(b.id, "es"));
  }, [query, onlyMulti]);

  const activeConcept = selectedId
    ? enriched.find((c) => c.id === selectedId) ??
      GLOSSARY_LIST.map((g) => ({ ...g, sectionIds: SECTIONS_BY_CONCEPT[g.id] ?? [] })).find(
        (c) => c.id === selectedId
      ) ??
      null
    : enriched[0] ?? null;

  return (
    <div className="max-w-[1280px] mx-auto px-5 md:px-8 pt-10 pb-20">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-line">
        <div>
          <h1 className="font-display text-3xl md:text-4xl font-semibold tracking-tight text-ink">
            Glosario de conceptos
          </h1>
          <p className="mt-2 text-sm md:text-[15px] text-muted">
            Los {GLOSSARY_LIST.length} conceptos clave de la A a la Z, cruzados con todas las secciones que los abordan desde distintas miradas.
          </p>
        </div>
        <p className="text-sm text-muted tabular-nums whitespace-nowrap shrink-0">
          {enriched.length} conceptos
        </p>
      </div>

      {/* Controls */}
      <div className="py-5 flex flex-col sm:flex-row sm:items-center gap-4 border-b border-line">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar concepto o definición…"
            className="w-full pl-9 pr-3 py-2 text-sm bg-surface border border-line rounded-lg text-ink placeholder:text-muted focus:border-accent focus:outline-none"
          />
        </div>

        <div className="flex items-center gap-1 p-1 bg-subtle rounded-lg self-start">
          <button
            type="button"
            onClick={() => setOnlyMulti(false)}
            className={`px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer transition-colors ${
              !onlyMulti ? "bg-surface text-ink shadow-xs" : "text-muted hover:text-ink"
            }`}
          >
            Todos ({GLOSSARY_LIST.length})
          </button>
          <button
            type="button"
            onClick={() => setOnlyMulti(true)}
            className={`px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer transition-colors ${
              onlyMulti ? "bg-surface text-accent font-semibold shadow-xs" : "text-muted hover:text-ink"
            }`}
          >
            Con 2+ secciones
          </button>
        </div>
      </div>

      {/* Split index / detail */}
      <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-6 divide-y divide-line max-h-[68vh] overflow-y-auto pr-2">
          {enriched.length === 0 ? (
            <p className="py-10 text-sm text-muted">Ningún concepto coincide con la búsqueda.</p>
          ) : (
            enriched.map((c) => {
              const isSelected = activeConcept?.id === c.id;
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setSelectedId(c.id)}
                  className={`w-full text-left py-3.5 px-3 rounded-lg transition-colors cursor-pointer ${
                    isSelected ? "bg-accent-soft" : "hover:bg-surface"
                  }`}
                >
                  <div className="flex items-baseline justify-between gap-2">
                    <span
                      className={`font-mono text-sm font-medium ${
                        isSelected ? "text-accent" : "text-ink"
                      }`}
                    >
                      {c.id}
                    </span>
                    <span className="text-xs text-muted tabular-nums shrink-0">
                      {c.sectionIds.length} {c.sectionIds.length === 1 ? "sección" : "secciones"}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-muted leading-relaxed line-clamp-2">
                    {c.def}
                  </p>
                </button>
              );
            })
          )}
        </div>

        <aside className="lg:col-span-6 lg:sticky lg:top-24 bg-surface border border-line rounded-xl p-6 md:p-8">
          {activeConcept ? (
            <>
              <p className="font-mono text-xs text-accent">{activeConcept.id}</p>
              <h2 className="mt-2 font-display text-2xl font-semibold text-ink leading-snug">
                {activeConcept.def}
              </h2>
              <div className="mt-6 pt-5 border-t border-line">
                <p className="text-xs font-semibold text-muted mb-3 tabular-nums">
                  Secciones que desarrollan este concepto ({activeConcept.sectionIds.length})
                </p>
                {activeConcept.sectionIds.length === 0 ? (
                  <p className="text-sm text-muted">
                    Este concepto aún no tiene secciones directamente vinculadas.
                  </p>
                ) : (
                  <ul className="divide-y divide-line">
                    {activeConcept.sectionIds.map((sid) => {
                      const sec = SECTION_BY_ID[sid];
                      if (!sec) return null;
                      return (
                        <li key={sid}>
                          <button
                            type="button"
                            onClick={() => onOpenSection(sid, activeConcept.sectionIds)}
                            className="w-full py-3 flex items-center justify-between gap-3 text-left group cursor-pointer"
                          >
                            <div className="min-w-0">
                              <p className="text-sm font-medium text-ink group-hover:text-accent transition-colors truncate">
                                {sec.titulo}
                              </p>
                              <p className="text-xs text-muted mt-0.5">
                                {NIVEL_LABELS[sec.nivel]} · {sec.autor} · {sec.modo === "practica" ? "Práctica" : "Lectura"}
                              </p>
                            </div>
                            <ArrowRight
                              className="w-4 h-4 text-muted group-hover:text-accent shrink-0"
                              aria-hidden="true"
                            />
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            </>
          ) : (
            <p className="text-sm text-muted">Seleccioná un concepto de la lista.</p>
          )}
        </aside>
      </div>
    </div>
  );
}
