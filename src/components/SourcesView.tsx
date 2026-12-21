import { useEffect, useMemo, useState } from "react";
import { Search, Copy, Check, Download, ArrowRight, BookOpen, User, X } from "lucide-react";
import { ALL_SECTIONS, BIBLIOGRAPHY, SECTION_BY_ID, buildOrderedExportJS } from "../lib/data";
import { HTML_ARCHIVE } from "../data/htmlArchive";
import { NIVEL_LABELS } from "../data/navMap";
import { InstrumentFocusBar, useInstrument } from "../context/InstrumentContext";
import { classifySectionInstruments, classifySourceInstruments } from "../lib/instrumentClassification";
import { AUTHOR_CATALOG } from "../lib/authorCatalog";
import { findBookByTitleOrAuthor } from "../lib/bookCatalog";
import type { CardStudyStatus } from "../lib/storage";
import { BookCoverCard, buildBookShelf, type BookShelfSummary } from "./BookCoverCard";

interface SourcesViewProps {
  initialTab?: "estanteria" | "autores";
  completedIds?: Set<string>;
  cardStatusMap?: Record<string, CardStudyStatus>;
  onOpenSection: (id: string) => void;
  onOpenBook: (bookId: string, secId?: string) => void;
  onOpenAuthor?: (authorIdOrName: string) => void;
  onOpenConnections?: (book: string, author: string) => void;
}

function norm(s: string): string {
  return s
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "");
}

