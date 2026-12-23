// src/components/ConnectionsDrawer.tsx
// Cajón lateral derecho: Explicación Pedagógica, Enfoque Comparado por Instrumento,
// Libros y Páginas PDF, Conceptos Compartidos y Ejercicios Deducidos sin salir de la página actual.

import { useEffect, useMemo, useState } from "react";
import { ArrowLeftRight, ArrowRight, BookOpen, Play, Plus, X } from "lucide-react";
import { HTML_ARCHIVE } from "../data/htmlArchive";
import {
  ALL_SECTIONS,
  GLOSSARY_RICH_MAP,
  SECTION_BY_ID,
  inferPracticePreset,
  inferPracticePresetFromBook,
  inferPracticePresetFromConcept,
  type PracticeConfig
} from "../lib/data";
import {
  DEDUCED_EXERCISES_CATALOG,
  exerciseToPracticeConfig,
  playExerciseQuick,
  suggestBooksForQuery
} from "../lib/exerciseBuilder";
import { useInstrument } from "../context/InstrumentContext";
import { buildCrossInstrumentComparison } from "../lib/instrumentClassification";
import { useOptionalPractice } from "../context/PracticeContext";
import type { CustomExercise, ExerciseBookLink } from "../lib/storage";
import { BookCoverCard } from "./BookCoverCard";

export interface ConnectionsTarget {
  type: "section" | "concept" | "exercise" | "book";
  id: string;
  title: string;
  subtitle?: string;
  explanation?: string;
  howToStudy?: string;
  books?: ExerciseBookLink[];
  conceptIds?: string[];
  relatedSectionIds?: string[];
  exercise?: CustomExercise;
  openCrossInstrument?: boolean;
}

interface ConnectionsDrawerProps {
  target: ConnectionsTarget | null;
  onClose: () => void;
  onOpenSection: (id: string) => void;
  onOpenConcept: (id: string) => void;
  onOpenCreateExercise: (prefill?: Partial<CustomExercise>) => void;
  onApproveDeduced?: (ex: CustomExercise) => void;
  approvedDeducedIds?: string[];
  onOpenPractice?: (config: PracticeConfig) => void;
}

function norm(s: string): string {
  return s
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "");
}

