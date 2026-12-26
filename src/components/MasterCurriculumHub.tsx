// src/components/MasterCurriculumHub.tsx
// Default Home Screen: Master Ordered Curriculum (10 Areas x 48 Subcategories · Steps 1..177)
// Adapted live to all 6 Instrumental Profiles + Teoría General.

import { useEffect, useMemo, useState } from "react";
import {
  BookOpen,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  Compass,
  GitBranch,
  Layers,
  Library,
  ListOrdered,
  Map as MapIcon,
  Music,
  Play,
  RotateCcw,
  Search,
  Sliders,
  Sparkles,
  Star,
} from "lucide-react";
import {
  CURRICULUM_AREAS,
  CURRICULUM_LEVEL_META,
  type ConceptGraph,
  type ConceptNode,
  type CurriculumAreaId,
  type CurriculumLevel,
  type KeyName,
  type SourceExercise,
} from "../types/concepts";
import {
  filterAndAdaptConceptsForInstrument,
  filterConceptsCascade,
  getHydratedConceptGraph,
  getInstrumentHintForConcept,
  getSubcategoriesForArea,
  normalizeText,
  sortConceptsByMasterRoute,
  subscribeGraphUpdates,
  type AdaptedConceptResult,
  type InstrumentFilterMode,
} from "../lib/conceptGraphEngine";
import {
  INSTRUMENT_PROFILE_OPTIONS,
  useInstrument,
  type InstrumentProfile,
} from "../context/InstrumentContext";
import type { ConceptMasteryStatus, StudyProgress } from "../lib/storage";
import type { BookWork } from "../lib/bookCatalog";

interface VerifiedSourceRecord {
  id: string;
  author: string;
  title: string;
  year?: string;
  publisher?: string;
  pages?: string;
  detail?: string;
}

interface SourcesJsonData {
  citationsBySection?: Record<string, { books?: string[]; citas?: string[] }>;
  bibliography?: string[];
  verifiedSources?: Record<string, VerifiedSourceRecord>;
}

interface ResolvedAuthorSourceInfo {
  authorLabel: string;
  bookTitle: string;
  pageLabel: string;
  explanation: string;
  bookId: string | null;
  sectionId: string | null;
}

export type CurriculumViewMode = "route" | "areas";

interface MasterCurriculumHubProps {
  progress: StudyProgress;
  onChangeConceptMastery: (conceptId: string, status: ConceptMasteryStatus) => void;
  onOpenMechanical: (
    conceptId?: string,
    stage?: "mecanica" | "improvisar" | "tocar",
    exerciseId?: string | null,
    key?: KeyName
  ) => void;
  onOpenConcept: (conceptId: string) => void;
  onOpenBook?: (bookId: string, secId?: string) => void;
  onOpenSection?: (secId: string) => void;
  onOpenConceptTree: () => void;
  onOpenStudyPath: () => void;
  onOpenClassicPaths: () => void;
  onOpenPracticeCabin: () => void;
  onOpenLibrary: () => void;
}

const LEVELS_ORDERED: CurriculumLevel[] = ["basico", "intermedio", "avanzado", "generos"];

