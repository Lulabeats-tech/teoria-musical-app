// src/components/StudyPathView.tsx
// FASE 4: Branching Study Path View with Multi-Path tabs, Left Timeline (completed/current/unlocked/locked),
// Right SVG Branching Diagram with clickable gray latent branches ("¿Bifurcar hacia acá?"),
// Context Panel, and Completion/Branch/Coverage Stats.

import { useEffect, useMemo, useState } from "react";
import {
  CheckCircle2,
  Circle,
  Compass,
  ExternalLink,
  GitBranch,
  Lock,
  Plus,
  Route,
  Sparkles,
  Trash2,
  Unlock,
} from "lucide-react";
import {
  CONCEPT_CATEGORY_V2_META,
  type ConceptGraph,
  type ConceptNode,
  type KeyName,
  type StudyPath,
  type StudyPathStep,
} from "../types/concepts";
import type { BranchingPathsStore, UnlockedConceptSuggestion } from "../types/path";
import {
  ALL_12_KEYS,
  computePathSuggestions,
  getHydratedConceptGraph,
  loadBranchingPathsStore,
  saveBranchingPathsStore,
  subscribeGraphUpdates,
} from "../lib/conceptGraphEngine";

export interface StudyPathViewProps {
  onOpenConcept?: (conceptId: string) => void;
  onPracticeMechanical?: (conceptId: string, exerciseId: string, key: KeyName) => void;
}

