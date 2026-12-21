// src/components/AuthorStudyView.tsx
// Estudio por Autor:
// Cabecera del Maestro, progreso real del catálogo del autor, Conceptos Firma,
// Ruta de Estudio "Por dónde empezar" (Iniciación -> Desarrollo -> Dominio)
// y Combinador de Libros integrado.

import { useEffect, useMemo, useState } from "react";
import {
  ArrowLeft,
  BookOpen,
  Check,
  Compass,
  Play
} from "lucide-react";
import {
  getAuthorByIdOrName,
  type AuthorStudyStep
} from "../lib/authorCatalog";
import { BOOK_BY_ID } from "../lib/bookCatalog";
import { SECTION_BY_ID, inferPracticePreset, type PracticeConfig } from "../lib/data";
import type { CardStudyStatus, CrossBookNote } from "../lib/storage";
import { useInstrument } from "../context/InstrumentContext";
import { BookCombinerPanel } from "./BookCombinerPanel";

interface AuthorStudyViewProps {
  authorIdOrName: string;
  completedIds: Set<string>;
  cardStatusMap: Record<string, CardStudyStatus>;
  keyMasteryMap: Record<string, number[]>;
  crossBookNotes: Record<string, CrossBookNote>;
  onSaveCrossBookNote: (
    bookIdA: string,
    bookIdB: string,
    note: string,
    secIdA?: string,
    secIdB?: string
  ) => void;
  onOpenBook: (bookId: string, secId?: string) => void;
  onOpenSection: (secId: string, contextList?: string[]) => void;
  onStartPractice: (config: PracticeConfig, returnBookId?: string, returnSecId?: string) => void;
  onOpenConcept: (conceptId: string) => void;
  onBack: () => void;
}

