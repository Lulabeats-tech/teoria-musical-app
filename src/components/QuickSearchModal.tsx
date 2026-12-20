import { useEffect, useMemo, useRef, useState } from "react";
import { Search, X, ArrowRight } from "lucide-react";
import { NIVEL_LABELS, PILAR_LABELS } from "../data/navMap";
import { ALL_SECTIONS, GLOSSARY_LIST } from "../lib/data";

interface QuickSearchModalProps {
  open: boolean;
  onClose: () => void;
  onOpenSection: (id: string) => void;
  onOpenConcept: (conceptId: string) => void;
}

function norm(s: string): string {
  return s
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "");
}

export function QuickSearchModal({
  open,
  onClose,
  onOpenSection,
  onOpenConcept
}: QuickSearchModalProps) {
  const [query, setQuery] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setTimeout(() => inputRef.current?.focus(), 40);
    } else {
      setQuery("");
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  const { sectionHits, conceptHits } = useMemo(() => {
    const q = norm(query.trim());
    if (!q) {
      return {
        sectionHits: ALL_SECTIONS.slice(0, 8),
        conceptHits: GLOSSARY_LIST.slice(0, 6)
      };
    }
    const sHits = ALL_SECTIONS.filter((s) =>
      norm(`${s.titulo} ${s.id} ${s.autor} ${s.resumen} ${s.tags.join(" ")}`).includes(q)
    ).slice(0, 12);

    const cHits = GLOSSARY_LIST.filter((g) =>
      norm(`${g.id} ${g.def}`).includes(q)
    ).slice(0, 6);

    return { sectionHits: sHits, conceptHits: cHits };
  }, [query]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-[10vh] px-4 bg-ink/40 backdrop-blur-[2px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Buscador rápido de secciones y conceptos"
    >
      <div
        className="w-full max-w-2xl bg-surface border border-line rounded-xl overflow-hidden shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 px-4 py-3.5 border-b border-line">
          <Search className="w-4 h-4 text-muted shrink-0" aria-hidden="true" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={`Buscar entre ${ALL_SECTIONS.length} secciones, autores o ${GLOSSARY_LIST.length} conceptos…`}
            className="flex-1 bg-transparent text-sm text-ink placeholder:text-muted focus:outline-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery("")}
              className="text-xs text-muted hover:text-ink cursor-pointer px-2 py-1"
            >
              Limpiar
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar buscador"
            className="p-1.5 rounded-md text-muted hover:text-ink hover:bg-subtle cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="max-h-[62vh] overflow-y-auto divide-y divide-line">
          <div className="p-3">
            <p className="px-2 py-1 text-xs font-medium text-muted">
              {query.trim() ? `Secciones (${sectionHits.length})` : "Secciones sugeridas"}
            </p>
            {sectionHits.length === 0 ? (
              <p className="px-2 py-4 text-sm text-muted">
                No se encontraron secciones con ese término.
              </p>
            ) : (
              <ul className="mt-1 space-y-0.5">
                {sectionHits.map((s) => (
                  <li key={s.id}>
                    <button
                      type="button"
                      onClick={() => {
                        onOpenSection(s.id);
                        onClose();
                      }}
                      className="w-full px-3 py-2.5 rounded-lg text-left hover:bg-subtle flex items-center justify-between gap-4 cursor-pointer transition-colors"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-ink truncate">{s.titulo}</p>
                        <p className="text-xs text-muted truncate mt-0.5">
                          {PILAR_LABELS[s.pilar].label} · {NIVEL_LABELS[s.nivel]} · {s.autor}
                        </p>
                      </div>
                      <ArrowRight className="w-3.5 h-3.5 text-muted shrink-0" aria-hidden="true" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="p-3">
            <p className="px-2 py-1 text-xs font-medium text-muted">
              {query.trim() ? `Conceptos del glosario (${conceptHits.length})` : "Conceptos frecuentes"}
            </p>
            {conceptHits.length === 0 ? (
              <p className="px-2 py-3 text-sm text-muted">
                Sin coincidencias en el glosario.
              </p>
            ) : (
              <ul className="mt-1 space-y-0.5">
                {conceptHits.map((c) => (
                  <li key={c.id}>
                    <button
                      type="button"
                      onClick={() => {
                        onOpenConcept(c.id);
                        onClose();
                      }}
                      className="w-full px-3 py-2 rounded-lg text-left hover:bg-subtle cursor-pointer transition-colors"
                    >
                      <p className="text-sm font-medium text-accent">{c.id}</p>
                      <p className="text-xs text-muted truncate mt-0.5">{c.def}</p>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
