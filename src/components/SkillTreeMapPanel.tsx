import { useEffect, useMemo, useState } from "react";
import { ArrowRight, BookOpen, Check, Lock } from "lucide-react";
import {
  SKILL_BRANCH_META,
  SKILL_TREE_NODES,
  type SkillBranchId,
  type SkillNodeDef,
} from "../data/skillTreeData";
import { useInstrument } from "../context/InstrumentContext";
import { STORAGE_KEYS, STORAGE_SYNC_EVENTS } from "../lib/storage";

const STORAGE_KEY = STORAGE_KEYS.SKILL_TREE;
const CIRCLE_KEYS = ["C", "F", "Bb", "Eb", "Ab", "Db", "Gb", "B", "E", "A", "D", "G"];
const KEY_NAME_TO_PC: Record<string, number> = {
  C: 0,
  Db: 1,
  D: 2,
  Eb: 3,
  E: 4,
  F: 5,
  Gb: 6,
  G: 7,
  Ab: 8,
  A: 9,
  Bb: 10,
  B: 11,
};

type NodeProgressMap = Record<string, string[]>;

function loadSkillProgress(): NodeProgressMap {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { triads: ["C", "F", "G"], ear_intervals: ["C", "F"] };
    return JSON.parse(raw) as NodeProgressMap;
  } catch {
    return {};
  }
}

interface SkillTreeMapPanelProps {
  onNavigateTab: (tab: SkillNodeDef["targetTab"]) => void;
  onReadTheory?: (sectionId: string, node: SkillNodeDef) => void;
  onPracticeNode?: (node: SkillNodeDef, keyPc: number) => void;
  compact?: boolean;
}

