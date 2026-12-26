// src/components/BookReaderView.tsx
// Modo Lector de Libro Completo — Capítulo por Capítulo:
// Ficha de Método del Autor, índice fiel al libro ordenado por capítulo y PDF,
// selector de volúmenes conectados, subrayado completo del glosario, apuntes,
// botón "Practicar este capítulo en el instrumento" y "Agregar capítulo a Rutina de Hoy (10 min)".

import { useEffect, useMemo, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CalendarPlus,
  Check,
  LayoutGrid,
  Play,
  Printer,
  Search,
  StickyNote,
  X
} from "lucide-react";
import {
  GLOSSARY_RICH_MAP,
  SECTION_BY_ID,
  inferPracticePresetForBlock,
  type PracticeConfig,
  type RichGlossaryEntry
} from "../lib/data";
import { getBookById, getSectionSourceMeta } from "../lib/bookCatalog";
import { renderInlineTextWithFullGlossary } from "../lib/glossaryMatcher";
import { triggerPrintStudySheet } from "../lib/printSheet";
import type { CardStudyStatus, CrossBookNote } from "../lib/storage";
import {
  InstrumentFocusBar,
  getActiveInstrumentLabel,
  useInstrument,
} from "../context/InstrumentContext";
import { BookCombinerPanel } from "./BookCombinerPanel";
import { AdaptiveInstrumentScore } from "./AdaptiveInstrumentScore";
import {
  buildPedagogyScoreEvents,
  findPedagogyForBookChapter,
  BOOK_PEDAGOGY_LIBRARY,
} from "../data/bookPedagogyEnrichment";

interface BookReaderViewProps {
  bookId: string;
  initialSectionId?: string | null;
  completedIds: Set<string>;
  pinnedTodayIds: Set<string>;
  cardStatusMap: Record<string, CardStudyStatus>;
  notesMap: Record<string, string>;
  crossBookNotes: Record<string, CrossBookNote>;
  onChangeNote: (id: string, text: string) => void;
  onSaveCrossBookNote: (
    bookIdA: string,
    bookIdB: string,
    note: string,
    secIdA?: string,
    secIdB?: string
  ) => void;
  onChangeCardStatus: (id: string, status: CardStudyStatus) => void;
  onToggleComplete: (id: string) => void;
  onTogglePinToday: (id: string) => void;
  onSelectBook: (nextBookId: string, nextSecId?: string) => void;
  onSwitchToCardView: (secId: string, bookChapterIds: string[]) => void;
  onStartPractice: (config: PracticeConfig, returnBookId?: string, returnSecId?: string) => void;
  onOpenConcept: (conceptId: string) => void;
  onOpenAuthor?: (authorIdOrName: string) => void;
  onBack: () => void;
}

function norm(s: string): string {
  return s
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "");
}

const STATUS_LABELS: Array<{ id: CardStudyStatus; label: string }> = [
  { id: "dificil", label: "Difícil" },
  { id: "en_practica", label: "En práctica" },
  { id: "dominado", label: "Dominado" }
];

