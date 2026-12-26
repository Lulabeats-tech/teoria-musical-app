import { useEffect, useMemo, useRef, useState } from "react";
import { Search, X, ArrowRight, BookOpen, User, Sparkles, Layers, FileText } from "lucide-react";
import { getAllSearchIndexItems } from "../catalog/projections/searchIndex";
import { SearchIndexItem, NodeType } from "../catalog/schema";
import {
  getHydratedBookStatuses,
  getHydratedConceptGraph,
} from "../lib/conceptGraphEngine";

interface QuickSearchModalProps {
  open: boolean;
  onClose: () => void;
  onOpenSection: (id: string) => void;
  onOpenConcept: (conceptId: string) => void;
  onOpenAuthor?: (author: string) => void;
  onOpenBook?: (bookId: string, secId?: string) => void;
}

function norm(s: string): string {
  return (s || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "");
}

type FilterChip = "todos" | "concept" | "section" | "author" | "work" | "standard" | "material";

const CHIPS: Array<{ id: FilterChip; label: string }> = [
  { id: "todos", label: "Todos" },
  { id: "concept", label: "Conceptos" },
  { id: "section", label: "Secciones" },
  { id: "author", label: "Autores" },
  { id: "work", label: "Libros" },
  { id: "standard", label: "Estándares" },
  { id: "material", label: "Materiales" }
];

