import { useEffect, useMemo, useState } from "react";
import { ArrowRight, CheckCircle2, Lock, Sparkles } from "lucide-react";
import { SKILL_TREE_NODES, type SkillNodeDef } from "../data/skillTreeData";
import { STORAGE_KEYS, STORAGE_SYNC_EVENTS } from "../lib/storage";

const STORAGE_KEY = STORAGE_KEYS.SKILL_TREE;
const CIRCLE_KEYS = ["C", "F", "Bb", "Eb", "Ab", "Db", "Gb", "B", "E", "A", "D", "G"];

type NodeProgressMap = Record<string, string[]>;

function loadProgress(): NodeProgressMap {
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
}

export function SkillTreeMapPanel({ onNavigateTab }: SkillTreeMapPanelProps) {
  const [progress, setProgress] = useState<NodeProgressMap>(() =>
    typeof window !== "undefined" ? loadProgress() : {}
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
    const onRestore = () => setProgress(loadProgress());
    window.addEventListener(STORAGE_SYNC_EVENTS.BACKUP_RESTORED, onRestore);
    return () => window.removeEventListener(STORAGE_SYNC_EVENTS.BACKUP_RESTORED, onRestore);
  }, []);

  const nodeMap = useMemo(() => {
    const m = new Map<string, SkillNodeDef>();
    SKILL_TREE_NODES.forEach((n) => m.set(n.id, n));
    return m;
  }, []);

  const getStatus = (node: SkillNodeDef): "mastered" | "active" | "unlocked" | "locked" => {
    const keysDone = (progress[node.id] ?? []).length;
    if (keysDone >= 10) return "mastered";
    if (keysDone > 0) return "active";
    const reqsMet = node.requires.every((reqId) => (progress[reqId] ?? []).length >= 3);
    return reqsMet ? "unlocked" : "locked";
  };

  const toggleKeyForNode = (nodeId: string, keyName: string) => {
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

  const selectedNode = nodeMap.get(selectedId) ?? SKILL_TREE_NODES[0];
  const selectedKeys = progress[selectedNode.id] ?? [];
  const selectedStatus = getStatus(selectedNode);

  const totalKeysDone = SKILL_TREE_NODES.reduce((s, n) => s + (progress[n.id]?.length ?? 0), 0);
  const totalPossible = SKILL_TREE_NODES.length * 12;
  const overallPct = Math.round((totalKeysDone / totalPossible) * 100);

  return (
    <div className="bg-surface border border-line rounded-xl p-5 md:p-6 space-y-5">
      <div className="flex flex-col md:flex-row md:items-start justify-between gap-3 pb-4 border-b border-line">
        <div>
          <h2 className="font-display text-2xl font-semibold text-ink inline-flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-accent" aria-hidden="true" />
            <span>Mapa Visual de Rutas de Estudio</span>
          </h2>
          <p className="text-xs text-muted mt-1 max-w-2xl">
            Grafo interactivo de prerrequisitos. Completa al menos 3 tonalidades en un tema para desbloquear el siguiente nivel y sigue tu avance global en los 12 tonos.
          </p>
        </div>

        <div className="bg-accent-soft text-accent px-3.5 py-2 rounded-lg text-xs font-bold font-mono shrink-0">
          Dominio global: {totalKeysDone}/{totalPossible} ({overallPct}%)
        </div>
      </div>

      {/* Interactive Node-Edge SVG Map */}
      <div className="bg-canvas border border-line rounded-xl p-3 overflow-x-auto">
        <svg viewBox="0 0 900 440" className="w-full min-w-[740px] h-auto select-none" role="img" aria-label="Mapa de rutas de estudio">
          {/* Bezier Prerequisite Edges */}
          {SKILL_TREE_NODES.map((node) =>
            node.requires.map((reqId) => {
              const parent = nodeMap.get(reqId);
              if (!parent) return null;
              const reqDone = (progress[reqId] ?? []).length >= 3;
              const x1 = parent.x + 74;
              const y1 = parent.y;
              const x2 = node.x - 74;
              const y2 = node.y;
              const cx1 = x1 + (x2 - x1) * 0.45;
              const cx2 = x2 - (x2 - x1) * 0.45;
              return (
                <path
                  key={`${reqId}->${node.id}`}
                  d={`M ${x1} ${y1} C ${cx1} ${y1}, ${cx2} ${y2}, ${x2} ${y2}`}
                  fill="none"
                  stroke={reqDone ? "#1E3A8A" : "#CBD5E1"}
                  strokeWidth={reqDone ? 2.6 : 1.6}
                  strokeDasharray={reqDone ? undefined : "5 4"}
                  strokeOpacity={reqDone ? 0.75 : 0.9}
                />
              );
            })
          )}

          {/* Nodes */}
          {SKILL_TREE_NODES.map((node) => {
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
                style={{ cursor: "pointer" }}
              >
                <rect
                  x={node.x - 74}
                  y={node.y - 28}
                  width="148"
                  height="56"
                  rx="10"
                  fill={fill}
                  stroke={stroke}
                  strokeWidth={isSelected ? 2.8 : 1.6}
                />
                {/* Mini 12-key progress bar inside node */}
                <rect
                  x={node.x - 62}
                  y={node.y + 13}
                  width="124"
                  height="5"
                  rx="2.5"
                  fill="#E2E8F0"
                />
                <rect
                  x={node.x - 62}
                  y={node.y + 13}
                  width={Math.round((count / 12) * 124)}
                  height="5"
                  rx="2.5"
                  fill={st === "mastered" ? "#059669" : "#1E3A8A"}
                />
                <text
                  x={node.x}
                  y={node.y - 4}
                  textAnchor="middle"
                  fontSize="11"
                  fontWeight="700"
                  fill={st === "locked" ? "#64748B" : "#0F172A"}
                >
                  {node.shortTitle}
                </text>
                <text
                  x={node.x}
                  y={node.y + 9}
                  textAnchor="middle"
                  fontSize="9"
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

      {/* Selected Node Inspector */}
      <div className="bg-canvas border border-line rounded-xl p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <h3 className="font-display text-xl font-semibold text-ink">
                {selectedNode.title}
              </h3>
              <span
                className={`inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded uppercase ${
                  selectedStatus === "mastered"
                    ? "bg-emerald-100 text-emerald-800"
                    : selectedStatus === "locked"
                    ? "bg-slate-200 text-slate-600"
                    : "bg-accent-soft text-accent"
                }`}
              >
                {selectedStatus === "mastered" && <CheckCircle2 className="w-3 h-3" aria-hidden="true" />}
                {selectedStatus === "locked" && <Lock className="w-3 h-3" aria-hidden="true" />}
                <span>
                  {selectedStatus === "mastered"
                    ? "Dominado"
                    : selectedStatus === "active"
                    ? "En progreso"
                    : selectedStatus === "unlocked"
                    ? "Disponible"
                    : "Sugerido luego"}
                </span>
              </span>
            </div>
            <p className="text-xs text-muted mt-1">{selectedNode.description}</p>
          </div>

          <button
            type="button"
            onClick={() => onNavigateTab(selectedNode.targetTab)}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-accent text-white hover:bg-accent/90 cursor-pointer shrink-0"
          >
            <span>Practicar ahora</span>
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>

        {/* 12-Key Mastery Checkboxes */}
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-ink">
              Tonalidades practicadas ({selectedKeys.length}/12):
            </span>
            <button
              type="button"
              onClick={() => markAllTwelve(selectedNode.id)}
              className="text-[11px] font-semibold text-accent hover:underline cursor-pointer"
            >
              {selectedKeys.length === 12 ? "Limpiar todas" : "Marcar las 12"}
            </button>
          </div>
          <div className="grid grid-cols-4 sm:grid-cols-6 md:grid-cols-12 gap-1.5">
            {CIRCLE_KEYS.map((k) => {
              const checked = selectedKeys.includes(k);
              return (
                <button
                  key={k}
                  type="button"
                  onClick={() => toggleKeyForNode(selectedNode.id, k)}
                  className={`py-2 rounded-lg font-mono text-xs font-bold border transition-colors cursor-pointer ${
                    checked
                      ? "bg-emerald-600 text-white border-emerald-700"
                      : "bg-surface text-muted border-line hover:border-accent/50"
                  }`}
                >
                  {k}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
