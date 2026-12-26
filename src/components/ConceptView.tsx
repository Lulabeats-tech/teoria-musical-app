// src/components/ConceptView.tsx
// FASE 2: Shared Concept View with Featured Exercise, Multi-Author Radio Switcher,
// VexFlow + Web Audio playback in 12 keys, Related Concepts Mini-Tree, and Personal Notes.

import { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  ArrowLeft,
  BookOpen,
  Check,
  ChevronRight,
  Compass,
  GitBranch,
  Heart,
  Layers,
  Music2,
  PlusCircle,
  Search,
  Sparkles,
  Star,
  StickyNote,
  Users,
} from "lucide-react";
import {
  CONCEPT_CATEGORY_V2_META,
  CURRICULUM_AREAS,
  CURRICULUM_LEVEL_META,
  RELATION_TYPE_META,
  type ConceptGraph,
  type ConceptNode,
  type ConceptRelationType,
  type CurriculumAreaId,
  type CurriculumLevel,
  type KeyName,
  type SourceExercise,
} from "../types/concepts";
import {
  ALL_12_KEYS,
  filterConceptsCascade,
  getHydratedConceptGraph,
  getInstrumentHintForConcept,
  getSubcategoriesForArea,
  keyNameToPc,
  loadBranchingPathsStore,
  loadConceptPersonalNotes,
  saveBranchingPathsStore,
  saveConceptPersonalNote,
  setEditorialFeaturedExercise,
  sourceExerciseToAdaptiveEvents,
  subscribeGraphUpdates,
  togglePersonalFavorite,
} from "../lib/conceptGraphEngine";
import { AdaptiveInstrumentScore } from "./AdaptiveInstrumentScore";
import {
  INSTRUMENT_PROFILE_OPTIONS,
  useInstrument,
  type InstrumentProfile,
} from "../context/InstrumentContext";

export interface ConceptViewProps {
  conceptId?: string | null;
  graph?: ConceptGraph | null;
  onSelectConcept?: (conceptId: string) => void;
  onBack?: () => void;
  onOpenInTree?: (conceptId: string) => void;
  onOpenSection?: (sectionId: string) => void;
  onPracticeConcept?: (concept: ConceptNode, keyPc: number) => void;
  onPracticeMechanical?: (conceptId: string, exerciseId: string, key: KeyName) => void;
}

const RELATION_ORDER: ConceptRelationType[] = [
  "prerequisite",
  "leads-to",
  "variant-of",
  "applied-in",
  "opposite",
];