export function SourcesView({
  initialTab,
  completedIds,
  cardStatusMap,
  onOpenSection,
  onOpenBook,
  onOpenAuthor,
  onOpenConnections
}: SourcesViewProps) {
  const { focus, meta } = useInstrument();
  const [tab, setTab] = useState<
    "estanteria" | "autores" | "bib" | "citas" | "secciones" | "libros_tema" | "temas"
  >(initialTab ?? "estanteria");
  const [query, setQuery] = useState("");
  const [copied, setCopied] = useState(false);
  const [selectedBook, setSelectedBook] = useState<BookShelfSummary | null>(null);

  useEffect(() => {
    if (initialTab) setTab(initialTab);
  }, [initialTab]);

  const bookShelf = useMemo(() => buildBookShelf(), []);
  const focusShelf = useMemo(
    () =>
      bookShelf.filter((b) => {
        const secIds = b.citations.map((c) => c.secId).filter(Boolean);
        return classifySourceInstruments(`${b.book} ${b.author}`, secIds, SECTION_BY_ID).includes(focus);
      }),
    [bookShelf, focus]
  );
  const filteredShelf = useMemo(() => {
    const q = norm(query.trim());
    if (!q) return focusShelf;
    return focusShelf.filter((b) => norm(`${b.book} ${b.author}`).includes(q));
  }, [focusShelf, query]);

  useEffect(() => {
    if (selectedBook && !focusShelf.some((b) => b.book === selectedBook.book)) {
      setSelectedBook(null);
    }
  }, [focusShelf, selectedBook]);

  const uniqueMetaAuthors = useMemo(
    () => new Set(HTML_ARCHIVE.cardMeta.map((c) => c.author).filter(Boolean)).size,
    []
  );
  const uniqueMetaBooks = useMemo(
    () => new Set(HTML_ARCHIVE.cardMeta.map((c) => c.book).filter(Boolean)).size,
    []
  );

  const focusBooks = useMemo(
    () => BIBLIOGRAPHY.filter((b) => classifySourceInstruments(b, [], SECTION_BY_ID).includes(focus)),
    [focus]
  );
  const filteredBooks = useMemo(() => {
    const q = norm(query.trim());
    return q ? focusBooks.filter((b) => norm(b).includes(q)) : focusBooks;
  }, [focusBooks, query]);

  const focusAuthors = useMemo(
    () =>
      AUTHOR_CATALOG.filter((a) => a.instrumentFocuses.includes(focus)).sort((a, b) => {
        const aScore = a.bookIds.length * 10 + a.sectionIds.length + a.signatureConcepts.length * 20;
        const bScore = b.bookIds.length * 10 + b.sectionIds.length + b.signatureConcepts.length * 20;
        return bScore - aScore || a.name.localeCompare(b.name, "es");
      }),
    [focus]
  );
  const filteredAuthors = useMemo(() => {
    const q = norm(query.trim());
    if (!q) return focusAuthors;
    return focusAuthors.filter((a) =>
      norm(
        `${a.name} ${a.aliases.join(" ")} ${a.primaryInstrumentLabel} ${a.styles.join(" ")} ${a.signatureConcepts.map((s) => s.label).join(" ")}`
      ).includes(q)
    );
  }, [focusAuthors, query]);

  const focusCardMeta = useMemo(
    () =>
      HTML_ARCHIVE.cardMeta.filter((c) =>
        classifySourceInstruments(
          `${c.book} ${c.author} ${c.title} ${c.tags.join(" ")}`,
          c.secId ? [c.secId] : [],
          SECTION_BY_ID
        ).includes(focus)
      ),
    [focus]
  );
  const filteredCardMeta = useMemo(() => {
    const q = norm(query.trim());
    return focusCardMeta.filter((c) => {
      if (!q) return true;
      return norm(`${c.title} ${c.author} ${c.book} ${c.loc} ${c.secId} ${c.tags.join(" ")}`).includes(q);
    });
  }, [focusCardMeta, query]);

  const filteredSections = useMemo(() => {
    const q = norm(query.trim());
    return ALL_SECTIONS.filter((s) => {
      if (!s.citations || s.citations.books.length === 0) return false;
      if (!classifySectionInstruments(s).includes(focus)) return false;
      if (!q) return true;
      return norm(`${s.titulo} ${s.autor} ${s.citations.books.join(" ")}`).includes(q);
    });
  }, [query, focus]);

  const filteredTopics = useMemo(() => {
    const q = norm(query.trim());
    return HTML_ARCHIVE.topics.filter(([title, desc, links]) => {
      const secIds = links.map(([, target]) => (target.includes(":") ? target.split(":")[1] : target));
      const matchFocus = classifySourceInstruments(`${title} ${desc}`, secIds, SECTION_BY_ID).includes(focus);
      if (!matchFocus) return false;
      if (!q) return true;
      return norm(`${title} ${desc} ${links.map(([l]) => l).join(" ")}`).includes(q);
    });
  }, [query, focus]);

  const focusSectionBooks = useMemo(
    () =>
      HTML_ARCHIVE.sectionBooks.filter((sb) =>
        classifySourceInstruments(
          `${sb.title} ${sb.books.join(" ")}`,
          sb.sec ? [sb.sec] : [],
          SECTION_BY_ID
        ).includes(focus)
      ),
    [focus]
  );
  const filteredSectionBooks = useMemo(() => {
    const q = norm(query.trim());
    return focusSectionBooks.filter((sb) => {
      if (!q) return true;
      return norm(`${sb.sec} ${sb.title} ${sb.books.join(" ")}`).includes(q);
    });
  }, [focusSectionBooks, query]);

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
    <div className="max-w-[1440px] mx-auto px-4 md:px-6 lg:px-8 pt-6 pb-20">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-5 border-b border-line">
        <div>
          <h1 className="font-display text-2xl md:text-3xl font-semibold tracking-tight text-ink">
            Libros, portadas y citas con PDF
          </h1>
          <p className="mt-1 text-xs md:text-sm text-muted tabular-nums">
            Foco: <strong className="text-ink">{meta.label}</strong> · {focusBooks.length}/{BIBLIOGRAPHY.length} obras · {focusCardMeta.length}/{HTML_ARCHIVE.cardMeta.length} citas ({uniqueMetaBooks} libros, {uniqueMetaAuthors} autores) · {focusSectionBooks.length} mapeos sección–libro.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleCopyExport}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-ink bg-surface border border-line hover:border-ink/30 rounded-lg cursor-pointer transition-colors whitespace-nowrap shrink-0"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-accent" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copied ? "Copiado" : "Copiar APP_NAV_MAP"}</span>
          </button>
          <button
            type="button"
            onClick={handleDownloadExport}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-accent hover:bg-accent-hover rounded-lg cursor-pointer transition-colors whitespace-nowrap shrink-0"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Descargar JS ordenado</span>
          </button>
        </div>
      </div>

      {/* Instrument Focus Bar (strict isolation by specialty) */}
      <InstrumentFocusBar
        compact
        className="mt-4"
        onOpenCrossInstrument={
          onOpenConnections
            ? () =>
                onOpenConnections(
                  selectedBook?.book || `Bibliografía · ${meta.label}`,
                  selectedBook?.author || meta.physicsTag
                )
            : undefined
        }
      />

      {/* Controls */}
      <div className="py-5 flex flex-col lg:flex-row lg:items-center gap-4 border-b border-line">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={
              tab === "autores"
                ? "Buscar maestro, instrumento, estilo o concepto firma…"
                : tab === "citas"
                ? "Buscar autor, libro, capítulo o página de PDF…"
                : tab === "bib"
                ? "Buscar libro o autor…"
                : tab === "temas"
                ? "Buscar hub temático…"
                : "Buscar sección, autor o libro citado…"
            }
            className="w-full pl-9 pr-3 py-2 text-sm bg-surface border border-line rounded-lg text-ink placeholder:text-muted focus:border-accent focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center gap-1 p-1 bg-subtle rounded-lg self-start">
          <button
            type="button"
            onClick={() => setTab("estanteria")}
            className={`px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer transition-colors whitespace-nowrap shrink-0 ${
              tab === "estanteria" ? "bg-surface text-accent font-semibold shadow-xs" : "text-muted hover:text-ink"
            }`}
          >
            Portadas ({focusShelf.length})
          </button>
          <button
            type="button"
            onClick={() => setTab("autores")}
            className={`px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer transition-colors whitespace-nowrap shrink-0 ${
              tab === "autores" ? "bg-surface text-accent font-semibold shadow-xs" : "text-muted hover:text-ink"
            }`}
          >
            Estudio por Autor ({focusAuthors.length})
          </button>
          <button
            type="button"
            onClick={() => setTab("bib")}
            className={`px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer transition-colors whitespace-nowrap shrink-0 ${
              tab === "bib" ? "bg-surface text-ink shadow-xs" : "text-muted hover:text-ink"
            }`}
          >
            Bibliografía ({focusBooks.length})
          </button>
          <button
            type="button"
            onClick={() => setTab("citas")}
            className={`px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer transition-colors whitespace-nowrap shrink-0 ${
              tab === "citas" ? "bg-surface text-accent font-semibold shadow-xs" : "text-muted hover:text-ink"
            }`}
          >
            Citas con PDF ({focusCardMeta.length})
          </button>
          <button
            type="button"
            onClick={() => setTab("secciones")}
            className={`px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer transition-colors whitespace-nowrap shrink-0 ${
              tab === "secciones" ? "bg-surface text-ink shadow-xs" : "text-muted hover:text-ink"
            }`}
          >
            Por sección ({filteredSections.length})
          </button>
          <button
            type="button"
            onClick={() => setTab("libros_tema")}
            className={`px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer transition-colors whitespace-nowrap shrink-0 ${
              tab === "libros_tema" ? "bg-surface text-accent font-semibold shadow-xs" : "text-muted hover:text-ink"
            }`}
          >
            Mapa tema–libro ({focusSectionBooks.length})
          </button>
          <button
            type="button"
            onClick={() => setTab("temas")}
            className={`px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer transition-colors whitespace-nowrap shrink-0 ${
              tab === "temas" ? "bg-surface text-ink shadow-xs" : "text-muted hover:text-ink"
            }`}
          >
            Hubs ({filteredTopics.length})
          </button>
        </div>
      </div>

      {tab === "autores" ? (
        <div className="mt-6 space-y-4">
          <p className="text-xs text-muted">
            Maestros normalizados para <strong className="text-ink">{meta.label}</strong> (variantes como &ldquo;M. Levine&rdquo;/&ldquo;Mark Levine&rdquo; o &ldquo;J. Bergonzi&rdquo;/&ldquo;Jerry Bergonzi&rdquo; quedan unificadas bajo una sola ficha). Tocá cualquier autor para abrir su ruta recomendada y sus conceptos firma.
          </p>
          {filteredAuthors.length === 0 ? (
            <p className="py-10 text-sm text-muted">Sin autores para ese filtro en {meta.label}.</p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredAuthors.map((author) => {
                const total = author.sectionIds.length;
                const done = total > 0
                  ? author.sectionIds.filter(
                      (id) => completedIds?.has(id) || cardStatusMap?.[id] === "dominado"
                    ).length
                  : 0;
                const pct = total > 0 ? Math.round((done / total) * 100) : 0;

                return (
                  <article
                    key={author.id}
                    className="bg-surface border border-line rounded-xl p-5 flex flex-col justify-between gap-4 hover:border-accent/40 transition-colors"
                  >
                    <div className="space-y-2.5">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-[11px] font-medium text-accent truncate">
                            {author.primaryInstrumentLabel}
                          </p>
                          <h2 className="font-display text-lg font-semibold text-ink leading-snug mt-0.5">
                            {author.name}
                          </h2>
                        </div>
                        <span className="font-mono text-xs text-muted tabular-nums shrink-0">
                          {author.bookIds.length} {author.bookIds.length === 1 ? "obra" : "obras"}
                        </span>
                      </div>

                      <p className="text-xs text-muted leading-relaxed line-clamp-3">
                        {author.problemSolved}
                      </p>

                      {author.signatureConcepts.length > 0 && (
                        <div className="pt-1 text-[11px] text-ink/85">
                          <span className="font-semibold text-ink">Pilares: </span>
                          {author.signatureConcepts.map((s) => s.label).join(" · ")}
                        </div>
                      )}
                    </div>

                    <div className="space-y-2.5 pt-3 border-t border-line">
                      {total > 0 && (
                        <div className="space-y-1">
                          <div className="flex items-center justify-between text-[11px] text-muted tabular-nums">
                            <span>Dominado: {done}/{total}</span>
                            <span className="font-mono text-accent font-semibold">{pct}%</span>
                          </div>
                          <div className="h-1.5 w-full bg-subtle rounded-full overflow-hidden">
                            <div
                              className="h-full bg-accent transition-transform duration-300 origin-left"
                              style={{ transform: `scaleX(${pct / 100})` }}
                            />
                          </div>
                        </div>
                      )}

                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] text-muted truncate">
                          {author.styles.slice(0, 2).join(" · ")}
                        </span>
                        <button
                          type="button"
                          onClick={() => onOpenAuthor?.(author.id)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-accent hover:bg-accent-hover rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
                        >
                          <User className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Estudiar autor</span>
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      ) : tab === "estanteria" ? (
        <div className="mt-6 space-y-6">
          {selectedBook && (() => {
            const catalogBook = findBookByTitleOrAuthor(selectedBook.book);
            return (
              <div className="bg-surface border border-line rounded-xl p-5 md:p-6 space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="space-y-1">
                    <h2 className="font-display text-xl font-semibold text-ink">{selectedBook.book}</h2>
                    <p className="text-xs text-muted">
                      {onOpenAuthor && selectedBook.author ? (
                        <button
                          type="button"
                          onClick={() => onOpenAuthor(selectedBook.author)}
                          className="font-semibold text-accent hover:underline cursor-pointer"
                        >
                          {selectedBook.author}
                        </button>
                      ) : (
                        selectedBook.author
                      )}{" "}
                      · <span className="tabular-nums">{catalogBook ? catalogBook.chapters.length : selectedBook.citations.length}</span> capítulos/citas ordenadas por página de PDF
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {catalogBook && (
                      <button
                        type="button"
                        onClick={() => onOpenBook(catalogBook.id)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-accent hover:bg-accent-hover rounded-md cursor-pointer transition-colors whitespace-nowrap shrink-0"
                      >
                        <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Abrir Modo Libro</span>
                      </button>
                    )}
                    {onOpenConnections && (
                      <button
                        type="button"
                        onClick={() => onOpenConnections(selectedBook.book, selectedBook.author)}
                        className="px-3 py-1.5 text-xs font-semibold text-accent bg-accent-soft hover:bg-accent hover:text-white rounded-md cursor-pointer transition-colors whitespace-nowrap shrink-0"
                      >
                        Ver conexiones
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setSelectedBook(null)}
                      aria-label="Cerrar detalle del libro"
                      className="p-1.5 rounded-lg text-muted hover:text-ink hover:bg-subtle cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                </div>
                {selectedBook.citations.length === 0 ? (
                  <p className="text-sm text-muted">
                    Obra disponible capítulo por capítulo en Modo Libro Completo.
                  </p>
                ) : (
                  <ul className="divide-y divide-line">
                    {selectedBook.citations.map((c, idx) => {
                      const canOpen = Boolean(c.secId && ALL_SECTIONS.some((s) => s.id === c.secId));
                      return (
                        <li key={`${c.secId}-${idx}`} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                          <div className="min-w-0">
                            <p className="text-sm font-medium text-ink">{c.title}</p>
                            <p className="text-xs text-muted mt-0.5">{c.loc}</p>
                          </div>
                          {canOpen && (
                            <div className="flex items-center gap-3 shrink-0">
                              {catalogBook && (
                                <button
                                  type="button"
                                  onClick={() => onOpenBook(catalogBook.id, c.secId)}
                                  className="inline-flex items-center gap-1 text-xs font-semibold text-ink hover:text-accent cursor-pointer"
                                >
                                  <span>Modo Libro</span>
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => onOpenSection(c.secId)}
                                className="inline-flex items-center gap-1 text-xs font-semibold text-accent hover:underline cursor-pointer"
                              >
                                <span>Tarjetas</span>
                                <ArrowRight className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            );
          })()}

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
            {filteredShelf.slice(0, 60).map((b) => (
              <BookCoverCard
                key={b.book}
                title={b.book}
                author={b.author}
                citationCount={b.count}
                selected={selectedBook?.book === b.book}
                onClick={() => {
                  setSelectedBook(b);
                  window.scrollTo({ top: 0, behavior: "smooth" });
                }}
              />
            ))}
          </div>
          {filteredShelf.length > 60 && (
            <p className="text-xs text-muted">
              Mostrando las 60 portadas con más citas de {filteredShelf.length}. Usá el buscador para encontrar cualquier otro libro.
            </p>
          )}
        </div>
      ) : tab === "bib" ? (
        <ul className="mt-4 divide-y divide-line columns-1 md:columns-2 gap-x-10">
          {filteredBooks.length === 0 ? (
            <p className="py-10 text-sm text-muted">Sin resultados en la bibliografía.</p>
          ) : (
            filteredBooks.map((book, idx) => {
              const hasAuthorSplit = book.includes(" — ");
              const authorPart = hasAuthorSplit ? book.split(" — ")[0].trim() : "";
              const titlePart = hasAuthorSplit ? book.split(" — ").slice(1).join(" — ") : book;
              const catalogBook = findBookByTitleOrAuthor(titlePart);
              return (
                <li
                  key={idx}
                  className="py-3 text-sm text-ink/90 leading-relaxed break-inside-avoid border-b border-line flex items-start justify-between gap-3"
                >
                  <span className="min-w-0">
                    {hasAuthorSplit && onOpenAuthor && authorPart ? (
                      <>
                        <button
                          type="button"
                          onClick={() => onOpenAuthor(authorPart)}
                          className="font-semibold text-accent hover:underline cursor-pointer text-left"
                        >
                          {authorPart}
                        </button>
                        {" — "}
                        {titlePart}
                      </>
                    ) : (
                      book
                    )}
                  </span>
                  {catalogBook && (
                    <button
                      type="button"
                      onClick={() => onOpenBook(catalogBook.id)}
                      className="text-[11px] font-semibold text-accent hover:underline whitespace-nowrap shrink-0 cursor-pointer mt-0.5"
                    >
                      Modo Libro →
                    </button>
                  )}
                </li>
              );
            })
          )}
        </ul>
      ) : tab === "citas" ? (
        <div className="mt-4">
          <p className="text-xs text-muted mb-3">
            Mostrando {filteredCardMeta.length} citas detalladas importadas del catálogo completo (con capítulo y página exacta de PDF).
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {filteredCardMeta.map((c, idx) => {
              const canOpen = Boolean(c.secId && ALL_SECTIONS.some((s) => s.id === c.secId));
              const catalogBook = findBookByTitleOrAuthor(c.book);
              return (
                <div
                  key={`${c.secId}-${idx}`}
                  className="bg-surface border border-line rounded-xl p-4 flex flex-col gap-1.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-sm font-semibold text-ink leading-snug">{c.title}</h3>
                    <div className="flex items-center gap-2.5 shrink-0">
                      {catalogBook && (
                        <button
                          type="button"
                          onClick={() => onOpenBook(catalogBook.id, canOpen ? c.secId : undefined)}
                          className="text-[11px] font-semibold text-ink hover:text-accent cursor-pointer whitespace-nowrap"
                        >
                          Modo Libro
                        </button>
                      )}
                      {canOpen && (
                        <button
                          type="button"
                          onClick={() => onOpenSection(c.secId)}
                          className="text-[11px] font-semibold text-accent hover:underline cursor-pointer inline-flex items-center gap-1 whitespace-nowrap"
                        >
                          <span>Tarjetas</span>
                          <ArrowRight className="w-3 h-3" />
                        </button>
                      )}
                    </div>
                  </div>
                  <p className="text-xs text-ink/85 font-medium flex items-center gap-1.5">
                    <BookOpen className="w-3.5 h-3.5 text-accent shrink-0" />
                    <span>
                      {c.author ? (
                        onOpenAuthor ? (
                          <>
                            <button
                              type="button"
                              onClick={() => onOpenAuthor(c.author)}
                              className="font-semibold text-accent hover:underline cursor-pointer"
                            >
                              {c.author}
                            </button>
                            {" — "}
                          </>
                        ) : (
                          `${c.author} — `
                        )
                      ) : (
                        ""
                      )}
                      <span className="italic">{c.book}</span>
                    </span>
                  </p>
                  {c.loc && <p className="text-xs text-muted leading-relaxed">{c.loc}</p>}
                  {c.tags.length > 0 && (
                    <p className="text-[11px] text-muted/80 font-mono">
                      {c.tags.slice(0, 5).map((t) => `#${t}`).join(" ")}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      ) : tab === "temas" ? (
        <div className="mt-5 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredTopics.map(([title, desc, links], idx) => (
            <div key={idx} className="bg-surface border border-line rounded-xl p-4 flex flex-col gap-2">
              <h3 className="font-display text-base font-semibold text-ink">{title}</h3>
              <p className="text-xs text-muted leading-relaxed">{desc}</p>
              <div className="mt-1 flex flex-wrap gap-1.5">
                {links.map(([label, target], li) => {
                  const secId = target.includes(":") ? target.split(":")[1] : target;
                  const exists = ALL_SECTIONS.some((s) => s.id === secId);
                  return (
                    <button
                      key={li}
                      type="button"
                      disabled={!exists}
                      onClick={() => exists && onOpenSection(secId)}
                      className={`px-2.5 py-1 text-[11px] rounded-md border transition-colors ${
                        exists
                          ? "border-line bg-subtle text-ink hover:border-accent hover:text-accent cursor-pointer"
                          : "border-line/60 bg-canvas text-muted cursor-default"
                      }`}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      ) : tab === "libros_tema" ? (
        <div className="mt-4">
          <p className="text-xs text-muted mb-3">
            Índice completo de {filteredSectionBooks.length} mapeos sección–libro del archivo fuente original.
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {filteredSectionBooks.map((sb, idx) => {
              const canOpen = Boolean(sb.sec && ALL_SECTIONS.some((s) => s.id === sb.sec));
              return (
                <div
                  key={`${sb.sec}-${idx}`}
                  className="bg-surface border border-line rounded-xl p-4 flex flex-col gap-2"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-semibold text-ink">{sb.title}</h3>
                      {sb.sec && (
                        <p className="font-mono text-[11px] text-muted mt-0.5">id: {sb.sec}</p>
                      )}
                    </div>
                    {canOpen && (
                      <button
                        type="button"
                        onClick={() => onOpenSection(sb.sec)}
                        className="text-[11px] font-semibold text-accent hover:underline shrink-0 cursor-pointer inline-flex items-center gap-1"
                      >
                        <span>Abrir</span>
                        <ArrowRight className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                  {sb.books.length === 0 ? (
                    <p className="text-xs text-muted">Síntesis práctica interna (sin libro externo asignado).</p>
                  ) : (
                    <ul className="space-y-1 text-xs text-muted list-disc pl-4">
                      {sb.books.map((bk, bi) => (
                        <li key={bi}>{bk}</li>
                      ))}
                    </ul>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="mt-4 divide-y divide-line">
          {filteredSections.length === 0 ? (
            <p className="py-10 text-sm text-muted">Sin secciones con citas para ese filtro.</p>
          ) : (
            filteredSections.map((sec) => (
              <div key={sec.id} className="py-5 flex flex-col md:flex-row md:items-start gap-4">
                <div className="md:w-[38%] shrink-0">
                  <button
                    type="button"
                    onClick={() => onOpenSection(sec.id)}
                    className="w-full text-left group cursor-pointer"
                  >
                    <p className="text-[15px] font-semibold text-ink group-hover:text-accent transition-colors inline-flex items-center gap-1.5">
                      <span>{sec.titulo}</span>
                      <ArrowRight className="w-3.5 h-3.5 opacity-0 group-hover:opacity-100 transition-opacity shrink-0" />
                    </p>
                  </button>
                  <p className="text-xs text-muted mt-0.5">
                    {NIVEL_LABELS[sec.nivel]} ·{" "}
                    {onOpenAuthor ? (
                      <button
                        type="button"
                        onClick={() => onOpenAuthor(sec.autor)}
                        className="font-medium text-accent hover:underline cursor-pointer"
                      >
                        {sec.autor}
                      </button>
                    ) : (
                      sec.autor
                    )}{" "}
                    · {sec.id}
                  </p>
                </div>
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
