import { useMemo, useState } from "react";
import { Search, Copy, Check, Download, ArrowRight } from "lucide-react";
import { ALL_SECTIONS, BIBLIOGRAPHY, buildOrderedExportJS } from "../lib/data";
import { NIVEL_LABELS } from "../data/navMap";

interface SourcesViewProps {
  onOpenSection: (id: string) => void;
}

function norm(s: string): string {
  return s
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "");
}

export function SourcesView({ onOpenSection }: SourcesViewProps) {
  const [tab, setTab] = useState<"bib" | "secciones">("bib");
  const [query, setQuery] = useState("");
  const [copied, setCopied] = useState(false);

  const filteredBooks = useMemo(() => {
    const q = norm(query.trim());
    const list = q ? BIBLIOGRAPHY.filter((b) => norm(b).includes(q)) : BIBLIOGRAPHY;
    return list;
  }, [query]);

  const filteredSections = useMemo(() => {
    const q = norm(query.trim());
    return ALL_SECTIONS.filter((s) => {
      if (!s.citations || s.citations.books.length === 0) return false;
      if (!q) return true;
      return norm(`${s.titulo} ${s.autor} ${s.citations.books.join(" ")}`).includes(q);
    });
  }, [query]);

  const handleCopyExport = async () => {
    try {
      await navigator.clipboard.writeText(buildOrderedExportJS());
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback ignored
    }
  };

  const handleDownloadExport = () => {
    const blob = new Blob([buildOrderedExportJS()], { type: "text/javascript;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "app_nav_map_ordenado.js";
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="max-w-[1280px] mx-auto px-5 md:px-8 pt-10 pb-20">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-line">
        <div>
          <h1 className="font-display text-3xl md:text-4xl font-semibold tracking-tight text-ink">
            Bibliografía y fuentes
          </h1>
          <p className="mt-2 text-sm md:text-[15px] text-muted">
            Las {BIBLIOGRAPHY.length} obras de referencia citadas y su vinculación exacta por sección.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleCopyExport}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-ink bg-surface border border-line hover:border-ink/30 rounded-lg cursor-pointer transition-colors"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-accent" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copied ? "Copiado" : "Copiar APP_NAV_MAP"}</span>
          </button>
          <button
            type="button"
            onClick={handleDownloadExport}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-accent hover:bg-accent-hover rounded-lg cursor-pointer transition-colors"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Descargar JS ordenado</span>
          </button>
        </div>
      </div>

      {/* Controls */}
      <div className="py-5 flex flex-col sm:flex-row sm:items-center gap-4 border-b border-line">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={
              tab === "bib" ? "Buscar libro o autor…" : "Buscar sección, autor o libro citado…"
            }
            className="w-full pl-9 pr-3 py-2 text-sm bg-surface border border-line rounded-lg text-ink placeholder:text-muted focus:border-accent focus:outline-none"
          />
        </div>

        <div className="flex items-center gap-1 p-1 bg-subtle rounded-lg self-start">
          <button
            type="button"
            onClick={() => setTab("bib")}
            className={`px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer transition-colors ${
              tab === "bib" ? "bg-surface text-ink shadow-xs" : "text-muted hover:text-ink"
            }`}
          >
            Bibliografía ({BIBLIOGRAPHY.length})
          </button>
          <button
            type="button"
            onClick={() => setTab("secciones")}
            className={`px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer transition-colors ${
              tab === "secciones" ? "bg-surface text-accent font-semibold shadow-xs" : "text-muted hover:text-ink"
            }`}
          >
            Por sección
          </button>
        </div>
      </div>

      {tab === "bib" ? (
        <ul className="mt-4 divide-y divide-line columns-1 md:columns-2 gap-x-10">
          {filteredBooks.length === 0 ? (
            <p className="py-10 text-sm text-muted">Sin resultados en la bibliografía.</p>
          ) : (
            filteredBooks.map((book, idx) => (
              <li
                key={idx}
                className="py-3 text-sm text-ink/90 leading-relaxed break-inside-avoid border-b border-line"
              >
                {book}
              </li>
            ))
          )}
        </ul>
      ) : (
        <div className="mt-4 divide-y divide-line">
          {filteredSections.length === 0 ? (
            <p className="py-10 text-sm text-muted">Sin secciones con citas para ese filtro.</p>
          ) : (
            filteredSections.map((sec) => (
              <div key={sec.id} className="py-5 flex flex-col md:flex-row md:items-start gap-4">
                <button
                  type="button"
                  onClick={() => onOpenSection(sec.id)}
                  className="md:w-[38%] text-left group cursor-pointer shrink-0"
                >
                  <p className="text-[15px] font-semibold text-ink group-hover:text-accent transition-colors inline-flex items-center gap-1.5">
                    <span>{sec.titulo}</span>
                    <ArrowRight className="w-3.5 h-3.5 opacity-0 group-hover:opacity-100 transition-opacity shrink-0" />
                  </p>
                  <p className="text-xs text-muted mt-0.5">
                    {NIVEL_LABELS[sec.nivel]} · {sec.autor} · {sec.id}
                  </p>
                </button>
                <ul className="flex-1 space-y-1 text-sm text-muted">
                  {sec.citations?.books.map((b, i) => (
                    <li key={i}>{b}</li>
                  ))}
                </ul>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