export function ConnectionsDrawer({
  target,
  onClose,
  onOpenSection,
  onOpenConcept,
  onOpenCreateExercise,
  onApproveDeduced,
  approvedDeducedIds = [],
  onOpenPractice
}: ConnectionsDrawerProps) {
  const practiceCtx = useOptionalPractice();
  const { focus, setFocus } = useInstrument();
  const [showCrossCompare, setShowCrossCompare] = useState(true);

  useEffect(() => {
    if (!target) return;
    setShowCrossCompare(Boolean(target.openCrossInstrument ?? true));
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [target, onClose]);

  const enriched = useMemo(() => {
    if (!target) return null;

    let explanation = target.explanation ?? "";
    let howToStudy =
      target.howToStudy ??
      "1. Escuchá el color armónico primero. 2. Cantá la línea o las notas guía antes de tocar. 3. Llevalo a la Cabina o al Modo Atril en las 3 tonalidades del día.";
    let books: ExerciseBookLink[] = target.books ?? [];
    let conceptIds: string[] = target.conceptIds ?? [];
    let relatedSectionIds: string[] = target.relatedSectionIds ?? [];
    let directPracticeConfig: PracticeConfig | null = null;

    if (target.type === "section") {
      const sec = SECTION_BY_ID[target.id];
      if (sec) {
        explanation = explanation || sec.resumen;
        directPracticeConfig = inferPracticePreset(sec);
        conceptIds = Array.from(new Set([...conceptIds, ...sec.tags, ...(sec.citations?.conceptIds ?? [])])).filter(
          (id) => Boolean(GLOSSARY_RICH_MAP[id])
        );
        relatedSectionIds = Array.from(new Set([...relatedSectionIds, ...(sec.relacionados ?? [])])).filter(
          (id) => Boolean(SECTION_BY_ID[id])
        );
        const metaHits = HTML_ARCHIVE.cardMeta.filter((m) => m.secId === sec.id);
        if (metaHits.length > 0) {
          books = [
            ...books,
            ...metaHits.map((m) => ({
              book: m.book || "Referencia bibliográfica",
              author: m.author || sec.autor,
              loc: m.loc || "Sin página especificada",
              secId: m.secId
            }))
          ];
        } else if (sec.citations?.books?.length) {
          books = [
            ...books,
            ...sec.citations.books.map((b) => ({
              book: b,
              author: sec.autor,
              loc: sec.citations?.citas?.[0] ?? "Referencia general",
              secId: sec.id
            }))
          ];
        }
      }
    } else if (target.type === "concept") {
      const c = GLOSSARY_RICH_MAP[target.id];
      if (c) {
        explanation = explanation || c.def;
        howToStudy = c.example ? `Ejemplo aplicado: ${c.example}` : howToStudy;
        directPracticeConfig = inferPracticePresetFromConcept(c);
        relatedSectionIds = Array.from(new Set([...relatedSectionIds, ...c.sectionIds])).filter(
          (id) => Boolean(SECTION_BY_ID[id])
        );
        if (books.length === 0) {
          books = suggestBooksForQuery(`${c.label} ${c.category}`, 5);
        }
      }
    } else if (target.type === "book") {
      const bookNorm = norm(target.title);
      const matchingMeta = HTML_ARCHIVE.cardMeta.filter((m) => norm(m.book) === bookNorm);
      directPracticeConfig = inferPracticePresetFromBook(
        target.title,
        target.subtitle,
        matchingMeta.map((m) => m.secId)
      );
      explanation =
        explanation ||
        `Obra de ${target.subtitle || "referencia pedagógica"} con ${matchingMeta.length} capítulos o citas indexadas con página exacta de PDF.`;
      if (books.length <= 1 && matchingMeta.length > 0) {
        books = matchingMeta.map((m) => ({
          book: m.title || m.book,
          author: m.author || target.subtitle || "",
          loc: m.loc || "Página de PDF",
          secId: m.secId
        }));
      }
      relatedSectionIds = Array.from(
        new Set([
          ...relatedSectionIds,
          ...matchingMeta.map((m) => m.secId).filter((sid) => Boolean(SECTION_BY_ID[sid]))
        ])
      );
      conceptIds = Array.from(
        new Set(matchingMeta.flatMap((m) => m.tags).filter((cid) => Boolean(GLOSSARY_RICH_MAP[cid])))
      );
    } else if (target.type === "exercise" && target.exercise) {
      const ex = target.exercise;
      explanation =
        explanation ||
        ex.deducedFrom ||
        `Ejercicio ${ex.catalogKind} en ${ex.scaleName} (${ex.execution}, ${ex.octaves} octava/s).`;
      conceptIds = Array.from(new Set([...conceptIds, ...ex.linkedConceptIds]));
      if (books.length === 0) {
        books = ex.linkedBooks.length > 0 ? ex.linkedBooks : suggestBooksForQuery(ex.scaleName, 4);
      }
    }

    if (!directPracticeConfig && target.type !== "exercise") {
      directPracticeConfig = inferPracticePresetFromBook(target.title);
    }

    if (books.length === 0) {
      books = suggestBooksForQuery(target.title, 4);
    }

    // Deduplicate books
    const seenBooks = new Set<string>();
    const uniqueBooks = books
      .filter((b) => {
        const k = `${norm(b.book)}|${norm(b.loc)}`;
        if (seenBooks.has(k)) return false;
        seenBooks.add(k);
        return true;
      })
      .slice(0, 8);

    // Filter deduced exercises connected to this target
    const hay = norm(`${target.title} ${explanation} ${conceptIds.join(" ")}`);
    const deducedMatches = DEDUCED_EXERCISES_CATALOG.filter((ex) => {
      if (conceptIds.some((cid) => ex.linkedConceptIds.includes(cid))) return true;
      const scaleTk = norm(ex.scaleName).split(/\s+/)[0];
      if (scaleTk && scaleTk.length >= 4 && hay.includes(scaleTk)) return true;
      return false;
    }).slice(0, 4);

    // Atlas scales related
    const matchingScales = HTML_ARCHIVE.scaleTypes
      .filter((st) => hay.includes(norm(st.label).split(" ")[0]))
      .slice(0, 3);

    const crossAngles = buildCrossInstrumentComparison(
      target.title,
      directPracticeConfig ?? undefined
    );

    return {
      explanation: explanation || "Material integrado en el programa de estudio con referencias cruzadas.",
      howToStudy,
      books: uniqueBooks,
      conceptIds: conceptIds.slice(0, 12),
      relatedSectionIds: relatedSectionIds.slice(0, 8),
      deducedMatches: deducedMatches.length > 0 ? deducedMatches : DEDUCED_EXERCISES_CATALOG.slice(0, 2),
      matchingScales,
      directPracticeConfig,
      crossAngles
    };
  }, [target]);

  if (!target || !enriched) return null;

  return (
    <div
      className="fixed inset-0 z-[65] flex justify-end bg-ink/35 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-label={`Conexiones y libros de ${target.title}`}
      onClick={onClose}
    >
      <aside
        className="w-full max-w-[540px] h-full bg-surface border-l border-line flex flex-col shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <header className="px-6 py-4 border-b border-line flex items-start justify-between gap-4 shrink-0">
          <div className="min-w-0">
            <p className="text-xs text-muted">
              Conexiones y bibliografía
              {target.subtitle ? ` · ${target.subtitle}` : ""}
            </p>
            <h2 className="font-display text-xl font-semibold text-ink leading-snug mt-0.5 text-balance">
              {target.title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar panel"
            className="w-9 h-9 inline-flex items-center justify-center rounded-lg text-muted hover:text-ink hover:bg-subtle cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </header>

        {/* Scrollable sections */}
        <div className="flex-1 overflow-y-auto px-6 py-6 space-y-8">
          {/* 1. Explicación Pedagógica + Practicar este tema ahora */}
          <section className="space-y-3">
            <h3 className="text-sm font-semibold text-ink">1. Explicación pedagógica</h3>
            <p className="text-sm text-ink/90 leading-relaxed">{enriched.explanation}</p>
            <p className="text-xs text-muted leading-relaxed">{enriched.howToStudy}</p>

            {enriched.directPracticeConfig && onOpenPractice && (
              <div className="pt-2 flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenPractice(enriched.directPracticeConfig!);
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-accent hover:bg-accent-hover rounded-lg cursor-pointer transition-colors whitespace-nowrap shrink-0"
                >
                  <Play className="w-3.5 h-3.5" />
                  <span>Practicar este tema ahora</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowCrossCompare((v) => !v)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-accent bg-accent-soft hover:bg-accent hover:text-white rounded-lg cursor-pointer transition-colors whitespace-nowrap shrink-0"
                >
                  <ArrowLeftRight className="w-3.5 h-3.5" />
                  <span>Ver enfoque en otros instrumentos / Teoría base</span>
                </button>
              </div>
            )}

            {target.exercise && practiceCtx && (
              <div className="pt-2 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => playExerciseQuick(target.exercise!)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-ink bg-subtle hover:bg-line rounded-lg cursor-pointer transition-colors"
                >
                  <Play className="w-3.5 h-3.5" />
                  <span>Escuchar</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    practiceCtx.launchPractice(exerciseToPracticeConfig(target.exercise!));
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-accent hover:bg-accent-hover rounded-lg cursor-pointer transition-colors"
                >
                  <span>Abrir en Modo Atril</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setShowCrossCompare((v) => !v)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-accent bg-accent-soft hover:bg-accent hover:text-white rounded-lg cursor-pointer transition-colors"
                >
                  <ArrowLeftRight className="w-3.5 h-3.5" />
                  <span>Comparar instrumentos</span>
                </button>
              </div>
            )}
          </section>

          {/* Comparativa conceptual por instrumento (Regla de relación sin contaminar lista activa) */}
          {showCrossCompare && (
            <>
              <hr className="border-line" />
              <section className="space-y-3">
                <div className="flex items-baseline justify-between gap-2">
                  <h3 className="text-sm font-semibold text-ink">
                    Enfoque en otros instrumentos / Teoría base
                  </h3>
                  <span className="text-[11px] text-muted">Comparativa física</span>
                </div>
                <p className="text-xs text-muted leading-relaxed">
                  Un mismo principio armónico o melódico cambia de mecánica física según el instrumento. Compará y abrí el que necesites en la Cabina sin alterar tu filtro principal (o cambiá de foco con un clic).
                </p>
                <div className="divide-y divide-line border border-line rounded-xl overflow-hidden bg-canvas">
                  {enriched.crossAngles.map((angle) => {
                    const isCurrentFocus = angle.focus === focus;
                    return (
                      <div key={angle.focus} className="p-3.5 space-y-1.5">
                        <div className="flex items-center justify-between gap-2">
                          <div className="min-w-0">
                            <p className="text-xs font-semibold text-ink">
                              {angle.instrumentLabel}
                              {isCurrentFocus && (
                                <span className="ml-2 text-[11px] font-mono text-accent">
                                  · Foco actual
                                </span>
                              )}
                            </p>
                            <p className="text-xs font-medium text-accent mt-0.5">
                              {angle.principle}
                            </p>
                          </div>
                          <div className="flex items-center gap-1.5 shrink-0">
                            {!isCurrentFocus && (
                              <button
                                type="button"
                                onClick={() => setFocus(angle.focus)}
                                className="px-2.5 py-1 text-[11px] font-medium text-ink bg-surface border border-line hover:border-accent rounded-md cursor-pointer whitespace-nowrap"
                              >
                                Fijar foco
                              </button>
                            )}
                            {onOpenPractice && (
                              <button
                                type="button"
                                onClick={() => {
                                  onClose();
                                  onOpenPractice(angle.practiceConfig);
                                }}
                                className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold text-white bg-accent hover:bg-accent-hover rounded-md cursor-pointer whitespace-nowrap"
                              >
                                <Play className="w-3 h-3" />
                                <span>Practicar</span>
                              </button>
                            )}
                          </div>
                        </div>
                        <p className="text-xs text-muted leading-relaxed">
                          {angle.physicalMechanics}
                        </p>
                      </div>
                    );
                  })}
                </div>
              </section>
            </>
          )}

          <hr className="border-line" />

          {/* 2. Libros y Páginas Exactas de PDF */}
          <section className="space-y-3">
            <div className="flex items-baseline justify-between gap-2">
              <h3 className="text-sm font-semibold text-ink">2. Libros y páginas de PDF</h3>
              <span className="text-xs text-muted tabular-nums">{enriched.books.length} fuentes</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {enriched.books.map((b, i) => (
                <div key={`${b.book}-${i}`} className="flex flex-col gap-1.5">
                  <BookCoverCard
                    title={b.book}
                    author={b.author}
                    pdfPage={b.loc}
                    compact
                    onClick={
                      b.secId && ALL_SECTIONS.some((s) => s.id === b.secId)
                        ? () => {
                            onClose();
                            onOpenSection(b.secId!);
                          }
                        : undefined
                    }
                  />
                  <p className="text-xs text-muted leading-snug">{b.loc}</p>
                </div>
              ))}
            </div>
          </section>

          <hr className="border-line" />

          {/* 3. Conceptos Compartidos */}
          <section className="space-y-3">
            <h3 className="text-sm font-semibold text-ink">3. Conceptos y textos compartidos</h3>
            {enriched.conceptIds.length > 0 ? (
              <div className="flex flex-wrap gap-2">
                {enriched.conceptIds.map((cid) => {
                  const c = GLOSSARY_RICH_MAP[cid];
                  if (!c) return null;
                  return (
                    <button
                      key={cid}
                      type="button"
                      onClick={() => {
                        onClose();
                        onOpenConcept(cid);
                      }}
                      className="px-3 py-1.5 text-xs font-medium text-ink bg-subtle hover:bg-accent-soft hover:text-accent rounded-md cursor-pointer transition-colors"
                    >
                      {c.label}
                    </button>
                  );
                })}
              </div>
            ) : (
              <p className="text-xs text-muted">Sin conceptos etiquetados directamente en esta entrada.</p>
            )}

            {enriched.relatedSectionIds.length > 0 && (
              <ul className="pt-2 divide-y divide-line">
                {enriched.relatedSectionIds.map((sid) => {
                  const s = SECTION_BY_ID[sid];
                  if (!s) return null;
                  return (
                    <li key={sid}>
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onOpenSection(sid);
                        }}
                        className="w-full py-2.5 flex items-center justify-between gap-3 text-left group cursor-pointer"
                      >
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-ink group-hover:text-accent truncate">
                            {s.titulo}
                          </p>
                          <p className="text-xs text-muted truncate">{s.autor}</p>
                        </div>
                        <ArrowRight className="w-3.5 h-3.5 text-muted group-hover:text-accent shrink-0" />
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}

            {enriched.matchingScales.length > 0 && (
              <p className="text-xs text-muted pt-1">
                Escalas afines en el Atlas: {enriched.matchingScales.map((s) => s.label).join(" · ")}
              </p>
            )}
          </section>

          <hr className="border-line" />

          {/* 4. Ejercicios Deducidos de este Material */}
          <section className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-ink">4. Ejercicios deducidos</h3>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenCreateExercise({
                    title: `Ejercicio desde ${target.title.slice(0, 40)}`,
                    linkedConceptIds: enriched.conceptIds.slice(0, 3),
                    linkedBooks: enriched.books.slice(0, 2)
                  });
                }}
                className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-white bg-accent hover:bg-accent-hover rounded-lg cursor-pointer transition-colors whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Crear / Deducir</span>
              </button>
            </div>

            <div className="divide-y divide-line">
              {enriched.deducedMatches.map((ex) => {
                const approved = approvedDeducedIds.includes(ex.id);
                return (
                  <div key={ex.id} className="py-3 space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-ink leading-snug">{ex.title}</p>
                        <p className="text-xs text-muted mt-0.5 leading-relaxed">{ex.deducedFrom}</p>
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => playExerciseQuick(ex)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-ink bg-subtle hover:bg-line rounded-md cursor-pointer"
                      >
                        <Play className="w-3 h-3" />
                        <span>Play</span>
                      </button>
                      {practiceCtx && (
                        <button
                          type="button"
                          onClick={() => {
                            onClose();
                            practiceCtx.launchPractice(exerciseToPracticeConfig(ex));
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-accent bg-accent-soft hover:bg-accent hover:text-white rounded-md cursor-pointer transition-colors"
                        >
                          <span>Modo Atril</span>
                        </button>
                      )}
                      {onApproveDeduced && (
                        <button
                          type="button"
                          disabled={approved}
                          onClick={() => onApproveDeduced(ex)}
                          className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors ${
                            approved
                              ? "text-emerald-800 bg-emerald-50 cursor-default"
                              : "text-ink border border-line hover:border-accent hover:text-accent cursor-pointer"
                          }`}
                        >
                          <BookOpen className="w-3 h-3" />
                          <span>{approved ? "Guardado en rutina" : "Aprobar y guardar"}</span>
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      </aside>
    </div>
  );
}

