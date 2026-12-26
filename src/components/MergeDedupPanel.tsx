// src/components/MergeDedupPanel.tsx
// FASE 5: Fuzzy Matcher & Merge/Dedup Panel (Exact alias -> Levenshtein > 0.75 -> Tags+Category)
// Top 5 suggestions with score & explanation, [Vincular a X] / [Crear nuevo] / [Ignorar], and Merge Audit Log.

import { useEffect, useMemo, useState } from "react";
import {
  Check,
  GitMerge,
  History,
  Link2,
  PlusCircle,
  Search,
  Sparkles,
  XCircle,
} from "lucide-react";
import {
  CONCEPT_CATEGORY_V2_META,
  type ConceptCategoryV2,
  type ConceptGraph,
  type ConceptNode,
  type MergeAuditEntry,
  type MergeCandidate,
} from "../types/concepts";
import {
  createNewConceptFromCandidate,
  findMergeCandidates,
  getHydratedConceptGraph,
  linkCandidateToConcept,
  loadMergeAuditLog,
  logIgnoredCandidate,
  subscribeGraphUpdates,
} from "../lib/conceptGraphEngine";

export interface MergeDedupPanelProps {
  onOpenConcept?: (conceptId: string) => void;
}

const CATEGORIES: ConceptCategoryV2[] = [
  "jazz-language",
  "voicing",
  "harmony",
  "reharm",
  "rhythm",
  "technique",
  "ear",
];