export function MasterCurriculumHub({
  progress,
  onChangeConceptMastery,
  onOpenMechanical,
  onOpenConcept,
  onOpenBook,
  onOpenSection,
  onOpenConceptTree,
  onOpenStudyPath,
  onOpenClassicPaths,
  onOpenPracticeCabin,
  onOpenLibrary,
}: MasterCurriculumHubProps) {
  const { instrumentProfile, setInstrumentProfile, setClef } = useInstrument();

  const [graph, setGraph] = useState<ConceptGraph | null>(null);
  const [sourcesData, setSourcesData] = useState<SourcesJsonData | null>(null);
  const [bookCatalogList, setBookCatalogList] = useState<BookWork[]>([]);
  const [expandedConceptIds, setExpandedConceptIds] = useState<Record<string, boolean>>({});
  const [viewMode, setViewMode] = useState<CurriculumViewMode>("route");

  // Instrument specialization filter mode (applicable / exclusive / all 177)
  const [instrumentFilterMode, setInstrumentFilterMode] =
    useState<InstrumentFilterMode>("applicable");
  const [percussionMelodic, setPercussionMelodic] = useState<boolean>(false);
  const [theoryClefLabel, setTheoryClefLabel] = useState<
    "Sol" | "Fa" | "Do 3ª" | "Do 4ª" | "Sol+Fa"
  >("Sol+Fa");

  // Cascading filters
  const [levelFilter, setLevelFilter] = useState<CurriculumLevel | "all">("all");
  const [areaFilter, setAreaFilter] = useState<CurriculumAreaId | "all">("all");
  const [subFilter, setSubFilter] = useState<string | "all">("all");
  const [masteryFilter, setMasteryFilter] = useState<"all" | "pending" | "mastered">("all");
  const [query, setQuery] = useState("");

  // Area accordion state for "Por Área y Subcategoría" view
  const [selectedAreaId, setSelectedAreaId] = useState<CurriculumAreaId>("melodia");
  const [collapsedStages, setCollapsedStages] = useState<Record<string, boolean>>({});
  const [collapsedSubs, setCollapsedSubs] = useState<Record<string, boolean>>({});

  useEffect(() => {
    let active = true;
    const load = () => {
      void getHydratedConceptGraph().then((g) => {
        if (active) setGraph(g);
      });
    };
    load();
    const unsub = subscribeGraphUpdates(load);
    return () => {
      active = false;
      unsub();
    };
  }, []);

  // Lazy-load sources.json and bookCatalog when user expands any Concepto y Autores drawer
  const hasAnyExpanded = useMemo(
    () => Object.values(expandedConceptIds).some(Boolean),
    [expandedConceptIds]
  );

  useEffect(() => {
    if (!hasAnyExpanded) return;
    let active = true;
    if (!sourcesData) {
      void import("../data/sources.json").then((mod) => {
        if (active) setSourcesData((mod.default ?? mod) as SourcesJsonData);
      });
    }
    if (bookCatalogList.length === 0) {
      void import("../lib/bookCatalog").then((mod) => {
        if (active) setBookCatalogList(mod.BOOK_CATALOG);
      });
    }
    return () => {
      active = false;
    };
  }, [hasAnyExpanded, sourcesData, bookCatalogList.length]);

  // Reset subcategory when area changes if incompatible
  const availableSubcategories = useMemo(
    () => getSubcategoriesForArea(areaFilter),
    [areaFilter]
  );

  useEffect(() => {
    if (subFilter !== "all" && !availableSubcategories.includes(subFilter)) {
      setSubFilter("all");
    }
  }, [availableSubcategories, subFilter]);

  const activeProfileMeta = useMemo(
    () =>
      INSTRUMENT_PROFILE_OPTIONS.find((o) => o.id === instrumentProfile) ??
      INSTRUMENT_PROFILE_OPTIONS[0],
    [instrumentProfile]
  );

  const allNodes = useMemo(
    () => (graph ? sortConceptsByMasterRoute(graph.nodes) : []),
    [graph]
  );

  const masteryMap = progress.conceptMastery ?? {};

  const isMastered = (conceptId: string) => masteryMap[conceptId] === "dominado";

  const stats = useMemo(() => {
    const total = allNodes.length || 177;
    let mastered = 0;
    const byLevel: Record<CurriculumLevel, { total: number; mastered: number }> = {
      basico: { total: 0, mastered: 0 },
      intermedio: { total: 0, mastered: 0 },
      avanzado: { total: 0, mastered: 0 },
      generos: { total: 0, mastered: 0 },
    };
    const byArea: Record<CurriculumAreaId, { total: number; mastered: number }> = {
      melodia: { total: 0, mastered: 0 },
      armonia: { total: 0, mastered: 0 },
      tecnica: { total: 0, mastered: 0 },
      ritmo: { total: 0, mastered: 0 },
      orquestacion: { total: 0, mastered: 0 },
      acustica: { total: 0, mastered: 0 },
      lutheria: { total: 0, mastered: 0 },
      produccion: { total: 0, mastered: 0 },
      oido: { total: 0, mastered: 0 },
      repertorio: { total: 0, mastered: 0 },
    };

    for (const n of allNodes) {
      const done = masteryMap[n.id] === "dominado";
      if (done) mastered++;
      if (n.level && byLevel[n.level]) {
        byLevel[n.level].total++;
        if (done) byLevel[n.level].mastered++;
      }
      if (n.areaId && byArea[n.areaId]) {
        byArea[n.areaId].total++;
        if (done) byArea[n.areaId].mastered++;
      }
    }

    const pct = total > 0 ? Math.round((mastered / total) * 100) : 0;
    return { total, mastered, pct, byLevel, byArea };
  }, [allNodes, masteryMap]);

  // Instrument relevance counts & adapted catalog
  const instrumentCounts = useMemo(() => {
    const applicable = filterAndAdaptConceptsForInstrument(
      allNodes,
      instrumentProfile,
      "applicable",
      { percussionMelodic }
    ).length;
    const exclusive = filterAndAdaptConceptsForInstrument(
      allNodes,
      instrumentProfile,
      "exclusive",
      { percussionMelodic }
    ).length;
    return { applicable, exclusive, all: allNodes.length || 177 };
  }, [allNodes, instrumentProfile, percussionMelodic]);

  const adaptedEntries = useMemo<AdaptedConceptResult[]>(
    () =>
      filterAndAdaptConceptsForInstrument(
        allNodes,
        instrumentProfile,
        instrumentFilterMode,
        { percussionMelodic }
      ),
    [allNodes, instrumentProfile, instrumentFilterMode, percussionMelodic]
  );

  const adaptedById = useMemo(
    () => new Map(adaptedEntries.map((item) => [item.node.id, item])),
    [adaptedEntries]
  );

  const filteredNodes = useMemo(() => {
    const instrumentNodes = adaptedEntries.map((a) => a.node);
    const base = filterConceptsCascade(instrumentNodes, {
      level: levelFilter,
      areaId: areaFilter,
      subcategory: subFilter,
      query,
    });
    if (masteryFilter === "mastered") {
      return base.filter((n) => masteryMap[n.id] === "dominado");
    }
    if (masteryFilter === "pending") {
      return base.filter((n) => masteryMap[n.id] !== "dominado");
    }
    return base;
  }, [adaptedEntries, levelFilter, areaFilter, subFilter, query, masteryFilter, masteryMap]);

  // Next recommended unmastered step within active instrument view
  const nextStepNode = useMemo(
    () =>
      filteredNodes.find((n) => masteryMap[n.id] !== "dominado") ??
      allNodes.find((n) => masteryMap[n.id] !== "dominado") ??
      allNodes[0] ??
      null,
    [filteredNodes, allNodes, masteryMap]
  );

  const groupedByStage = useMemo(() => {
    return LEVELS_ORDERED.map((lvl) => ({
      level: lvl,
      meta: CURRICULUM_LEVEL_META[lvl],
      nodes: filteredNodes.filter((n) => n.level === lvl),
    })).filter((g) => g.nodes.length > 0);
  }, [filteredNodes]);

  const activeAreaDef = useMemo(
    () =>
      CURRICULUM_AREAS.find((a) => a.id === selectedAreaId) ?? CURRICULUM_AREAS[0],
    [selectedAreaId]
  );

  const areaSubcategoryGroups = useMemo(() => {
    const inArea = filteredNodes.filter((n) => n.areaId === activeAreaDef.id);
    return activeAreaDef.subcategories.map((subTitle) => ({
      subTitle,
      nodes: inArea.filter((n) => n.subcategory === subTitle),
    }));
  }, [filteredNodes, activeAreaDef]);

  const hasActiveFilters =
    levelFilter !== "all" ||
    areaFilter !== "all" ||
    subFilter !== "all" ||
    masteryFilter !== "all" ||
    query.trim().length > 0;

  const resetFilters = () => {
    setLevelFilter("all");
    setAreaFilter("all");
    setSubFilter("all");
    setMasteryFilter("all");
    setQuery("");
  };

  const toggleMastery = (node: ConceptNode) => {
    const next: ConceptMasteryStatus = isMastered(node.id)
      ? "por_aprender"
      : "dominado";
    onChangeConceptMastery(node.id, next);
  };

  const toggleConceptDrawer = (conceptId: string) => {
    setExpandedConceptIds((prev) => ({
      ...prev,
      [conceptId]: !prev[conceptId],
    }));
  };

  const getFeaturedExercise = (node: ConceptNode): SourceExercise | undefined =>
    node.sourceExercises.find((e) => e.isFeatured) ?? node.sourceExercises[0];

  const resolveAuthorSourceInfo = (
    node: ConceptNode,
    ex: SourceExercise
  ): ResolvedAuthorSourceInfo => {
    const verifiedList = sourcesData?.verifiedSources
      ? Object.values(sourcesData.verifiedSources)
      : [];
    const exSourceNorm = normalizeText(ex.sourceTitle ?? "");
    const exAuthorNorm = normalizeText(ex.authorName ?? "");
    const exIdNorm = normalizeText(ex.sourceId ?? "");

    // 1. Try matching verifiedSources in sources.json
    const verifiedMatch = verifiedList.find((vs) => {
      const vsTitle = normalizeText(vs.title);
      const vsAuthor = normalizeText(vs.author);
      const vsId = normalizeText(vs.id);
      if (exIdNorm && (vsId === exIdNorm || exIdNorm.includes(vsId) || vsId.includes(exIdNorm))) {
        return true;
      }
      if (exSourceNorm && vsTitle.length >= 5 && (exSourceNorm.includes(vsTitle) || vsTitle.includes(exSourceNorm))) {
        return true;
      }
      if (exAuthorNorm.length >= 4 && vsAuthor.includes(exAuthorNorm) && exSourceNorm.includes(vsTitle.slice(0, 12))) {
        return true;
      }
      return false;
    });

    // 2. Try matching citationsBySection in sources.json for the concept's sectionIds
    let matchedCita: string | null = null;
    let matchedCitaSecId: string | null = null;
    const nodeSecIds = node.sectionIds ?? [];
    if (sourcesData?.citationsBySection && nodeSecIds.length > 0) {
      for (const sid of nodeSecIds) {
        const entry = sourcesData.citationsBySection[sid];
        if (!entry) continue;
        const citaHit = (entry.citas ?? []).find((c) => {
          const cn = normalizeText(c);
          return (
            (exAuthorNorm.length >= 4 && cn.includes(exAuthorNorm.split(" ").pop() || exAuthorNorm)) ||
            (exSourceNorm.length >= 6 && cn.includes(exSourceNorm.slice(0, 18)))
          );
        });
        if (citaHit) {
          matchedCita = citaHit;
          matchedCitaSecId = sid;
          break;
        }
      }
    }

    // 3. Try matching a book in BOOK_CATALOG for direct navigation to BookReaderView
    let matchedBook: BookWork | null = null;
    let matchedSecId: string | null = matchedCitaSecId ?? nodeSecIds[0] ?? null;

    if (bookCatalogList.length > 0) {
      // First: match by title/author in BOOK_CATALOG
      const authorLast = exAuthorNorm.split(" ").filter((w) => w.length >= 3).pop() || "";
      matchedBook =
        bookCatalogList.find((b) => {
          const bt = normalizeText(b.title);
          const ba = normalizeText(b.author);
          if (exSourceNorm && bt.length >= 5 && (exSourceNorm.includes(bt) || bt.includes(exSourceNorm))) {
            return true;
          }
          if (verifiedMatch) {
            const vt = normalizeText(verifiedMatch.title);
            if (bt === vt || bt.includes(vt) || vt.includes(bt)) return true;
          }
          if (authorLast.length >= 4 && ba.includes(authorLast)) {
            // Prefer a book that also contains one of the concept's sections
            if (nodeSecIds.some((sid) => b.chapters.some((ch) => ch.secId === sid))) {
              return true;
            }
          }
          return false;
        }) ?? null;

      // Second: fallback by author last name alone in BOOK_CATALOG
      if (!matchedBook && authorLast.length >= 4) {
        matchedBook =
          bookCatalogList.find((b) => normalizeText(b.author).includes(authorLast)) ?? null;
      }

      // Third: fallback to primary book for the concept's first sectionId
      if (!matchedBook && nodeSecIds.length > 0) {
        matchedBook =
          bookCatalogList.find((b) =>
            b.chapters.some((ch) => nodeSecIds.includes(ch.secId))
          ) ?? null;
      }

      if (matchedBook) {
        const chapterInConcept = matchedBook.chapters.find((ch) =>
          nodeSecIds.includes(ch.secId)
        );
        if (chapterInConcept) {
          matchedSecId = chapterInConcept.secId;
        } else if (!matchedSecId || !matchedBook.chapters.some((ch) => ch.secId === matchedSecId)) {
          matchedSecId = matchedBook.chapters[0]?.secId ?? matchedSecId;
        }
      }
    }

    // 4. Resolve clean Author, Book Title, and Page / PDF reference
    const authorLabel =
      ex.authorName && ex.authorName !== "Varios / Tradición"
        ? ex.authorName
        : verifiedMatch?.author || matchedBook?.author || ex.authorName || "Fuente del catálogo";

    const bookTitle =
      ex.sourceTitle?.trim() ||
      verifiedMatch?.title ||
      matchedBook?.title ||
      node.title;

    let pageLabel = (ex.pageRef ?? "").trim();
    const isGenericPage =
      !pageLabel ||
      /^(sin p[aá]gina|carga manual|vinculado|secci[oó]n indexada)$/i.test(pageLabel);

    if (isGenericPage && matchedCita) {
      const parenMatch = matchedCita.match(/\(([^)]*(?:p\.|pp\.|cap\.|pdf|vol\.|secc)[^)]*)\)/i);
      if (parenMatch) pageLabel = parenMatch[1].trim();
    }
    if (isGenericPage && verifiedMatch?.pages) {
      pageLabel = verifiedMatch.pages;
    }
    if (isGenericPage && matchedBook && matchedSecId) {
      const ch = matchedBook.chapters.find((c) => c.secId === matchedSecId);
      if (ch?.pdfPageLabel) {
        pageLabel = ch.pdfPageLabel;
      }
    }
    if (!pageLabel) {
      pageLabel = "Sección indexada en biblioteca";
    }

    // 5. Resolve pedagogical explanation ("Cómo lo explica este autor")
    const rawNotes = (ex.notesText ?? "")
      .replace(/«undefined»/g, `«${node.title}»`)
      .replace(/\bundefined\b/g, node.title)
      .trim();
    const explanation =
      rawNotes ||
      verifiedMatch?.detail ||
      (matchedCita ? matchedCita.replace(/\s*\[[^\]]+\]\s*$/, "") : "") ||
      `Abordaje de ${authorLabel} sobre ${node.title}.`;

    return {
      authorLabel,
      bookTitle,
      pageLabel,
      explanation,
      bookId: matchedBook?.id ?? null,
      sectionId: matchedSecId,
    };
  };

  const renderConceptCard = (node: ConceptNode) => {
    const mastered = isMastered(node.id);
    const isExpanded = Boolean(expandedConceptIds[node.id]);
    const featuredEx = getFeaturedExercise(node);
    const stepNum = String(node.levelOrder ?? 0).padStart(2, "0");
    const lvlMeta = node.level ? CURRICULUM_LEVEL_META[node.level] : null;
    const hint = getInstrumentHintForConcept(node, instrumentProfile);
    const uniqueSources = Array.from(
      new Set(
        node.sourceExercises
          .filter((e) => !e.isPlaceholder)
          .map((e) => e.authorName || e.sourceTitle || e.sourceId)
          .filter(Boolean)
      )
    );
    const orderedExercises = [...node.sourceExercises].sort(
      (a, b) => Number(Boolean(b.isFeatured)) - Number(Boolean(a.isFeatured))
    );

    return (
      <article
        key={node.id}
        className={`rounded-xl border transition-all p-4 flex flex-col justify-between gap-3 ${
          mastered
            ? "bg-emerald-50/40 border-emerald-200/90"
            : "bg-surface border-line hover:border-accent/45"
        }`}
      >
        <div className="space-y-2.5">
          {/* Top metadata row: Step # + Level + Mastery indicator */}
          <div className="flex items-start justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5 min-w-0">
              <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-ink text-white text-[11px] font-mono font-bold tabular-nums shrink-0">
                #{stepNum}
              </span>
              {lvlMeta && (
                <span
                  className={`inline-flex items-center px-2 py-0.5 rounded-md border text-[11px] font-semibold ${lvlMeta.badgeClass}`}
                >
                  {lvlMeta.label}
                </span>
              )}
              {node.area && (
                <span className="text-[11px] font-medium text-muted truncate max-w-[200px]">
                  {node.area}
                </span>
              )}
            </div>
            <button
              type="button"
              onClick={() => toggleMastery(node)}
              title={mastered ? "Desmarcar como dominado" : "Marcar como dominado"}
              className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg border text-[11px] font-semibold transition-colors shrink-0 cursor-pointer ${
                mastered
                  ? "bg-emerald-600 text-white border-emerald-600 hover:bg-emerald-700"
                  : "bg-canvas text-muted border-line hover:border-emerald-500 hover:text-emerald-700"
              }`}
            >
              <Check className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{mastered ? "Dominado" : "Dominar"}</span>
            </button>
          </div>

          {/* Title & subcategory */}
          <div>
            <h3 className="font-display text-base font-bold text-ink leading-snug">
              {node.title}
            </h3>
            {node.subcategory && (
              <p className="text-[11px] font-medium text-accent mt-0.5">
                {node.subcategory}
              </p>
            )}
            <p className="text-xs text-muted mt-1 leading-relaxed">
              {node.description}
            </p>
          </div>

          {/* Tailored adaptation for the active instrument */}
          {(() => {
            const adapted = adaptedById.get(node.id);
            const resolvedHint = adapted?.adaptationText ?? hint;
            const badge = adapted?.translationBadge;
            const isExclusive = adapted?.relevance === "exclusive";
            return (
              <div className="rounded-lg bg-canvas border border-line/80 px-3 py-2 space-y-1">
                <div className="flex flex-wrap items-center justify-between gap-1.5 text-[10px] font-bold uppercase tracking-wider text-muted">
                  <span className="inline-flex items-center gap-1.5">
                    <Music className="w-3 h-3 text-accent shrink-0" aria-hidden="true" />
                    <span>Adaptación · {activeProfileMeta.shortLabel}</span>
                  </span>
                  {isExclusive && (
                    <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-amber-50 border border-amber-200 text-amber-800 normal-case tracking-normal text-[10px] font-semibold">
                      ★ Exclusivo
                    </span>
                  )}
                </div>
                {badge && (
                  <div className="text-[10px] font-semibold text-accent">
                    {badge}
                  </div>
                )}
                <p className="text-xs text-ink leading-relaxed">{resolvedHint}</p>
              </div>
            );
          })()}

          {/* Backing books / authors */}
          <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-muted">
            <BookOpen className="w-3.5 h-3.5 text-muted shrink-0" aria-hidden="true" />
            <span className="font-semibold text-ink tabular-nums">
              {node.sourceExercises.length}{" "}
              {node.sourceExercises.length === 1 ? "ejercicio" : "ejercicios"}
            </span>
            {uniqueSources.length > 0 && (
              <span className="truncate">
                · {uniqueSources.slice(0, 3).join(", ")}
                {uniqueSources.length > 3 ? ` +${uniqueSources.length - 3}` : ""}
              </span>
            )}
          </div>
        </div>

        {/* Direct Action Buttons */}
        <div className="pt-2.5 border-t border-line/70 flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() =>
              onOpenMechanical(node.id, "mecanica", featuredEx?.id ?? null, "C")
            }
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-ink text-white hover:bg-ink/90 text-xs font-semibold transition-colors cursor-pointer"
          >
            <Compass className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Mecánica (en C)</span>
          </button>

          <button
            type="button"
            onClick={() =>
              onOpenMechanical(node.id, "improvisar", featuredEx?.id ?? null, "C")
            }
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-accent text-white hover:bg-accent-hover text-xs font-semibold transition-colors cursor-pointer"
          >
            <Play className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Improvisar / Tocar</span>
          </button>

          <button
            type="button"
            onClick={() => toggleConceptDrawer(node.id)}
            aria-expanded={isExpanded}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-semibold transition-colors cursor-pointer ${
              isExpanded
                ? "bg-accent-soft border-accent text-accent"
                : "bg-canvas border-line hover:border-accent hover:text-accent text-ink"
            }`}
          >
            <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Concepto y Autores</span>
            {isExpanded ? (
              <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
            )}
          </button>
        </div>

        {/* Inline Expandable Drawer: Concepto y Autores */}
        {isExpanded && (
          <div className="mt-1 pt-3 border-t border-line space-y-3 bg-canvas/70 -mx-4 -mb-4 px-4 pb-4 rounded-b-xl">
            {/* Explicación conceptual */}
            <div className="space-y-1">
              <div className="text-[10px] font-bold uppercase tracking-wider text-muted">
                Explicación conceptual
              </div>
              <p className="text-xs text-ink leading-relaxed">{node.description}</p>
            </div>

            {/* Autores y libros */}
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10px] font-bold uppercase tracking-wider text-muted">
                  Autores y libros ({orderedExercises.length})
                </span>
                <button
                  type="button"
                  onClick={() => onOpenConcept(node.id)}
                  className="text-[11px] font-semibold text-accent hover:underline cursor-pointer"
                >
                  Ver ficha completa →
                </button>
              </div>

              <div className="space-y-2">
                {orderedExercises.map((ex) => {
                  const info = resolveAuthorSourceInfo(node, ex);
                  return (
                    <div
                      key={ex.id}
                      className={`rounded-lg border p-2.5 space-y-2 ${
                        ex.isFeatured
                          ? "bg-surface border-accent/40"
                          : "bg-surface/90 border-line"
                      }`}
                    >
                      <div className="flex flex-wrap items-start justify-between gap-1.5">
                        <div className="min-w-0 space-y-0.5">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="text-xs font-bold text-ink">
                              {info.authorLabel}
                            </span>
                            {ex.isFeatured && (
                              <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-amber-50 border border-amber-200 text-amber-800 text-[10px] font-bold">
                                <Star className="w-2.5 h-2.5 fill-amber-500 text-amber-500" aria-hidden="true" />
                                Destacado
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] font-medium text-ink/90 leading-snug">
                            {info.bookTitle}
                          </div>
                          <div className="text-[10px] font-semibold text-accent">
                            Ubicación: {info.pageLabel}
                          </div>
                        </div>
                      </div>

                      <p className="text-[11px] text-muted leading-relaxed">
                        {info.explanation}
                      </p>

                      <div className="flex flex-wrap items-center gap-1.5 pt-1">
                        <button
                          type="button"
                          onClick={() => {
                            if (info.bookId && onOpenBook) {
                              onOpenBook(info.bookId, info.sectionId ?? undefined);
                            } else if (info.sectionId && onOpenSection) {
                              onOpenSection(info.sectionId);
                            } else {
                              onOpenConcept(node.id);
                            }
                          }}
                          className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-canvas border border-line hover:border-accent hover:text-accent text-[11px] font-semibold text-ink transition-colors cursor-pointer"
                        >
                          <BookOpen className="w-3 h-3" aria-hidden="true" />
                          <span>Ir al libro</span>
                        </button>

                        <button
                          type="button"
                          onClick={() =>
                            onOpenMechanical(node.id, "mecanica", ex.id, "C")
                          }
                          className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-ink text-white hover:bg-ink/90 text-[11px] font-semibold transition-colors cursor-pointer"
                        >
                          <Compass className="w-3 h-3" aria-hidden="true" />
                          <span>Practicar esta versión</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </article>
    );
  };

  return (
    <div className="max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      {/* HERO: Active Instrument, Mastery Progress & Quick Links */}
      <section className="rounded-2xl bg-surface border border-line p-5 sm:p-6 shadow-xs space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-5">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-accent">
              <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Ruta Maestra Curricular · 10 Áreas × 48 Subcategorías</span>
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-ink tracking-tight">
              Plan de Estudio Completo (Pasos 1 al {stats.total})
            </h1>
            <p className="text-sm text-muted leading-relaxed">
              Todo el temario musical ordenado de <strong className="text-ink">1. Básico</strong> a{" "}
              <strong className="text-ink">4. Géneros y Repertorio</strong>, conectado a los{" "}
              <strong className="text-ink">411 libros</strong> de la biblioteca y adaptado en vivo a tu
              instrumento activo: <strong className="text-accent">{activeProfileMeta.label}</strong>.
            </p>
          </div>

          {/* Global Mastery Progress Card */}
          <div className="rounded-xl bg-canvas border border-line p-4 min-w-[270px] lg:w-[340px] space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-muted flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" aria-hidden="true" />
                Progreso global
              </span>
              <span className="text-sm font-bold text-ink tabular-nums">
                {stats.mastered} / {stats.total} dominados ({stats.pct}%)
              </span>
            </div>
            <div className="h-2.5 w-full rounded-full bg-subtle overflow-hidden">
              <div
                className="h-full bg-emerald-600 rounded-full transition-all duration-300"
                style={{ width: `${stats.pct}%` }}
              />
            </div>
            <div className="grid grid-cols-4 gap-1.5 pt-1 text-center">
              {LEVELS_ORDERED.map((lvl) => {
                const st = stats.byLevel[lvl];
                const meta = CURRICULUM_LEVEL_META[lvl];
                return (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => {
                      setViewMode("route");
                      setLevelFilter(levelFilter === lvl ? "all" : lvl);
                    }}
                    className={`rounded-lg px-1.5 py-1 border text-[10px] transition-colors cursor-pointer ${
                      levelFilter === lvl
                        ? "bg-ink text-white border-ink"
                        : "bg-surface border-line hover:border-accent/50 text-ink"
                    }`}
                  >
                    <div className="font-semibold truncate">{meta.shortLabel}</div>
                    <div className="tabular-nums opacity-80">
                      {st.mastered}/{st.total}
                    </div>
                  </button>
                );
              })}
            </div>
            {nextStepNode && (
              <button
                type="button"
                onClick={() => {
                  const feat = getFeaturedExercise(nextStepNode);
                  onOpenMechanical(nextStepNode.id, "mecanica", feat?.id ?? null, "C");
                }}
                className="w-full mt-1 inline-flex items-center justify-center gap-2 px-3 py-2 rounded-lg bg-accent hover:bg-accent-hover text-white text-xs font-semibold transition-colors cursor-pointer"
              >
                <Play className="w-3.5 h-3.5" aria-hidden="true" />
                <span className="truncate">
                  Continuar Paso #{String(nextStepNode.levelOrder ?? 1).padStart(2, "0")}:{" "}
                  {nextStepNode.title}
                </span>
              </button>
            )}
          </div>
        </div>

        {/* 6 Instrumental Profiles + Teoría Selector (synced with TopBar) */}
        <div className="pt-4 border-t border-line/80 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-muted">
              Perfil Instrumental Activo (6 perfiles + Teoría General)
            </span>
            <span className="text-xs font-medium text-accent">{activeProfileMeta.label}</span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {INSTRUMENT_PROFILE_OPTIONS.map((opt) => {
              const active = opt.id === instrumentProfile;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setInstrumentProfile(opt.id as InstrumentProfile)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                    active
                      ? "bg-ink text-white border-ink shadow-xs"
                      : "bg-canvas text-ink border-line hover:border-accent/60 hover:text-accent"
                  }`}
                >
                  {opt.shortLabel}
                </button>
              );
            })}
          </div>

          {/* 3 Compact Instrument Filter Buttons (Aplicables / Solo Exclusivos / Catálogo Completo 177) */}
          <div className="flex flex-wrap items-center gap-1.5 pt-1.5">
            <button
              type="button"
              onClick={() => setInstrumentFilterMode("applicable")}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-colors cursor-pointer ${
                instrumentFilterMode === "applicable"
                  ? "bg-accent text-white border-accent shadow-xs"
                  : "bg-canvas text-ink border-line hover:border-accent/60 hover:text-accent"
              }`}
            >
              <span>🎯 Aplicables a {activeProfileMeta.shortLabel}</span>
              <span className="tabular-nums opacity-85">({instrumentCounts.applicable})</span>
            </button>

            <button
              type="button"
              onClick={() => setInstrumentFilterMode("exclusive")}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-colors cursor-pointer ${
                instrumentFilterMode === "exclusive"
                  ? "bg-amber-600 text-white border-amber-600 shadow-xs"
                  : "bg-canvas text-ink border-line hover:border-amber-500/70 hover:text-amber-700"
              }`}
            >
              <span>⭐ Solo exclusivos de {activeProfileMeta.shortLabel}</span>
              <span className="tabular-nums opacity-85">({instrumentCounts.exclusive})</span>
            </button>

            <button
              type="button"
              onClick={() => setInstrumentFilterMode("all")}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-colors cursor-pointer ${
                instrumentFilterMode === "all"
                  ? "bg-ink text-white border-ink shadow-xs"
                  : "bg-canvas text-ink border-line hover:border-accent/60 hover:text-accent"
              }`}
            >
              <span>🌐 Ver catálogo completo ({instrumentCounts.all})</span>
            </button>

            {/* Percussion melodic mallets optional switch */}
            {instrumentProfile === "percussion" && (
              <label className="inline-flex items-center gap-1.5 ml-auto px-2.5 py-1 rounded-lg bg-canvas border border-line text-[11px] font-medium text-ink cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={percussionMelodic}
                  onChange={(e) => setPercussionMelodic(e.target.checked)}
                  className="accent-accent cursor-pointer"
                />
                <span>Vibráfono / Marimba (incluir melodía y armonía)</span>
              </label>
            )}

            {/* Teoría General free clef selector (Sol, Fa, Do 3ª, Do 4ª, Sol+Fa) */}
            {instrumentProfile === "theory" && (
              <div className="inline-flex items-center gap-1 ml-auto">
                <span className="text-[10px] font-bold uppercase tracking-wider text-muted mr-1">
                  Clave libre:
                </span>
                {(["Sol", "Fa", "Do 3ª", "Do 4ª", "Sol+Fa"] as const).map((cl) => (
                  <button
                    key={cl}
                    type="button"
                    onClick={() => {
                      setTheoryClefLabel(cl);
                      setClef(cl === "Fa" ? "bass" : "treble");
                    }}
                    className={`px-2 py-0.5 rounded-md text-[11px] font-semibold border cursor-pointer transition-colors ${
                      theoryClefLabel === cl
                        ? "bg-ink text-white border-ink"
                        : "bg-canvas text-ink border-line hover:border-accent"
                    }`}
                  >
                    {cl}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Direct Quick Links to all existing modules */}
        <div className="pt-3 border-t border-line/80 flex flex-wrap items-center gap-2">
          <span className="text-[11px] font-bold uppercase tracking-wider text-muted mr-1">
            Accesos directos:
          </span>
          <button
            type="button"
            onClick={() => {
              const feat = nextStepNode ? getFeaturedExercise(nextStepNode) : undefined;
              onOpenMechanical(nextStepNode?.id, "mecanica", feat?.id ?? null, "C");
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-canvas border border-line hover:border-accent hover:text-accent text-xs font-semibold text-ink transition-colors cursor-pointer"
          >
            <Compass className="w-3.5 h-3.5 text-accent" aria-hidden="true" />
            <span>Modo Mecánica + Improvisar + Tocar</span>
          </button>
          <button
            type="button"
            onClick={onOpenPracticeCabin}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-canvas border border-line hover:border-accent hover:text-accent text-xs font-semibold text-ink transition-colors cursor-pointer"
          >
            <Sliders className="w-3.5 h-3.5 text-accent" aria-hidden="true" />
            <span>Cabina de Práctica</span>
          </button>
          <button
            type="button"
            onClick={onOpenConceptTree}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-canvas border border-line hover:border-accent hover:text-accent text-xs font-semibold text-ink transition-colors cursor-pointer"
          >
            <GitBranch className="w-3.5 h-3.5 text-accent" aria-hidden="true" />
            <span>Árbol de Conceptos</span>
          </button>
          <button
            type="button"
            onClick={onOpenStudyPath}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-canvas border border-line hover:border-accent hover:text-accent text-xs font-semibold text-ink transition-colors cursor-pointer"
          >
            <Layers className="w-3.5 h-3.5 text-accent" aria-hidden="true" />
            <span>Camino Ramificado</span>
          </button>
          <button
            type="button"
            onClick={onOpenClassicPaths}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-canvas border border-line hover:border-accent hover:text-accent text-xs font-semibold text-ink transition-colors cursor-pointer"
          >
            <MapIcon className="w-3.5 h-3.5 text-accent" aria-hidden="true" />
            <span>8 Caminos Clásicos</span>
          </button>
          <button
            type="button"
            onClick={onOpenLibrary}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-canvas border border-line hover:border-accent hover:text-accent text-xs font-semibold text-ink transition-colors cursor-pointer"
          >
            <Library className="w-3.5 h-3.5 text-accent" aria-hidden="true" />
            <span>Biblioteca (411 Libros)</span>
          </button>
        </div>
      </section>

      {/* VIEW MODE TOGGLE + CASCADING FILTERS */}
      <section className="rounded-xl bg-surface border border-line p-4 space-y-3">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          {/* Primary View Mode Toggle */}
          <div className="inline-flex p-1 rounded-xl bg-canvas border border-line w-full md:w-auto">
            <button
              type="button"
              onClick={() => setViewMode("route")}
              className={`flex-1 md:flex-initial inline-flex items-center justify-center gap-2 px-3.5 py-2 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                viewMode === "route"
                  ? "bg-ink text-white shadow-xs"
                  : "text-muted hover:text-ink"
              }`}
            >
              <ListOrdered className="w-4 h-4" aria-hidden="true" />
              <span>Ruta Ordenada (Pasos 1 → {stats.total})</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode("areas")}
              className={`flex-1 md:flex-initial inline-flex items-center justify-center gap-2 px-3.5 py-2 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                viewMode === "areas"
                  ? "bg-ink text-white shadow-xs"
                  : "text-muted hover:text-ink"
              }`}
            >
              <Layers className="w-4 h-4" aria-hidden="true" />
              <span>Por Área y Subcategoría (10 × 48)</span>
            </button>
          </div>

          {/* Search box */}
          <div className="relative flex-1 md:max-w-sm">
            <Search
              className="w-4 h-4 text-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Buscar concepto, autor, escala, voicing..."
              className="w-full h-9 pl-9 pr-3 rounded-lg bg-canvas border border-line text-xs text-ink placeholder:text-muted focus:outline-none focus:border-accent"
            />
          </div>
        </div>

        {/* Cascading Selectors: Nivel -> Área (10) -> Subcategoría (48) -> Estado */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
          <div>
            <label
              htmlFor="curriculum-filter-level"
              className="block text-[10px] font-bold uppercase tracking-wider text-muted mb-1"
            >
              1. Nivel
            </label>
            <select
              id="curriculum-filter-level"
              value={levelFilter}
              onChange={(e) => setLevelFilter(e.target.value as CurriculumLevel | "all")}
              className="w-full h-9 px-2.5 rounded-lg bg-canvas border border-line text-xs font-medium text-ink"
            >
              <option value="all">Todos los niveles (1–177)</option>
              {LEVELS_ORDERED.map((lvl) => (
                <option key={lvl} value={lvl}>
                  {CURRICULUM_LEVEL_META[lvl].label} ({CURRICULUM_LEVEL_META[lvl].rangeLabel})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="curriculum-filter-area"
              className="block text-[10px] font-bold uppercase tracking-wider text-muted mb-1"
            >
              2. Área (10)
            </label>
            <select
              id="curriculum-filter-area"
              value={areaFilter}
              onChange={(e) => {
                const val = e.target.value as CurriculumAreaId | "all";
                setAreaFilter(val);
                if (val !== "all") setSelectedAreaId(val);
              }}
              className="w-full h-9 px-2.5 rounded-lg bg-canvas border border-line text-xs font-medium text-ink"
            >
              <option value="all">Todas las áreas (10)</option>
              {CURRICULUM_AREAS.map((area) => (
                <option key={area.id} value={area.id}>
                  {area.number}. {area.title} ({stats.byArea[area.id]?.total ?? 0})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="curriculum-filter-sub"
              className="block text-[10px] font-bold uppercase tracking-wider text-muted mb-1"
            >
              3. Subcategoría (48)
            </label>
            <select
              id="curriculum-filter-sub"
              value={subFilter}
              onChange={(e) => setSubFilter(e.target.value)}
              className="w-full h-9 px-2.5 rounded-lg bg-canvas border border-line text-xs font-medium text-ink"
            >
              <option value="all">
                {areaFilter === "all"
                  ? "Todas las subcategorías (48)"
                  : `Todas en esta área (${availableSubcategories.length})`}
              </option>
              {availableSubcategories.map((sub) => (
                <option key={sub} value={sub}>
                  {sub}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="curriculum-filter-status"
              className="block text-[10px] font-bold uppercase tracking-wider text-muted mb-1"
            >
              4. Estado
            </label>
            <div className="flex items-center gap-1.5">
              <select
                id="curriculum-filter-status"
                value={masteryFilter}
                onChange={(e) =>
                  setMasteryFilter(e.target.value as "all" | "pending" | "mastered")
                }
                className="flex-1 h-9 px-2.5 rounded-lg bg-canvas border border-line text-xs font-medium text-ink"
              >
                <option value="all">Todos ({filteredNodes.length})</option>
                <option value="pending">Pendientes</option>
                <option value="mastered">Dominados</option>
              </select>
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={resetFilters}
                  title="Limpiar filtros"
                  className="h-9 px-2.5 rounded-lg bg-canvas border border-line hover:border-accent hover:text-accent text-muted transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* LOADING STATE */}
      {!graph ? (
        <div className="rounded-xl bg-surface border border-line p-10 text-center text-sm text-muted">
          Cargando Ruta Maestra de 177 conceptos...
        </div>
      ) : viewMode === "route" ? (
        /* ================================================================
           VIEW 1: RUTA ORDENADA (PASOS 1 -> 177 EN 4 ETAPAS)
        ================================================================ */
        <div className="space-y-6">
          {groupedByStage.length === 0 ? (
            <div className="rounded-xl bg-surface border border-line p-10 text-center space-y-3">
              <p className="text-sm font-semibold text-ink">
                No hay conceptos que coincidan con los filtros seleccionados.
              </p>
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-accent text-white text-xs font-semibold cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Restablecer filtros</span>
              </button>
            </div>
          ) : (
            groupedByStage.map(({ level, meta, nodes }) => {
              const isCollapsed = Boolean(collapsedStages[level]);
              const doneInStage = nodes.filter((n) => isMastered(n.id)).length;
              return (
                <section
                  key={level}
                  className="rounded-2xl bg-surface border border-line overflow-hidden"
                >
                  <button
                    type="button"
                    onClick={() =>
                      setCollapsedStages((prev) => ({
                        ...prev,
                        [level]: !prev[level],
                      }))
                    }
                    className="w-full px-5 py-4 bg-canvas/70 hover:bg-subtle/60 border-b border-line flex flex-wrap items-center justify-between gap-3 text-left transition-colors cursor-pointer"
                  >
                    <div className="flex items-center gap-3">
                      {isCollapsed ? (
                        <ChevronRight className="w-4 h-4 text-muted" aria-hidden="true" />
                      ) : (
                        <ChevronDown className="w-4 h-4 text-muted" aria-hidden="true" />
                      )}
                      <span
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-md border text-xs font-bold ${meta.badgeClass}`}
                      >
                        {meta.label}
                      </span>
                      <span className="text-xs font-semibold text-muted tabular-nums">
                        {meta.rangeLabel} · {nodes.length}{" "}
                        {nodes.length === 1 ? "concepto" : "conceptos"}
                      </span>
                    </div>
                    <span className="text-xs font-semibold text-emerald-700 tabular-nums">
                      {doneInStage} / {nodes.length} dominados
                    </span>
                  </button>

                  {!isCollapsed && (
                    <div className="p-4 sm:p-5 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                      {nodes.map((node) => renderConceptCard(node))}
                    </div>
                  )}
                </section>
              );
            })
          )}
        </div>
      ) : (
        /* ================================================================
           VIEW 2: POR ÁREA Y SUBCATEGORÍA (10 ÁREAS x 48 SUBCATEGORÍAS)
        ================================================================ */
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Left column: 10 Areas Navigator */}
          <aside className="lg:col-span-4 xl:col-span-3 rounded-2xl bg-surface border border-line p-3 space-y-1.5">
            <div className="px-2 py-1.5 text-[11px] font-bold uppercase tracking-wider text-muted">
              10 Áreas Curriculares
            </div>
            {CURRICULUM_AREAS.map((area) => {
              const active = area.id === activeAreaDef.id;
              const areaStat = stats.byArea[area.id] ?? { total: 0, mastered: 0 };
              const filteredCount = filteredNodes.filter((n) => n.areaId === area.id).length;
              return (
                <button
                  key={area.id}
                  type="button"
                  onClick={() => {
                    setSelectedAreaId(area.id);
                    if (areaFilter !== "all" && areaFilter !== area.id) {
                      setAreaFilter(area.id);
                    }
                  }}
                  className={`w-full text-left px-3 py-2.5 rounded-xl border transition-colors cursor-pointer flex items-start justify-between gap-2 ${
                    active
                      ? "bg-ink text-white border-ink"
                      : "bg-canvas/60 text-ink border-transparent hover:border-line hover:bg-subtle/60"
                  }`}
                >
                  <div className="min-w-0">
                    <div className="text-xs font-bold leading-snug">
                      {area.number}. {area.title}
                    </div>
                    <div
                      className={`text-[10px] mt-0.5 ${
                        active ? "text-white/75" : "text-muted"
                      }`}
                    >
                      {area.subcategories.length} subcategorías · {areaStat.mastered}/
                      {areaStat.total} dominados
                    </div>
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded-md text-[11px] font-bold tabular-nums shrink-0 ${
                      active ? "bg-white/20 text-white" : "bg-surface border border-line text-ink"
                    }`}
                  >
                    {filteredCount}
                  </span>
                </button>
              );
            })}
          </aside>

          {/* Right column: Selected Area's Subcategories in pedagogical order */}
          <div className="lg:col-span-8 xl:col-span-9 space-y-4">
            <div className="rounded-2xl bg-surface border border-line p-5 space-y-1.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span
                  className={`inline-flex items-center px-2.5 py-0.5 rounded-md border text-xs font-bold ${activeAreaDef.colorClass}`}
                >
                  Área {activeAreaDef.number} de 10
                </span>
                <span className="text-xs font-semibold text-muted tabular-nums">
                  {activeAreaDef.subcategories.length} subcategorías ·{" "}
                  {filteredNodes.filter((n) => n.areaId === activeAreaDef.id).length} conceptos
                  visibles
                </span>
              </div>
              <h2 className="font-display text-xl font-bold text-ink">
                {activeAreaDef.title}
              </h2>
              <p className="text-xs text-muted leading-relaxed">
                {activeAreaDef.description}
              </p>
            </div>

            {areaSubcategoryGroups.map(({ subTitle, nodes }) => {
              const subKey = `${activeAreaDef.id}::${subTitle}`;
              const isCollapsed = Boolean(collapsedSubs[subKey]);
              return (
                <section
                  key={subKey}
                  className="rounded-xl bg-surface border border-line overflow-hidden"
                >
                  <button
                    type="button"
                    onClick={() =>
                      setCollapsedSubs((prev) => ({
                        ...prev,
                        [subKey]: !prev[subKey],
                      }))
                    }
                    className="w-full px-4 py-3 bg-canvas/70 hover:bg-subtle/60 border-b border-line flex items-center justify-between gap-3 text-left cursor-pointer"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      {isCollapsed ? (
                        <ChevronRight className="w-4 h-4 text-muted shrink-0" aria-hidden="true" />
                      ) : (
                        <ChevronDown className="w-4 h-4 text-muted shrink-0" aria-hidden="true" />
                      )}
                      <span className="text-sm font-bold text-ink truncate">
                        {subTitle}
                      </span>
                    </div>
                    <span className="text-xs font-semibold text-muted tabular-nums shrink-0">
                      {nodes.length} {nodes.length === 1 ? "concepto" : "conceptos"}
                    </span>
                  </button>

                  {!isCollapsed && (
                    <div className="p-4">
                      {nodes.length === 0 ? (
                        <p className="text-xs text-muted italic">
                          Sin conceptos visibles con los filtros actuales en esta subcategoría.
                          {hasActiveFilters
                            ? " Limpiá los filtros para ver todo el catálogo."
                            : " Integrado transversalmente vía biblioteca y cabina de práctica."}
                        </p>
                      ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                          {nodes.map((node) => renderConceptCard(node))}
                        </div>
                      )}
                    </div>
                  )}
                </section>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
