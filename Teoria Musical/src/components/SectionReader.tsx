import { ArrowLeft, ArrowRight, Bookmark, Check, BookOpen } from "lucide-react";
import {
  ESTILO_LABELS,
  INSTRUMENTO_LABELS,
  NIVEL_LABELS,
  PILAR_LABELS,
  type RutaEstudio
} from "../data/navMap";
import { GLOSSARY_MAP, SECTION_BY_ID } from "../lib/data";

interface SectionReaderProps {
  sectionId: string;
  contextList: string[];
  activeRoute: RutaEstudio | null;
  completedIds: Set<string>;
  bookmarkedIds: Set<string>;
  onBack: () => void;
  onToggleComplete: (id: string) => void;
  onToggleBookmark: (id: string) => void;
  onOpenSection: (id: string, list?: string[], route?: RutaEstudio | null) => void;
  onOpenConcept: (conceptId: string) => void;
}

function renderFormattedContent(raw: string) {
  if (!raw || !raw.trim()) {
    return (
      <p className="text-sm text-muted italic">
        Esta sección funciona principalmente como módulo visual/interactivo dentro del explorador original.
      </p>
    );
  }

  const lines = raw.split("\n");
  const blocks: Array<{ type: "h" | "p" | "li" | "hr" | "ex"; text: string }> = [];

  for (const l of lines) {
    const t = l.trim();
    if (!t) continue;
    if (t === "---") {
      blocks.push({ type: "hr", text: "" });
    } else if (/^#{1,4}\s+/.test(t)) {
      blocks.push({ type: "h", text: t.replace(/^#{1,4}\s+/, "") });
    } else if (t.startsWith("✏️") || t.startsWith("Ejercicio")) {
      blocks.push({ type: "ex", text: t });
    } else if (/^[-•]\s+/.test(t)) {
      blocks.push({ type: "li", text: t.replace(/^[-•]\s+/, "") });
    } else {
      blocks.push({ type: "p", text: t });
    }
  }

  const formatInline = (txt: string) => {
    // Strip markdown bold **...** into real <strong> safely (no raw HTML injection)
    const parts = txt.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
    return parts.map((part, idx) => {
      if (part.startsWith("**") && part.endsWith("**")) {
        return (
          <strong key={idx} className="font-semibold text-ink">
            {part.slice(2, -2)}
          </strong>
        );
      }
      if (part.startsWith("`") && part.endsWith("`")) {
        return (
          <code key={idx} className="font-mono text-[0.9em] text-accent">
            {part.slice(1, -1)}
          </code>
        );
      }
      return <span key={idx}>{part}</span>;
    });
  };

  return (
    <div className="space-y-4">
      {blocks.map((b, idx) => {
        if (b.type === "hr") {
          return <hr key={idx} className="border-line my-6" />;
        }
        if (b.type === "h") {
          return (
            <h3 key={idx} className="font-display text-xl font-semibold text-ink pt-4">
              {formatInline(b.text)}
            </h3>
          );
        }
        if (b.type === "ex") {
          return (
            <div
              key={idx}
              className="p-4 bg-accent-soft/70 border border-accent/20 rounded-lg text-[15px] leading-relaxed text-ink"
            >
              {formatInline(b.text)}
            </div>
          );
        }
        if (b.type === "li") {
          return (
            <div key={idx} className="flex items-start gap-2.5 text-[15px] leading-relaxed text-ink/90 pl-1">
              <span className="mt-2.5 w-1 h-1 rounded-full bg-muted shrink-0" aria-hidden="true" />
              <p className="min-w-0 flex-1">{formatInline(b.text)}</p>
            </div>
          );
        }
        return (
          <p key={idx} className="text-[15px] leading-[1.72] text-ink/90">
            {formatInline(b.text)}
          </p>
        );
      })}
    </div>
  );
}

export function SectionReader({
  sectionId,
  contextList,
  activeRoute,
  completedIds,
  bookmarkedIds,
  onBack,
  onToggleComplete,
  onToggleBookmark,
  onOpenSection,
  onOpenConcept
}: SectionReaderProps) {
  const sec = SECTION_BY_ID[sectionId];
  if (!sec) return null;

  const isDone = completedIds.has(sec.id);
  const isSaved = bookmarkedIds.has(sec.id);

  const navIds = activeRoute ? activeRoute.pasos : contextList;
  const idx = navIds.indexOf(sec.id);
  const prevId = idx > 0 ? navIds[idx - 1] : null;
  const nextId = idx >= 0 && idx < navIds.length - 1 ? navIds[idx + 1] : null;
  const prevSec = prevId ? SECTION_BY_ID[prevId] : null;
  const nextSec = nextId ? SECTION_BY_ID[nextId] : null;

  const allConceptIds = Array.from(
    new Set([...sec.tags, ...(sec.citations?.conceptIds ?? [])])
  ).filter((c) => GLOSSARY_MAP[c]);

  return (
    <div className="max-w-[1280px] mx-auto px-5 md:px-8 pt-8 pb-20">
      {/* Breadcrumb bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-line">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 text-sm font-medium text-muted hover:text-ink cursor-pointer transition-colors"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>{activeRoute ? `Volver (${activeRoute.titulo})` : "Volver al listado"}</span>
        </button>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onToggleBookmark(sec.id)}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg border transition-colors cursor-pointer ${
              isSaved
                ? "bg-accent-soft border-accent/25 text-accent"
                : "bg-surface border-line text-ink hover:border-ink/30"
            }`}
          >
            <Bookmark className="w-3.5 h-3.5" fill={isSaved ? "currentColor" : "none"} />
            <span>{isSaved ? "Guardada" : "Guardar"}</span>
          </button>

          <button
            type="button"
            onClick={() => onToggleComplete(sec.id)}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
              isDone
                ? "bg-accent-soft text-accent border border-accent/25"
                : "bg-accent text-white hover:bg-accent-hover"
            }`}
          >
            <Check className="w-3.5 h-3.5" />
            <span>{isDone ? "Estudiada" : "Marcar como estudiada"}</span>
          </button>
        </div>
      </div>

      {/* Main reading grid */}
      <div className="pt-8 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12">
        {/* Reading column */}
        <article className="lg:col-span-8 min-w-0">
          {activeRoute && (
            <p className="text-xs font-medium text-accent mb-2">
              Ruta: {activeRoute.titulo} · Paso {idx + 1} de {activeRoute.pasos.length}
            </p>
          )}

          <p className="text-xs text-muted flex flex-wrap items-center gap-x-2 gap-y-1">
            <span>{PILAR_LABELS[sec.pilar].label}</span>
            <span aria-hidden="true">·</span>
            <span>Nivel {sec.nivel} ({NIVEL_LABELS[sec.nivel]})</span>
            <span aria-hidden="true">·</span>
            <span>{sec.modo === "practica" ? "Práctica" : "Lectura"}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono">{sec.id}</span>
          </p>

          <h1 className="mt-3 font-display text-3xl md:text-[2.4rem] font-semibold leading-[1.12] tracking-tight text-ink text-balance">
            {sec.titulo}
          </h1>

          <p className="mt-4 text-base md:text-lg leading-relaxed text-muted max-w-[65ch]">
            {sec.resumen}
          </p>

          <div className="mt-8 pt-8 border-t border-line max-w-[68ch]">
            {renderFormattedContent(sec.content)}
          </div>

          {/* Prev / Next Navigation */}
          <nav
            aria-label="Navegación entre secciones"
            className="mt-12 pt-8 border-t border-line grid grid-cols-1 sm:grid-cols-2 gap-4"
          >
            {prevSec ? (
              <button
                type="button"
                onClick={() => onOpenSection(prevSec.id, contextList, activeRoute)}
                className="p-4 text-left bg-surface border border-line rounded-xl hover:border-ink/30 transition-colors cursor-pointer group"
              >
                <span className="inline-flex items-center gap-1.5 text-xs text-muted">
                  <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                  Anterior
                </span>
                <p className="mt-1 text-sm font-semibold text-ink group-hover:text-accent transition-colors truncate">
                  {prevSec.titulo}
                </p>
              </button>
            ) : (
              <div />
            )}

            {nextSec ? (
              <button
                type="button"
                onClick={() => onOpenSection(nextSec.id, contextList, activeRoute)}
                className="p-4 text-left sm:text-right bg-surface border border-line rounded-xl hover:border-ink/30 transition-colors cursor-pointer group"
              >
                <span className="inline-flex items-center gap-1.5 text-xs text-muted">
                  Siguiente
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </span>
                <p className="mt-1 text-sm font-semibold text-ink group-hover:text-accent transition-colors truncate">
                  {nextSec.titulo}
                </p>
              </button>
            ) : (
              <div />
            )}
          </nav>
        </article>

        {/* Quiet sidebar metadata & cross-links */}
        <aside className="lg:col-span-4 space-y-8">
          <div className="bg-surface border border-line rounded-xl p-6 space-y-4">
            <h2 className="text-xs font-semibold text-ink tracking-wide">Ficha de la sección</h2>
            <dl className="space-y-3 text-sm divide-y divide-line">
              <div className="pt-2 first:pt-0 flex justify-between gap-4">
                <dt className="text-muted">Autor principal</dt>
                <dd className="text-ink font-medium text-right">{sec.autor}</dd>
              </div>
              <div className="pt-3 flex justify-between gap-4">
                <dt className="text-muted">Instrumento</dt>
                <dd className="text-ink text-right">
                  {sec.instrumento.map((i) => INSTRUMENTO_LABELS[i]).join(", ")}
                </dd>
              </div>
              <div className="pt-3 flex justify-between gap-4">
                <dt className="text-muted">Estilo</dt>
                <dd className="text-ink text-right">
                  {sec.estilo.map((e) => ESTILO_LABELS[e]).join(", ")}
                </dd>
              </div>
              <div className="pt-3 flex justify-between gap-4">
                <dt className="text-muted">Categoría original</dt>
                <dd className="text-ink text-right">{sec.categoriaOriginal}</dd>
              </div>
            </dl>
          </div>

          {allConceptIds.length > 0 && (
            <div className="bg-surface border border-line rounded-xl p-6">
              <h2 className="text-xs font-semibold text-ink tracking-wide mb-3">
                Conceptos relacionados
              </h2>
              <ul className="divide-y divide-line">
                {allConceptIds.map((cid) => (
                  <li key={cid} className="py-2.5 first:pt-0 last:pb-0">
                    <button
                      type="button"
                      onClick={() => onOpenConcept(cid)}
                      className="text-left w-full group cursor-pointer"
                    >
                      <p className="text-sm font-semibold text-accent group-hover:underline">
                        {cid}
                      </p>
                      <p className="text-xs text-muted mt-0.5 leading-relaxed">
                        {GLOSSARY_MAP[cid]}
                      </p>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {sec.citations && (sec.citations.books.length > 0 || sec.citations.citas.length > 0) && (
            <div className="bg-surface border border-line rounded-xl p-6">
              <h2 className="text-xs font-semibold text-ink tracking-wide mb-3 inline-flex items-center gap-1.5">
                <BookOpen className="w-3.5 h-3.5 text-muted" aria-hidden="true" />
                <span>Fuentes citadas</span>
              </h2>
              <ul className="space-y-2 text-xs text-muted leading-relaxed">
                {sec.citations.books.map((book, idx) => (
                  <li key={idx} className="text-ink/85">
                    {book}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