export function SkillTreeMapPanel({
  onNavigateTab,
  onReadTheory,
  onPracticeNode,
  compact = false,
}: SkillTreeMapPanelProps) {
  const { activeKeyPc, setActiveKeyPc } = useInstrument();
  const [branch, setBranch] = useState<SkillBranchId>("troncal");
  const [progress, setProgress] = useState<NodeProgressMap>(() =>
    typeof window !== "undefined" ? loadSkillProgress() : {}
  );
  const [selectedId, setSelectedId] = useState<string>(SKILL_TREE_NODES[0].id);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
    } catch {
      // ignore storage failure
    }
  }, [progress]);

  useEffect(() => {
    const onRestore = () => setProgress(loadSkillProgress());
    window.addEventListener(STORAGE_SYNC_EVENTS.BACKUP_RESTORED, onRestore);
    return () => window.removeEventListener(STORAGE_SYNC_EVENTS.BACKUP_RESTORED, onRestore);
  }, []);

  const nodeMap = useMemo(() => {
    const m = new Map<string, SkillNodeDef>();
    SKILL_TREE_NODES.forEach((n) => m.set(n.id, n));
    return m;
  }, []);

  const visibleNodes = useMemo(
    () => SKILL_TREE_NODES.filter((n) => n.branches.includes(branch)),
    [branch]
  );

  // When switching branch, keep selection inside visible branch nodes
  useEffect(() => {
    if (!visibleNodes.some((n) => n.id === selectedId) && visibleNodes.length > 0) {
      setSelectedId(visibleNodes[0].id);
    }
  }, [visibleNodes, selectedId]);

  const getStatus = (node: SkillNodeDef): "mastered" | "active" | "unlocked" | "locked" => {
    const keysDone = (progress[node.id] ?? []).length;
    if (keysDone >= 10) return "mastered";
    if (keysDone > 0) return "active";
    const reqsMet = node.requires.every((reqId) => (progress[reqId] ?? []).length >= 3);
    return reqsMet ? "unlocked" : "locked";
  };

  const toggleKeyForNode = (nodeId: string, keyName: string) => {
    const pc = KEY_NAME_TO_PC[keyName];
    if (typeof pc === "number") {
      setActiveKeyPc(pc);
    }
    setProgress((prev) => {
      const current = prev[nodeId] ?? [];
      const next = current.includes(keyName)
        ? current.filter((k) => k !== keyName)
        : [...current, keyName];
      return { ...prev, [nodeId]: next };
    });
  };

  const markAllTwelve = (nodeId: string) => {
    setProgress((prev) => {
      const isFull = (prev[nodeId] ?? []).length === 12;
      return { ...prev, [nodeId]: isFull ? [] : [...CIRCLE_KEYS] };
    });
  };

  // Reposition nodes cleanly when viewing a single focused branch so there is generous whitespace
  const layoutNodes = useMemo(() => {
    if (branch === "troncal") {
      return visibleNodes.map((n) => ({ node: n, lx: n.x, ly: n.y }));
    }
    const count = visibleNodes.length;
    const minX = 125;
    const maxX = 775;
    return visibleNodes.map((n, idx) => ({
      node: n,
      lx: count === 1 ? 450 : minX + (idx * (maxX - minX)) / (count - 1),
      ly: 150 + (idx % 2 === 0 ? 0 : 12),
    }));
  }, [branch, visibleNodes]);

  const layoutMap = useMemo(() => {
    const m = new Map<string, { node: SkillNodeDef; lx: number; ly: number }>();
    layoutNodes.forEach((entry) => m.set(entry.node.id, entry));
    return m;
  }, [layoutNodes]);

  const selectedNode = nodeMap.get(selectedId) ?? visibleNodes[0] ?? SKILL_TREE_NODES[0];
  const selectedKeys = progress[selectedNode.id] ?? [];
  const selectedStatus = getStatus(selectedNode);

  const totalKeysDone = SKILL_TREE_NODES.reduce((s, n) => s + (progress[n.id]?.length ?? 0), 0);
  const totalPossible = SKILL_TREE_NODES.length * 12;
  const overallPct = Math.round((totalKeysDone / totalPossible) * 100);

  const activeBranchMeta =
    SKILL_BRANCH_META.find((b) => b.id === branch) ?? SKILL_BRANCH_META[0];

  const handlePractice = () => {
    if (onPracticeNode) {
      onPracticeNode(selectedNode, activeKeyPc);
    } else {
      onNavigateTab(selectedNode.targetTab);
    }
  };

  const handleRead = () => {
    if (onReadTheory) {
      onReadTheory(selectedNode.sectionId, selectedNode);
    }
  };

  const svgHeight = branch === "troncal" ? 430 : 300;

  return (
    <section
      aria-label="Mapa visual interactivo de rutas"
      className="bg-surface border border-line rounded-xl p-5 md:p-6 space-y-5"
    >
      {/* Header row + Global progress */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-1">
          <h2
            className={`font-display font-semibold text-ink tracking-tight text-balance ${
              compact ? "text-xl md:text-2xl" : "text-2xl md:text-3xl"
            }`}
          >
            Mapa visual de rutas
          </h2>
          <p className="text-sm text-muted max-w-2xl">
            {activeBranchMeta.shortDesc}
          </p>
        </div>

        <div className="text-xs text-muted tabular-nums shrink-0 md:text-right">
          <span className="font-semibold text-ink">Dominio global</span>
          <span className="mx-1.5" aria-hidden="true">·</span>
          <span className="font-mono text-accent font-semibold">
            {totalKeysDone}/{totalPossible} ({overallPct}%)
          </span>
        </div>
      </div>

      {/* 4 Branch Tabs */}
      <div
        role="tablist"
        aria-label="Ramas del mapa de estudio"
        className="flex flex-wrap items-center gap-1 p-1 bg-subtle rounded-lg w-fit max-w-full"
      >
        {SKILL_BRANCH_META.map((b) => {
          const active = branch === b.id;
          return (
            <button
              key={b.id}
              role="tab"
              type="button"
              aria-selected={active}
              onClick={() => setBranch(b.id)}
              className={`px-3.5 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                active
                  ? "bg-surface text-accent shadow-xs"
                  : "text-muted hover:text-ink"
              }`}
            >
              {b.label}
            </button>
          );
        })}
      </div>

      {/* Interactive Node-Edge SVG Map */}
      <div className="bg-canvas border border-line rounded-xl p-3 overflow-x-auto">
        <svg
          viewBox={`0 0 900 ${svgHeight}`}
          className="w-full min-w-[700px] h-auto select-none"
          role="img"
          aria-label={`Mapa de la rama ${activeBranchMeta.label}`}
        >
          {/* Bezier Prerequisite Edges */}
          {layoutNodes.map(({ node, lx, ly }) =>
            node.requires.map((reqId) => {
              const parentEntry = layoutMap.get(reqId);
              if (!parentEntry) return null;
              const reqDone = (progress[reqId] ?? []).length >= 3;
              const x1 = parentEntry.lx + 74;
              const y1 = parentEntry.ly;
              const x2 = lx - 74;
              const y2 = ly;
              const cx1 = x1 + (x2 - x1) * 0.45;
              const cx2 = x2 - (x2 - x1) * 0.45;
              return (
                <path
                  key={`${reqId}->${node.id}`}
                  d={`M ${x1} ${y1} C ${cx1} ${y1}, ${cx2} ${y2}, ${x2} ${y2}`}
                  fill="none"
                  stroke={reqDone ? "#1E3A8A" : "#CBD5E1"}
                  strokeWidth={reqDone ? 2.6 : 1.7}
                  strokeDasharray={reqDone ? undefined : "5 4"}
                  strokeOpacity={reqDone ? 0.8 : 0.9}
                />
              );
            })
          )}

          {/* Branch sequential connector when prerequisites are outside branch */}
          {branch !== "troncal" &&
            layoutNodes.slice(1).map(({ node, lx, ly }, idx) => {
              const prev = layoutNodes[idx];
              const hasExplicitEdge = node.requires.some((r) => r === prev.node.id);
              if (hasExplicitEdge) return null;
              return (
                <path
                  key={`seq-${prev.node.id}->${node.id}`}
                  d={`M ${prev.lx + 74} ${prev.ly} C ${prev.lx + 115} ${prev.ly}, ${lx - 115} ${ly}, ${lx - 74} ${ly}`}
                  fill="none"
                  stroke="#CBD5E1"
                  strokeWidth={1.6}
                  strokeDasharray="4 4"
                />
              );
            })}

          {/* Nodes */}
          {layoutNodes.map(({ node, lx, ly }) => {
            const st = getStatus(node);
            const count = (progress[node.id] ?? []).length;
            const isSelected = node.id === selectedId;
            const fill =
              st === "mastered"
                ? "#ECFDF5"
                : st === "active"
                ? "#EFF6FF"
                : st === "unlocked"
                ? "#FFFFFF"
                : "#F1F5F9";
            const stroke = isSelected
              ? "#1E3A8A"
              : st === "mastered"
              ? "#059669"
              : st === "active"
              ? "#3B82F6"
              : "#CBD5E1";

            return (
              <g
                key={node.id}
                onClick={() => setSelectedId(node.id)}
                role="button"
                tabIndex={0}
                aria-label={`${node.title} (${count}/12 tonalidades)`}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    setSelectedId(node.id);
                  }
                }}
                style={{ cursor: "pointer" }}
              >
                <rect
                  x={lx - 74}
                  y={ly - 30}
                  width="148"
                  height="60"
                  rx="10"
                  fill={fill}
                  stroke={stroke}
                  strokeWidth={isSelected ? 2.8 : 1.5}
                />
                {/* 12-key progress bar */}
                <rect
                  x={lx - 60}
                  y={ly + 14}
                  width="120"
                  height="5"
                  rx="2.5"
                  fill="#E2E8F0"
                />
                <rect
                  x={lx - 60}
                  y={ly + 14}
                  width={Math.round((count / 12) * 120)}
                  height="5"
                  rx="2.5"
                  fill={st === "mastered" ? "#059669" : "#1E3A8A"}
                />
                <text
                  x={lx}
                  y={ly - 5}
                  textAnchor="middle"
                  fontSize="11.5"
                  fontWeight="700"
                  fill={st === "locked" ? "#475569" : "#0F172A"}
                >
                  {node.shortTitle}
                </text>
                <text
                  x={lx}
                  y={ly + 8}
                  textAnchor="middle"
                  fontSize="9.5"
                  fontWeight="600"
                  fill={st === "mastered" ? "#047857" : "#475569"}
                >
                  {count}/12 tonos
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      {/* Selected Node Action Panel */}
      <div className="bg-canvas border border-line rounded-xl p-5 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2 text-xs text-muted">
              <span className="font-semibold text-accent inline-flex items-center gap-1">
                {selectedStatus === "mastered" && <Check className="w-3.5 h-3.5 text-emerald-700" aria-hidden="true" />}
                {selectedStatus === "locked" && <Lock className="w-3.5 h-3.5 text-muted" aria-hidden="true" />}
                {selectedStatus === "mastered"
                  ? "Dominado"
                  : selectedStatus === "active"
                  ? "En progreso"
                  : selectedStatus === "unlocked"
                  ? "Disponible"
                  : "Siguiente nivel sugerido"}
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">{selectedKeys.length}/12 tonalidades</span>
            </div>
            <h3 className="font-display text-xl md:text-2xl font-semibold text-ink leading-snug">
              {selectedNode.title}
            </h3>
            <p className="text-sm text-muted leading-relaxed">
              {selectedNode.summary}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            {onReadTheory && (
              <button
                type="button"
                onClick={handleRead}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-semibold rounded-lg border border-line bg-surface text-ink hover:border-accent/60 hover:text-accent transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Leer teoría</span>
              </button>
            )}
            <button
              type="button"
              onClick={handlePractice}
              className="inline-flex items-center gap-1.5 px-5 py-2.5 text-xs font-semibold rounded-lg bg-accent text-white hover:bg-accent-hover transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>Practicar tema</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Interactive 12-Key Mastery Grid */}
        <div className="space-y-2.5 pt-4 border-t border-line">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-medium text-ink">
              12 tonalidades (clic para marcar avance y fijar como tono activo)
            </span>
            <button
              type="button"
              onClick={() => markAllTwelve(selectedNode.id)}
              className="text-xs font-semibold text-accent hover:underline cursor-pointer"
            >
              {selectedKeys.length === 12 ? "Limpiar las 12" : "Marcar las 12"}
            </button>
          </div>
          <div className="grid grid-cols-4 sm:grid-cols-6 md:grid-cols-12 gap-2">
            {CIRCLE_KEYS.map((k) => {
              const checked = selectedKeys.includes(k);
              const isGlobalActive = KEY_NAME_TO_PC[k] === activeKeyPc;
              return (
                <button
                  key={k}
                  type="button"
                  onClick={() => toggleKeyForNode(selectedNode.id, k)}
                  aria-pressed={checked}
                  className={`min-h-10 py-2 rounded-lg font-mono text-xs font-semibold border transition-colors cursor-pointer ${
                    checked
                      ? "bg-emerald-600 text-white border-emerald-700"
                      : isGlobalActive
                      ? "bg-accent-soft text-accent border-accent"
                      : "bg-surface text-ink border-line hover:border-accent/60"
                  }`}
                >
                  {k}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