export function MergeDedupPanel({ onOpenConcept }: MergeDedupPanelProps) {
  const [graph, setGraph] = useState<ConceptGraph | null>(null);
  const [auditLog, setAuditLog] = useState<MergeAuditEntry[]>([]);

  // Candidate form state
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState<ConceptCategoryV2>("jazz-language");
  const [tagsRaw, setTagsRaw] = useState("");
  const [aliasesRaw, setAliasesRaw] = useState("");
  const [authorName, setAuthorName] = useState("");
  const [sourceTitle, setSourceTitle] = useState("");
  const [pageRef, setPageRef] = useState("");
  const [notesText, setNotesText] = useState("");
  const [feedback, setFeedback] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const load = async () => {
      const g = await getHydratedConceptGraph();
      if (!active) return;
      setGraph(g);
      setAuditLog(loadMergeAuditLog());
    };
    load();
    const unsub = subscribeGraphUpdates(async () => {
      const g = await getHydratedConceptGraph();
      if (!active) return;
      setGraph(g);
      setAuditLog(loadMergeAuditLog());
    });
    return () => {
      active = false;
      unsub();
    };
  }, []);

  const parsedTags = useMemo(
    () =>
      tagsRaw
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean),
    [tagsRaw]
  );

  const parsedAliases = useMemo(
    () =>
      aliasesRaw
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean),
    [aliasesRaw]
  );

  const candidates = useMemo<MergeCandidate[]>(() => {
    if (!graph) return [];
    return findMergeCandidates(graph, {
      title,
      category,
      tags: parsedTags,
      aliases: parsedAliases,
    });
  }, [graph, title, category, parsedTags, parsedAliases]);

  const clearForm = () => {
    setTitle("");
    setTagsRaw("");
    setAliasesRaw("");
    setAuthorName("");
    setSourceTitle("");
    setPageRef("");
    setNotesText("");
  };

  const flash = (msg: string) => {
    setFeedback(msg);
    window.setTimeout(() => setFeedback(null), 4000);
  };

  const handleLink = (target: ConceptNode) => {
    if (!title.trim()) return;
    linkCandidateToConcept({
      targetConcept: target,
      incomingTitle: title.trim(),
      sourceId: `${authorName || "autor"}-${sourceTitle || title}`
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .slice(0, 48),
      authorName: authorName.trim() || "Fuente externa",
      sourceTitle: sourceTitle.trim() || title.trim(),
      pageRef: pageRef.trim() || undefined,
      notesText: notesText.trim() || undefined,
    });
    flash(
      `Vinculado «${title.trim()}» a «${target.title}» (isFeatured original intacto + alias actualizado).`
    );
    clearForm();
  };

  const handleCreateNew = () => {
    if (!title.trim()) return;
    const { node } = createNewConceptFromCandidate({
      title: title.trim(),
      description: notesText.trim() || `Concepto musical incorporado: ${title.trim()}`,
      category,
      tags: parsedTags,
      authorName,
      sourceTitle,
      pageRef,
    });
    flash(`Concepto nuevo «${node.title}» creado e incorporado al grafo.`);
    clearForm();
  };

  const handleIgnore = () => {
    if (!title.trim()) return;
    logIgnoredCandidate(title.trim());
    flash(`Candidato «${title.trim()}» registrado como ignorado en el historial.`);
    clearForm();
  };

  if (!graph) {
    return (
      <div className="p-6 text-center text-xs text-muted">
        Cargando motor fuzzy de Merge/Dedup…
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-line pb-4">
        <div>
          <h3 className="font-display text-lg font-semibold text-ink flex items-center gap-2">
            <GitMerge className="w-5 h-5 text-accent" />
            <span>Detección Fuzzy y Merge / Dedup de Conceptos</span>
          </h3>
          <p className="text-xs text-muted mt-0.5">
            Al agregar un ejercicio de un libro, el motor busca coincidencias por: (1) alias exacto normalizado, (2) Levenshtein &gt; 75% y (3) tags + categoría.
          </p>
        </div>
        <span className="px-2.5 py-1 rounded-lg bg-canvas border border-line text-xs font-mono text-muted">
          {graph.nodes.length} conceptos indexados
        </span>
      </div>

      {feedback && (
        <div className="px-3.5 py-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-medium flex items-center gap-2">
          <Check className="w-4 h-4 shrink-0" />
          <span>{feedback}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* LEFT: CANDIDATE FORM */}
        <div className="lg:col-span-5 bg-canvas border border-line rounded-xl p-4 space-y-3">
          <div className="text-xs font-bold uppercase tracking-wider text-muted flex items-center gap-1.5">
            <Search className="w-3.5 h-3.5 text-accent" />
            <span>Nuevo ejercicio o concepto candidato</span>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold text-ink">
              Título del concepto / tema *
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ej: Enclosures cromáticos, Drop 2, Sustitución tritonal…"
              className="w-full px-3 py-2 text-xs bg-surface border border-line rounded-lg text-ink focus:outline-none focus:border-accent"
            />
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div className="space-y-1">
              <label className="text-xs font-semibold text-ink">Categoría</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as ConceptCategoryV2)}
                className="w-full px-2.5 py-2 text-xs bg-surface border border-line rounded-lg text-ink"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {CONCEPT_CATEGORY_V2_META[c].label}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1">
              <label className="text-xs font-semibold text-ink">
                Tags (coma)
              </label>
              <input
                type="text"
                value={tagsRaw}
                onChange={(e) => setTagsRaw(e.target.value)}
                placeholder="bebop, cromatismo"
                className="w-full px-2.5 py-2 text-xs bg-surface border border-line rounded-lg text-ink"
              />
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold text-ink">
              Aliases alternativos (coma)
            </label>
            <input
              type="text"
              value={aliasesRaw}
              onChange={(e) => setAliasesRaw(e.target.value)}
              placeholder="Ej: surround notes, doble aproximación"
              className="w-full px-2.5 py-2 text-xs bg-surface border border-line rounded-lg text-ink"
            />
          </div>

          <div className="grid grid-cols-2 gap-2.5 pt-1 border-t border-line">
            <div className="space-y-1">
              <label className="text-xs font-semibold text-ink">Autor</label>
              <input
                type="text"
                value={authorName}
                onChange={(e) => setAuthorName(e.target.value)}
                placeholder="Ej: Barry Harris"
                className="w-full px-2.5 py-2 text-xs bg-surface border border-line rounded-lg text-ink"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-semibold text-ink">
                Libro / Fuente
              </label>
              <input
                type="text"
                value={sourceTitle}
                onChange={(e) => setSourceTitle(e.target.value)}
                placeholder="Ej: Workshop NYC"
                className="w-full px-2.5 py-2 text-xs bg-surface border border-line rounded-lg text-ink"
              />
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold text-ink">
              Página / Referencia (opcional)
            </label>
            <input
              type="text"
              value={pageRef}
              onChange={(e) => setPageRef(e.target.value)}
              placeholder="Ej: cap. 3, p. 47"
              className="w-full px-2.5 py-2 text-xs bg-surface border border-line rounded-lg text-ink"
            />
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold text-ink">
              Nota pedagógica (opcional)
            </label>
            <textarea
              rows={2}
              value={notesText}
              onChange={(e) => setNotesText(e.target.value)}
              placeholder="Resumen del ejercicio o variación del autor…"
              className="w-full px-2.5 py-2 text-xs bg-surface border border-line rounded-lg text-ink resize-y"
            />
          </div>

          {/* Direct Actions */}
          <div className="flex flex-wrap gap-2 pt-2">
            <button
              type="button"
              disabled={!title.trim()}
              onClick={handleCreateNew}
              className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:opacity-40 text-white text-xs font-semibold cursor-pointer"
            >
              <PlusCircle className="w-3.5 h-3.5" />
              <span>Crear nuevo</span>
            </button>
            <button
              type="button"
              disabled={!title.trim()}
              onClick={handleIgnore}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-line bg-surface disabled:opacity-40 text-xs font-semibold text-muted hover:text-ink cursor-pointer"
            >
              <XCircle className="w-3.5 h-3.5" />
              <span>Ignorar</span>
            </button>
          </div>
        </div>

        {/* RIGHT: TOP 5 FUZZY CANDIDATES */}
        <div className="lg:col-span-7 space-y-3">
          <div className="flex items-center justify-between">
            <h4 className="text-xs font-bold uppercase tracking-wider text-muted flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-accent" />
              <span>Sugerencias Top 5 ({candidates.length})</span>
            </h4>
            <span className="text-[11px] text-muted">
              Al vincular, se agrega como variante (isFeatured=false)
            </span>
          </div>

          {!title.trim() && parsedTags.length === 0 ? (
            <div className="p-8 rounded-xl border border-dashed border-line bg-canvas text-center text-xs text-muted">
              Escribí un título o tags a la izquierda para detectar conceptos duplicados o compartidos en tiempo real.
            </div>
          ) : candidates.length === 0 ? (
            <div className="p-8 rounded-xl border border-line bg-canvas text-center space-y-2">
              <p className="text-xs font-semibold text-ink">
                No se detectaron duplicados con similitud suficiente.
              </p>
              <p className="text-xs text-muted">
                Podés usar «Crear nuevo» para registrar este concepto como nodo independiente.
              </p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {candidates.map((cand) => {
                const pct = Math.round(cand.score * 100);
                return (
                  <div
                    key={cand.concept.id}
                    className="p-4 rounded-xl bg-canvas border border-line space-y-2.5"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-bold text-ink">
                            {cand.concept.title}
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded text-[11px] font-bold tabular-nums ${
                              pct >= 80
                                ? "bg-emerald-100 text-emerald-800"
                                : pct >= 60
                                ? "bg-amber-100 text-amber-800"
                                : "bg-slate-200 text-slate-800"
                            }`}
                          >
                            {pct}% match
                          </span>
                          <span className="px-2 py-0.5 rounded bg-surface border border-line text-[10px] font-medium text-muted">
                            {cand.matchedBy}
                          </span>
                        </div>
                        <p className="text-xs text-muted line-clamp-2">
                          {cand.concept.description}
                        </p>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        {onOpenConcept && (
                          <button
                            type="button"
                            onClick={() => onOpenConcept(cand.concept.id)}
                            className="px-2.5 py-1.5 rounded-lg border border-line bg-surface text-xs font-medium text-ink hover:border-accent cursor-pointer"
                          >
                            Ver
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => handleLink(cand.concept)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-accent hover:bg-accent-hover text-white text-xs font-semibold cursor-pointer"
                        >
                          <Link2 className="w-3.5 h-3.5" />
                          <span>Vincular a «{cand.concept.title.slice(0, 18)}»</span>
                        </button>
                      </div>
                    </div>

                    <ul className="space-y-1 text-[11px] text-muted border-t border-line pt-2">
                      {cand.reasons.map((r, i) => (
                        <li key={i}>• {r}</li>
                      ))}
                      <li>
                        • Actualmente tiene{" "}
                        <strong>{cand.concept.sourceExercises.length}</strong>{" "}
                        fuente(s). Su ejercicio ★ Destacado se conservará intacto.
                      </li>
                    </ul>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* PERSISTENT MERGE AUDIT LOG */}
      <div className="bg-canvas border border-line rounded-xl p-4 space-y-3">
        <div className="flex items-center justify-between">
          <h4 className="text-xs font-bold uppercase tracking-wider text-ink flex items-center gap-1.5">
            <History className="w-4 h-4 text-accent" />
            <span>Historial Persistente de Merge / Dedup ({auditLog.length})</span>
          </h4>
        </div>
        {auditLog.length === 0 ? (
          <p className="text-xs text-muted">
            Todavía no hay decisiones registradas. Cada vinculación, creación o descarte quedará auditado aquí.
          </p>
        ) : (
          <div className="space-y-1.5 max-h-52 overflow-y-auto">
            {auditLog.map((entry) => (
              <div
                key={entry.id}
                className="p-2.5 rounded-lg bg-surface border border-line text-xs flex flex-wrap items-center justify-between gap-2"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                      entry.action === "linked"
                        ? "bg-blue-100 text-blue-800"
                        : entry.action === "created"
                        ? "bg-emerald-100 text-emerald-800"
                        : "bg-slate-200 text-slate-700"
                    }`}
                  >
                    {entry.action}
                  </span>
                  <span className="font-semibold text-ink">
                    «{entry.incomingTitle}»
                  </span>
                  {entry.targetConceptTitle && (
                    <span className="text-muted">
                      → <strong>{entry.targetConceptTitle}</strong>
                    </span>
                  )}
                  {entry.addedAlias && (
                    <span className="text-[11px] text-accent">
                      (+alias: {entry.addedAlias})
                    </span>
                  )}
                </div>
                <span className="text-[11px] font-mono text-muted">
                  {new Date(entry.timestamp).toLocaleString()}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