export function AuthorStudyView({
  authorIdOrName,
  completedIds,
  cardStatusMap,
  keyMasteryMap,
  crossBookNotes,
  onSaveCrossBookNote,
  onOpenBook,
  onOpenSection,
  onStartPractice,
  onOpenConcept,
  onBack
}: AuthorStudyViewProps) {
  const { focus } = useInstrument();
  const author = useMemo(() => getAuthorByIdOrName(authorIdOrName), [authorIdOrName]);

  const authorBooks = useMemo(
    () => (author ? author.bookIds.map((id) => BOOK_BY_ID[id]).filter(Boolean) : []),
    [author]
  );

  const [selectedCombineBookId, setSelectedCombineBookId] = useState<string>(
    () => authorBooks.find((b) => b.chapters.length > 0)?.id ?? authorBooks[0]?.id ?? ""
  );

  useEffect(() => {
    const best = authorBooks.find((b) => b.chapters.length > 0)?.id ?? authorBooks[0]?.id ?? "";
    setSelectedCombineBookId(best);
  }, [author?.id, authorBooks]);

  if (!author) {
    return (
      <div className="max-w-[1100px] mx-auto px-5 py-16 text-center space-y-4">
        <p className="text-sm text-muted">No se encontró la ficha del autor solicitado.</p>
        <button
          type="button"
          onClick={onBack}
          className="px-4 py-2 text-xs font-semibold text-white bg-accent rounded-lg cursor-pointer"
        >
          Volver a Bibliografía y Fuentes
        </button>
      </div>
    );
  }

  // Real progress metrics across this author's sections
  const totalSections = author.sectionIds.length;
  const dominatedCount = author.sectionIds.filter(
    (id) => completedIds.has(id) || cardStatusMap[id] === "dominado"
  ).length;
  const practicingCount = author.sectionIds.filter(
    (id) => !completedIds.has(id) && cardStatusMap[id] === "en_practica"
  ).length;
  const difficultCount = author.sectionIds.filter((id) => cardStatusMap[id] === "dificil").length;
  const keysPracticedTotal = author.sectionIds.reduce(
    (sum, id) => sum + (keyMasteryMap[id]?.length ?? 0),
    0
  );
  const progressPct =
    totalSections > 0 ? Math.round((dominatedCount / totalSections) * 100) : 0;

  const selectedCombineBook =
    BOOK_BY_ID[selectedCombineBookId] ?? authorBooks[0] ?? null;

  const renderStage = (
    title: string,
    desc: string,
    steps: AuthorStudyStep[]
  ) => {
    if (steps.length === 0) return null;
    return (
      <div className="bg-surface border border-line rounded-xl overflow-hidden">
        <div className="px-5 py-3.5 border-b border-line bg-canvas/60 flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <h3 className="font-display text-base font-semibold text-ink">{title}</h3>
            <p className="text-xs text-muted">{desc}</p>
          </div>
          <span className="font-mono text-xs text-muted tabular-nums">
            {steps.length} {steps.length === 1 ? "unidad" : "unidades"}
          </span>
        </div>
        <ul className="divide-y divide-line">
          {steps.map((st, idx) => {
            const done = st.secId
              ? completedIds.has(st.secId) || cardStatusMap[st.secId] === "dominado"
              : false;
            const secObj = st.secId ? SECTION_BY_ID[st.secId] : null;
            return (
              <li
                key={st.id}
                className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="min-w-0 flex items-start gap-3">
                  <span
                    className={`mt-0.5 w-6 h-6 rounded-md border flex items-center justify-center font-mono text-[11px] font-semibold shrink-0 tabular-nums ${
                      done
                        ? "bg-emerald-50 border-emerald-200 text-emerald-800"
                        : "bg-canvas border-line text-muted"
                    }`}
                  >
                    {done ? <Check className="w-3.5 h-3.5" aria-label="Dominado" /> : idx + 1}
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-ink leading-snug">{st.title}</p>
                    <p className="text-xs text-muted mt-0.5 tabular-nums">
                      {st.kind === "book" ? "Obra completa" : "Sección"} · {st.subtitle}
                      {st.pdfPage ? ` · ${st.pdfPage}` : ""}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                  {st.bookId && (
                    <button
                      type="button"
                      onClick={() => onOpenBook(st.bookId!, st.secId)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-ink bg-subtle hover:bg-line rounded-md cursor-pointer whitespace-nowrap"
                    >
                      <BookOpen className="w-3 h-3 text-accent" aria-hidden="true" />
                      <span>Modo Libro</span>
                    </button>
                  )}
                  {st.secId && (
                    <button
                      type="button"
                      onClick={() => onOpenSection(st.secId!, author.sectionIds)}
                      className="px-2.5 py-1.5 text-xs font-medium text-accent bg-accent-soft hover:bg-accent hover:text-white rounded-md cursor-pointer whitespace-nowrap"
                    >
                      Tarjetas
                    </button>
                  )}
                  {secObj && (
                    <button
                      type="button"
                      onClick={() =>
                        onStartPractice(
                          { ...inferPracticePreset(secObj), focusInstrument: focus },
                          st.bookId,
                          secObj.id
                        )
                      }
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-white bg-accent hover:bg-accent-hover rounded-md cursor-pointer whitespace-nowrap"
                    >
                      <Play className="w-3 h-3" aria-hidden="true" />
                      <span>Cabina</span>
                    </button>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      </div>
    );
  };

  return (
    <div className="max-w-[1320px] mx-auto px-4 md:px-6 lg:px-8 pt-6 pb-24 space-y-8">
      {/* Top Return Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-line">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 text-sm font-medium text-muted hover:text-ink cursor-pointer transition-colors"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>Volver a Bibliografía y Fuentes</span>
        </button>

        <span className="text-xs text-muted tabular-nums">
          Estudio por Autor · {authorBooks.length}{" "}
          {authorBooks.length === 1 ? "obra" : "obras"} · {totalSections}{" "}
          {totalSections === 1 ? "capítulo/sección" : "capítulos y secciones"}
        </span>
      </div>

      {/* Master Header (Cabecera del Maestro) */}
      <header className="bg-surface border border-line rounded-xl p-6 md:p-8 space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-6">
          <div className="space-y-2 max-w-3xl">
            <p className="text-xs font-medium text-accent">
              {author.primaryInstrumentLabel} · {author.styles.join(" · ")}
            </p>
            <h1 className="font-display text-3xl md:text-4xl font-semibold text-ink tracking-tight text-balance">
              {author.name}
            </h1>
            {author.aliases.length > 1 && (
              <p className="text-xs text-muted">
                Unificado en biblioteca desde: {author.aliases.slice(0, 6).join(" · ")}
              </p>
            )}
          </div>

          {/* Author Mastery Progress Card */}
          <div className="w-full lg:w-80 bg-canvas border border-line rounded-xl p-4 space-y-2.5 shrink-0">
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-xs font-semibold text-ink">Progreso en este autor</span>
              <span className="font-mono text-sm font-semibold text-accent tabular-nums">
                {progressPct}%
              </span>
            </div>
            <div
              className="h-2 w-full bg-subtle rounded-full overflow-hidden"
              role="progressbar"
              aria-valuenow={progressPct}
              aria-valuemin={0}
              aria-valuemax={100}
            >
              <div
                className="h-full bg-accent transition-transform duration-300 origin-left"
                style={{ transform: `scaleX(${progressPct / 100})` }}
              />
            </div>
            <p className="text-[11px] text-muted tabular-nums">
              {dominatedCount}/{totalSections} dominados · {practicingCount} en práctica ·{" "}
              {difficultCount} difíciles · {keysPracticedTotal} tonalidades marcadas
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-5 border-t border-line">
          <div className="space-y-1.5">
            <h2 className="text-xs font-semibold text-ink uppercase tracking-wide">
              Filosofía musical del maestro
            </h2>
            <p className="text-sm text-ink/90 leading-relaxed">{author.philosophy}</p>
          </div>
          <div className="space-y-1.5">
            <h2 className="text-xs font-semibold text-ink uppercase tracking-wide">
              Qué problema técnico / armónico resuelve
            </h2>
            <p className="text-sm text-ink/90 leading-relaxed">{author.problemSolved}</p>
          </div>
        </div>
      </header>

      {/* Conceptos Firma (Pilares de su sistema) */}
      {author.signatureConcepts.length > 0 && (
        <section aria-label="Conceptos firma del autor" className="space-y-4">
          <div>
            <h2 className="font-display text-2xl font-semibold text-ink">
              Conceptos firma (Pilares de su sistema)
            </h2>
            <p className="text-xs text-muted mt-0.5">
              Entrá directo a cada pilar de {author.name} en el Modo Libro o probalo configurado en la Cabina.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {author.signatureConcepts.map((sig) => (
              <article
                key={sig.conceptId}
                className="bg-surface border border-line rounded-xl p-5 flex flex-col justify-between gap-4"
              >
                <div className="space-y-2">
                  <button
                    type="button"
                    onClick={() => onOpenConcept(sig.conceptId)}
                    className="text-left font-display text-lg font-semibold text-ink hover:text-accent cursor-pointer leading-snug"
                  >
                    {sig.label}
                  </button>
                  <p className="text-xs text-muted leading-relaxed">{sig.rationale}</p>
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-line">
                  {sig.bookId && (
                    <button
                      type="button"
                      onClick={() => onOpenBook(sig.bookId!, sig.secId)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-ink bg-subtle hover:bg-line rounded-md cursor-pointer whitespace-nowrap"
                    >
                      <BookOpen className="w-3.5 h-3.5 text-accent" aria-hidden="true" />
                      <span>Abrir en Modo Libro</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() =>
                      onStartPractice(sig.practiceConfig, sig.bookId, sig.secId)
                    }
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-accent hover:bg-accent-hover rounded-md cursor-pointer whitespace-nowrap"
                  >
                    <Play className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Enviar a Cabina</span>
                  </button>
                </div>
              </article>
            ))}
          </div>
        </section>
      )}

      {/* Ruta de Estudio del Autor ("Por dónde empezar") */}
      <section aria-label="Ruta de estudio del autor" className="space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <h2 className="font-display text-2xl font-semibold text-ink inline-flex items-center gap-2">
              <Compass className="w-5 h-5 text-accent" aria-hidden="true" />
              <span>Ruta de estudio: Por dónde empezar</span>
            </h2>
            <p className="text-xs text-muted mt-0.5">
              Secuencia ordenada desde iniciación hasta dominio completo dentro del catálogo de {author.name}.
            </p>
          </div>
        </div>

        <div className="space-y-4">
          {renderStage(
            "1. Iniciación",
            "Primeros volúmenes, principios base y mecanismos esenciales",
            author.studyPath.iniciacion
          )}
          {renderStage(
            "2. Desarrollo",
            "Conexión por tonalidades, desarrollo rítmico y ampliación del vocabulario",
            author.studyPath.desarrollo
          )}
          {renderStage(
            "3. Dominio",
            "Estructuras avanzadas, sustituciones, colores modales y aplicación integral",
            author.studyPath.dominio
          )}
        </div>
      </section>

      {/* Book Combiner right inside the Author View */}
      {selectedCombineBook && (
        <div className="space-y-3">
          {authorBooks.length > 1 && (
            <div className="flex flex-wrap items-center justify-between gap-2 px-1">
              <span className="text-xs font-semibold text-ink">
                Elegí cuál obra de {author.name} querés cruzar con otros autores:
              </span>
              <select
                aria-label="Obra de este autor para combinar"
                value={selectedCombineBook.id}
                onChange={(e) => setSelectedCombineBookId(e.target.value)}
                className="max-w-md px-3 py-1.5 text-xs bg-surface border border-line rounded-lg text-ink"
              >
                {authorBooks.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.title} ({b.chapters.length} caps.)
                  </option>
                ))}
              </select>
            </div>
          )}

          <BookCombinerPanel
            primaryBook={selectedCombineBook}
            primarySectionId={selectedCombineBook.chapters[0]?.secId}
            crossBookNotes={crossBookNotes}
            onSaveCrossBookNote={onSaveCrossBookNote}
            onOpenBook={onOpenBook}
            onStartPractice={onStartPractice}
            onOpenConcept={onOpenConcept}
          />
        </div>
      )}
    </div>
  );
}
