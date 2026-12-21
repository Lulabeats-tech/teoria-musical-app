import { useEffect, useMemo, useState } from "react";
import {
  ArrowLeftRight,
  ArrowRight,
  BookOpen,
  Layers,
  Play,
  StickyNote,
  X,
  Sparkles
} from "lucide-react";
import { BOOK_BY_ID, BOOK_CATALOG, getSectionSourceMeta, type BookWork } from "../lib/bookCatalog";
import { findComplementaryBooks } from "../lib/authorCatalog";
import {
  SECTION_BY_ID,
  inferPracticePresetForBlock,
  type PracticeConfig,
  type RichGlossaryEntry
} from "../lib/data";
import { renderInlineTextWithFullGlossary } from "../lib/glossaryMatcher";
import { getCrossBookNoteKey, type CrossBookNote } from "../lib/storage";
import { useInstrument } from "../context/InstrumentContext";

interface BookCombinerPanelProps {
  primaryBook: BookWork;
  primarySectionId?: string;
  crossBookNotes: Record<string, CrossBookNote>;
  onSaveCrossBookNote: (
    bookIdA: string,
    bookIdB: string,
    note: string,
    secIdA?: string,
    secIdB?: string
  ) => void;
  onOpenBook: (bookId: string, secId?: string) => void;
  onStartPractice: (config: PracticeConfig, returnBookId?: string, returnSecId?: string) => void;
  onOpenConcept?: (conceptId: string) => void;
}

function getParagraphs(content?: string): string[] {
  if (!content) return [];
  return content
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l && l !== "---")
    .slice(0, 26);
}