export function ConceptView({
  conceptId,
  graph: externalGraph,
  onSelectConcept,
  onBack,
  onOpenInTree,
  onOpenSection,
  onPracticeConcept,
  onPracticeMechanical,
}: ConceptViewProps) {
  const { instrumentProfile, setInstrumentProfile } = useInstrument();
  const [graph, setGraph] = useState<ConceptGraph | null>(externalGraph ?? null);
  const [internalConceptId, setInternalConceptId] = useState<string>(conceptId || "");
  const [selectedExerciseId, setSelectedExerciseId] = useState<string>("");
  const [selectedKey, setSelectedKey] = useState<KeyName>("C");
  const [personalNote, setPersonalNote] = useState<string>("");
  const [noteSavedFlash, setNoteSavedFlash] = useState<boolean>(false);
  const [routineAddedMsg, setRoutineAddedMsg] = useState<string | null>(null);
  const [catalogSearch, setCatalogSearch] = useState<string>("");
  const [levelFilter, setLevelFilter] = useState<CurriculumLevel | "all">("all");
  const [areaFilter, setAreaFilter] = useState<CurriculumAreaId | "all">("all");
  const [subFilter, setSubFilter] = useState<string | "all">("all");

  // Load hydrated graph lazily if not passed from parent
  useEffect(() => {
    let active = true;
    const load = async () => {
      if (externalGraph) {
        setGraph(externalGraph);
        return;
      }
      const g = await getHydratedConceptGraph();
      if (active) setGraph(g);
    };
    load();
    const unsub = subscribeGraphUpdates(async () => {
      const g = await getHydratedConceptGraph();
      if (active) setGraph(g);
    });
    return () => {
      active = false;
      unsub();
    };
  }, [externalGraph]);

  // Sync incoming conceptId prop
  useEffect(() => {
    if (conceptId) {
      setInternalConceptId(conceptId);
    } else if (graph && !internalConceptId && graph.nodes.length > 0) {
      // Default to a rich multi-source concept
      const richest =
        graph.nodes.find((n) => n.totalSources >= 3) ?? graph.nodes[0];
      setInternalConceptId(richest.id);
    }
  }, [conceptId, graph, internalConceptId]);

  const activeConcept = useMemo<ConceptNode | null>(() => {
    if (!graph || graph.nodes.length === 0) return null;
    return (
      graph.nodes.find((n) => n.id === internalConceptId) ?? graph.nodes[0]
    );
  }, [graph, internalConceptId]);

  // Reset selected exercise to featured when switching concept
  useEffect(() => {
    if (!activeConcept) return;
    const featured =
      activeConcept.sourceExercises.find((e) => e.isFeatured) ??
      activeConcept.sourceExercises[0];
    setSelectedExerciseId(featured?.id ?? "");
    const notesMap = loadConceptPersonalNotes();
    setPersonalNote(notesMap[activeConcept.id] ?? "");
    setRoutineAddedMsg(null);
  }, [activeConcept?.id]);

  const activeExercise = useMemo<SourceExercise | null>(() => {
    if (!activeConcept || activeConcept.sourceExercises.length === 0) return null;
    return (
      activeConcept.sourceExercises.find((e) => e.id === selectedExerciseId) ??
      activeConcept.sourceExercises.find((e) => e.isFeatured) ??
      activeConcept.sourceExercises[0]
    );
  }, [activeConcept, selectedExerciseId]);

  const featuredExercise = useMemo<SourceExercise | null>(() => {
    if (!activeConcept) return null;
    return (
      activeConcept.sourceExercises.find((e) => e.isFeatured) ??
      activeConcept.sourceExercises[0] ??
      null
    );
  }, [activeConcept]);

  const scoreEvents = useMemo(() => {
    if (!activeExercise) return [];
    return sourceExerciseToAdaptiveEvents(activeExercise, selectedKey);
  }, [activeExercise, selectedKey]);

  const relatedByType = useMemo(() => {
    const grouped: Record<
      ConceptRelationType,
      Array<{ concept: ConceptNode; rationale?: string; strength: number }>
    > = {
      prerequisite: [],
      "leads-to": [],
      "variant-of": [],
      "applied-in": [],
      opposite: [],
    };
    if (!graph || !activeConcept) return grouped;
    const nodeMap = new Map(graph.nodes.map((n) => [n.id, n]));
    const seen = new Set<string>();

    for (const edge of graph.edges) {
      if (edge.fromConceptId === activeConcept.id) {
        const target = nodeMap.get(edge.toConceptId);
        if (target && !seen.has(`${edge.relationType}:${target.id}`)) {
          seen.add(`${edge.relationType}:${target.id}`);
          grouped[edge.relationType].push({
            concept: target,
            rationale: edge.rationale,
            strength: edge.strength,
          });
        }
      } else if (
        edge.toConceptId === activeConcept.id &&
        (edge.relationType === "variant-of" || edge.relationType === "opposite")
      ) {
        const source = nodeMap.get(edge.fromConceptId);
        if (source && !seen.has(`${edge.relationType}:${source.id}`)) {
          seen.add(`${edge.relationType}:${source.id}`);
          grouped[edge.relationType].push({
            concept: source,
            rationale: edge.rationale,
            strength: edge.strength,
          });
        }
      }
    }
    return grouped;
  }, [graph, activeConcept]);

  const availableSubs = useMemo(() => getSubcategoriesForArea(areaFilter), [areaFilter]);
  useEffect(() => {
    if (subFilter !== "all" && !availableSubs.includes(subFilter)) {
      setSubFilter("all");
    }
  }, [availableSubs, subFilter]);

  const cascadeConcepts = useMemo(() => {
    if (!graph) return [];
    return filterConceptsCascade(graph.nodes, {
      level: levelFilter,
      areaId: areaFilter,
      subcategory: subFilter,
      query: catalogSearch,
    });
  }, [graph, levelFilter, areaFilter, subFilter, catalogSearch]);

  const quickConceptResults = useMemo(() => {
    if (!graph) return [];
    const q = catalogSearch.trim().toLowerCase();
    if (!q) return [];
    return cascadeConcepts.slice(0, 8);
  }, [graph, catalogSearch, cascadeConcepts]);

  const handleNavigateConcept = (id: string) => {
    setInternalConceptId(id);
    setCatalogSearch("");
    onSelectConcept?.(id);
  };

  const handleToggleFavorite = (ex: SourceExercise) => {
    if (!activeConcept) return;
    togglePersonalFavorite(activeConcept.id, ex.id, !ex.isPersonalFavorite);
  };

  const handleSetEditorialFeatured = (ex: SourceExercise) => {
    if (!activeConcept) return;
    setEditorialFeaturedExercise(activeConcept.id, ex.id);
  };

  const handleSaveNote = (val: string) => {
    setPersonalNote(val);
    if (!activeConcept) return;
    saveConceptPersonalNote(activeConcept.id, val);
    setNoteSavedFlash(true);
    window.setTimeout(() => setNoteSavedFlash(false), 1200);
  };

  const handleAddToRoutinePath = () => {
    if (!graph || !activeConcept || !activeExercise) return;
    const store = loadBranchingPathsStore(graph);
    const activePath =
      store.paths.find((p) => p.id === store.activePathId) ?? store.paths[0];
    if (!activePath) return;

    const now = new Date().toISOString();
    const newStepId = `step-${activeConcept.id}-${Date.now().toString(36)}`;
    const nextStore = {
      ...store,
      paths: store.paths.map((p) =>
        p.id === activePath.id
          ? {
              ...p,
              steps: [
                ...p.steps,
                {
                  id: newStepId,
                  conceptId: activeConcept.id,
                  chosenSourceId: activeExercise.id,
                  chosenKey: selectedKey,
                  chosenContext: `${activeExercise.authorName || "Autor"} · ${activeConcept.title}`,
                  chosenRhythm: `${activeExercise.defaultTempo ?? 100} BPM`,
                  startedAt: now,
                  completed: false,
                },
              ],
              currentStepId: newStepId,
              updatedAt: now,
            }
          : p
      ),
    };
    saveBranchingPathsStore(nextStore);
    setRoutineAddedMsg(`Agregado a «${activePath.title}» en ${selectedKey}`);
    window.setTimeout(() => setRoutineAddedMsg(null), 3200);
  };

  if (!graph || !activeConcept || !activeExercise) {
    return (
      <div className="p-8 text-center text-sm text-muted">
        Cargando concepto compartido…
      </div>
    );
  }

  const catMeta = CONCEPT_CATEGORY_V2_META[activeConcept.category];
  const difficulty = activeExercise.difficulty ?? 3;
  const isViewingFeatured = activeExercise.id === featuredExercise?.id;
  const instrumentLabel =
    INSTRUMENT_PROFILE_OPTIONS.find((o) => o.id === instrumentProfile)?.shortLabel ??
    "Piano";
  const activeHint = getInstrumentHintForConcept(activeConcept, instrumentProfile);

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      {/* Cascading Curriculum Selector Bar (Nivel · Área 10 · Subcategoría 48 · Concepto · Instrumento) */}
      <div className="bg-surface border border-line rounded-xl p-3 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2">
        <select
          aria-label="Nivel curricular"
          value={levelFilter}
          onChange={(e) => setLevelFilter(e.target.value as CurriculumLevel | "all")}
          className="px-2.5 py-1.5 text-xs font-medium bg-canvas border border-line rounded-lg text-ink"
        >
          <option value="all">Nivel: Todos (1–177)</option>
          {(["basico", "intermedio", "avanzado", "generos"] as CurriculumLevel[]).map((lvl) => (
            <option key={lvl} value={lvl}>
              {CURRICULUM_LEVEL_META[lvl].label}
            </option>
          ))}
        </select>

        <select
          aria-label="Área curricular"
          value={areaFilter}
          onChange={(e) => setAreaFilter(e.target.value as CurriculumAreaId | "all")}
          className="px-2.5 py-1.5 text-xs font-medium bg-canvas border border-line rounded-lg text-ink"
        >
          <option value="all">Área: Todas (10)</option>
          {CURRICULUM_AREAS.map((a) => (
            <option key={a.id} value={a.id}>
              {a.number}. {a.shortTitle}
            </option>
          ))}
        </select>

        <select
          aria-label="Subcategoría curricular"
          value={subFilter}
          onChange={(e) => setSubFilter(e.target.value)}
          className="px-2.5 py-1.5 text-xs font-medium bg-canvas border border-line rounded-lg text-ink"
        >
          <option value="all">Subcategoría: Todas ({availableSubs.length})</option>
          {availableSubs.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>

        <select
          aria-label="Saltar a concepto filtrado"
          value={activeConcept.id}
          onChange={(e) => handleNavigateConcept(e.target.value)}
          className="px-2.5 py-1.5 text-xs font-semibold bg-canvas border border-line rounded-lg text-ink"
        >
          {(cascadeConcepts.length > 0 ? cascadeConcepts : graph.nodes).map((n) => (
            <option key={n.id} value={n.id}>
              #{String(n.levelOrder ?? 0).padStart(2, "0")} {n.title}
            </option>
          ))}
        </select>

        <select
          aria-label="Perfil instrumental"
          value={instrumentProfile}
          onChange={(e) => setInstrumentProfile(e.target.value as InstrumentProfile)}
          className="px-2.5 py-1.5 text-xs font-semibold bg-canvas border border-accent/40 rounded-lg text-ink"
        >
          {INSTRUMENT_PROFILE_OPTIONS.map((opt) => (
            <option key={opt.id} value={opt.id}>
              {opt.shortLabel}
            </option>
          ))}
        </select>
      </div>
      {/* Top Utility Bar: Back + Quick Concept Jump */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-xs text-muted">
          {onBack && (
            <button
              type="button"
              onClick={onBack}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-line bg-surface text-ink hover:border-accent cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Volver</span>
            </button>
          )}
          <span
            className={`px-2 py-0.5 rounded-md border font-medium ${catMeta.colorClass}`}
          >
            {catMeta.label}
          </span>
          {activeConcept.subcategory && (
            <>
              <ChevronRight className="w-3.5 h-3.5 text-muted" />
              <span>{activeConcept.subcategory}</span>
            </>
          )}
          <ChevronRight className="w-3.5 h-3.5 text-muted" />
          <span className="font-semibold text-ink">{activeConcept.title}</span>
        </div>

        {/* Quick concept search jump */}
        <div className="relative w-full sm:w-72">
          <Search className="w-3.5 h-3.5 text-muted absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={catalogSearch}
            onChange={(e) => setCatalogSearch(e.target.value)}
            placeholder={`Buscar en ${graph.nodes.length} conceptos…`}
            aria-label="Buscar concepto compartido"
            className="w-full pl-8 pr-3 py-1.5 text-xs bg-surface border border-line rounded-lg text-ink focus:outline-none focus:border-accent"
          />
          {quickConceptResults.length > 0 && (
            <div className="absolute z-30 mt-1 w-full bg-surface border border-line rounded-lg shadow-xl max-h-64 overflow-y-auto divide-y divide-line">
              {quickConceptResults.map((n) => (
                <button
                  key={n.id}
                  type="button"
                  onClick={() => handleNavigateConcept(n.id)}
                  className="w-full text-left px-3 py-2 hover:bg-canvas flex items-center justify-between gap-2 cursor-pointer"
                >
                  <div>
                    <div className="text-xs font-semibold text-ink">{n.title}</div>
                    <div className="text-[11px] text-muted">
                      {CONCEPT_CATEGORY_V2_META[n.category].shortLabel} ·{" "}
                      {n.sourceExercises.length} fuentes
                    </div>
                  </div>
                  <ChevronRight className="w-3.5 h-3.5 text-muted shrink-0" />
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* 1. HEADER */}
      <div className="bg-surface border border-line rounded-2xl p-6 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-2 max-w-3xl">
            <div className="flex flex-wrap items-center gap-2">
              {activeConcept.levelOrder && (
                <span className="px-2 py-0.5 rounded-md bg-ink text-white text-xs font-mono font-bold tabular-nums">
                  #{String(activeConcept.levelOrder).padStart(2, "0")}
                </span>
              )}
              {activeConcept.level && (
                <span
                  className={`px-2 py-0.5 rounded-md border text-xs font-semibold ${
                    CURRICULUM_LEVEL_META[activeConcept.level].badgeClass
                  }`}
                >
                  {CURRICULUM_LEVEL_META[activeConcept.level].label}
                </span>
              )}
              <h1 className="font-display text-2xl sm:text-3xl font-semibold text-ink">
                {activeConcept.title}
              </h1>
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md bg-accent-soft text-accent text-xs font-semibold">
                <Users className="w-3.5 h-3.5" />
                {activeConcept.sourceExercises.length}{" "}
                {activeConcept.sourceExercises.length === 1 ? "fuente" : "autores / fuentes"}
              </span>
              {activeConcept.needsReview && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-50 border border-amber-200 text-amber-800 text-xs font-medium">
                  <AlertTriangle className="w-3 h-3" />
                  Requiere revisión
                </span>
              )}
            </div>
            <p className="text-xs text-ink bg-canvas border border-line rounded-lg px-3 py-2">
              <strong className="text-accent">Adaptación ({instrumentLabel}):</strong> {activeHint}
            </p>
            <p className="text-sm text-muted leading-relaxed">
              {activeConcept.description}
            </p>
            {activeConcept.aliases.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5 pt-1">
                <span className="text-[11px] uppercase tracking-wider text-muted font-semibold">
                  Aliases:
                </span>
                {activeConcept.aliases.map((al) => (
                  <span
                    key={al}
                    className="px-2 py-0.5 text-[11px] rounded bg-canvas border border-line text-ink"
                  >
                    {al}
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* Difficulty + Actions */}
          <div className="flex flex-col items-end gap-2 shrink-0">
            <div
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-canvas border border-line text-xs"
              aria-label={`Dificultad ${difficulty} de 5`}
            >
              <span className="text-muted mr-1">Dificultad:</span>
              {[1, 2, 3, 4, 5].map((lv) => (
                <Star
                  key={lv}
                  className={`w-3.5 h-3.5 ${
                    lv <= difficulty
                      ? "fill-amber-400 text-amber-500"
                      : "text-line"
                  }`}
                />
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {onPracticeMechanical && (
                <button
                  type="button"
                  onClick={() =>
                    onPracticeMechanical(activeConcept.id, activeExercise.id, selectedKey)
                  }
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-ink hover:bg-ink/90 text-white text-xs font-semibold cursor-pointer"
                >
                  <Compass className="w-3.5 h-3.5" />
                  <span>Practicar mecánica</span>
                </button>
              )}
              {onOpenInTree && (
                <button
                  type="button"
                  onClick={() => onOpenInTree(activeConcept.id)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-line bg-canvas text-xs font-semibold text-ink hover:border-accent cursor-pointer"
                >
                  <GitBranch className="w-3.5 h-3.5 text-accent" />
                  <span>Ver en Árbol</span>
                </button>
              )}
              {onPracticeConcept && (
                <button
                  type="button"
                  onClick={() =>
                    onPracticeConcept(activeConcept, keyNameToPc(selectedKey))
                  }
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-accent hover:bg-accent-hover text-white text-xs font-semibold cursor-pointer"
                >
                  <Music2 className="w-3.5 h-3.5" />
                  <span>Practicar en {instrumentLabel}</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* MAIN 2-COLUMN WORKSPACE: Featured Exercise (left) + Switch Author (right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* 2. 🎯 EJERCICIO DESTACADO (o autor actualmente seleccionado) */}
        <div className="lg:col-span-8 bg-surface border border-line rounded-2xl p-5 sm:p-6 space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-line pb-4">
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                {isViewingFeatured ? (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md bg-amber-100 border border-amber-300 text-amber-900 text-xs font-bold tracking-wide">
                    ★ DESTACADO
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md bg-blue-50 border border-blue-200 text-blue-800 text-xs font-semibold">
                    Vista de autor alternativo
                  </span>
                )}
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md bg-canvas border border-line text-xs font-semibold text-ink">
                  <BookOpen className="w-3.5 h-3.5 text-accent" />
                  {activeExercise.authorName || activeExercise.sourceId}
                </span>
                {activeExercise.pageRef && (
                  <span className="text-xs text-muted">
                    · {activeExercise.pageRef}
                  </span>
                )}
              </div>
              <h2 className="font-display text-lg font-semibold text-ink">
                {activeExercise.sourceTitle || activeConcept.title}
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => handleToggleFavorite(activeExercise)}
                aria-pressed={Boolean(activeExercise.isPersonalFavorite)}
                aria-label="Marcar como mi favorito personal"
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-semibold cursor-pointer transition-colors ${
                  activeExercise.isPersonalFavorite
                    ? "bg-rose-50 border-rose-300 text-rose-700"
                    : "bg-canvas border-line text-ink hover:border-rose-300"
                }`}
              >
                <Heart
                  className={`w-3.5 h-3.5 ${
                    activeExercise.isPersonalFavorite ? "fill-rose-500 text-rose-500" : ""
                  }`}
                />
                <span>{activeExercise.isPersonalFavorite ? "★ Mi favorito" : "Mi favorito"}</span>
              </button>

              <button
                type="button"
                onClick={handleAddToRoutinePath}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer"
              >
                <PlusCircle className="w-3.5 h-3.5" />
                <span>Agregar a rutina</span>
              </button>
            </div>
          </div>

          {routineAddedMsg && (
            <div className="px-3 py-2 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-medium flex items-center gap-2">
              <Check className="w-4 h-4 shrink-0" />
              <span>{routineAddedMsg}</span>
            </div>
          )}

          {activeExercise.isPlaceholder && (
            <div className="px-3.5 py-2.5 rounded-lg bg-amber-50 border border-amber-200 text-amber-900 text-xs flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-600" />
              <div>
                <strong>Placeholder temporal:</strong> {activeExercise.notesText}. Podés vincular una fuente real desde el panel <em>Merge / Dedup</em>.
              </div>
            </div>
          )}

          {/* 12 Keys Transposition Bar */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-ink">
                Tonalidad de práctica (12 tonos):
              </span>
              <span className="text-muted">
                Tonalidad activa: <strong className="text-accent">{selectedKey}</strong>
              </span>
            </div>
            <div
              className="grid grid-cols-6 sm:grid-cols-12 gap-1.5"
              role="radiogroup"
              aria-label="Seleccionar tonalidad"
            >
              {ALL_12_KEYS.map((k) => {
                const active = selectedKey === k;
                return (
                  <button
                    key={k}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => setSelectedKey(k)}
                    className={`py-1.5 rounded-md text-xs font-semibold border cursor-pointer transition-colors ${
                      active
                        ? "bg-accent text-white border-accent"
                        : "bg-canvas text-ink border-line hover:border-accent"
                    }`}
                  >
                    {k}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Real VexFlow Score + Web Audio Playback + BPM + Loop */}
          <div className="rounded-xl border border-line bg-canvas p-3">
            <AdaptiveInstrumentScore
              events={scoreEvents}
              concertRootPc={keyNameToPc(selectedKey)}
              keySignature={selectedKey}
              timeSignature="4/4"
              barsPerSystem={2}
              defaultBpm={activeExercise.defaultTempo ?? 100}
              defaultLoop={true}
              showInteractiveInstrument={true}
            />
          </div>

          {/* Editorial Explanation & Instrument Hints */}
          <div className="space-y-3">
            {activeExercise.notesText && (
              <div className="p-4 rounded-xl bg-canvas border border-line space-y-1">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-muted">
                  Enfoque del autor
                </h3>
                <p className="text-sm text-ink leading-relaxed">
                  {activeExercise.notesText}
                </p>
              </div>
            )}

            {activeExercise.instrumentHints && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {activeExercise.instrumentHints.piano && (
                  <div className="p-3 rounded-xl bg-canvas border border-line space-y-1">
                    <div className="text-[11px] font-bold uppercase tracking-wider text-accent">
                      Piano
                    </div>
                    <p className="text-xs text-muted leading-relaxed">
                      {activeExercise.instrumentHints.piano}
                    </p>
                  </div>
                )}
                {activeExercise.instrumentHints.guitar && (
                  <div className="p-3 rounded-xl bg-canvas border border-line space-y-1">
                    <div className="text-[11px] font-bold uppercase tracking-wider text-accent">
                      Guitarra
                    </div>
                    <p className="text-xs text-muted leading-relaxed">
                      {activeExercise.instrumentHints.guitar}
                    </p>
                  </div>
                )}
                {activeExercise.instrumentHints.sax && (
                  <div className="p-3 rounded-xl bg-canvas border border-line space-y-1">
                    <div className="text-[11px] font-bold uppercase tracking-wider text-accent">
                      Saxo / Vientos
                    </div>
                    <p className="text-xs text-muted leading-relaxed">
                      {activeExercise.instrumentHints.sax}
                    </p>
                  </div>
                )}
              </div>
            )}

            {activeConcept.sectionIds && activeConcept.sectionIds.length > 0 && onOpenSection && (
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <span className="text-xs text-muted">Capítulos en biblioteca:</span>
                {activeConcept.sectionIds.map((sid) => (
                  <button
                    key={sid}
                    type="button"
                    onClick={() => onOpenSection(sid)}
                    className="px-2.5 py-1 rounded-md text-xs font-medium bg-canvas border border-line text-accent hover:border-accent cursor-pointer"
                  >
                    Leer sección «{sid}» →
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* 3. 🔀 CAMBIAR DE AUTOR (Radio List) */}
        <div className="lg:col-span-4 space-y-5">
          <div className="bg-surface border border-line rounded-2xl p-5 space-y-4">
            <div className="space-y-1 border-b border-line pb-3">
              <h3 className="font-display text-base font-semibold text-ink flex items-center gap-2">
                <Layers className="w-4 h-4 text-accent" />
                <span>Cambiar de Autor ({activeConcept.sourceExercises.length})</span>
              </h3>
              <p className="text-xs text-muted">
                Compará el mismo concepto en distintas fuentes. Cambiar la vista no modifica el ★ Destacado editorial.
              </p>
            </div>

            <div
              className="space-y-2 max-h-[420px] overflow-y-auto pr-1"
              role="radiogroup"
              aria-label="Seleccionar versión por autor"
            >
              {activeConcept.sourceExercises.map((ex) => {
                const isSelected = ex.id === activeExercise.id;
                return (
                  <div
                    key={ex.id}
                    className={`rounded-xl border p-3 transition-colors ${
                      isSelected
                        ? "border-accent bg-accent-soft/40"
                        : "border-line bg-canvas hover:border-accent/60"
                    }`}
                  >
                    <label className="flex items-start gap-2.5 cursor-pointer">
                      <input
                        type="radio"
                        name={`author-choice-${activeConcept.id}`}
                        checked={isSelected}
                        onChange={() => setSelectedExerciseId(ex.id)}
                        className="mt-1 accent-accent cursor-pointer"
                      />
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-xs font-bold text-ink">
                            {ex.authorName || ex.sourceId}
                          </span>
                          {ex.isFeatured && (
                            <span className="px-1.5 py-0.5 rounded bg-amber-100 text-amber-900 text-[10px] font-bold">
                              ★ DESTACADO
                            </span>
                          )}
                          {ex.isPersonalFavorite && (
                            <span className="px-1.5 py-0.5 rounded bg-rose-100 text-rose-800 text-[10px] font-bold">
                              ♥ Fav
                            </span>
                          )}
                        </div>
                        <div className="text-xs text-muted line-clamp-2">
                          {ex.sourceTitle || activeConcept.title}
                        </div>
                        {ex.pageRef && (
                          <div className="text-[11px] text-muted/80">
                            {ex.pageRef} · {ex.notes.length} notas
                          </div>
                        )}
                      </div>
                    </label>

                    {!ex.isFeatured && isSelected && (
                      <div className="mt-2 pt-2 border-t border-line flex justify-end">
                        <button
                          type="button"
                          onClick={() => handleSetEditorialFeatured(ex)}
                          className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-800 hover:underline cursor-pointer"
                        >
                          <Sparkles className="w-3 h-3" />
                          <span>Fijar como ★ Destacado editorial</span>
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* 5. 📝 NOTAS PERSONALES */}
          <div className="bg-surface border border-line rounded-2xl p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-base font-semibold text-ink flex items-center gap-2">
                <StickyNote className="w-4 h-4 text-accent" />
                <span>Notas Personales</span>
              </h3>
              {noteSavedFlash && (
                <span className="text-[11px] font-semibold text-emerald-700 flex items-center gap-1">
                  <Check className="w-3 h-3" /> Guardado
                </span>
              )}
            </div>
            <textarea
              value={personalNote}
              onChange={(e) => handleSaveNote(e.target.value)}
              rows={4}
              placeholder="Anotá digitaciones, sensaciones, tonalidades que te cuestan o cómo conectás este concepto en un standard…"
              aria-label="Notas personales del concepto"
              className="w-full p-3 text-xs bg-canvas border border-line rounded-xl text-ink focus:outline-none focus:border-accent resize-y"
            />
          </div>
        </div>
      </div>

      {/* 4. 🕸️ CONCEPTOS RELACIONADOS (mini-tree) */}
      <div className="bg-surface border border-line rounded-2xl p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line pb-3">
          <div>
            <h3 className="font-display text-lg font-semibold text-ink flex items-center gap-2">
              <GitBranch className="w-4 h-4 text-accent" />
              <span>Conceptos Relacionados (Mini-árbol)</span>
            </h3>
            <p className="text-xs text-muted">
              Hacé clic en cualquier chip para navegar al concepto relacionado dentro del grafo.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {RELATION_ORDER.map((relType) => {
            const items = relatedByType[relType];
            if (!items || items.length === 0) return null;
            const meta = RELATION_TYPE_META[relType];
            return (
              <div
                key={relType}
                className="p-4 rounded-xl bg-canvas border border-line space-y-2.5"
              >
                <div className="flex items-center justify-between">
                  <span
                    className={`px-2 py-0.5 rounded-md border text-[11px] font-bold ${meta.badgeClass}`}
                  >
                    {meta.label}
                  </span>
                  <span className="text-[11px] text-muted tabular-nums">
                    {items.length}
                  </span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {items.map(({ concept, rationale }) => (
                    <button
                      key={concept.id}
                      type="button"
                      title={rationale || concept.description}
                      onClick={() => handleNavigateConcept(concept.id)}
                      className="px-2.5 py-1 rounded-lg bg-surface border border-line text-xs font-medium text-ink hover:border-accent hover:text-accent transition-colors cursor-pointer"
                    >
                      {concept.title}
                    </button>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
