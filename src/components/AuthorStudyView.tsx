// src/components/AuthorStudyView.tsx
// Estudio por Autor:
// Consume getAuthorDossier() y getCatalogBundle() de masterCatalog.ts para cualquiera
// de los ~300 autores canónicos, enriqueciendo con authorCatalog.ts cuando existe.
// Muestra resumen metodológico, instrumento principal, alias unificados,
// jerarquía SeriesNode → WorkNode → VolumeNode y ruta "Por dónde empezar".

import { useEffect, useMemo, useState } from "react";
import {
  ArrowLeft,
  BookOpen,
  Check,
  Compass,
  Layers,
  Play,
  Sparkles,
} from "lucide-react";
import { getAuthorDossier, getCatalogBundle } from "../catalog/masterCatalog";
import type {
  AuthorNode,
  ChapterNode,
  SeriesNode,
  VolumeNode,
  WorkNode,
} from "../catalog/schema";
import {
  getAuthorByIdOrName,
  type AuthorStudyStep,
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

function normKey(s: string): string {
  return (s || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .trim();
}

interface HierarchyWork {
  work: WorkNode;
  volumes: Array<{
    volume: VolumeNode;
    chapters: ChapterNode[];
  }>;
}

interface HierarchySeries {
  series: SeriesNode | null;
  works: HierarchyWork[];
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
  onBack,
}: AuthorStudyViewProps) {
  const { focus, activeKeyPc } = useInstrument();

  const bundle = useMemo(() => getCatalogBundle(), []);
  const legacyAuthor = useMemo(() => getAuthorByIdOrName(authorIdOrName), [authorIdOrName]);

  const dossier = useMemo(() => {
    const candidates = [
      legacyAuthor?.id,
      authorIdOrName,
      normKey(authorIdOrName),
    ].filter((c): c is string => Boolean(c));

    for (const c of candidates) {
      const found = getAuthorDossier(c);
      if (found && found.node.type === "author") {
        return { node: found.node as AuthorNode, relations: found.relations };
      }
    }

    // Fallback scan over preferred/alias labels for normalized name matches
    const targetNorm = normKey(authorIdOrName);
    for (const node of Object.values(bundle.nodes)) {
      if (node.type !== "author") continue;
      if (node.labels.some((l) => normKey(l.text) === targetNorm)) {
        const found = getAuthorDossier(node.id);
        if (found && found.node.type === "author") {
          return { node: found.node as AuthorNode, relations: found.relations };
        }
      }
    }
    return null;
  }, [authorIdOrName, legacyAuthor?.id, bundle]);

  const authorNode = dossier?.node ?? null;

  // Build grouped SeriesNode -> WorkNode -> VolumeNode -> ChapterNode hierarchy
  const hierarchy = useMemo<HierarchySeries[]>(() => {
    if (!authorNode) return [];
    const authId = authorNode.id;

    // Gather works linked via edges or authorId property
    const workIdSet = new Set<string>();
    for (const edge of bundle.edges) {
      if (edge.relationKind === "author_of" && edge.sourceId === authId) {
        if (bundle.nodes[edge.targetId]?.type === "work") {
          workIdSet.add(edge.targetId);
        }
      }
    }
    for (const node of Object.values(bundle.nodes)) {
      if (node.type === "work" && node.authorId === authId) {
        workIdSet.add(node.id);
      }
    }

    const workNodes: WorkNode[] = Array.from(workIdSet)
      .map((id) => bundle.nodes[id])
      .filter((n): n is WorkNode => Boolean(n && n.type === "work"));

    // Gather series nodes belonging to this author or containing their works
    const seriesMap = new Map<string, SeriesNode>();
    for (const node of Object.values(bundle.nodes)) {
      if (node.type === "series") {
        if (
          node.authorId === authId ||
          node.workIds.some((wid) => workIdSet.has(wid))
        ) {
          seriesMap.set(node.id, node);
        }
      }
    }

    const buildWorkEntry = (work: WorkNode): HierarchyWork => {
      const volIds = new Set<string>(work.volumeIds ?? []);
      for (const edge of bundle.edges) {
        if (edge.relationKind === "work_contains_volume" && edge.sourceId === work.id) {
          volIds.add(edge.targetId);
        }
      }
      const volumes = Array.from(volIds)
        .map((vid) => bundle.nodes[vid])
        .filter((n): n is VolumeNode => Boolean(n && n.type === "volume"))
        .sort((a, b) => (a.volumeNumber ?? 0) - (b.volumeNumber ?? 0))
        .map((volume) => {
          const chIds = new Set<string>(volume.chapterIds ?? []);
          for (const edge of bundle.edges) {
            if (edge.relationKind === "volume_contains_chapter" && edge.sourceId === volume.id) {
              chIds.add(edge.targetId);
            }
          }
          const chapters = Array.from(chIds)
            .map((cid) => bundle.nodes[cid])
            .filter((n): n is ChapterNode => Boolean(n && n.type === "chapter"))
            .sort((a, b) => (a.chapterNumber ?? 0) - (b.chapterNumber ?? 0));
          return { volume, chapters };
        });

      return { work, volumes };
    };

    const usedWorkIds = new Set<string>();
    const result: HierarchySeries[] = [];

    for (const series of seriesMap.values()) {
      const sw = series.workIds
        .map((wid) => bundle.nodes[wid])
        .filter((n): n is WorkNode => Boolean(n && n.type === "work"));
      sw.forEach((w) => usedWorkIds.add(w.id));
      if (sw.length > 0) {
        result.push({
          series,
          works: sw.map(buildWorkEntry),
        });
      }
    }

    const standaloneWorks = workNodes.filter((w) => !usedWorkIds.has(w.id));
    if (standaloneWorks.length > 0) {
      result.push({
        series: null,
        works: standaloneWorks.map(buildWorkEntry),
      });
    }

    return result;
  }, [authorNode, bundle]);

  const authorBooks = useMemo(() => {
    if (legacyAuthor) {
      return legacyAuthor.bookIds.map((id) => BOOK_BY_ID[id]).filter(Boolean);
    }
    return [];
  }, [legacyAuthor]);

  const [selectedCombineBookId, setSelectedCombineBookId] = useState<string>(
    () => authorBooks.find((b) => b.chapters.length > 0)?.id ?? authorBooks[0]?.id ?? ""
  );

  useEffect(() => {
    const best = authorBooks.find((b) => b.chapters.length > 0)?.id ?? authorBooks[0]?.id ?? "";
    setSelectedCombineBookId(best);
  }, [legacyAuthor?.id, authorBooks]);

  // All canonical section IDs tied to this author (from legacyAuthor + hierarchy chapters)
  const allAuthorSectionIds = useMemo(() => {
    const set = new Set<string>();
    if (legacyAuthor) {
      legacyAuthor.sectionIds.forEach((id) => set.add(id));
    }
    for (const group of hierarchy) {
      for (const w of group.works) {
        for (const v of w.volumes) {
          for (const ch of v.chapters) {
            if (SECTION_BY_ID[ch.id]) set.add(ch.id);
            for (const sid of ch.sectionIds ?? []) {
              if (SECTION_BY_ID[sid]) set.add(sid);
            }
          }
        }
      }
    }
    return Array.from(set);
  }, [legacyAuthor, hierarchy]);

  if (!authorNode && !legacyAuthor) {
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

  const displayName =
    authorNode?.labels.find((l) => l.kind === "preferred")?.text ||
    authorNode?.labels[0]?.text ||
    legacyAuthor?.name ||
    authorIdOrName;

  const unifiedAliases = Array.from(
    new Set([
      ...(authorNode?.labels
        .filter((l) => l.kind === "alias" || l.kind === "legacy")
        .map((l) => l.text) ?? []),
      ...(legacyAuthor?.aliases ?? []),
    ])
  ).filter((a) => normKey(a) !== normKey(displayName));

  const primaryInstrumentText =
    legacyAuthor?.primaryInstrumentLabel ||
    authorNode?.primaryInstrumentIds
      ?.map((id) => bundle.nodes[id]?.labels[0]?.text || id)
      .join(" · ") ||
    (authorNode?.authorKind === "organization" ? "Institución / Cátedra" : "Multidisciplinar");

  const methodSummaryText =
    authorNode?.methodSummary ||
    legacyAuthor?.philosophy ||
    "Fuente integrada al catálogo unificado de Cuaderno Musical.";

  const totalWorksCount = hierarchy.reduce((sum, g) => sum + g.works.length, 0);
  const totalSections = allAuthorSectionIds.length;
  const dominatedCount = allAuthorSectionIds.filter(
    (id) => completedIds.has(id) || cardStatusMap[id] === "dominado"
  ).length;
  const practicingCount = allAuthorSectionIds.filter(
    (id) => !completedIds.has(id) && cardStatusMap[id] === "en_practica"
  ).length;
  const difficultCount = allAuthorSectionIds.filter(
    (id) => cardStatusMap[id] === "dificil"
  ).length;
  const keysPracticedTotal = allAuthorSectionIds.reduce(
    (sum, id) => sum + (keyMasteryMap[id]?.length ?? 0),
    0
  );
  const progressPct =
    totalSections > 0 ? Math.round((dominatedCount / totalSections) * 100) : 0;

  const selectedCombineBook =
    BOOK_BY_ID[selectedCombineBookId] ?? authorBooks[0] ?? null;

  const recommendedStart = authorNode?.recommendedStart ?? null;

  const renderStage = (title: string, desc: string, steps: AuthorStudyStep[]) => {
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
                      onClick={() => onOpenSection(st.secId!, allAuthorSectionIds)}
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
          Dossier canónico · {Math.max(authorBooks.length, totalWorksCount)}{" "}
          {Math.max(authorBooks.length, totalWorksCount) === 1 ? "obra" : "obras"} · {totalSections}{" "}
          {totalSections === 1 ? "sección" : "secciones"}
        </span>
      </div>

      {/* Master Header (Cabecera del Maestro) */}
      <header className="bg-surface border border-line rounded-xl p-6 md:p-8 space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-6">
          <div className="space-y-2 max-w-3xl">
            <p className="text-xs font-medium text-accent">
              {primaryInstrumentText}
              {legacyAuthor?.styles?.length ? ` · ${legacyAuthor.styles.join(" · ")}` : ""}
            </p>
            <h1 className="font-display text-3xl md:text-4xl font-semibold text-ink tracking-tight text-balance">
              {displayName}
            </h1>
            {unifiedAliases.length > 0 && (
              <p className="text-xs text-muted">
                Alias unificados en biblioteca: {unifiedAliases.slice(0, 8).join(" · ")}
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
              Resumen metodológico
            </h2>
            <p className="text-sm text-ink/90 leading-relaxed">{methodSummaryText}</p>
          </div>
          <div className="space-y-1.5">
            <h2 className="text-xs font-semibold text-ink uppercase tracking-wide">
              Qué problema técnico / armónico resuelve
            </h2>
            <p className="text-sm text-ink/90 leading-relaxed">
              {legacyAuthor?.problemSolved ||
                "Aporta fundamentos verificables, ejercicios y referencias cruzadas dentro del catálogo canónico."}
            </p>
          </div>
        </div>

        {/* Highlighted Recommended Start from AuthorNode */}
        {recommendedStart && (
          <div className="pt-4 border-t border-line flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-accent-soft/40 border border-accent/20 rounded-xl p-4">
            <div className="space-y-1 min-w-0">
              <p className="text-xs font-semibold text-accent inline-flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                Por dónde empezar (recomendación editorial)
              </p>
              <p className="text-xs text-ink leading-relaxed">{recommendedStart.reason}</p>
            </div>
            <button
              type="button"
              onClick={() => {
                const targetSec = SECTION_BY_ID[recommendedStart.sourceNodeId];
                if (targetSec) {
                  onStartPractice(
                    {
                      ...inferPracticePreset(targetSec),
                      focusInstrument: focus,
                      rootPc: recommendedStart.key ?? activeKeyPc,
                    },
                    undefined,
                    targetSec.id
                  );
                } else {
                  onStartPractice({
                    tab: recommendedStart.mode === "ritmo" ? "ritmo" : "piano",
                    focusInstrument: focus,
                    rootPc: recommendedStart.key ?? activeKeyPc,
                    sourceTitle: displayName,
                    practiceGuide: recommendedStart.reason,
                  });
                }
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-accent text-white hover:bg-accent-hover text-xs font-semibold cursor-pointer shrink-0 whitespace-nowrap"
            >
              <Play className="w-3.5 h-3.5" aria-hidden="true" />
              Iniciar ruta
            </button>
          </div>
        )}
      </header>

      {/* Conceptos Firma (Pilares de su sistema) */}
      {legacyAuthor && legacyAuthor.signatureConcepts.length > 0 && (
        <section aria-label="Conceptos firma del autor" className="space-y-4">
          <div>
            <h2 className="font-display text-2xl font-semibold text-ink">
              Conceptos firma (Pilares de su sistema)
            </h2>
            <p className="text-xs text-muted mt-0.5">
              Entrá directo a cada pilar de {displayName} en el Modo Libro o probalo configurado en la Cabina.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {legacyAuthor.signatureConcepts.map((sig) => (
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
                    onClick={() => onStartPractice(sig.practiceConfig, sig.bookId, sig.secId)}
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

      {/* Canonical Hierarchy: SeriesNode -> WorkNode -> VolumeNode */}
      {hierarchy.length > 0 && (
        <section aria-label="Obras y volúmenes en el catálogo" className="space-y-4">
          <div>
            <h2 className="font-display text-2xl font-semibold text-ink inline-flex items-center gap-2">
              <Layers className="w-5 h-5 text-accent" aria-hidden="true" />
              <span>Colección canónica (Series → Obras → Volúmenes)</span>
            </h2>
            <p className="text-xs text-muted mt-0.5">
              Estructura editorial unificada extraída del catálogo maestro con acceso directo y marca de dominio.
            </p>
          </div>

          <div className="space-y-4">
            {hierarchy.map((group, gi) => (
              <div
                key={group.series?.id ?? `standalone_${gi}`}
                className="bg-surface border border-line rounded-xl overflow-hidden"
              >
                <div className="px-5 py-3 border-b border-line bg-canvas/70 flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-display text-base font-semibold text-ink">
                    {group.series
                      ? group.series.labels[0]?.text || group.series.id
                      : "Obras individuales"}
                  </h3>
                  <span className="font-mono text-[11px] text-muted tabular-nums">
                    {group.works.length} {group.works.length === 1 ? "obra" : "obras"}
                  </span>
                </div>

                <div className="divide-y divide-line">
                  {group.works.map(({ work, volumes }) => (
                    <div key={work.id} className="p-5 space-y-3">
                      <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <p className="text-sm font-semibold text-ink">
                          {work.labels[0]?.text || work.id}
                        </p>
                        <span className="text-[11px] text-muted tabular-nums">
                          {volumes.length} {volumes.length === 1 ? "volumen" : "volúmenes"}
                        </span>
                      </div>

                      {volumes.length > 0 && (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                          {volumes.map(({ volume, chapters }) => {
                            const doneCh = chapters.filter(
                              (ch) =>
                                completedIds.has(ch.id) || cardStatusMap[ch.id] === "dominado"
                            ).length;
                            return (
                              <div
                                key={volume.id}
                                className="bg-canvas border border-line rounded-lg p-3.5 space-y-2"
                              >
                                <div className="flex items-center justify-between gap-2">
                                  <span className="text-xs font-semibold text-ink truncate">
                                    {volume.labels[0]?.text || volume.id}
                                  </span>
                                  {chapters.length > 0 && (
                                    <span className="font-mono text-[10px] text-muted tabular-nums shrink-0">
                                      {doneCh}/{chapters.length}
                                    </span>
                                  )}
                                </div>
                                {chapters.length > 0 && (
                                  <ul className="space-y-1 max-h-40 overflow-y-auto pr-1">
                                    {chapters.slice(0, 12).map((ch) => {
                                      const done =
                                        completedIds.has(ch.id) ||
                                        cardStatusMap[ch.id] === "dominado";
                                      const hasSec = Boolean(SECTION_BY_ID[ch.id]);
                                      return (
                                        <li
                                          key={ch.id}
                                          className="flex items-center justify-between gap-2 text-xs"
                                        >
                                          <button
                                            type="button"
                                            disabled={!hasSec}
                                            onClick={() =>
                                              hasSec && onOpenSection(ch.id, allAuthorSectionIds)
                                            }
                                            className={`min-w-0 flex items-center gap-1.5 text-left truncate ${
                                              hasSec
                                                ? "text-ink hover:text-accent cursor-pointer"
                                                : "text-muted cursor-default"
                                            }`}
                                          >
                                            {done && (
                                              <Check className="w-3 h-3 text-emerald-600 shrink-0" />
                                            )}
                                            <span className="truncate">
                                              {ch.labels[0]?.text || ch.id}
                                            </span>
                                          </button>
                                          {ch.locator.locatorStatus === "known" &&
                                            ch.locator.printPage && (
                                              <span className="font-mono text-[10px] text-muted shrink-0 tabular-nums">
                                                {ch.locator.printPage}
                                              </span>
                                            )}
                                        </li>
                                      );
                                    })}
                                    {chapters.length > 12 && (
                                      <li className="text-[11px] text-muted pt-0.5">
                                        +{chapters.length - 12} capítulos adicionales en este volumen
                                      </li>
                                    )}
                                  </ul>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Ruta de Estudio del Autor ("Por dónde empezar") */}
      {legacyAuthor && (
        <section aria-label="Ruta de estudio del autor" className="space-y-4">
          <div>
            <h2 className="font-display text-2xl font-semibold text-ink inline-flex items-center gap-2">
              <Compass className="w-5 h-5 text-accent" aria-hidden="true" />
              <span>Ruta de estudio: Por dónde empezar</span>
            </h2>
            <p className="text-xs text-muted mt-0.5">
              Secuencia ordenada desde iniciación hasta dominio completo dentro del catálogo de {displayName}.
            </p>
          </div>

          <div className="space-y-4">
            {renderStage(
              "1. Iniciación",
              "Primeros volúmenes, principios base y mecanismos esenciales",
              legacyAuthor.studyPath.iniciacion
            )}
            {renderStage(
              "2. Desarrollo",
              "Conexión por tonalidades, desarrollo rítmico y ampliación del vocabulario",
              legacyAuthor.studyPath.desarrollo
            )}
            {renderStage(
              "3. Dominio",
              "Estructuras avanzadas, sustituciones, colores modales y aplicación integral",
              legacyAuthor.studyPath.dominio
            )}
          </div>
        </section>
      )}

      {/* Book Combiner right inside the Author View */}
      {selectedCombineBook && (
        <div className="space-y-3">
          {authorBooks.length > 1 && (
            <div className="flex flex-wrap items-center justify-between gap-2 px-1">
              <span className="text-xs font-semibold text-ink">
                Elegí cuál obra de {displayName} querés cruzar con otros autores:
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