export function BookCombinerPanel({
  primaryBook,
  primarySectionId,
  crossBookNotes,
  onSaveCrossBookNote,
  onOpenBook,
  onStartPractice,
  onOpenConcept
}: BookCombinerPanelProps) {
  const { focus, meta: focusMeta } = useInstrument();

  const suggestions = useMemo(
    () => findComplementaryBooks(primaryBook.id, primarySectionId, 8),
    [primaryBook.id, primarySectionId]
  );

  const [leftSecId, setLeftSecId] = useState<string>(
    () => primarySectionId ?? primaryBook.chapters[0]?.secId ?? ""
  );
  const [rightBookId, setRightBookId] = useState<string>(
    () => suggestions[0]?.book.id ?? ""
  );
  const [rightSecId, setRightSecId] = useState<string>(
    () => suggestions[0]?.suggestedChapter?.secId ?? suggestions[0]?.book.chapters[0]?.secId ?? ""
  );
  const [showCompare, setShowCompare] = useState(false);
  const [popoverConcept, setPopoverConcept] = useState<RichGlossaryEntry | null>(null);

  useEffect(() => {
    setLeftSecId(primarySectionId ?? primaryBook.chapters[0]?.secId ?? "");
  }, [primaryBook.id, primarySectionId]);

  useEffect(() => {
    const first = suggestions[0];
    if (first) {
      setRightBookId(first.book.id);
      setRightSecId(first.suggestedChapter?.secId ?? first.book.chapters[0]?.secId ?? "");
    } else {
      const anyOther = BOOK_CATALOG.find((b) => b.id !== primaryBook.id && b.chapters.length > 0);
      setRightBookId(anyOther?.id ?? "");
      setRightSecId(anyOther?.chapters[0]?.secId ?? "");
    }
  }, [primaryBook.id, suggestions]);

  const rightBook = BOOK_BY_ID[rightBookId] ?? null;
  const activeSuggestion = suggestions.find((s) => s.book.id === rightBookId) ?? null;

  const leftSection = leftSecId ? SECTION_BY_ID[leftSecId] : null;
  const rightSection = rightSecId ? SECTION_BY_ID[rightSecId] : null;
  const leftMeta = leftSection ? getSectionSourceMeta(leftSection) : null;
  const rightMeta = rightSection ? getSectionSourceMeta(rightSection) : null;

  const noteKey = rightBook ? getCrossBookNoteKey(primaryBook.id, rightBook.id) : "";
  const existingNote = noteKey ? crossBookNotes[noteKey]?.note ?? "" : "";

  const otherBooksWithChapters = useMemo(
    () => BOOK_CATALOG.filter((b) => b.id !== primaryBook.id && b.chapters.length > 0),
    [primaryBook.id]
  );

  // Concept alignment analysis between primaryBook and rightBook
  const conceptAlignment = useMemo(() => {
    if (!rightBook) return { shared: [], leftOnly: [], rightOnly: [] };
    const leftTags = new Set(primaryBook.chapters.flatMap((ch) => ch.tags || []));
    const rightTags = new Set(rightBook.chapters.flatMap((ch) => ch.tags || []));

    const shared: string[] = [];
    const leftOnly: string[] = [];
    const rightOnly: string[] = [];

    for (const t of leftTags) {
      if (rightTags.has(t)) shared.push(t);
      else leftOnly.push(t);
    }
    for (const t of rightTags) {
      if (!leftTags.has(t)) rightOnly.push(t);
    }

    return { shared, leftOnly, rightOnly };
  }, [primaryBook, rightBook]);

  const selectSuggestion = (bookId: string, suggestedSecId?: string) => {
    setRightBookId(bookId);
    const bk = BOOK_BY_ID[bookId];
    setRightSecId(suggestedSecId ?? bk?.chapters[0]?.secId ?? "");
    setShowCompare(true);
  };

  return (
    <section
      aria-label="Combinador y análisis cruzado de libros"
      className="bg-surface border border-line rounded-xl p-5 md:p-6 space-y-5 print:hidden"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-line">
        <div>
          <p className="font-mono text-[11px] font-medium text-accent inline-flex items-center gap-1.5">
            <Layers className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Combinar / Analizar con otros libros (Alineación Semántica)</span>
          </p>
          <h3 className="mt-1 font-display text-lg md:text-xl font-semibold text-ink">
            Tratados en diálogo con {primaryBook.title}
          </h3>
          <p className="text-xs text-muted mt-0.5">
            Alineación automática por conceptos compartidos, diferencias y notas de traducción entre autores.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowCompare((v) => !v)}
          className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
            showCompare
              ? "bg-accent text-white border-accent"
              : "bg-canvas text-ink border-line hover:border-accent hover:text-accent"
          }`}
        >
          <ArrowLeftRight className="w-3.5 h-3.5" aria-hidden="true" />
          <span>{showCompare ? "Ocultar comparador" : "Abrir comparador y alineación"}</span>
        </button>
      </div>

      {/* Affinity & Influence Suggestions */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
        {suggestions.slice(0, 6).map((match) => {
          const isSelected = match.book.id === rightBookId && showCompare;
          const pairKey = getCrossBookNoteKey(primaryBook.id, match.book.id);
          const hasSavedNote = Boolean(crossBookNotes[pairKey]?.note?.trim());
          return (
            <div
              key={match.book.id}
              className={`p-3.5 rounded-lg border flex flex-col justify-between gap-2.5 transition-colors ${
                isSelected
                  ? "bg-accent-soft/55 border-accent/40"
                  : "bg-canvas border-line hover:border-ink/25"
              }`}
            >
              <div className="space-y-1">
                <p className="text-[11px] font-medium text-accent truncate">
                  {match.relationshipLabel}
                </p>
                <h4 className="text-xs font-semibold text-ink leading-snug line-clamp-2">
                  {match.book.title}
                </h4>
                <p className="text-[11px] text-muted truncate">
                  {match.book.author} · {match.book.chapters.length} caps.
                  {hasSavedNote ? " · Nota guardada" : ""}
                </p>
                <p className="text-[11px] text-muted/90 leading-relaxed line-clamp-2">
                  {match.sharedConcepts.length > 0
                    ? `Conceptos comunes: ${match.sharedConcepts.join(", ")}`
                    : match.rationale}
                </p>
              </div>

              <div className="flex items-center justify-between gap-2 pt-2 border-t border-line/70">
                <button
                  type="button"
                  onClick={() => selectSuggestion(match.book.id, match.suggestedChapter?.secId)}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-accent hover:underline cursor-pointer"
                >
                  <ArrowLeftRight className="w-3 h-3" aria-hidden="true" />
                  <span>Alinear y comparar</span>
                </button>
                <button
                  type="button"
                  onClick={() => onOpenBook(match.book.id, match.suggestedChapter?.secId)}
                  className="text-[11px] font-medium text-muted hover:text-ink cursor-pointer"
                >
                  Modo Libro →
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Parallel Split Comparison + Concept Alignment Matrix */}
      {showCompare && rightBook && (
        <div className="pt-4 border-t border-line space-y-5">
          {/* Concept Alignment Summary Bar */}
          <div className="p-4 bg-canvas border border-line rounded-xl space-y-2">
            <div className="flex items-center gap-2 text-xs font-semibold text-ink">
              <Sparkles className="w-4 h-4 text-accent" />
              <span>Alineación Semántica por Conceptos ({primaryBook.title} vs {rightBook.title})</span>
            </div>
            <div className="flex flex-wrap gap-2 text-xs">
              <span className="px-2.5 py-1 bg-emerald-50 text-emerald-800 border border-emerald-200 rounded-md font-medium">
                Comunes ({conceptAlignment.shared.length}): {conceptAlignment.shared.slice(0, 4).join(", ") || "—"}
              </span>
              <span className="px-2.5 py-1 bg-blue-50 text-blue-800 border border-blue-200 rounded-md font-medium">
                Exclusivos {primaryBook.author} ({conceptAlignment.leftOnly.length})
              </span>
              <span className="px-2.5 py-1 bg-purple-50 text-purple-800 border border-purple-200 rounded-md font-medium">
                Exclusivos {rightBook.author} ({conceptAlignment.rightOnly.length})
              </span>
            </div>
          </div>

          {/* Side-by-side 2-column reading split */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-stretch">
            {/* LEFT BOOK */}
            <div className="bg-canvas border border-line rounded-xl p-4 flex flex-col justify-between gap-4">
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-line">
                  <div className="min-w-0">
                    <p className="font-mono text-[10px] text-accent uppercase tracking-wide">
                      Obra base · {primaryBook.author}
                    </p>
                    <h4 className="text-sm font-semibold text-ink truncate">{primaryBook.title}</h4>
                  </div>
                  {primaryBook.chapters.length > 0 && (
                    <select
                      aria-label="Capítulo de la obra base"
                      value={leftSecId}
                      onChange={(e) => setLeftSecId(e.target.value)}
                      className="max-w-[220px] px-2 py-1 text-[11px] bg-surface border border-line rounded-md text-ink"
                    >
                      {primaryBook.chapters.map((ch) => (
                        <option key={ch.secId} value={ch.secId}>
                          {ch.chapterNumberLabel}: {ch.title}
                        </option>
                      ))}
                    </select>
                  )}
                </div>

                {leftSection ? (
                  <div className="space-y-2.5 max-h-[340px] overflow-y-auto pr-1">
                    <p className="text-[11px] text-muted tabular-nums">
                      {leftMeta?.exactChapter} · {leftMeta?.exactPdfPage} · {leftMeta?.baseConceptLabel}
                    </p>
                    <h5 className="font-display text-base font-semibold text-ink">
                      {leftSection.titulo}
                    </h5>
                    <p className="text-xs text-muted leading-relaxed">{leftSection.resumen}</p>
                    {getParagraphs(leftSection.content).map((p, idx) => (
                      <p key={idx} className="text-xs leading-relaxed text-ink/90">
                        {renderInlineTextWithFullGlossary(p.replace(/^#{1,4}\s+/, ""), setPopoverConcept)}
                      </p>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-muted italic">Obra general sin capítulos.</p>
                )}
              </div>

              {leftSection && (
                <div className="pt-2.5 border-t border-line flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      onStartPractice(
                        inferPracticePresetForBlock(
                          leftSection,
                          leftMeta?.exactChapter ?? leftSection.titulo,
                          [leftSection.titulo, leftSection.resumen, leftSection.content],
                          focus
                        ),
                        primaryBook.id,
                        leftSection.id
                      )
                    }
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-accent hover:bg-accent-hover rounded-md cursor-pointer"
                  >
                    <Play className="w-3 h-3" aria-hidden="true" />
                    <span>Practicar en {focusMeta.shortLabel}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenBook(primaryBook.id, leftSection.id)}
                    className="text-xs font-medium text-accent hover:underline cursor-pointer"
                  >
                    Abrir capítulo →
                  </button>
                </div>
              )}
            </div>

            {/* RIGHT BOOK */}
            <div className="bg-canvas border border-line rounded-xl p-4 flex flex-col justify-between gap-4">
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-line">
                  <div className="min-w-0">
                    <p className="font-mono text-[10px] text-accent uppercase tracking-wide">
                      En diálogo · {rightBook.author}
                    </p>
                    <h4 className="text-sm font-semibold text-ink truncate">{rightBook.title}</h4>
                  </div>
                  {rightBook.chapters.length > 0 && (
                    <select
                      aria-label="Capítulo de la obra comparada"
                      value={rightSecId}
                      onChange={(e) => setRightSecId(e.target.value)}
                      className="max-w-[220px] px-2 py-1 text-[11px] bg-surface border border-line rounded-md text-ink"
                    >
                      {rightBook.chapters.map((ch) => (
                        <option key={ch.secId} value={ch.secId}>
                          {ch.chapterNumberLabel}: {ch.title}
                        </option>
                      ))}
                    </select>
                  )}
                </div>

                {rightSection ? (
                  <div className="space-y-2.5 max-h-[340px] overflow-y-auto pr-1">
                    <p className="text-[11px] text-muted tabular-nums">
                      {rightMeta?.exactChapter} · {rightMeta?.exactPdfPage} · {rightMeta?.baseConceptLabel}
                    </p>
                    <h5 className="font-display text-base font-semibold text-ink">
                      {rightSection.titulo}
                    </h5>
                    <p className="text-xs text-muted leading-relaxed">{rightSection.resumen}</p>
                    {getParagraphs(rightSection.content).map((p, idx) => (
                      <p key={idx} className="text-xs leading-relaxed text-ink/90">
                        {renderInlineTextWithFullGlossary(p.replace(/^#{1,4}\s+/, ""), setPopoverConcept)}
                      </p>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-muted italic">Obra general sin capítulos.</p>
                )}
              </div>

              {rightSection && (
                <div className="pt-2.5 border-t border-line flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      onStartPractice(
                        inferPracticePresetForBlock(
                          rightSection,
                          rightMeta?.exactChapter ?? rightSection.titulo,
                          [rightSection.titulo, rightSection.resumen, rightSection.content],
                          focus
                        ),
                        rightBook.id,
                        rightSection.id
                      )
                    }
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-accent bg-accent-soft hover:bg-accent hover:text-white rounded-md cursor-pointer"
                  >
                    <Play className="w-3 h-3" aria-hidden="true" />
                    <span>Practicar en {focusMeta.shortLabel}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenBook(rightBook.id, rightSection.id)}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-ink hover:text-accent cursor-pointer"
                  >
                    <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Abrir Modo Libro</span>
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Persisted Cross-Book Note */}
          <div className="bg-canvas border border-line rounded-xl p-4 space-y-2">
            <div className="flex items-center justify-between gap-2 text-xs">
              <label
                htmlFor={`cross-note-${noteKey}`}
                className="font-semibold text-ink inline-flex items-center gap-1.5"
              >
                <StickyNote className="w-3.5 h-3.5 text-amber-600" aria-hidden="true" />
                <span>Nota cruzada de traducción entre ambos libros</span>
              </label>
              <span className="text-[11px] text-muted">
                {existingNote.trim().length > 0 ? "Guardado localmente" : "Autoguardado"}
              </span>
            </div>
            <textarea
              id={`cross-note-${noteKey}`}
              value={existingNote}
              onChange={(e) =>
                onSaveCrossBookNote(
                  primaryBook.id,
                  rightBook.id,
                  e.target.value,
                  leftSecId || undefined,
                  rightSecId || undefined
                )
              }
              rows={3}
              placeholder={`Anotá cómo traducir un concepto entre ${primaryBook.author} y ${rightBook.author}...`}
              className="w-full px-3 py-2 text-xs leading-relaxed text-ink bg-surface border border-line rounded-lg placeholder:text-muted focus:outline-none focus:border-accent resize-y"
            />
          </div>
        </div>
      )}

      {/* Concept Popover */}
      {popoverConcept && (
        <div
          role="dialog"
          aria-label={`Definición de ${popoverConcept.label}`}
          className="fixed bottom-5 right-5 z-50 w-[min(92vw,370px)] bg-surface border border-accent/30 rounded-xl shadow-2xl p-4"
        >
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="font-mono text-[10px] uppercase tracking-wide text-accent">
                {popoverConcept.category}
              </p>
              <h4 className="font-display text-base font-semibold text-ink">{popoverConcept.label}</h4>
            </div>
            <button
              type="button"
              onClick={() => setPopoverConcept(null)}
              aria-label="Cerrar definición"
              className="p-1 text-muted hover:text-ink cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <p className="mt-2 text-xs text-ink/90 leading-relaxed">{popoverConcept.def}</p>
          {onOpenConcept && (
            <button
              type="button"
              onClick={() => {
                const cid = popoverConcept.id;
                setPopoverConcept(null);
                onOpenConcept(cid);
              }}
              className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-accent hover:underline cursor-pointer"
            >
              <span>Ver aplicaciones</span>
              <ArrowRight className="w-3 h-3" />
            </button>
          )}
        </div>
      )}
    </section>
  );
}
