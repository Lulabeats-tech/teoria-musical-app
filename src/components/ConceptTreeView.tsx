// src/components/ConceptTreeView.tsx
// FASE 3: Concept Tree View with (A) Horizontal DAG Dendrogram + Force-Graph alternative,
// (B) Radial Variants Tree (Concept -> Authors -> Context/Rhythm Variants),
// (C) Category tabs, Zoom/Pan, Mastered-Only toggle, Search, and Inline Edge Editor.

import { useEffect, useMemo, useRef, useState } from "react";
import {
  CheckCircle2,
  Compass,
  Edit3,
  ExternalLink,
  GitBranch,
  Lock,
  Maximize2,
  Network,
  Plus,
  RotateCcw,
  Search,
  Trash2,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import {
  CONCEPT_CATEGORY_V2_META,
  CURRICULUM_AREAS,
  CURRICULUM_LEVEL_META,
  RELATION_TYPE_META,
  type ConceptCategoryV2,
  type ConceptGraph,
  type ConceptNode,
  type ConceptRelation,
  type ConceptRelationType,
  type CurriculumAreaId,
  type CurriculumLevel,
} from "../types/concepts";
import {
  addCustomEdge,
  deleteConceptEdge,
  getHydratedConceptGraph,
  getSubcategoriesForArea,
  loadBranchingPathsStore,
  subscribeGraphUpdates,
  updateConceptEdgeType,
} from "../lib/conceptGraphEngine";
import {
  INSTRUMENT_PROFILE_OPTIONS,
  useInstrument,
  type InstrumentProfile,
} from "../context/InstrumentContext";
import type { StudyProgress } from "../lib/storage";

export interface ConceptTreeViewProps {
  initialConceptId?: string | null;
  progress?: StudyProgress;
  onOpenConcept?: (conceptId: string) => void;
}

type TreeViewMode = "dag" | "force" | "radial";
type NodeStatusColor = "completed" | "in_progress" | "unlocked" | "locked";

const STATUS_STYLES: Record<
  NodeStatusColor,
  { fill: string; stroke: string; text: string; label: string; dotClass: string }
> = {
  completed: {
    fill: "#ECFDF5",
    stroke: "#059669",
    text: "#065F46",
    label: "Dominado",
    dotClass: "bg-emerald-600",
  },
  in_progress: {
    fill: "#EFF6FF",
    stroke: "#2563EB",
    text: "#1E40AF",
    label: "En progreso",
    dotClass: "bg-blue-600",
  },
  unlocked: {
    fill: "#F8FAFC",
    stroke: "#64748B",
    text: "#334155",
    label: "Desbloqueado",
    dotClass: "bg-slate-500",
  },
  locked: {
    fill: "#FEF2F2",
    stroke: "#DC2626",
    text: "#991B1B",
    label: "Bloqueado",
    dotClass: "bg-red-600",
  },
};

const ALL_CATEGORIES: Array<{ id: ConceptCategoryV2 | "all"; label: string }> = [
  { id: "all", label: "Todas" },
  { id: "jazz-language", label: "Lenguaje Jazz" },
  { id: "voicing", label: "Voicings" },
  { id: "harmony", label: "Armonía" },
  { id: "reharm", label: "Rearmonización" },
  { id: "rhythm", label: "Ritmo" },
  { id: "technique", label: "Técnica" },
  { id: "ear", label: "Oído" },
];

const CONTEXT_RHYTHM_VARIANTS = [
  "Swing 4/4 (corcheas)",
  "ii–V–I Mayor",
  "ii–V–i Menor",
  "Straight / Bossa",
  "Desplazamiento 3/4",
  "12 Tonalidades (4as)",
];

function computeDagLayout(
  nodes: ConceptNode[],
  edges: ConceptRelation[]
): {
  positions: Map<string, { x: number; y: number; depth: number }>;
  width: number;
  height: number;
} {
  const nodeIds = new Set(nodes.map((n) => n.id));
  const childrenMap = new Map<string, string[]>();
  const inDegree = new Map<string, number>();

  for (const n of nodes) {
    childrenMap.set(n.id, []);
    inDegree.set(n.id, 0);
  }

  for (const e of edges) {
    if (
      e.relationType === "leads-to" &&
      nodeIds.has(e.fromConceptId) &&
      nodeIds.has(e.toConceptId) &&
      e.fromConceptId !== e.toConceptId
    ) {
      childrenMap.get(e.fromConceptId)!.push(e.toConceptId);
      inDegree.set(e.toConceptId, (inDegree.get(e.toConceptId) ?? 0) + 1);
    }
  }

  // BFS depth assignment from roots (inDegree === 0)
  const depthMap = new Map<string, number>();
  const queue: string[] = [];
  for (const n of nodes) {
    if ((inDegree.get(n.id) ?? 0) === 0) {
      depthMap.set(n.id, 0);
      queue.push(n.id);
    }
  }
  // Fallback if cycle exists
  if (queue.length === 0 && nodes.length > 0) {
    depthMap.set(nodes[0].id, 0);
    queue.push(nodes[0].id);
  }

  let head = 0;
  while (head < queue.length) {
    const curr = queue[head++];
    const currDepth = depthMap.get(curr) ?? 0;
    for (const nxt of childrenMap.get(curr) ?? []) {
      if (!depthMap.has(nxt)) {
        depthMap.set(nxt, Math.min(7, currDepth + 1));
        queue.push(nxt);
      }
    }
  }

  // Assign any remaining unvisited nodes to depth 0..2 cleanly
  for (const n of nodes) {
    if (!depthMap.has(n.id)) depthMap.set(n.id, 0);
  }

  // Group nodes by depth column
  const columns = new Map<number, ConceptNode[]>();
  for (const n of nodes) {
    const d = depthMap.get(n.id) ?? 0;
    if (!columns.has(d)) columns.set(d, []);
    columns.get(d)!.push(n);
  }

  const colSpacing = 240;
  const rowSpacing = 62;
  const padX = 40;
  const padY = 44;

  const positions = new Map<string, { x: number; y: number; depth: number }>();
  let maxDepth = 0;
  let maxRows = 1;

  for (const [d, colNodes] of columns.entries()) {
    maxDepth = Math.max(maxDepth, d);
    maxRows = Math.max(maxRows, colNodes.length);
    colNodes.forEach((n, rowIdx) => {
      positions.set(n.id, {
        x: padX + d * colSpacing,
        y: padY + rowIdx * rowSpacing,
        depth: d,
      });
    });
  }

  const width = Math.max(920, padX * 2 + (maxDepth + 1) * colSpacing);
  const height = Math.max(480, padY * 2 + maxRows * rowSpacing);
  return { positions, width, height };
}

function computeForceClusterLayout(
  nodes: ConceptNode[]
): {
  positions: Map<string, { x: number; y: number }>;
  width: number;
  height: number;
} {
  const width = 1040;
  const height = 660;
  const cx = width / 2;
  const cy = height / 2;
  const positions = new Map<string, { x: number; y: number }>();

  // Group by category into clean orbital clusters
  const cats = Array.from(new Set(nodes.map((n) => n.category)));
  const clusterRadius = cats.length <= 1 ? 0 : 210;

  cats.forEach((cat, cIdx) => {
    const angle = (2 * Math.PI * cIdx) / Math.max(1, cats.length) - Math.PI / 2;
    const ccx = cx + clusterRadius * Math.cos(angle);
    const ccy = cy + clusterRadius * Math.sin(angle);
    const group = nodes.filter((n) => n.category === cat);
    group.forEach((n, i) => {
      const ring = Math.floor(i / 8);
      const posInRing = i % 8;
      const countInRing = Math.min(8, group.length - ring * 8);
      const r = group.length === 1 ? 0 : 48 + ring * 58;
      const theta = (2 * Math.PI * posInRing) / Math.max(1, countInRing) + ring * 0.4;
      positions.set(n.id, {
        x: ccx + r * Math.cos(theta),
        y: ccy + r * Math.sin(theta),
      });
    });
  });

  return { positions, width, height };
}

export function ConceptTreeView({
  initialConceptId,
  progress,
  onOpenConcept,
}: ConceptTreeViewProps) {
  const { instrumentProfile, setInstrumentProfile } = useInstrument();
  const [graph, setGraph] = useState<ConceptGraph | null>(null);
  const [viewMode, setViewMode] = useState<TreeViewMode>("dag");
  const [activeCategory, setActiveCategory] = useState<ConceptCategoryV2 | "all">(
    "all"
  );
  const [levelFilter, setLevelFilter] = useState<CurriculumLevel | "all">("all");
  const [areaFilter, setAreaFilter] = useState<CurriculumAreaId | "all">("melodia");
  const [subFilter, setSubFilter] = useState<string | "all">("all");
  const [onlyMastered, setOnlyMastered] = useState<boolean>(false);
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [selectedConceptId, setSelectedConceptId] = useState<string>(
    initialConceptId || ""
  );

  // Zoom & Pan state
  const [zoom, setZoom] = useState<number>(1);
  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const dragRef = useRef<{ dragging: boolean; startX: number; startY: number; origX: number; origY: number }>({
    dragging: false,
    startX: 0,
    startY: 0,
    origX: 0,
    origY: 0,
  });

  // Inline edge editor state
  const [showEdgeEditor, setShowEdgeEditor] = useState<boolean>(false);
  const [newEdgeTargetId, setNewEdgeTargetId] = useState<string>("");
  const [newEdgeType, setNewEdgeType] = useState<ConceptRelationType>("leads-to");
  const [newEdgeRationale, setNewEdgeRationale] = useState<string>("");

  useEffect(() => {
    let active = true;
    const load = async () => {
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
  }, []);

  useEffect(() => {
    if (initialConceptId && graph) {
      const found = graph.nodes.find((n) => n.id === initialConceptId);
      if (found) {
        setSelectedConceptId(found.id);
        setActiveCategory(found.category);
      }
    } else if (graph && !selectedConceptId && graph.nodes.length > 0) {
      const firstInCat =
        graph.nodes.find((n) => n.category === activeCategory) ?? graph.nodes[0];
      setSelectedConceptId(firstInCat.id);
    }
  }, [initialConceptId, graph]);

  // Compute node status (completed / in_progress / unlocked / locked)
  const nodeStatusMap = useMemo(() => {
    const map = new Map<string, NodeStatusColor>();
    if (!graph) return map;

    const completedSet = new Set<string>();
    const inProgressSet = new Set<string>();

    // Pull from StudyProgress.conceptMastery
    if (progress?.conceptMastery) {
      for (const [cid, st] of Object.entries(progress.conceptMastery)) {
        if (st === "dominado") completedSet.add(cid);
        else if (st === "en_practica") inProgressSet.add(cid);
      }
    }
    // Pull from StudyPaths store
    const pathStore = loadBranchingPathsStore(graph);
    for (const p of pathStore.paths) {
      for (const step of p.steps) {
        if (step.completed) completedSet.add(step.conceptId);
        else if (!completedSet.has(step.conceptId)) inProgressSet.add(step.conceptId);
      }
    }

    // Determine prerequisite locks
    const prereqsByNode = new Map<string, string[]>();
    for (const e of graph.edges) {
      if (e.relationType === "prerequisite") {
        if (!prereqsByNode.has(e.fromConceptId)) prereqsByNode.set(e.fromConceptId, []);
        prereqsByNode.get(e.fromConceptId)!.push(e.toConceptId);
      }
    }

    for (const n of graph.nodes) {
      if (completedSet.has(n.id)) {
        map.set(n.id, "completed");
      } else if (inProgressSet.has(n.id)) {
        map.set(n.id, "in_progress");
      } else {
        const prereqs = prereqsByNode.get(n.id) ?? [];
        const hasUnmetPrereq =
          prereqs.length > 0 &&
          prereqs.some((pid) => !completedSet.has(pid) && !inProgressSet.has(pid));
        // Root nodes (no prereqs) or nodes with at least one started/completed prereq are unlocked
        map.set(n.id, hasUnmetPrereq ? "locked" : "unlocked");
      }
    }
    return map;
  }, [graph, progress]);

  const availableSubs = useMemo(() => getSubcategoriesForArea(areaFilter), [areaFilter]);
  useEffect(() => {
    if (subFilter !== "all" && !availableSubs.includes(subFilter)) {
      setSubFilter("all");
    }
  }, [availableSubs, subFilter]);

  const filteredNodes = useMemo(() => {
    if (!graph) return [];
    const q = searchQuery.trim().toLowerCase();
    return graph.nodes.filter((n) => {
      if (activeCategory !== "all" && n.category !== activeCategory) return false;
      if (levelFilter !== "all" && n.level !== levelFilter) return false;
      if (areaFilter !== "all" && n.areaId !== areaFilter) return false;
      if (subFilter !== "all" && n.subcategory !== subFilter) return false;
      if (onlyMastered && nodeStatusMap.get(n.id) !== "completed") return false;
      if (q) {
        const match =
          n.title.toLowerCase().includes(q) ||
          (n.area ?? "").toLowerCase().includes(q) ||
          (n.subcategory ?? "").toLowerCase().includes(q) ||
          n.aliases.some((a) => a.toLowerCase().includes(q)) ||
          n.tags.some((t) => t.toLowerCase().includes(q));
        if (!match) return false;
      }
      return true;
    });
  }, [
    graph,
    activeCategory,
    levelFilter,
    areaFilter,
    subFilter,
    onlyMastered,
    searchQuery,
    nodeStatusMap,
  ]);

  const filteredNodeIdSet = useMemo(
    () => new Set(filteredNodes.map((n) => n.id)),
    [filteredNodes]
  );

  const visibleEdges = useMemo(() => {
    if (!graph) return [];
    return graph.edges.filter(
      (e) =>
        filteredNodeIdSet.has(e.fromConceptId) &&
        filteredNodeIdSet.has(e.toConceptId)
    );
  }, [graph, filteredNodeIdSet]);

  const dagLayout = useMemo(
    () => computeDagLayout(filteredNodes, visibleEdges),
    [filteredNodes, visibleEdges]
  );

  const forceLayout = useMemo(
    () => computeForceClusterLayout(filteredNodes),
    [filteredNodes]
  );

  const selectedConcept = useMemo<ConceptNode | null>(() => {
    if (!graph) return null;
    return (
      graph.nodes.find((n) => n.id === selectedConceptId) ??
      filteredNodes[0] ??
      graph.nodes[0] ??
      null
    );
  }, [graph, selectedConceptId, filteredNodes]);

  const selectedEdges = useMemo(() => {
    if (!graph || !selectedConcept) return [];
    return graph.edges.filter(
      (e) =>
        e.fromConceptId === selectedConcept.id ||
        e.toConceptId === selectedConcept.id
    );
  }, [graph, selectedConcept]);

  const nodeById = useMemo(() => {
    const m = new Map<string, ConceptNode>();
    if (graph) graph.nodes.forEach((n) => m.set(n.id, n));
    return m;
  }, [graph]);

  const handlePointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    if ((e.target as HTMLElement).closest("[data-tree-node='true']")) return;
    dragRef.current = {
      dragging: true,
      startX: e.clientX,
      startY: e.clientY,
      origX: pan.x,
      origY: pan.y,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!dragRef.current.dragging) return;
    setPan({
      x: dragRef.current.origX + (e.clientX - dragRef.current.startX),
      y: dragRef.current.origY + (e.clientY - dragRef.current.startY),
    });
  };

  const handlePointerUp = () => {
    dragRef.current.dragging = false;
  };

  const handleAddEdgeSubmit = () => {
    if (!selectedConcept || !newEdgeTargetId || newEdgeTargetId === selectedConcept.id)
      return;
    addCustomEdge(
      selectedConcept.id,
      newEdgeTargetId,
      newEdgeType,
      2,
      newEdgeRationale.trim() || "Arista agregada desde Árbol de Conceptos"
    );
    setNewEdgeTargetId("");
    setNewEdgeRationale("");
  };

  if (!graph) {
    return (
      <div className="p-8 text-center text-sm text-muted">
        Cargando árbol de conceptos…
      </div>
    );
  }

  return (
    <div className="space-y-5 max-w-7xl mx-auto">
      {/* Header & Mode Switcher */}
      <div className="bg-surface border border-line rounded-2xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-xl font-semibold text-ink flex items-center gap-2">
              <GitBranch className="w-5 h-5 text-accent" />
              <span>Árbol de Conceptos ({graph.nodes.length} nodos · {graph.edges.length} conexiones)</span>
            </h2>
            <p className="text-xs text-muted mt-0.5">
              Explorá dependencias (DAG horizontal), red de fuerzas o árbol radial de autores y variantes.
            </p>
          </div>

          <div
            className="inline-flex rounded-xl border border-line bg-canvas p-1 gap-1"
            role="tablist"
            aria-label="Modo de visualización del árbol"
          >
            <button
              type="button"
              role="tab"
              aria-selected={viewMode === "dag"}
              onClick={() => {
                setViewMode("dag");
                setZoom(1);
                setPan({ x: 0, y: 0 });
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer flex items-center gap-1.5 ${
                viewMode === "dag"
                  ? "bg-accent text-white"
                  : "text-ink hover:bg-surface"
              }`}
            >
              <GitBranch className="w-3.5 h-3.5" />
              <span>Dendrograma DAG</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={viewMode === "force"}
              onClick={() => {
                setViewMode("force");
                setZoom(1);
                setPan({ x: 0, y: 0 });
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer flex items-center gap-1.5 ${
                viewMode === "force"
                  ? "bg-accent text-white"
                  : "text-ink hover:bg-surface"
              }`}
            >
              <Network className="w-3.5 h-3.5" />
              <span>Ver como grafo de fuerzas</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={viewMode === "radial"}
              onClick={() => {
                setViewMode("radial");
                setZoom(1);
                setPan({ x: 0, y: 0 });
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer flex items-center gap-1.5 ${
                viewMode === "radial"
                  ? "bg-accent text-white"
                  : "text-ink hover:bg-surface"
              }`}
            >
              <Compass className="w-3.5 h-3.5" />
              <span>Radial de Variantes</span>
            </button>
          </div>
        </div>

        {/* Cascading Curriculum Filters (Nivel · Área 10 · Subcategoría 48 · Perfil Instrumental) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
          <select
            aria-label="Filtrar árbol por nivel"
            value={levelFilter}
            onChange={(e) => {
              setLevelFilter(e.target.value as CurriculumLevel | "all");
              setPan({ x: 0, y: 0 });
            }}
            className="px-2.5 py-1.5 text-xs font-medium bg-canvas border border-line rounded-lg text-ink"
          >
            <option value="all">Nivel: Todos (1–177)</option>
            {(["basico", "intermedio", "avanzado", "generos"] as CurriculumLevel[]).map((lvl) => (
              <option key={lvl} value={lvl}>
                {CURRICULUM_LEVEL_META[lvl].label} ({CURRICULUM_LEVEL_META[lvl].rangeLabel})
              </option>
            ))}
          </select>

          <select
            aria-label="Filtrar árbol por área"
            value={areaFilter}
            onChange={(e) => {
              setAreaFilter(e.target.value as CurriculumAreaId | "all");
              setPan({ x: 0, y: 0 });
            }}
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
            aria-label="Filtrar árbol por subcategoría"
            value={subFilter}
            onChange={(e) => {
              setSubFilter(e.target.value);
              setPan({ x: 0, y: 0 });
            }}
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
            aria-label="Perfil instrumental activo"
            value={instrumentProfile}
            onChange={(e) => setInstrumentProfile(e.target.value as InstrumentProfile)}
            className="px-2.5 py-1.5 text-xs font-semibold bg-canvas border border-accent/40 rounded-lg text-ink"
          >
            {INSTRUMENT_PROFILE_OPTIONS.map((opt) => (
              <option key={opt.id} value={opt.id}>
                Instrumento: {opt.shortLabel}
              </option>
            ))}
          </select>
        </div>

        {/* Category Filter Tabs */}
        <div className="flex flex-wrap items-center gap-1.5" role="tablist" aria-label="Filtrar por categoría">
          {ALL_CATEGORIES.map((c) => {
            const active = activeCategory === c.id;
            return (
              <button
                key={c.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => {
                  setActiveCategory(c.id);
                  setPan({ x: 0, y: 0 });
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer transition-colors ${
                  active
                    ? "bg-ink text-white border-ink"
                    : "bg-canvas text-ink border-line hover:border-accent"
                }`}
              >
                {c.label}
              </button>
            );
          })}
        </div>

        {/* Search + Mastered Toggle + Zoom Controls + Legend */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="flex flex-wrap items-center gap-3 flex-1 min-w-[260px]">
            <div className="relative flex-1 max-w-xs">
              <Search className="w-3.5 h-3.5 text-muted absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Filtrar nodos por nombre o tag…"
                aria-label="Buscar concepto en el árbol"
                className="w-full pl-8 pr-3 py-1.5 text-xs bg-canvas border border-line rounded-lg text-ink focus:outline-none focus:border-accent"
              />
            </div>

            <label className="inline-flex items-center gap-2 text-xs font-medium text-ink cursor-pointer select-none">
              <input
                type="checkbox"
                checked={onlyMastered}
                onChange={(e) => setOnlyMastered(e.target.checked)}
                className="accent-emerald-600 cursor-pointer"
              />
              <span>Solo mis conceptos dominados</span>
            </label>

            <button
              type="button"
              onClick={() => setShowEdgeEditor((v) => !v)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-semibold cursor-pointer ${
                showEdgeEditor
                  ? "bg-accent text-white border-accent"
                  : "bg-canvas text-ink border-line hover:border-accent"
              }`}
            >
              <Edit3 className="w-3.5 h-3.5" />
              <span>Editor de aristas</span>
            </button>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              aria-label="Alejar zoom"
              onClick={() => setZoom((z) => Math.max(0.5, Number((z - 0.15).toFixed(2))))}
              className="p-1.5 rounded-lg border border-line bg-canvas text-ink hover:border-accent cursor-pointer"
            >
              <ZoomOut className="w-3.5 h-3.5" />
            </button>
            <span className="text-xs font-mono text-muted w-12 text-center tabular-nums">
              {Math.round(zoom * 100)}%
            </span>
            <button
              type="button"
              aria-label="Acercar zoom"
              onClick={() => setZoom((z) => Math.min(2.2, Number((z + 0.15).toFixed(2))))}
              className="p-1.5 rounded-lg border border-line bg-canvas text-ink hover:border-accent cursor-pointer"
            >
              <ZoomIn className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              aria-label="Restablecer vista"
              onClick={() => {
                setZoom(1);
                setPan({ x: 0, y: 0 });
              }}
              className="p-1.5 rounded-lg border border-line bg-canvas text-ink hover:border-accent cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Status Color Legend */}
        <div className="flex flex-wrap items-center gap-4 text-[11px] text-muted border-t border-line pt-3">
          {(["completed", "in_progress", "unlocked", "locked"] as NodeStatusColor[]).map(
            (st) => (
              <span key={st} className="inline-flex items-center gap-1.5">
                <span className={`w-2.5 h-2.5 rounded-full ${STATUS_STYLES[st].dotClass}`} />
                <span>{STATUS_STYLES[st].label}</span>
              </span>
            )
          )}
          <span className="ml-auto text-[11px] text-muted">
            Arrastrá el lienzo para mover · Clic en nodo para abrir ConceptView
          </span>
        </div>
      </div>

      {/* CANVAS + SIDE INSPECTOR */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        <div className="xl:col-span-8 bg-surface border border-line rounded-2xl overflow-hidden relative">
          {viewMode !== "radial" && filteredNodes.length === 0 ? (
            <div className="p-12 text-center space-y-2">
              <p className="text-sm font-semibold text-ink">
                No hay conceptos que coincidan con los filtros actuales.
              </p>
              <p className="text-xs text-muted">
                Desactivá «Solo mis conceptos dominados» o limpiá la búsqueda para ver todo el árbol.
              </p>
            </div>
          ) : viewMode === "dag" ? (
            /* (A1) HORIZONTAL DAG DENDROGRAM */
            <div className="overflow-auto h-[560px] bg-canvas">
              <svg
                width={dagLayout.width}
                height={dagLayout.height}
                role="tree"
                aria-label="Árbol horizontal de dependencias de conceptos"
                onPointerDown={handlePointerDown}
                onPointerMove={handlePointerMove}
                onPointerUp={handlePointerUp}
                onPointerLeave={handlePointerUp}
                className="cursor-grab active:cursor-grabbing select-none"
              >
                <g transform={`translate(${pan.x}, ${pan.y}) scale(${zoom})`}>
                  {/* Edges */}
                  {visibleEdges
                    .filter((e) => e.relationType === "leads-to" || e.relationType === "applied-in")
                    .map((edge) => {
                      const from = dagLayout.positions.get(edge.fromConceptId);
                      const to = dagLayout.positions.get(edge.toConceptId);
                      if (!from || !to) return null;
                      const x1 = from.x + 178;
                      const y1 = from.y + 20;
                      const x2 = to.x;
                      const y2 = to.y + 20;
                      const mx = (x1 + x2) / 2;
                      const isHighlighted =
                        selectedConcept?.id === edge.fromConceptId ||
                        selectedConcept?.id === edge.toConceptId;
                      return (
                        <path
                          key={edge.id}
                          d={`M ${x1} ${y1} C ${mx} ${y1}, ${mx} ${y2}, ${x2} ${y2}`}
                          fill="none"
                          stroke={
                            isHighlighted
                              ? RELATION_TYPE_META[edge.relationType].stroke
                              : "#CBD5E1"
                          }
                          strokeWidth={isHighlighted ? 2.4 : 1.3}
                          strokeDasharray={
                            edge.relationType === "applied-in" ? "4 3" : undefined
                          }
                        />
                      );
                    })}

                  {/* Nodes */}
                  {filteredNodes.map((node) => {
                    const pos = dagLayout.positions.get(node.id);
                    if (!pos) return null;
                    const st = nodeStatusMap.get(node.id) ?? "unlocked";
                    const stStyle = STATUS_STYLES[st];
                    const isSelected = selectedConcept?.id === node.id;
                    return (
                      <g
                        key={node.id}
                        data-tree-node="true"
                        role="treeitem"
                        tabIndex={0}
                        aria-label={`${node.title}, estado ${stStyle.label}, ${node.sourceExercises.length} fuentes`}
                        transform={`translate(${pos.x}, ${pos.y})`}
                        onClick={() => setSelectedConceptId(node.id)}
                        onDoubleClick={() => onOpenConcept?.(node.id)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" || e.key === " ") {
                            e.preventDefault();
                            setSelectedConceptId(node.id);
                          }
                        }}
                        className="cursor-pointer focus:outline-none"
                      >
                        <rect
                          width={178}
                          height={40}
                          rx={10}
                          fill={stStyle.fill}
                          stroke={isSelected ? "#0F172A" : stStyle.stroke}
                          strokeWidth={isSelected ? 2.6 : 1.5}
                        />
                        <circle cx={14} cy={20} r={4.5} fill={stStyle.stroke} />
                        <text
                          x={25}
                          y={17}
                          fontSize={11}
                          fontWeight={600}
                          fill={stStyle.text}
                        >
                          {node.title.length > 21
                            ? `${node.title.slice(0, 20)}…`
                            : node.title}
                        </text>
                        <text x={25} y={31} fontSize={9.5} fill="#64748B">
                          {node.sourceExercises.length} fuentes · {stStyle.label}
                        </text>
                      </g>
                    );
                  })}
                </g>
              </svg>
            </div>
          ) : viewMode === "force" ? (
            /* (A2) FORCE-CLUSTERED GRAPH ALTERNATIVE */
            <div className="overflow-auto h-[560px] bg-canvas">
              <svg
                width={forceLayout.width}
                height={forceLayout.height}
                role="img"
                aria-label="Grafo de fuerzas de conceptos musicales"
                onPointerDown={handlePointerDown}
                onPointerMove={handlePointerMove}
                onPointerUp={handlePointerUp}
                onPointerLeave={handlePointerUp}
                className="cursor-grab active:cursor-grabbing select-none"
              >
                <g transform={`translate(${pan.x}, ${pan.y}) scale(${zoom})`}>
                  {visibleEdges.map((edge) => {
                    const a = forceLayout.positions.get(edge.fromConceptId);
                    const b = forceLayout.positions.get(edge.toConceptId);
                    if (!a || !b) return null;
                    const hi =
                      selectedConcept?.id === edge.fromConceptId ||
                      selectedConcept?.id === edge.toConceptId;
                    return (
                      <line
                        key={edge.id}
                        x1={a.x}
                        y1={a.y}
                        x2={b.x}
                        y2={b.y}
                        stroke={
                          hi
                            ? RELATION_TYPE_META[edge.relationType].stroke
                            : "#CBD5E1"
                        }
                        strokeOpacity={hi ? 0.95 : 0.45}
                        strokeWidth={hi ? 2.2 : 1}
                      />
                    );
                  })}

                  {filteredNodes.map((node) => {
                    const p = forceLayout.positions.get(node.id);
                    if (!p) return null;
                    const st = nodeStatusMap.get(node.id) ?? "unlocked";
                    const stStyle = STATUS_STYLES[st];
                    const isSelected = selectedConcept?.id === node.id;
                    const r = Math.min(22, 11 + node.sourceExercises.length * 1.6);
                    return (
                      <g
                        key={node.id}
                        data-tree-node="true"
                        tabIndex={0}
                        aria-label={`${node.title} (${stStyle.label})`}
                        transform={`translate(${p.x}, ${p.y})`}
                        onClick={() => setSelectedConceptId(node.id)}
                        onDoubleClick={() => onOpenConcept?.(node.id)}
                        className="cursor-pointer"
                      >
                        <circle
                          r={r}
                          fill={stStyle.fill}
                          stroke={isSelected ? "#0F172A" : stStyle.stroke}
                          strokeWidth={isSelected ? 3 : 1.8}
                        />
                        <text
                          y={r + 12}
                          textAnchor="middle"
                          fontSize={9.5}
                          fontWeight={isSelected ? 700 : 500}
                          fill="#1E293B"
                        >
                          {node.title.length > 16
                            ? `${node.title.slice(0, 15)}…`
                            : node.title}
                        </text>
                      </g>
                    );
                  })}
                </g>
              </svg>
            </div>
          ) : (
            /* (B) RADIAL VARIANTS TREE */
            selectedConcept && (
              <div className="overflow-auto h-[560px] bg-canvas flex items-center justify-center">
                <svg
                  width={760}
                  height={560}
                  viewBox="0 0 760 560"
                  role="img"
                  aria-label={`Árbol radial de variantes para ${selectedConcept.title}`}
                  onPointerDown={handlePointerDown}
                  onPointerMove={handlePointerMove}
                  onPointerUp={handlePointerUp}
                  onPointerLeave={handlePointerUp}
                  className="cursor-grab active:cursor-grabbing select-none"
                >
                  <g transform={`translate(${pan.x}, ${pan.y}) scale(${zoom})`}>
                    {/* Concentric guide rings */}
                    <circle
                      cx={380}
                      cy={280}
                      r={130}
                      fill="none"
                      stroke="#E2E8F0"
                      strokeDasharray="4 4"
                    />
                    <circle
                      cx={380}
                      cy={280}
                      r={235}
                      fill="none"
                      stroke="#E2E8F0"
                      strokeDasharray="4 4"
                    />

                    {/* Outer Ring: Context & Rhythm Variants */}
                    {CONTEXT_RHYTHM_VARIANTS.map((variant, idx) => {
                      const angle =
                        (2 * Math.PI * idx) / CONTEXT_RHYTHM_VARIANTS.length -
                        Math.PI / 2;
                      const x = 380 + 235 * Math.cos(angle);
                      const y = 280 + 235 * Math.sin(angle);
                      const innerAngle =
                        selectedConcept.sourceExercises.length > 0
                          ? (2 *
                              Math.PI *
                              (idx % selectedConcept.sourceExercises.length)) /
                              selectedConcept.sourceExercises.length -
                            Math.PI / 2
                          : angle;
                      const ix = 380 + 130 * Math.cos(innerAngle);
                      const iy = 280 + 130 * Math.sin(innerAngle);
                      return (
                        <g key={variant}>
                          <line
                            x1={ix}
                            y1={iy}
                            x2={x}
                            y2={y}
                            stroke="#CBD5E1"
                            strokeWidth={1.2}
                          />
                          <rect
                            x={x - 62}
                            y={y - 14}
                            width={124}
                            height={28}
                            rx={8}
                            fill="#F8FAFC"
                            stroke="#94A3B8"
                            strokeWidth={1.2}
                          />
                          <text
                            x={x}
                            y={y + 4}
                            textAnchor="middle"
                            fontSize={10}
                            fontWeight={600}
                            fill="#334155"
                          >
                            {variant}
                          </text>
                        </g>
                      );
                    })}

                    {/* Inner Ring: Authors (SourceExercises) */}
                    {selectedConcept.sourceExercises.map((ex, idx) => {
                      const total = Math.max(1, selectedConcept.sourceExercises.length);
                      const angle = (2 * Math.PI * idx) / total - Math.PI / 2;
                      const x = 380 + 130 * Math.cos(angle);
                      const y = 280 + 130 * Math.sin(angle);
                      return (
                        <g
                          key={ex.id}
                          data-tree-node="true"
                          onClick={() => onOpenConcept?.(selectedConcept.id)}
                          className="cursor-pointer"
                        >
                          <line
                            x1={380}
                            y1={280}
                            x2={x}
                            y2={y}
                            stroke={ex.isFeatured ? "#D97706" : "#2563EB"}
                            strokeWidth={ex.isFeatured ? 2.5 : 1.6}
                          />
                          <rect
                            x={x - 58}
                            y={y - 17}
                            width={116}
                            height={34}
                            rx={9}
                            fill={ex.isFeatured ? "#FEF3C7" : "#EFF6FF"}
                            stroke={ex.isFeatured ? "#D97706" : "#2563EB"}
                            strokeWidth={1.6}
                          />
                          <text
                            x={x}
                            y={y - 2}
                            textAnchor="middle"
                            fontSize={10}
                            fontWeight={700}
                            fill="#0F172A"
                          >
                            {(ex.authorName || ex.sourceId).slice(0, 17)}
                          </text>
                          <text
                            x={x}
                            y={y + 10}
                            textAnchor="middle"
                            fontSize={8.5}
                            fill="#475569"
                          >
                            {ex.isFeatured ? "★ Destacado" : "Variante autor"}
                          </text>
                        </g>
                      );
                    })}

                    {/* Center Concept Hub */}
                    <g
                      data-tree-node="true"
                      onClick={() => onOpenConcept?.(selectedConcept.id)}
                      className="cursor-pointer"
                    >
                      <circle
                        cx={380}
                        cy={280}
                        r={54}
                        fill="#0F172A"
                        stroke="#3B82F6"
                        strokeWidth={3}
                      />
                      <text
                        x={380}
                        y={276}
                        textAnchor="middle"
                        fontSize={11}
                        fontWeight={700}
                        fill="#FFFFFF"
                      >
                        {selectedConcept.title.length > 15
                          ? `${selectedConcept.title.slice(0, 14)}…`
                          : selectedConcept.title}
                      </text>
                      <text
                        x={380}
                        y={292}
                        textAnchor="middle"
                        fontSize={9}
                        fill="#93C5FD"
                      >
                        {selectedConcept.sourceExercises.length} autores
                      </text>
                    </g>
                  </g>
                </svg>
              </div>
            )
          )}
        </div>

        {/* RIGHT INSPECTOR + INLINE EDGE EDITOR */}
        <div className="xl:col-span-4 space-y-4">
          {selectedConcept && (
            <div className="bg-surface border border-line rounded-2xl p-5 space-y-4">
              <div className="flex items-start justify-between gap-2">
                <div className="space-y-1">
                  <span
                    className={`inline-block px-2 py-0.5 rounded border text-[11px] font-semibold ${
                      CONCEPT_CATEGORY_V2_META[selectedConcept.category].colorClass
                    }`}
                  >
                    {CONCEPT_CATEGORY_V2_META[selectedConcept.category].label}
                  </span>
                  <h3 className="font-display text-lg font-semibold text-ink">
                    {selectedConcept.title}
                  </h3>
                </div>
                {(() => {
                  const st = nodeStatusMap.get(selectedConcept.id) ?? "unlocked";
                  return (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-canvas border border-line text-[11px] font-semibold text-ink shrink-0">
                      {st === "completed" && (
                        <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                      )}
                      {st === "locked" && <Lock className="w-3 h-3 text-red-600" />}
                      <span>{STATUS_STYLES[st].label}</span>
                    </span>
                  );
                })()}
              </div>

              <p className="text-xs text-muted leading-relaxed">
                {selectedConcept.description}
              </p>

              <div className="flex flex-wrap gap-2">
                {onOpenConcept && (
                  <button
                    type="button"
                    onClick={() => onOpenConcept(selectedConcept.id)}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-accent hover:bg-accent-hover text-white text-xs font-semibold cursor-pointer"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>Abrir ConceptView</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setViewMode("radial")}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-line bg-canvas text-xs font-semibold text-ink hover:border-accent cursor-pointer"
                >
                  <Maximize2 className="w-3.5 h-3.5" />
                  <span>Radial</span>
                </button>
              </div>

              {/* Authors preview */}
              <div className="border-t border-line pt-3 space-y-2">
                <div className="text-xs font-semibold text-ink">
                  Autores vinculados ({selectedConcept.sourceExercises.length})
                </div>
                <div className="space-y-1.5 max-h-36 overflow-y-auto">
                  {selectedConcept.sourceExercises.map((ex) => (
                    <div
                      key={ex.id}
                      className="px-2.5 py-1.5 rounded-lg bg-canvas border border-line text-xs flex items-center justify-between gap-2"
                    >
                      <span className="truncate font-medium text-ink">
                        {ex.authorName || ex.sourceId}
                      </span>
                      {ex.isFeatured && (
                        <span className="text-[10px] font-bold text-amber-800 bg-amber-100 px-1.5 py-0.5 rounded shrink-0">
                          ★ Destacado
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* INLINE EDGE EDITOR (persisted to localStorage) */}
          {showEdgeEditor && selectedConcept && (
            <div className="bg-surface border border-accent/40 rounded-2xl p-5 space-y-4">
              <div className="space-y-0.5">
                <h4 className="font-display text-sm font-semibold text-ink flex items-center gap-1.5">
                  <Edit3 className="w-4 h-4 text-accent" />
                  <span>Editor Inline de Aristas</span>
                </h4>
                <p className="text-[11px] text-muted">
                  Editá, agregá o eliminá relaciones desde «{selectedConcept.title}» (guardado en localStorage).
                </p>
              </div>

              {/* Add new edge */}
              <div className="space-y-2 p-3 rounded-xl bg-canvas border border-line">
                <div className="text-[11px] font-semibold text-ink">
                  Nueva conexión saliente
                </div>
                <select
                  value={newEdgeType}
                  onChange={(e) =>
                    setNewEdgeType(e.target.value as ConceptRelationType)
                  }
                  aria-label="Tipo de relación"
                  className="w-full px-2.5 py-1.5 text-xs bg-surface border border-line rounded-lg text-ink"
                >
                  {(
                    Object.keys(RELATION_TYPE_META) as ConceptRelationType[]
                  ).map((rt) => (
                    <option key={rt} value={rt}>
                      {RELATION_TYPE_META[rt].label} ({rt})
                    </option>
                  ))}
                </select>
                <select
                  value={newEdgeTargetId}
                  onChange={(e) => setNewEdgeTargetId(e.target.value)}
                  aria-label="Concepto destino"
                  className="w-full px-2.5 py-1.5 text-xs bg-surface border border-line rounded-lg text-ink"
                >
                  <option value="">Elegir concepto destino…</option>
                  {graph.nodes
                    .filter((n) => n.id !== selectedConcept.id)
                    .map((n) => (
                      <option key={n.id} value={n.id}>
                        {n.title} ({CONCEPT_CATEGORY_V2_META[n.category].shortLabel})
                      </option>
                    ))}
                </select>
                <input
                  type="text"
                  value={newEdgeRationale}
                  onChange={(e) => setNewEdgeRationale(e.target.value)}
                  placeholder="Motivo pedagógico (opcional)"
                  className="w-full px-2.5 py-1.5 text-xs bg-surface border border-line rounded-lg text-ink"
                />
                <button
                  type="button"
                  disabled={!newEdgeTargetId}
                  onClick={handleAddEdgeSubmit}
                  className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg bg-accent disabled:opacity-40 text-white text-xs font-semibold cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Agregar arista</span>
                </button>
              </div>

              {/* Existing edges list with change type + delete */}
              <div className="space-y-2 max-h-56 overflow-y-auto">
                <div className="text-[11px] font-semibold text-muted">
                  Conexiones actuales ({selectedEdges.length})
                </div>
                {selectedEdges.map((edge) => {
                  const isOutgoing = edge.fromConceptId === selectedConcept.id;
                  const other = nodeById.get(
                    isOutgoing ? edge.toConceptId : edge.fromConceptId
                  );
                  return (
                    <div
                      key={edge.id}
                      className="p-2.5 rounded-lg bg-canvas border border-line space-y-1.5 text-xs"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-medium text-ink truncate">
                          {isOutgoing ? "→ " : "← "}
                          {other?.title ?? edge.toConceptId}
                        </span>
                        <button
                          type="button"
                          aria-label="Eliminar arista"
                          onClick={() => deleteConceptEdge(edge.id)}
                          className="p-1 rounded text-rose-600 hover:bg-rose-50 cursor-pointer shrink-0"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <select
                        value={edge.relationType}
                        onChange={(e) =>
                          updateConceptEdgeType(
                            edge.id,
                            e.target.value as ConceptRelationType
                          )
                        }
                        aria-label="Cambiar tipo de arista"
                        className="w-full px-2 py-1 text-[11px] bg-surface border border-line rounded text-ink"
                      >
                        {(
                          Object.keys(RELATION_TYPE_META) as ConceptRelationType[]
                        ).map((rt) => (
                          <option key={rt} value={rt}>
                            {RELATION_TYPE_META[rt].label}
                          </option>
                        ))}
                      </select>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