export function QuickSearchModal({
  open,
  onClose,
  onOpenSection,
  onOpenConcept,
  onOpenAuthor,
  onOpenBook
}: QuickSearchModalProps) {
  const [query, setQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [activeChip, setActiveChip] = useState<FilterChip>("todos");
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setTimeout(() => inputRef.current?.focus(), 40);
    } else {
      setQuery("");
      setDebouncedQuery("");
      setActiveChip("todos");
    }
  }, [open]);

  useEffect(() => {
    if (!query.trim()) {
      setDebouncedQuery("");
      return;
    }
    const tid = window.setTimeout(() => setDebouncedQuery(query), 150);
    return () => window.clearTimeout(tid);
  }, [query]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  const [v2ExtraItems, setV2ExtraItems] = useState<SearchIndexItem[]>([]);

  useEffect(() => {
    if (!open || v2ExtraItems.length > 0) return;
    let active = true;
    void Promise.all([getHydratedConceptGraph(), getHydratedBookStatuses()]).then(
      ([graph, books]) => {
        if (!active) return;
        const baseItems = getAllSearchIndexItems();
        const existingTitles = new Set(baseItems.map((i) => norm(i.title)));
        const existingIds = new Set(baseItems.map((i) => i.id));
        const extras: SearchIndexItem[] = [];

        for (const c of graph.nodes) {
          if (!existingIds.has(c.id) && !existingTitles.has(norm(c.title))) {
            extras.push({
              id: c.id,
              nodeType: "concept",
              title: c.title,
              subtitle: c.description,
              breadcrumbs: ["Conceptos v2.0", c.category],
              normalizedText: norm(
                `${c.title} ${c.description} ${c.aliases.join(" ")} ${c.tags.join(" ")}`
              ),
              conceptId: c.id,
            });
          }
        }

        for (const b of books) {
          if (!existingTitles.has(norm(b.title))) {
            extras.push({
              id: `v2book-${b.sourceId}`,
              nodeType: "work",
              title: b.title,
              subtitle: `${b.author} · ${b.status === "linked" ? `${b.linkedConcepts} concepto(s)` : "Referencia teórica"}`,
              breadcrumbs: ["Biblioteca 411 libros", b.author],
              normalizedText: norm(`${b.author} ${b.title} ${b.sourceId}`),
              conceptId: b.linkedConceptIds?.[0],
            });
          }
        }

        setV2ExtraItems(extras);
      }
    );
    return () => {
      active = false;
    };
  }, [open, v2ExtraItems.length]);

  const indexedItems = useMemo(
    () =>
      [...getAllSearchIndexItems(), ...v2ExtraItems].map((item) => ({
        item,
        normTitle: norm(item.title),
      })),
    [v2ExtraItems]
  );
  const allItemsCount = indexedItems.length;

  const filteredItems = useMemo(() => {
    const q = norm(debouncedQuery.trim());
    const results: SearchIndexItem[] = [];
    for (let i = 0; i < indexedItems.length; i++) {
      const { item, normTitle } = indexedItems[i];
      if (activeChip !== "todos" && item.nodeType !== activeChip) {
        continue;
      }
      if (!q || item.normalizedText.includes(q) || normTitle.includes(q)) {
        results.push(item);
        if (results.length >= 30) break;
      }
    }
    return results;
  }, [indexedItems, debouncedQuery, activeChip]);

  if (!open) return null;

  const handleSelectItem = (item: SearchIndexItem) => {
    if (item.nodeType === "author" && onOpenAuthor) {
      onOpenAuthor(item.title || item.id);
    } else if (
      (item.nodeType === "work" ||
        item.nodeType === "volume" ||
        item.nodeType === "series" ||
        item.nodeType === "chapter") &&
      item.bookId &&
      onOpenBook
    ) {
      onOpenBook(item.bookId, item.sectionId);
    } else if (item.sectionId || item.nodeType === "section") {
      onOpenSection(item.sectionId || item.id);
    } else if (item.bookId && onOpenBook) {
      onOpenBook(item.bookId);
    } else if (item.conceptId || item.nodeType === "concept" || item.nodeType === "glossaryTerm") {
      onOpenConcept(item.conceptId || item.id);
    } else {
      onOpenConcept(item.id);
    }
    onClose();
  };

  const getNodeIcon = (type: NodeType) => {
    switch (type) {
      case "concept":
      case "glossaryTerm":
        return <Sparkles className="w-4 h-4 text-accent shrink-0" />;
      case "author":
        return <User className="w-4 h-4 text-emerald-500 shrink-0" />;
      case "work":
      case "series":
      case "volume":
      case "chapter":
        return <BookOpen className="w-4 h-4 text-blue-500 shrink-0" />;
      case "standard":
        return <Layers className="w-4 h-4 text-purple-500 shrink-0" />;
      default:
        return <FileText className="w-4 h-4 text-amber-500 shrink-0" />;
    }
  };

  return (
    <div
      className="fixed inset-0 z-[70] flex items-start justify-center pt-[8vh] px-4 bg-ink/50 backdrop-blur-[3px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Buscador inteligente unificado"
    >
      <div
        className="w-full max-w-2xl bg-surface border border-line rounded-xl overflow-hidden shadow-2xl flex flex-col max-h-[82vh]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 px-4 py-3.5 border-b border-line bg-subtle/40">
          <Search className="w-4 h-4 text-muted shrink-0" aria-hidden="true" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={`Buscar en ${allItemsCount} elementos del catálogo unificado…`}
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

        {/* Filter Chips */}
        <div className="flex items-center gap-1.5 px-4 py-2 border-b border-line overflow-x-auto bg-surface">
          {CHIPS.map((chip) => (
            <button
              key={chip.id}
              type="button"
              onClick={() => setActiveChip(chip.id)}
              className={`px-3 py-1 rounded-full text-xs font-medium cursor-pointer transition-colors whitespace-nowrap ${
                activeChip === chip.id
                  ? "bg-accent text-white shadow-xs"
                  : "bg-subtle text-muted hover:text-ink hover:bg-subtle/80"
              }`}
            >
              {chip.label}
            </button>
          ))}
        </div>

        <div className="flex-1 overflow-y-auto p-3 divide-y divide-line">
          {filteredItems.length === 0 ? (
            <div className="py-12 text-center text-sm text-muted">
              No se encontraron elementos que coincidan con la búsqueda.
            </div>
          ) : (
            <ul className="space-y-1">
              {filteredItems.map((item) => (
                <li key={`${item.nodeType}-${item.id}`}>
                  <button
                    type="button"
                    onClick={() => handleSelectItem(item)}
                    className="w-full px-3 py-2.5 rounded-lg text-left hover:bg-subtle flex items-center justify-between gap-4 cursor-pointer transition-colors group"
                  >
                    <div className="flex items-start gap-3 min-w-0">
                      <div className="mt-0.5 p-1.5 rounded-md bg-surface border border-line group-hover:border-accent/40 transition-colors">
                        {getNodeIcon(item.nodeType)}
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-ink truncate group-hover:text-accent transition-colors">
                          {item.title}
                        </p>
                        <p className="text-xs text-muted truncate mt-0.5">
                          {item.subtitle}
                        </p>
                        <p className="text-[10px] text-accent/80 font-mono mt-1">
                          {item.breadcrumbs.join(" › ")}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-1 text-xs font-medium text-muted group-hover:text-accent shrink-0">
                      <span>Abrir</span>
                      <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </div>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