export function StudyPathView({ onOpenConcept, onPracticeMechanical }: StudyPathViewProps) {
  const [graph, setGraph] = useState<ConceptGraph | null>(null);
  const [store, setStore] = useState<BranchingPathsStore | null>(null);

  // Create new path state
  const [creatingPath, setCreatingPath] = useState(false);
  const [newPathTitle, setNewPathTitle] = useState("");

  // Add manual step state
  const [addingStep, setAddingStep] = useState(false);
  const [addConceptId, setAddConceptId] = useState("");
  const [addKey, setAddKey] = useState<KeyName>("C");
  const [addContext, setAddContext] = useState("ii–V–I Mayor");
  const [addRhythm, setAddRhythm] = useState("Corcheas swing (110 BPM)");

  // Bifurcation confirmation modal state
  const [pendingBranch, setPendingBranch] = useState<{
    suggestion: UnlockedConceptSuggestion;
    concept: ConceptNode;
    key: KeyName;
    sourceId: string;
  } | null>(null);

  useEffect(() => {
    let active = true;
    const load = async () => {
      const g = await getHydratedConceptGraph();
      if (!active) return;
      setGraph(g);
      setStore(loadBranchingPathsStore(g));
    };
    load();
    const unsub = subscribeGraphUpdates(async () => {
      const g = await getHydratedConceptGraph();
      if (!active) return;
      setGraph(g);
      setStore(loadBranchingPathsStore(g));
    });
    return () => {
      active = false;
      unsub();
    };
  }, []);

  const nodeMap = useMemo(() => {
    const m = new Map<string, ConceptNode>();
    if (graph) graph.nodes.forEach((n) => m.set(n.id, n));
    return m;
  }, [graph]);

  const activePath = useMemo<StudyPath | null>(() => {
    if (!store || store.paths.length === 0) return null;
    return (
      store.paths.find((p) => p.id === store.activePathId) ?? store.paths[0]
    );
  }, [store]);

  const suggestions = useMemo<UnlockedConceptSuggestion[]>(() => {
    if (!activePath || !graph) return [];
    return computePathSuggestions(activePath, graph);
  }, [activePath, graph]);

  const unlockedSuggestions = useMemo(
    () => suggestions.filter((s) => !s.isLocked),
    [suggestions]
  );
  const lockedSuggestions = useMemo(
    () => suggestions.filter((s) => s.isLocked),
    [suggestions]
  );

  const currentStep = useMemo<StudyPathStep | null>(() => {
    if (!activePath || activePath.steps.length === 0) return null;
    return (
      activePath.steps.find((s) => s.id === activePath.currentStepId) ??
      activePath.steps.find((s) => !s.completed) ??
      activePath.steps[activePath.steps.length - 1]
    );
  }, [activePath]);

  const persistStore = (next: BranchingPathsStore) => {
    setStore(next);
    saveBranchingPathsStore(next);
  };

  const updateActivePath = (updater: (path: StudyPath) => StudyPath) => {
    if (!store || !activePath) return;
    const now = new Date().toISOString();
    persistStore({
      ...store,
      paths: store.paths.map((p) =>
        p.id === activePath.id ? { ...updater(p), updatedAt: now } : p
      ),
    });
  };

  const handleSelectPath = (pathId: string) => {
    if (!store) return;
    persistStore({ ...store, activePathId: pathId });
    setPendingBranch(null);
  };

  const handleCreatePath = () => {
    if (!store || !graph || !newPathTitle.trim()) return;
    const now = new Date().toISOString();
    const starter = graph.nodes[0];
    const feat =
      starter?.sourceExercises.find((e) => e.isFeatured) ??
      starter?.sourceExercises[0];
    const stepId = `step-${Date.now().toString(36)}`;
    const newPath: StudyPath = {
      id: `path-${Date.now().toString(36)}`,
      title: newPathTitle.trim(),
      steps: starter
        ? [
            {
              id: stepId,
              conceptId: starter.id,
              chosenSourceId: feat?.id ?? starter.primarySourceId,
              chosenKey: "C",
              chosenContext: "Inicio del camino",
              chosenRhythm: "Corcheas (100 BPM)",
              startedAt: now,
              completed: false,
            },
          ]
        : [],
      currentStepId: starter ? stepId : null,
      branchesTaken: [],
      createdAt: now,
      updatedAt: now,
    };
    persistStore({
      activePathId: newPath.id,
      paths: [...store.paths, newPath],
      updatedAt: now,
    });
    setNewPathTitle("");
    setCreatingPath(false);
  };

  const handleToggleStepComplete = (stepId: string) => {
    const now = new Date().toISOString();
    updateActivePath((p) => ({
      ...p,
      steps: p.steps.map((s) =>
        s.id === stepId
          ? {
              ...s,
              completed: !s.completed,
              completedAt: !s.completed ? now : undefined,
            }
          : s
      ),
    }));
  };

  const handleSelectCurrentStep = (stepId: string) => {
    updateActivePath((p) => ({ ...p, currentStepId: stepId }));
  };

  const handleDeleteStep = (stepId: string) => {
    updateActivePath((p) => {
      const nextSteps = p.steps.filter((s) => s.id !== stepId);
      return {
        ...p,
        steps: nextSteps,
        currentStepId:
          p.currentStepId === stepId
            ? nextSteps[nextSteps.length - 1]?.id ?? null
            : p.currentStepId,
      };
    });
  };

  const handleUpdateCurrentStepField = (patch: Partial<StudyPathStep>) => {
    if (!currentStep) return;
    updateActivePath((p) => ({
      ...p,
      steps: p.steps.map((s) => (s.id === currentStep.id ? { ...s, ...patch } : s)),
    }));
  };

  const handleAddManualStep = () => {
    if (!addConceptId) return;
    const concept = nodeMap.get(addConceptId);
    if (!concept) return;
    const feat =
      concept.sourceExercises.find((e) => e.isFeatured) ??
      concept.sourceExercises[0];
    const now = new Date().toISOString();
    const id = `step-${concept.id}-${Date.now().toString(36)}`;
    updateActivePath((p) => ({
      ...p,
      steps: [
        ...p.steps,
        {
          id,
          conceptId: concept.id,
          chosenSourceId: feat?.id ?? concept.primarySourceId,
          chosenKey: addKey,
          chosenContext: addContext.trim() || "Práctica libre",
          chosenRhythm: addRhythm.trim() || "100 BPM",
          startedAt: now,
          completed: false,
        },
      ],
      currentStepId: id,
    }));
    setAddConceptId("");
    setAddingStep(false);
  };

  const handleRequestBifurcation = (suggestion: UnlockedConceptSuggestion) => {
    const concept = nodeMap.get(suggestion.conceptId);
    if (!concept) return;
    const feat =
      concept.sourceExercises.find((e) => e.isFeatured) ??
      concept.sourceExercises[0];
    setPendingBranch({
      suggestion,
      concept,
      key: currentStep?.chosenKey ?? "C",
      sourceId: feat?.id ?? concept.primarySourceId,
    });
  };

  const handleConfirmBifurcation = () => {
    if (!pendingBranch) return;
    const now = new Date().toISOString();
    const newStepId = `step-branch-${pendingBranch.concept.id}-${Date.now().toString(36)}`;
    updateActivePath((p) => ({
      ...p,
      steps: [
        ...p.steps,
        {
          id: newStepId,
          conceptId: pendingBranch.concept.id,
          chosenSourceId: pendingBranch.sourceId,
          chosenKey: pendingBranch.key,
          chosenContext: `Bifurcación (${pendingBranch.suggestion.relationType})`,
          chosenRhythm: "Corcheas swing (112 BPM)",
          startedAt: now,
          completed: false,
        },
      ],
      currentStepId: newStepId,
      branchesTaken: [...p.branchesTaken, newStepId],
    }));
    setPendingBranch(null);
  };

  // Compute Stats
  const stats = useMemo(() => {
    if (!activePath || !graph) {
      return { completed: 0, totalSteps: 0, branches: 0, coveragePct: 0, uniqueConcepts: 0 };
    }
    const completed = activePath.steps.filter((s) => s.completed).length;
    const uniqueConcepts = new Set(activePath.steps.map((s) => s.conceptId)).size;
    const coveragePct =
      graph.nodes.length > 0
        ? Number(((uniqueConcepts / graph.nodes.length) * 100).toFixed(1))
        : 0;
    return {
      completed,
      totalSteps: activePath.steps.length,
      branches: activePath.branchesTaken.length,
      coveragePct,
      uniqueConcepts,
    };
  }, [activePath, graph]);

  if (!graph || !store || !activePath) {
    return (
      <div className="p-8 text-center text-sm text-muted">
        Cargando caminos ramificados…
      </div>
    );
  }

  const currentConcept = currentStep ? nodeMap.get(currentStep.conceptId) ?? null : null;
  const currentExercise = currentConcept
    ? currentConcept.sourceExercises.find(
        (e) =>
          e.id === currentStep?.chosenSourceId ||
          e.sourceId === currentStep?.chosenSourceId
      ) ?? currentConcept.sourceExercises[0]
    : null;

  // Build SVG Branching Diagram geometry
  const stepNodeH = 54;
  const stepSpacingY = 86;
  const mainX = 48;
  const branchX = 330;
  const svgHeight = Math.max(
    380,
    80 + Math.max(activePath.steps.length, unlockedSuggestions.length) * stepSpacingY
  );

  // Map latent branches to their parent step index
  const latentBranchesByStepIdx = new Map<number, UnlockedConceptSuggestion[]>();
  unlockedSuggestions.slice(0, 8).forEach((s) => {
    const parentIdx = activePath.steps.findIndex(
      (st) => st.conceptId === s.fromConceptId
    );
    const idx = parentIdx >= 0 ? parentIdx : Math.max(0, activePath.steps.length - 1);
    if (!latentBranchesByStepIdx.has(idx)) latentBranchesByStepIdx.set(idx, []);
    latentBranchesByStepIdx.get(idx)!.push(s);
  });

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* MULTI-PATH SELECTOR + STATS */}
      <div className="bg-surface border border-line rounded-2xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-xl font-semibold text-ink flex items-center gap-2">
              <Route className="w-5 h-5 text-accent" />
              <span>Camino Ramificado Personal</span>
            </h2>
            <p className="text-xs text-muted mt-0.5">
              Gestioná múltiples caminos coexistentes, completá pasos y bifurcá hacia ramas latentes desbloqueadas.
            </p>
          </div>

          <button
            type="button"
            onClick={() => setCreatingPath((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-accent hover:bg-accent-hover text-white text-xs font-semibold cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Nuevo camino</span>
          </button>
        </div>

        {/* Path Tabs */}
        <div className="flex flex-wrap items-center gap-2" role="tablist" aria-label="Caminos de estudio">
          {store.paths.map((p) => {
            const active = p.id === activePath.id;
            return (
              <button
                key={p.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => handleSelectPath(p.id)}
                className={`px-3.5 py-2 rounded-xl text-xs font-semibold border cursor-pointer transition-colors ${
                  active
                    ? "bg-ink text-white border-ink"
                    : "bg-canvas text-ink border-line hover:border-accent"
                }`}
              >
                {p.title}{" "}
                <span className="opacity-70 ml-1">({p.steps.length})</span>
              </button>
            );
          })}
        </div>

        {creatingPath && (
          <div className="flex flex-wrap items-center gap-2 p-3 rounded-xl bg-canvas border border-line">
            <input
              type="text"
              value={newPathTitle}
              onChange={(e) => setNewPathTitle(e.target.value)}
              placeholder="Ej: Camino Tango & Folclore 2026"
              aria-label="Nombre del nuevo camino"
              className="flex-1 min-w-[200px] px-3 py-1.5 text-xs bg-surface border border-line rounded-lg text-ink"
            />
            <button
              type="button"
              onClick={handleCreatePath}
              disabled={!newPathTitle.trim()}
              className="px-3 py-1.5 rounded-lg bg-emerald-600 disabled:opacity-40 text-white text-xs font-semibold cursor-pointer"
            >
              Crear camino
            </button>
            <button
              type="button"
              onClick={() => setCreatingPath(false)}
              className="px-2.5 py-1.5 text-xs text-muted hover:text-ink cursor-pointer"
            >
              Cancelar
            </button>
          </div>
        )}

        {/* 4. STATS */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
          <div className="p-3 rounded-xl bg-canvas border border-line">
            <div className="text-[11px] text-muted">Pasos completados</div>
            <div className="font-display text-xl font-semibold text-emerald-700 tabular-nums">
              {stats.completed} / {stats.totalSteps}
            </div>
          </div>
          <div className="p-3 rounded-xl bg-canvas border border-line">
            <div className="text-[11px] text-muted">Bifurcaciones tomadas</div>
            <div className="font-display text-xl font-semibold text-accent tabular-nums">
              {stats.branches}
            </div>
          </div>
          <div className="p-3 rounded-xl bg-canvas border border-line">
            <div className="text-[11px] text-muted">Conceptos cubiertos</div>
            <div className="font-display text-xl font-semibold text-ink tabular-nums">
              {stats.coveragePct}%{" "}
              <span className="text-xs font-normal text-muted">
                ({stats.uniqueConcepts}/{graph.nodes.length})
              </span>
            </div>
          </div>
          <div className="p-3 rounded-xl bg-canvas border border-line">
            <div className="text-[11px] text-muted">Ramas desbloqueadas</div>
            <div className="font-display text-xl font-semibold text-blue-700 tabular-nums">
              {unlockedSuggestions.length}
            </div>
          </div>
        </div>
      </div>

      {/* MAIN GRID: LEFT TIMELINE (5 cols) + RIGHT BRANCHING DIAGRAM (7 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* 1. TIMELINE (IZQUIERDA) */}
        <div className="lg:col-span-5 bg-surface border border-line rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between border-b border-line pb-3">
            <h3 className="font-display text-base font-semibold text-ink">
              Línea de Tiempo ({activePath.steps.length} pasos)
            </h3>
            <button
              type="button"
              onClick={() => setAddingStep((v) => !v)}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-canvas border border-line text-xs font-semibold text-ink hover:border-accent cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5 text-accent" />
              <span>Agregar paso</span>
            </button>
          </div>

          {addingStep && (
            <div className="p-3.5 rounded-xl bg-canvas border border-accent/40 space-y-2.5">
              <select
                value={addConceptId}
                onChange={(e) => setAddConceptId(e.target.value)}
                aria-label="Seleccionar concepto para nuevo paso"
                className="w-full px-2.5 py-1.5 text-xs bg-surface border border-line rounded-lg text-ink"
              >
                <option value="">Elegir concepto del catálogo…</option>
                {graph.nodes.map((n) => (
                  <option key={n.id} value={n.id}>
                    {n.title} ({CONCEPT_CATEGORY_V2_META[n.category].shortLabel})
                  </option>
                ))}
              </select>
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={addKey}
                  onChange={(e) => setAddKey(e.target.value as KeyName)}
                  aria-label="Tonalidad del paso"
                  className="px-2.5 py-1.5 text-xs bg-surface border border-line rounded-lg text-ink"
                >
                  {ALL_12_KEYS.map((k) => (
                    <option key={k} value={k}>
                      Tono: {k}
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  value={addContext}
                  onChange={(e) => setAddContext(e.target.value)}
                  placeholder="Contexto (ej: ii-V-I)"
                  className="px-2.5 py-1.5 text-xs bg-surface border border-line rounded-lg text-ink"
                />
              </div>
              <input
                type="text"
                value={addRhythm}
                onChange={(e) => setAddRhythm(e.target.value)}
                placeholder="Ritmo / Tempo"
                className="w-full px-2.5 py-1.5 text-xs bg-surface border border-line rounded-lg text-ink"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setAddingStep(false)}
                  className="px-2.5 py-1 text-xs text-muted hover:text-ink cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  disabled={!addConceptId}
                  onClick={handleAddManualStep}
                  className="px-3 py-1 rounded-lg bg-accent disabled:opacity-40 text-white text-xs font-semibold cursor-pointer"
                >
                  Añadir paso
                </button>
              </div>
            </div>
          )}

          {/* Taken steps (Completed green + Current blue) */}
          <div className="space-y-2.5">
            {activePath.steps.map((step, idx) => {
              const concept = nodeMap.get(step.conceptId);
              const isCurrent = currentStep?.id === step.id;
              const isBranched = activePath.branchesTaken.includes(step.id);
              return (
                <div
                  key={step.id}
                  onClick={() => handleSelectCurrentStep(step.id)}
                  className={`p-3 rounded-xl border transition-colors cursor-pointer ${
                    step.completed
                      ? "bg-emerald-50/70 border-emerald-300"
                      : isCurrent
                      ? "bg-blue-50/80 border-blue-400 ring-1 ring-blue-300"
                      : "bg-canvas border-line hover:border-accent"
                  }`}
                >
                  <div className="flex items-start gap-2.5">
                    <button
                      type="button"
                      aria-label={
                        step.completed
                          ? "Marcar paso como pendiente"
                          : "Marcar paso como completado"
                      }
                      onClick={(e) => {
                        e.stopPropagation();
                        handleToggleStepComplete(step.id);
                      }}
                      className="mt-0.5 cursor-pointer shrink-0"
                    >
                      {step.completed ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                      ) : (
                        <Circle
                          className={`w-4 h-4 ${
                            isCurrent ? "text-blue-600" : "text-muted"
                          }`}
                        />
                      )}
                    </button>
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-[11px] font-mono text-muted">
                          #{idx + 1}
                        </span>
                        <span className="text-xs font-bold text-ink truncate">
                          {concept?.title ?? step.conceptId}
                        </span>
                        {isCurrent && !step.completed && (
                          <span className="px-1.5 py-0.5 rounded bg-blue-600 text-white text-[10px] font-bold">
                            ACTUAL
                          </span>
                        )}
                        {isBranched && (
                          <span className="px-1.5 py-0.5 rounded bg-purple-100 text-purple-800 text-[10px] font-semibold">
                            ⑂ Bifurcado
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-muted">
                        Tono <strong>{step.chosenKey}</strong>
                        {step.chosenContext ? ` · ${step.chosenContext}` : ""}
                        {step.chosenRhythm ? ` · ${step.chosenRhythm}` : ""}
                      </div>
                    </div>
                    <button
                      type="button"
                      aria-label="Eliminar paso del camino"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDeleteStep(step.id);
                      }}
                      className="p-1 text-muted hover:text-rose-600 cursor-pointer shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Unlocked leads-to steps (gray 🔓) */}
          {unlockedSuggestions.length > 0 && (
            <div className="pt-3 border-t border-line space-y-2">
              <div className="text-xs font-semibold text-ink flex items-center gap-1.5">
                <Unlock className="w-3.5 h-3.5 text-slate-500" />
                <span>Siguientes desbloqueados (leads-to)</span>
              </div>
              <div className="space-y-1.5 max-h-44 overflow-y-auto">
                {unlockedSuggestions.slice(0, 6).map((s) => {
                  const c = nodeMap.get(s.conceptId);
                  if (!c) return null;
                  return (
                    <div
                      key={s.conceptId}
                      className="p-2.5 rounded-lg bg-slate-50 border border-slate-200 flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-slate-800 truncate">
                          🔓 {c.title}
                        </div>
                        <div className="text-[11px] text-slate-500 truncate">
                          {s.rationale || `Relación ${s.relationType}`}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleRequestBifurcation(s)}
                        className="px-2.5 py-1 rounded-md bg-white border border-slate-300 text-[11px] font-semibold text-slate-700 hover:border-accent hover:text-accent cursor-pointer shrink-0"
                      >
                        Bifurcar
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Locked steps (🔒) */}
          {lockedSuggestions.length > 0 && (
            <div className="pt-3 border-t border-line space-y-2">
              <div className="text-xs font-semibold text-muted flex items-center gap-1.5">
                <Lock className="w-3.5 h-3.5 text-rose-500" />
                <span>Bloqueados por pre-requisito ({lockedSuggestions.length})</span>
              </div>
              <div className="space-y-1.5 max-h-32 overflow-y-auto">
                {lockedSuggestions.slice(0, 4).map((s) => {
                  const c = nodeMap.get(s.conceptId);
                  if (!c) return null;
                  const missingNames = s.missingPrerequisiteIds
                    .map((id) => nodeMap.get(id)?.title ?? id)
                    .slice(0, 2)
                    .join(", ");
                  return (
                    <div
                      key={s.conceptId}
                      className="p-2 rounded-lg bg-rose-50/50 border border-rose-200/70 text-[11px] text-rose-900"
                    >
                      <div className="font-semibold">🔒 {c.title}</div>
                      <div className="text-rose-700/80">
                        Requiere completar: {missingNames}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* 2. DIAGRAMA DE BIFURCACIONES (DERECHA) + 3. PANEL DE CONTEXTO */}
        <div className="lg:col-span-7 space-y-5">
          <div className="bg-surface border border-line rounded-2xl p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line pb-3">
              <div>
                <h3 className="font-display text-base font-semibold text-ink flex items-center gap-2">
                  <GitBranch className="w-4 h-4 text-accent" />
                  <span>Diagrama de Bifurcaciones</span>
                </h3>
                <p className="text-xs text-muted">
                  Camino tomado resaltado a la izquierda · Hacé clic en cualquier rama gris latente para bifurcar.
                </p>
              </div>
            </div>

            {/* Bifurcation Confirmation Card */}
            {pendingBranch && (
              <div className="p-4 rounded-xl bg-amber-50 border border-amber-300 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h4 className="text-sm font-bold text-amber-950 flex items-center gap-1.5">
                      <Sparkles className="w-4 h-4 text-amber-600" />
                      <span>¿Bifurcar hacia acá?</span>
                    </h4>
                    <p className="text-xs text-amber-900 mt-0.5">
                      Vas a agregar <strong>{pendingBranch.concept.title}</strong> como nueva rama desde tu camino «{activePath.title}».
                    </p>
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <select
                    value={pendingBranch.key}
                    onChange={(e) =>
                      setPendingBranch({
                        ...pendingBranch,
                        key: e.target.value as KeyName,
                      })
                    }
                    aria-label="Tonalidad de bifurcación"
                    className="px-2.5 py-1.5 text-xs bg-white border border-amber-300 rounded-lg text-ink"
                  >
                    {ALL_12_KEYS.map((k) => (
                      <option key={k} value={k}>
                        Tonalidad: {k}
                      </option>
                    ))}
                  </select>
                  <select
                    value={pendingBranch.sourceId}
                    onChange={(e) =>
                      setPendingBranch({
                        ...pendingBranch,
                        sourceId: e.target.value,
                      })
                    }
                    aria-label="Autor de bifurcación"
                    className="px-2.5 py-1.5 text-xs bg-white border border-amber-300 rounded-lg text-ink"
                  >
                    {pendingBranch.concept.sourceExercises.map((ex) => (
                      <option key={ex.id} value={ex.id}>
                        {ex.authorName || ex.sourceId}
                        {ex.isFeatured ? " (★ Destacado)" : ""}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setPendingBranch(null)}
                    className="px-3 py-1.5 text-xs font-medium text-amber-900 hover:underline cursor-pointer"
                  >
                    Cancelar
                  </button>
                  <button
                    type="button"
                    onClick={handleConfirmBifurcation}
                    className="px-3.5 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold cursor-pointer"
                  >
                    Confirmar bifurcación
                  </button>
                </div>
              </div>
            )}

            {/* SVG Branching Tree */}
            <div className="overflow-auto max-h-[420px] rounded-xl border border-line bg-canvas p-2">
              <svg
                width={620}
                height={svgHeight}
                role="img"
                aria-label="Diagrama SVG de bifurcaciones del camino de estudio"
                className="w-full min-w-[560px]"
              >
                {/* Main spine connections */}
                {activePath.steps.map((step, idx) => {
                  if (idx === 0) return null;
                  const y1 = 36 + (idx - 1) * stepSpacingY + stepNodeH;
                  const y2 = 36 + idx * stepSpacingY;
                  const x = mainX + 100;
                  return (
                    <line
                      key={`spine-${step.id}`}
                      x1={x}
                      y1={y1}
                      x2={x}
                      y2={y2}
                      stroke={step.completed ? "#059669" : "#2563EB"}
                      strokeWidth={3}
                    />
                  );
                })}

                {/* Main taken path nodes */}
                {activePath.steps.map((step, idx) => {
                  const concept = nodeMap.get(step.conceptId);
                  const y = 36 + idx * stepSpacingY;
                  const isCurrent = currentStep?.id === step.id;
                  const fill = step.completed
                    ? "#ECFDF5"
                    : isCurrent
                    ? "#EFF6FF"
                    : "#FFFFFF";
                  const stroke = step.completed
                    ? "#059669"
                    : isCurrent
                    ? "#2563EB"
                    : "#64748B";
                  const branches = latentBranchesByStepIdx.get(idx) ?? [];

                  return (
                    <g key={step.id}>
                      {/* Latent gray branches shooting right */}
                      {branches.slice(0, 2).map((br, bIdx) => {
                        const bc = nodeMap.get(br.conceptId);
                        if (!bc) return null;
                        const bx = branchX;
                        const by = y + bIdx * 46 - (branches.length > 1 ? 14 : 0);
                        const startX = mainX + 206;
                        const startY = y + stepNodeH / 2;
                        const endY = by + 20;
                        const midX = (startX + bx) / 2;
                        return (
                          <g
                            key={`latent-${br.conceptId}`}
                            tabIndex={0}
                            role="button"
                            aria-label={`Rama latente: ${bc.title}. Clic para bifurcar hacia acá.`}
                            onClick={() => handleRequestBifurcation(br)}
                            onKeyDown={(e) => {
                              if (e.key === "Enter" || e.key === " ") {
                                e.preventDefault();
                                handleRequestBifurcation(br);
                              }
                            }}
                            className="cursor-pointer group"
                          >
                            <path
                              d={`M ${startX} ${startY} C ${midX} ${startY}, ${midX} ${endY}, ${bx} ${endY}`}
                              fill="none"
                              stroke="#94A3B8"
                              strokeWidth={1.8}
                              strokeDasharray="5 4"
                            />
                            <rect
                              x={bx}
                              y={by}
                              width={220}
                              height={40}
                              rx={10}
                              fill="#F1F5F9"
                              stroke="#94A3B8"
                              strokeWidth={1.5}
                            />
                            <text
                              x={bx + 12}
                              y={by + 17}
                              fontSize={10.5}
                              fontWeight={600}
                              fill="#475569"
                            >
                              🔓{" "}
                              {bc.title.length > 24
                                ? `${bc.title.slice(0, 23)}…`
                                : bc.title}
                            </text>
                            <text x={bx + 12} y={by + 31} fontSize={9} fill="#64748B">
                              Rama latente · Clic para bifurcar →
                            </text>
                          </g>
                        );
                      })}

                      {/* Main step box */}
                      <g
                        onClick={() => handleSelectCurrentStep(step.id)}
                        className="cursor-pointer"
                      >
                        <rect
                          x={mainX}
                          y={y}
                          width={206}
                          height={stepNodeH}
                          rx={12}
                          fill={fill}
                          stroke={stroke}
                          strokeWidth={isCurrent ? 2.8 : 1.8}
                        />
                        <text
                          x={mainX + 14}
                          y={y + 21}
                          fontSize={11.5}
                          fontWeight={700}
                          fill="#0F172A"
                        >
                          {idx + 1}.{" "}
                          {(concept?.title ?? step.conceptId).slice(0, 21)}
                        </text>
                        <text
                          x={mainX + 14}
                          y={y + 39}
                          fontSize={9.5}
                          fill="#475569"
                        >
                          {step.completed ? "✓ Completado" : isCurrent ? "● En curso" : "Pendiente"}{" "}
                          · Tono {step.chosenKey}
                        </text>
                      </g>
                    </g>
                  );
                })}
              </svg>
            </div>
          </div>

          {/* 3. PANEL DE CONTEXTO */}
          {currentStep && currentConcept && (
            <div className="bg-surface border border-line rounded-2xl p-5 space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-line pb-3">
                <div className="space-y-1">
                  <div className="text-[11px] uppercase tracking-wider font-semibold text-accent flex items-center gap-1">
                    <Compass className="w-3.5 h-3.5" />
                    <span>Contexto del Paso Activo</span>
                  </div>
                  <h4 className="font-display text-lg font-semibold text-ink">
                    {currentConcept.title}
                  </h4>
                  <p className="text-xs text-muted">
                    Variante: <strong>{currentExercise?.authorName || "Destacado"}</strong>{" "}
                    ({currentExercise?.sourceTitle || currentConcept.title})
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {onPracticeMechanical && (
                    <button
                      type="button"
                      onClick={() =>
                        onPracticeMechanical(
                          currentConcept.id,
                          currentStep.chosenSourceId,
                          currentStep.chosenKey
                        )
                      }
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-ink hover:bg-ink/90 text-white text-xs font-semibold cursor-pointer"
                    >
                      <Compass className="w-3.5 h-3.5" />
                      <span>Practicar mecánica</span>
                    </button>
                  )}
                  {onOpenConcept && (
                    <button
                      type="button"
                      onClick={() => onOpenConcept(currentConcept.id)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-accent hover:bg-accent-hover text-white text-xs font-semibold cursor-pointer"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      <span>Abrir Partitura y Audio</span>
                    </button>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="space-y-1">
                  <label className="text-[11px] font-semibold text-muted">
                    Tonalidad
                  </label>
                  <select
                    value={currentStep.chosenKey}
                    onChange={(e) =>
                      handleUpdateCurrentStepField({
                        chosenKey: e.target.value as KeyName,
                      })
                    }
                    className="w-full px-2.5 py-1.5 text-xs bg-canvas border border-line rounded-lg text-ink"
                  >
                    {ALL_12_KEYS.map((k) => (
                      <option key={k} value={k}>
                        {k}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] font-semibold text-muted">
                    Autor / Fuente
                  </label>
                  <select
                    value={currentStep.chosenSourceId}
                    onChange={(e) =>
                      handleUpdateCurrentStepField({
                        chosenSourceId: e.target.value,
                      })
                    }
                    className="w-full px-2.5 py-1.5 text-xs bg-canvas border border-line rounded-lg text-ink"
                  >
                    {currentConcept.sourceExercises.map((ex) => (
                      <option key={ex.id} value={ex.id}>
                        {ex.authorName || ex.sourceId}
                        {ex.isFeatured ? " ★" : ""}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] font-semibold text-muted">
                    Ritmo / Contexto
                  </label>
                  <input
                    type="text"
                    value={currentStep.chosenRhythm ?? ""}
                    onChange={(e) =>
                      handleUpdateCurrentStepField({
                        chosenRhythm: e.target.value,
                      })
                    }
                    placeholder="Ej: Swing 120 BPM"
                    className="w-full px-2.5 py-1.5 text-xs bg-canvas border border-line rounded-lg text-ink"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-muted">
                  Notas de este paso
                </label>
                <textarea
                  rows={2}
                  value={currentStep.notes ?? ""}
                  onChange={(e) =>
                    handleUpdateCurrentStepField({ notes: e.target.value })
                  }
                  placeholder="¿Cómo salió en esta tonalidad? ¿A qué tempo quedó limpio?"
                  className="w-full p-2.5 text-xs bg-canvas border border-line rounded-lg text-ink resize-y"
                />
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