export function BookReaderView({
  bookId,
  initialSectionId,
  completedIds,
  pinnedTodayIds,
  cardStatusMap,
  notesMap,
  crossBookNotes,
  onChangeNote,
  onSaveCrossBookNote,
  onChangeCardStatus,
  onToggleComplete,
  onTogglePinToday,
  onSelectBook,
  onSwitchToCardView,
  onStartPractice,
  onOpenConcept,
  onOpenAuthor,
  onBack
}: BookReaderViewProps) {
  const book = getBookById(bookId);
  const { focus, instrumentProfile, transpositionMeta } = useInstrument();
  const activeInstrumentLabel = getActiveInstrumentLabel(instrumentProfile, transpositionMeta);

  const [chapterQuery, setChapterQuery] = useState("");
  const [selectedSecId, setSelectedSecId] = useState<string>(
    () =>
      (initialSectionId && book?.chapters.some((c) => c.secId === initialSectionId)
        ? initialSectionId
        : book?.chapters[0]?.secId) ?? ""
  );
  const [popoverConcept, setPopoverConcept] = useState<RichGlossaryEntry | null>(null);

  useEffect(() => {
    if (!book) return;
    if (initialSectionId && book.chapters.some((c) => c.secId === initialSectionId)) {
      setSelectedSecId(initialSectionId);
    } else if (!book.chapters.some((c) => c.secId === selectedSecId)) {
      setSelectedSecId(book.chapters[0]?.secId ?? "");
    }
    setChapterQuery("");
    setPopoverConcept(null);
  }, [book, bookId, initialSectionId]);

  useEffect(() => {
    if (!popoverConcept) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setPopoverConcept(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [popoverConcept]);

  const filteredChapters = useMemo(() => {
    if (!book) return [];
    const q = norm(chapterQuery.trim());
    if (!q) return book.chapters;
    return book.chapters.filter((ch) =>
      norm(`${ch.chapterNumberLabel} ${ch.title} ${ch.pdfPageLabel} ${ch.baseConceptLabel}`).includes(q)
    );
  }, [book, chapterQuery]);

  if (!book) {
    return (
      <div className="max-w-[1100px] mx-auto px-5 py-16 text-center space-y-4">
        <p className="text-sm text-muted">No se encontró el libro solicitado en el catálogo.</p>
        <button
          type="button"
          onClick={onBack}
          className="px-4 py-2 text-xs font-semibold text-white bg-accent rounded-lg cursor-pointer"
        >
          Volver a Fuentes
        </button>
      </div>
    );
  }

  const allChapterIds = book.chapters.map((c) => c.secId);
  const readCount = book.chapters.filter((c) => completedIds.has(c.secId)).length;
  const progressPct =
    book.chapters.length > 0 ? Math.round((readCount / book.chapters.length) * 100) : 0;

  const currentIdx = book.chapters.findIndex((c) => c.secId === selectedSecId);
  const currentChapter = currentIdx >= 0 ? book.chapters[currentIdx] : book.chapters[0] ?? null;
  const currentSection = currentChapter ? SECTION_BY_ID[currentChapter.secId] : null;
  const currentSourceMeta = currentSection ? getSectionSourceMeta(currentSection) : null;

  const prevChapter = currentIdx > 0 ? book.chapters[currentIdx - 1] : null;
  const nextChapter =
    currentIdx >= 0 && currentIdx < book.chapters.length - 1 ? book.chapters[currentIdx + 1] : null;

  // Connected volumes continuity
  const activeVolMeta = book.volumes?.find((v) => v.bookId === book.id) ?? null;
  const nextVolumeMeta =
    book.volumes && activeVolMeta
      ? book.volumes[book.volumes.findIndex((v) => v.bookId === book.id) + 1] ?? null
      : null;

  const currentParagraphs = useMemo(() => {
    if (!currentSection?.content) return [];
    return currentSection.content
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter((l) => l && l !== "---");
  }, [currentSection]);

  const currentStatus: CardStudyStatus = currentSection
    ? cardStatusMap[currentSection.id] ?? (completedIds.has(currentSection.id) ? "dominado" : "en_practica")
    : "en_practica";

  const isPinnedToday = currentSection ? pinnedTodayIds.has(currentSection.id) : false;
  const isChapterDone = currentSection ? completedIds.has(currentSection.id) : false;

  const activeNote = currentSection ? notesMap[currentSection.id] ?? "" : "";

  return (
    <div className="max-w-[1400px] mx-auto px-4 md:px-6 lg:px-8 pt-6 pb-24 overflow-x-hidden">
      <div className="screen-only-chrome space-y-6 min-w-0">
      {/* Top Bar: Back + Print + View Mode Toggle (Libro <-> Tarjetas) */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-line">
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-2 text-sm font-medium text-muted hover:text-ink cursor-pointer transition-colors whitespace-nowrap shrink-0"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>Volver a Fuentes</span>
          </button>
          <span className="text-line" aria-hidden="true">|</span>
          <span className="text-xs font-medium text-muted">
            Modo Lector de Libro Completo ·{" "}
            {onOpenAuthor ? (
              <button
                type="button"
                onClick={() => onOpenAuthor(book.author)}
                className="font-semibold text-accent hover:underline cursor-pointer"
              >
                {book.author}
              </button>
            ) : (
              <strong className="text-ink">{book.author}</strong>
            )}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={triggerPrintStudySheet}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-ink bg-surface border border-line hover:border-ink/30 rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Printer className="w-3.5 h-3.5 text-accent" aria-hidden="true" />
            <span>Imprimir / Guardar PDF de estudio</span>
          </button>
          {currentSection && (
            <button
              type="button"
              onClick={() => onSwitchToCardView(currentSection.id, allChapterIds)}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-ink bg-surface border border-line hover:border-accent hover:text-accent rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <LayoutGrid className="w-3.5 h-3.5 text-accent" aria-hidden="true" />
              <span>Cambiar a Vista por Tarjetas</span>
            </button>
          )}
        </div>
      </div>

      {/* Series / Multi-volume Tabs (when applicable: Bergonzi 1-7, Ian Guest 1-3, etc.) */}
      {book.volumes && book.volumes.length > 1 && (
        <section
          aria-label="Selector de volúmenes"
          className="bg-surface border border-line rounded-xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-3"
        >
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold text-muted pr-1">
              {book.seriesTitle ?? "Volúmenes de la obra"}:
            </span>
            <div className="flex flex-wrap items-center gap-1 p-1 bg-subtle rounded-lg">
              {book.volumes.map((vol) => {
                const isActive = vol.bookId === book.id;
                return (
                  <button
                    key={vol.bookId}
                    type="button"
                    onClick={() => onSelectBook(vol.bookId)}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                      isActive
                        ? "bg-surface text-accent shadow-xs"
                        : "text-muted hover:text-ink"
                    }`}
                  >
                    {vol.label}
                  </button>
                );
              })}
            </div>
          </div>

          {activeVolMeta?.continuityNote && (
            <div className="text-xs text-muted flex items-center gap-2">
              {nextVolumeMeta ? (
                <button
                  type="button"
                  onClick={() => onSelectBook(nextVolumeMeta.bookId)}
                  className="inline-flex items-center gap-1.5 font-semibold text-accent hover:underline cursor-pointer whitespace-nowrap shrink-0"
                >
                  <span>{activeVolMeta.continuityNote}</span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              ) : (
                <span>{activeVolMeta.continuityNote}</span>
              )}
            </div>
          )}
        </section>
      )}

      {/* Book Title + Author Method Sheet (Ficha de Método del Autor) */}
      <header className="bg-surface border border-line rounded-xl p-6 md:p-7 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div className="space-y-1.5">
            <p className="font-mono text-xs font-medium text-accent">
              Ficha de Método del Autor · {book.chapters.length} capítulos indexados
            </p>
            <h1 className="font-display text-2xl md:text-3xl font-semibold text-ink tracking-tight text-balance">
              {book.title}
            </h1>
            <p className="text-sm text-muted">
              Autor:{" "}
              {onOpenAuthor ? (
                <button
                  type="button"
                  onClick={() => onOpenAuthor(book.author)}
                  className="text-accent font-semibold hover:underline cursor-pointer"
                >
                  {book.author}
                </button>
              ) : (
                <strong className="text-ink font-semibold">{book.author}</strong>
              )}
              <span aria-hidden="true"> · </span>
              <span className="tabular-nums">Progreso de lectura: {readCount}/{book.chapters.length} ({progressPct}%)</span>
            </p>
          </div>
          <div className="w-full lg:w-64 space-y-1.5">
            <div
              className="h-2 w-full bg-subtle rounded-full overflow-hidden"
              role="progressbar"
              aria-valuenow={progressPct}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label={`Progreso de lectura en ${book.title}`}
            >
              <div
                className="h-full bg-accent transition-transform duration-300 origin-left"
                style={{ transform: `scaleX(${progressPct / 100})` }}
              />
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-4 border-t border-line">
          <div className="space-y-1">
            <p className="text-xs font-semibold text-ink">Qué problema resuelve</p>
            <p className="text-xs text-muted leading-relaxed">{book.methodSheet.problemSolved}</p>
          </div>
          <div className="space-y-1">
            <p className="text-xs font-semibold text-ink">Cómo recomienda practicarlo</p>
            <p className="text-xs text-muted leading-relaxed">{book.methodSheet.howToPractice}</p>
          </div>
          <div className="space-y-1.5">
            <p className="text-xs font-semibold text-ink">Conceptos previos requeridos</p>
            <ul className="space-y-1 text-xs text-muted">
              {book.methodSheet.prerequisites.map((pre, i) => {
                const cid = book.methodSheet.prerequisiteConceptIds[i];
                return (
                  <li key={i} className="flex items-center gap-1.5">
                    <span className="text-accent" aria-hidden="true">·</span>
                    {cid && GLOSSARY_RICH_MAP[cid] ? (
                      <button
                        type="button"
                        onClick={() => setPopoverConcept(GLOSSARY_RICH_MAP[cid])}
                        className="underline decoration-dotted decoration-accent/70 text-ink hover:text-accent cursor-pointer text-left"
                      >
                        {pre}
                      </button>
                    ) : (
                      <span>{pre}</span>
                    )}
                  </li>
                );
              })}
            </ul>
          </div>
        </div>
      </header>

      {/* Active Instrument Bar for synchronized practice launch */}
      <InstrumentFocusBar compact />

      {/* Main 2-column Book Workspace: Sidebar Index + Chapter Reader */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start min-w-0">
        {/* Índice lateral fiel al libro */}
        <aside
          aria-label="Índice del libro"
          className="lg:col-span-4 min-w-0 w-full bg-surface border border-line rounded-xl flex flex-col max-h-[calc(100vh-140px)] lg:sticky lg:top-20 overflow-hidden"
        >
          <div className="p-4 border-b border-line space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-base font-semibold text-ink">
                Índice de la obra ({book.chapters.length})
              </h2>
              <span className="font-mono text-xs text-accent tabular-nums">{progressPct}%</span>
            </div>

            <div className="relative">
              <Search className="w-3.5 h-3.5 text-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={chapterQuery}
                onChange={(e) => setChapterQuery(e.target.value)}
                placeholder="Buscar capítulo o pág. PDF en este libro…"
                className="w-full pl-8 pr-3 py-1.5 text-xs bg-canvas border border-line rounded-lg text-ink placeholder:text-muted focus:border-accent focus:outline-none"
              />
            </div>
          </div>

          <ul className="flex-1 overflow-y-auto divide-y divide-line">
            {filteredChapters.length === 0 ? (
              <li className="p-5 text-xs text-muted">
                No hay capítulos en esta obra que coincidan con "{chapterQuery}".
              </li>
            ) : (
              filteredChapters.map((ch) => {
                const isSelected = currentChapter?.secId === ch.secId;
                const done = completedIds.has(ch.secId);
                return (
                  <li key={ch.secId}>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedSecId(ch.secId);
                        window.scrollTo({ top: 0, behavior: "smooth" });
                      }}
                      className={`w-full text-left px-4 py-3 flex items-start gap-2.5 transition-colors cursor-pointer ${
                        isSelected ? "bg-accent-soft/75" : "hover:bg-subtle/60"
                      }`}
                    >
                      <span
                        className={`mt-0.5 font-mono text-[11px] tabular-nums shrink-0 ${
                          done ? "text-emerald-700 font-semibold" : "text-muted"
                        }`}
                      >
                        {done ? <Check className="w-3.5 h-3.5 text-emerald-700" aria-label="Leído" /> : ch.chapterNumberLabel}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p
                          className={`text-xs leading-snug ${
                            isSelected ? "font-semibold text-accent" : "font-medium text-ink"
                          }`}
                        >
                          {ch.title}
                        </p>
                        <p className="text-[11px] text-muted mt-0.5 tabular-nums truncate">
                          {ch.pdfPageLabel} · {ch.baseConceptLabel}
                        </p>
                      </div>
                    </button>
                  </li>
                );
              })
            )}
          </ul>
        </aside>

        {/* Chapter Reading Pane */}
        <article className="lg:col-span-8 min-w-0 space-y-6">
          {!currentChapter || !currentSection ? (
            <div className="bg-surface border border-line rounded-xl p-8 text-center space-y-3">
              <BookOpen className="w-6 h-6 text-accent mx-auto" />
              <p className="text-sm font-semibold text-ink">
                Obra catalogada en bibliografía de referencia
              </p>
              <p className="text-xs text-muted max-w-md mx-auto leading-relaxed">
                Este título figura en las fuentes generales sin capítulos divididos individualmente. Revisá los conceptos recomendados en la Ficha de Método o explorá las obras con desglose por capítulo en Fuentes.
              </p>
            </div>
          ) : (
            <>
              <div className="bg-surface border border-line rounded-xl p-6 md:p-8 space-y-5">
                {/* Chapter Header & Exact Location */}
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted tabular-nums">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono font-semibold text-accent">
                      {currentChapter.chapterNumberLabel}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{currentChapter.pdfPageLabel}</span>
                    <span aria-hidden="true">·</span>
                    <span>Concepto base: {currentSourceMeta?.baseConceptLabel ?? currentChapter.baseConceptLabel}</span>
                  </div>
                  <span className="font-mono text-[11px]">
                    Cap. {currentIdx + 1} de {book.chapters.length}
                  </span>
                </div>

                <h2 className="font-display text-2xl md:text-[2rem] font-semibold text-ink leading-tight text-balance">
                  {currentChapter.title}
                </h2>

                <p className="text-[15px] text-muted leading-relaxed">{currentSection.resumen}</p>

                {/* Acciones por capítulo */}
                <div className="pt-4 border-t border-line flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        onStartPractice(
                          inferPracticePresetForBlock(
                            currentSection,
                            currentChapter.chapterNumberLabel,
                            [currentSection.titulo, currentSection.resumen, currentSection.content],
                            focus
                          ),
                          book.id,
                          currentSection.id
                        )
                      }
                      className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-accent hover:bg-accent-hover rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <Play className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Practicar este capítulo en {activeInstrumentLabel}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => onTogglePinToday(currentSection.id)}
                      className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                        isPinnedToday
                          ? "bg-accent-soft border-accent/35 text-accent"
                          : "bg-canvas border-line text-ink hover:border-accent"
                      }`}
                    >
                      <CalendarPlus className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>
                        {isPinnedToday
                          ? "Agregado a Rutina de Hoy (10 min)"
                          : "Agregar capítulo a Rutina de Hoy (10 min)"}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => onToggleComplete(currentSection.id)}
                      className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                        isChapterDone
                          ? "bg-emerald-50 border-emerald-200 text-emerald-800"
                          : "bg-canvas border-line text-ink hover:border-ink/30"
                      }`}
                    >
                      <Check className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{isChapterDone ? "Capítulo leído" : "Marcar leído"}</span>
                    </button>
                  </div>

                  {/* Estado de prioridad por capítulo */}
                  <div className="flex items-center gap-1 p-1 bg-subtle rounded-lg">
                    {STATUS_LABELS.map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => onChangeCardStatus(currentSection.id, opt.id)}
                        className={`px-2.5 py-1 text-[11px] font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                          currentStatus === opt.id
                            ? opt.id === "dificil"
                              ? "bg-amber-600 text-white"
                              : opt.id === "dominado"
                              ? "bg-emerald-700 text-white"
                              : "bg-surface text-accent shadow-xs"
                            : "text-muted hover:text-ink"
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Full Chapter Text with Comprehensive Glossary Underlining */}
                <div className="pt-5 border-t border-line space-y-3.5">
                  <div className="flex items-center justify-between text-xs text-muted">
                    <span className="font-mono text-accent">Desarrollo del capítulo</span>
                    <span>Tocá cualquier término subrayado para abrir su definición</span>
                  </div>

                  {(() => {
                    const matchedPed =
                      findPedagogyForBookChapter(
                        `${book.author ?? ""} ${book.title ?? ""}`,
                        `${currentChapter.title ?? ""} ${currentSection.titulo ?? ""}`
                      ) ??
                      (currentParagraphs.length === 0 ? BOOK_PEDAGOGY_LIBRARY[0] : null);
                    const hasEmptyText = currentParagraphs.length === 0;
                    return (
                      <>
                        {matchedPed && (
                          <div className="rounded-xl border border-accent/25 bg-accent-soft/20 p-4 space-y-3">
                            <div className="flex flex-wrap items-baseline justify-between gap-2">
                              <div>
                                <p className="font-mono text-[10px] font-semibold uppercase tracking-wide text-accent">
                                  Guía pedagógica y ejemplo interactivo · {matchedPed.author}
                                </p>
                                <h4 className="font-display text-base font-semibold text-ink">
                                  {matchedPed.workTitle}
                                </h4>
                              </div>
                            </div>
                            <p className="text-xs sm:text-sm text-ink/90 leading-relaxed">
                              {matchedPed.explanation}
                            </p>
                            <p className="text-xs text-muted">
                              <strong className="text-ink">Cuándo usarlo:</strong> {matchedPed.whenToUse}
                            </p>
                            <ul className="space-y-1 text-xs text-ink">
                              {matchedPed.formulas.map((f, fi) => (
                                <li key={fi} className="flex items-start gap-2 bg-surface border border-line rounded-lg px-2.5 py-1.5">
                                  <span className="font-mono font-bold text-accent shrink-0">{fi + 1}.</span>
                                  <span>{f}</span>
                                </li>
                              ))}
                            </ul>
                            <AdaptiveInstrumentScore
                              events={buildPedagogyScoreEvents(matchedPed, 0)}
                              concertRootPc={0}
                              timeSignature={matchedPed.timeSignature}
                              barsPerSystem={2}
                              showInteractiveInstrument={false}
                              title={`Ejemplo reproducible · ${matchedPed.author} (C)`}
                              subtitle="Compases reales de 4/4 adaptados a tu instrumento activo · Usá ▶ Escuchar o hacé clic en cualquier nota"
                            />
                          </div>
                        )}
                        {hasEmptyText && !matchedPed && (
                          <p className="text-sm text-muted italic">
                            Este capítulo funciona como módulo de aplicación directa en instrumento. Usá el botón "Practicar este capítulo" superior para abrirlo configurado en la Cabina.
                          </p>
                        )}
                      </>
                    );
                  })()}

                  {currentParagraphs.length > 0 && (
                    currentParagraphs.map((para, pIdx) => {
                      if (/^#{1,4}\s+/.test(para)) {
                        return (
                          <h3
                            key={pIdx}
                            className="pt-3 font-display text-lg font-semibold text-ink leading-snug"
                          >
                            {para.replace(/^#{1,4}\s+/, "")}
                          </h3>
                        );
                      }
                      const isBullet = /^[-•*]\s+/.test(para);
                      const clean = isBullet ? para.replace(/^[-•*]\s+/, "") : para;
                      if (isBullet) {
                        return (
                          <div key={pIdx} className="flex items-start gap-2.5 text-[15px] leading-relaxed text-ink/90">
                            <span className="mt-2.5 w-1.5 h-1.5 rounded-full bg-accent/60 shrink-0" aria-hidden="true" />
                            <p className="min-w-0 flex-1">
                              {renderInlineTextWithFullGlossary(clean, setPopoverConcept)}
                            </p>
                          </div>
                        );
                      }
                      return (
                        <p key={pIdx} className="text-[15.5px] leading-[1.72] text-ink/90">
                          {renderInlineTextWithFullGlossary(clean, setPopoverConcept)}
                        </p>
                      );
                    })
                  )}
                </div>

                {/* Personal Chapter Notes */}
                <div className="pt-5 border-t border-line space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <label
                      htmlFor={`book-note-${currentSection.id}`}
                      className="font-semibold text-ink inline-flex items-center gap-1.5"
                    >
                      <StickyNote className="w-3.5 h-3.5 text-amber-600" aria-hidden="true" />
                      <span>Apuntes personales de este capítulo</span>
                    </label>
                    <span className="text-[11px] text-muted">
                      {(notesMap[currentSection.id] ?? "").trim().length > 0
                        ? "Guardado localmente"
                        : "Autoguardado"}
                    </span>
                  </div>
                  <textarea
                    id={`book-note-${currentSection.id}`}
                    value={notesMap[currentSection.id] ?? ""}
                    onChange={(e) => onChangeNote(currentSection.id, e.target.value)}
                    rows={3}
                    placeholder="Anotá dudas, tonalidades difíciles o digitaciones propias para este capítulo..."
                    className="w-full px-3 py-2 text-xs leading-relaxed text-ink bg-canvas border border-line rounded-lg placeholder:text-muted focus:outline-none focus:border-accent resize-y"
                  />
                </div>
              </div>

              {/* Fixed Linear Book Navigation */}
              <nav
                aria-label="Navegación capítulo a capítulo"
                className="grid grid-cols-1 sm:grid-cols-2 gap-4"
              >
                {prevChapter ? (
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedSecId(prevChapter.secId);
                      window.scrollTo({ top: 0, behavior: "smooth" });
                    }}
                    className="p-4 text-left bg-surface border border-line rounded-xl hover:border-accent/40 transition-colors cursor-pointer group"
                  >
                    <span className="inline-flex items-center gap-1.5 text-xs text-muted">
                      <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                      Capítulo anterior ({prevChapter.chapterNumberLabel})
                    </span>
                    <p className="mt-1 text-sm font-semibold text-ink group-hover:text-accent truncate">
                      {prevChapter.title}
                    </p>
                  </button>
                ) : (
                  <div />
                )}

                {nextChapter ? (
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedSecId(nextChapter.secId);
                      window.scrollTo({ top: 0, behavior: "smooth" });
                    }}
                    className="p-4 text-left sm:text-right bg-surface border border-line rounded-xl hover:border-accent/40 transition-colors cursor-pointer group"
                  >
                    <span className="inline-flex items-center gap-1.5 text-xs text-muted">
                      Siguiente capítulo ({nextChapter.chapterNumberLabel})
                      <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </span>
                    <p className="mt-1 text-sm font-semibold text-ink group-hover:text-accent truncate">
                      {nextChapter.title}
                    </p>
                  </button>
                ) : nextVolumeMeta ? (
                  <button
                    type="button"
                    onClick={() => {
                      onSelectBook(nextVolumeMeta.bookId);
                      window.scrollTo({ top: 0, behavior: "smooth" });
                    }}
                    className="p-4 text-left sm:text-right bg-accent-soft/60 border border-accent/30 rounded-xl hover:border-accent transition-colors cursor-pointer group"
                  >
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-accent">
                      Continúa en {nextVolumeMeta.label}
                      <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </span>
                    <p className="mt-1 text-sm font-semibold text-ink truncate">
                      Abrir {nextVolumeMeta.label} desde el Capítulo 1
                    </p>
                  </button>
                ) : (
                  <div />
                )}
              </nav>
              {/* Combinador y Análisis Cruzado de Libros */}
              <BookCombinerPanel
                primaryBook={book}
                primarySectionId={currentSection.id}
                crossBookNotes={crossBookNotes}
                onSaveCrossBookNote={onSaveCrossBookNote}
                onOpenBook={onSelectBook}
                onStartPractice={onStartPractice}
                onOpenConcept={onOpenConcept}
              />
            </>
          )}
        </article>
      </div>

      {/* Combiner also available even when a catalog book has no split chapter */}
      {(!currentChapter || !currentSection) && (
        <BookCombinerPanel
          primaryBook={book}
          crossBookNotes={crossBookNotes}
          onSaveCrossBookNote={onSaveCrossBookNote}
          onOpenBook={onSelectBook}
          onStartPractice={onStartPractice}
          onOpenConcept={onOpenConcept}
        />
      )}

      {/* Glossary Definition Popover */}
      {popoverConcept && (
        <div
          role="dialog"
          aria-label={`Definición de ${popoverConcept.label}`}
          className="fixed bottom-5 right-5 z-50 w-[min(92vw,390px)] bg-surface border border-accent/30 rounded-xl shadow-2xl p-5"
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="font-mono text-[10px] uppercase tracking-wide text-accent">
                {popoverConcept.category} · {popoverConcept.id}
              </p>
              <h3 className="font-display text-lg font-semibold text-ink mt-0.5">
                {popoverConcept.label}
              </h3>
            </div>
            <button
              type="button"
              onClick={() => setPopoverConcept(null)}
              aria-label="Cerrar definición"
              className="p-1 rounded-md text-muted hover:text-ink hover:bg-subtle cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <p className="mt-2.5 text-sm text-ink/90 leading-relaxed">{popoverConcept.def}</p>
          <p className="mt-3 text-xs text-muted bg-subtle/80 rounded-lg p-2.5 leading-relaxed">
            <strong className="text-ink font-medium">Ejemplo: </strong>
            {popoverConcept.example}
          </p>
          <div className="mt-4 flex items-center justify-between gap-2">
            <span className="text-xs text-muted tabular-nums">
              {popoverConcept.sectionIds.length}{" "}
              {popoverConcept.sectionIds.length === 1 ? "sección" : "secciones"}
            </span>
            <button
              type="button"
              onClick={() => {
                const cid = popoverConcept.id;
                setPopoverConcept(null);
                onOpenConcept(cid);
              }}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-accent hover:underline cursor-pointer"
            >
              <span>Ver todas las aplicaciones</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}
      </div>

      {/* Hoja de estudio imprimible limpia para llevar al atril */}
      <section className="hidden print-study-only text-slate-900 space-y-5">
        <header className="border-b-2 border-slate-900 pb-3 space-y-1">
          <p className="font-mono text-[11px] uppercase tracking-wider text-slate-600">
            Hoja de Estudio · {book.author} · {book.title}
          </p>
          <h1 className="font-display text-2xl font-bold text-slate-950">
            {currentChapter ? currentChapter.title : book.title}
          </h1>
          <p className="text-xs text-slate-700 tabular-nums">
            {currentChapter
              ? `${currentChapter.chapterNumberLabel} · ${currentChapter.pdfPageLabel} · Concepto base: ${currentSourceMeta?.baseConceptLabel ?? currentChapter.baseConceptLabel}`
              : `Obra de referencia · ${book.chapters.length} capítulos`}
          </p>
        </header>

        <div className="border border-slate-300 rounded-lg p-3.5 bg-slate-50 space-y-1.5 text-xs">
          <p>
            <strong>Método del autor — Problema que resuelve:</strong> {book.methodSheet.problemSolved}
          </p>
          <p>
            <strong>Cómo practicarlo:</strong> {book.methodSheet.howToPractice}
          </p>
        </div>

        {currentSection && (
          <div className="space-y-2.5">
            <p className="text-sm font-medium text-slate-800 leading-relaxed">
              {currentSection.resumen}
            </p>
            {currentParagraphs.map((para, pIdx) => {
              const clean = para.replace(/^#{1,4}\s+/, "").replace(/^[-•*]\s+/, "").replace(/\*\*/g, "");
              if (/^#{1,4}\s+/.test(para)) {
                return (
                  <h2 key={pIdx} className="pt-2 font-display text-base font-bold text-slate-950">
                    {clean}
                  </h2>
                );
              }
              return (
                <p key={pIdx} className="text-[13px] leading-relaxed text-slate-900">
                  {/^[-•*]\s+/.test(para) ? `• ${clean}` : clean}
                </p>
              );
            })}
          </div>
        )}

        {currentSourceMeta && currentSourceMeta.standards.length > 0 && (
          <div className="border-t border-slate-300 pt-3 space-y-1">
            <h2 className="text-xs font-bold uppercase tracking-wide text-slate-800">
              Aplicar en repertorio
            </h2>
            <ul className="text-xs text-slate-800 space-y-1">
              {currentSourceMeta.standards.map((st, idx) => (
                <li key={idx}>
                  <strong>{st.title}:</strong> {st.progressionHint}
                </li>
              ))}
            </ul>
          </div>
        )}

        <div className="border-t border-slate-400 pt-3 space-y-1.5">
          <h2 className="text-xs font-bold uppercase tracking-wide text-slate-800">
            Apuntes personales para el atril
          </h2>
          {activeNote.trim().length > 0 ? (
            <p className="text-xs leading-relaxed whitespace-pre-wrap text-slate-900">
              {activeNote}
            </p>
          ) : (
            <div className="space-y-4 pt-2">
              <div className="border-b border-dashed border-slate-400 h-4" />
              <div className="border-b border-dashed border-slate-400 h-4" />
              <div className="border-b border-dashed border-slate-400 h-4" />
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
