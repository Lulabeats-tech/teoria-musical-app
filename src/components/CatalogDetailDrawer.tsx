import { useState } from "react";
import { X, BookOpen, Sparkles, User, GitBranch, Play, CheckCircle2, AlertCircle } from "lucide-react";
import { getNodeById, getBreadcrumbsForNode } from "../catalog/masterCatalog";
import { PracticeLaunchSpec } from "../catalog/schema";
import { INSTRUMENT_FOCUS_OPTIONS, type InstrumentFocus } from "../context/InstrumentContext";
import { type PracticeConfig } from "../lib/data";

interface CatalogDetailDrawerProps {
  nodeId: string | null;
  onClose: () => void;
  onStartPracticeWithSpec: (spec: PracticeLaunchSpec, config: PracticeConfig) => void;
  onOpenNode: (id: string) => void;
}

export function CatalogDetailDrawer({
  nodeId,
  onClose,
  onStartPracticeWithSpec,
  onOpenNode
}: CatalogDetailDrawerProps) {
  const [selectedInst, setSelectedInst] = useState<InstrumentFocus>("piano");
  const [selectedKey, setSelectedKey] = useState<number>(0);
  const [showMiniSelector, setShowMiniSelector] = useState(false);
  const [pendingSpec, setPendingSpec] = useState<PracticeLaunchSpec | null>(null);

  if (!nodeId) return null;
  const node = getNodeById(nodeId);
  if (!node) return null;

  const breadcrumbs = getBreadcrumbsForNode(node.id);

  const handleLaunchClick = () => {
    const nodeLaunch = node.type === "section" ? node.launchSpec : undefined;
    const spec: PracticeLaunchSpec = nodeLaunch ?? {
      conceptId: node.type === "concept" ? node.id : undefined,
      sourceNodeId: node.id,
      reason: `Práctica lanzada desde ficha canónica: ${node.labels?.[0]?.text || node.id}`
    };

    const targetTab =
      spec.mode === "ritmo"
        ? "ritmo"
        : spec.toolId === "backing"
        ? "progresiones"
        : selectedInst === "guitar" || selectedInst === "bass"
        ? "diapason"
        : "piano";

    if (selectedInst && selectedKey !== undefined) {
      const config: PracticeConfig = {
        tab: targetTab,
        focusInstrument: selectedInst,
        rootPc: selectedKey,
        sourceTitle: node.labels?.[0]?.text || node.id,
        practiceGuide: spec.reason || "Práctica guiada desde el catálogo unificado"
      };
      onStartPracticeWithSpec(spec, config);
      onClose();
    } else {
      setPendingSpec(spec);
      setShowMiniSelector(true);
    }
  };

  const confirmMiniSelector = () => {
    if (!pendingSpec) return;
    const targetTab =
      pendingSpec.mode === "ritmo"
        ? "ritmo"
        : pendingSpec.toolId === "backing"
        ? "progresiones"
        : selectedInst === "guitar" || selectedInst === "bass"
        ? "diapason"
        : "piano";
    const config: PracticeConfig = {
      tab: targetTab,
      focusInstrument: selectedInst,
      rootPc: selectedKey,
      sourceTitle: node.labels?.[0]?.text || node.id,
      practiceGuide: pendingSpec.reason || "Práctica guiada con selector contextual"
    };
    onStartPracticeWithSpec(pendingSpec, config);
    setShowMiniSelector(false);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-ink/40 backdrop-blur-[2px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Detalle de ficha del catálogo"
    >
      <div
        className="w-full max-w-xl bg-surface border-l border-line h-full overflow-y-auto p-6 space-y-6 shadow-2xl flex flex-col justify-between"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="space-y-6">
          {/* Header */}
          <div className="flex items-start justify-between gap-4 border-b border-line pb-4">
            <div>
              <p className="font-mono text-xs text-accent uppercase tracking-wider">
                {breadcrumbs.join(" › ")}
              </p>
              <h2 className="font-display text-2xl font-semibold text-ink mt-1">
                {node.labels?.[0]?.text || node.id}
              </h2>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Cerrar detalle"
              className="p-1.5 rounded-md text-muted hover:text-ink hover:bg-subtle cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* DAG Areas / Secondary Areas */}
          {"areaIds" in node && Array.isArray(node.areaIds) && node.areaIds.length > 1 && (
            <div className="p-3 bg-canvas border border-line rounded-xl space-y-1.5">
              <p className="text-xs font-medium text-muted">También en las áreas:</p>
              <div className="flex flex-wrap gap-1.5">
                {node.areaIds.map((aid) => (
                  <button
                    key={aid}
                    type="button"
                    onClick={() => onOpenNode(aid)}
                    className="px-2.5 py-1 text-xs font-medium bg-surface border border-line hover:border-accent rounded-md text-ink cursor-pointer"
                  >
                    {aid}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Definition / Summary */}
          {node.type === "concept" && (
            <div className="space-y-2">
              <h3 className="text-xs font-semibold text-muted uppercase tracking-wider">Definición Teórica</h3>
              <p className="text-sm text-ink leading-relaxed bg-canvas p-4 border border-line rounded-xl">
                {node.definition}
              </p>
            </div>
          )}

          {node.type === "section" && (
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div className="p-3 bg-canvas border border-line rounded-xl">
                  <p className="text-[11px] text-muted">Autor / Cátedra</p>
                  <p className="text-sm font-semibold text-ink mt-0.5">{node.autor}</p>
                </div>
                <div className="p-3 bg-canvas border border-line rounded-xl">
                  <p className="text-[11px] text-muted">Nivel Pedagógico</p>
                  <p className="text-sm font-semibold text-accent mt-0.5">Nivel {node.nivel}</p>
                </div>
              </div>
              <div className="p-4 bg-canvas border border-line rounded-xl space-y-1">
                <p className="text-xs font-semibold text-muted uppercase tracking-wider">Resumen</p>
                <p className="text-sm text-ink leading-relaxed">{node.resumen}</p>
              </div>

              {/* Locator Validation (No p. 0) */}
              <div className="p-3.5 bg-subtle border border-line rounded-xl flex items-start gap-3">
                {node.locator.locatorStatus === "known" ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                ) : (
                  <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                )}
                <div>
                  <p className="text-xs font-semibold text-ink">Ubicación Bibliográfica</p>
                  <p className="text-xs text-muted mt-0.5">
                    {node.locator.locatorStatus === "known"
                      ? `Página PDF verificada: ${node.locator.pdfPage}`
                      : "Ubicación exacta pendiente de verificación"}
                  </p>
                </div>
              </div>
            </div>
          )}

          {node.type === "author" && (
            <div className="space-y-3">
              <div className="p-4 bg-canvas border border-line rounded-xl space-y-2">
                <p className="text-xs font-semibold text-muted uppercase tracking-wider">Resumen Metodológico</p>
                <p className="text-sm text-ink leading-relaxed">{node.methodSummary || "Sin resumen disponible."}</p>
              </div>
            </div>
          )}
        </div>

        {/* Action Footer */}
        <div className="pt-5 border-t border-line space-y-3">
          {showMiniSelector && (
            <div className="p-4 bg-canvas border border-accent/40 rounded-xl space-y-3 shadow-md animate-in fade-in duration-200">
              <p className="text-xs font-semibold text-ink">
                Selecciona Instrumento y Tonalidad antes de practicar (sin suposiciones por defecto):
              </p>
              <div className="grid grid-cols-2 gap-2">
                <select
                  aria-label="Seleccionar instrumento"
                  value={selectedInst}
                  onChange={(e) => setSelectedInst(e.target.value as InstrumentFocus)}
                  className="px-3 py-2 text-xs bg-surface border border-line rounded-lg text-ink cursor-pointer"
                >
                  {INSTRUMENT_FOCUS_OPTIONS.map((opt) => (
                    <option key={opt.id} value={opt.id}>{opt.label}</option>
                  ))}
                </select>
                <select
                  aria-label="Seleccionar tonalidad"
                  value={selectedKey}
                  onChange={(e) => setSelectedKey(Number(e.target.value))}
                  className="px-3 py-2 text-xs bg-surface border border-line rounded-lg text-ink cursor-pointer"
                >
                  <option value={0}>Do (C)</option>
                  <option value={7}>Sol (G)</option>
                  <option value={2}>Re (D)</option>
                  <option value={9}>La (A)</option>
                  <option value={4}>Mi (E)</option>
                  <option value={11}>Si (B)</option>
                  <option value={6}>Fa# / Solb (F#/Gb)</option>
                  <option value={1}>Reb / Do# (Db/C#)</option>
                  <option value={8}>Lab (Ab)</option>
                  <option value={3}>Mib (Eb)</option>
                  <option value={10}>Sib (Bb)</option>
                  <option value={5}>Fa (F)</option>
                </select>
              </div>
              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setShowMiniSelector(false)}
                  className="px-3 py-1.5 text-xs text-muted hover:text-ink cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={confirmMiniSelector}
                  className="px-4 py-1.5 text-xs font-semibold text-white bg-accent hover:bg-accent-hover rounded-lg cursor-pointer"
                >
                  Iniciar Práctica
                </button>
              </div>
            </div>
          )}

          <div className="flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-medium text-muted hover:text-ink cursor-pointer"
            >
              Cerrar
            </button>
            <button
              type="button"
              onClick={handleLaunchClick}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold text-white bg-accent hover:bg-accent-hover rounded-xl cursor-pointer shadow-sm"
            >
              <Play className="w-4 h-4" />
              <span>Lanzar Práctica Contextual</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
