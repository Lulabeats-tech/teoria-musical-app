import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowLeftRight,
  ArrowRight,
  BookMarked,
  BookOpen,
  Bookmark,
  Check,
  Compass,
  Lightbulb,
  Link2,
  Music2,
  Play,
  Printer,
  Sliders,
  Sparkles,
  StickyNote,
  X
} from "lucide-react";
import { IdiomaticTranslationModal } from "./IdiomaticTranslationModal";
import {
  ESTILO_LABELS,
  INSTRUMENTO_LABELS,
  NIVEL_LABELS,
  PILAR_LABELS,
  type RutaEstudio
} from "../data/navMap";
import { NOTE_NAMES } from "../lib/audio";
import {
  ALL_SECTIONS,
  GLOSSARY_RICH_MAP,
  SECTION_BY_ID,
  inferPracticePreset,
  inferPracticePresetForBlock,
  type PracticeConfig,
  type RichGlossaryEntry
} from "../lib/data";
import { getSectionSourceMeta } from "../lib/bookCatalog";
import { renderInlineTextWithFullGlossary } from "../lib/glossaryMatcher";
import { triggerPrintStudySheet } from "../lib/printSheet";
import type { CardStudyStatus } from "../lib/storage";
import {
  InstrumentFocusBar,
  getActiveInstrumentLabel,
  useInstrument,
} from "../context/InstrumentContext";
import type { ConnectionsTarget } from "./ConnectionsDrawer";

interface SectionReaderProps {
  sectionId: string;
  contextList: string[];
  activeRoute: RutaEstudio | null;
  completedIds: Set<string>;
  bookmarkedIds: Set<string>;
  masteredKeys: number[];
  cardStatus: CardStudyStatus;
  noteValue: string;
  onChangeNote: (id: string, text: string) => void;
  onToggleKeyMastery: (id: string, pc: number) => void;
  onChangeCardStatus: (id: string, status: CardStudyStatus) => void;
  onBack: () => void;
  onToggleComplete: (id: string) => void;
  onToggleBookmark: (id: string) => void;
  onOpenSection: (id: string, list?: string[], route?: RutaEstudio | null) => void;
  onOpenConcept: (conceptId: string) => void;
  onStartPractice: (config: PracticeConfig) => void;
  onOpenBook?: (bookId: string, secId?: string) => void;
  onOpenAuthor?: (authorIdOrName: string) => void;
  onOpenConnections?: (target: ConnectionsTarget) => void;
}

type LayerCardKind = "idea" | "formula" | "ejemplo" | "consejo";

interface ParsedBlock {
  kind: LayerCardKind;
  heading?: string;
  lines: string[];
}

function extractSubBlockLabel(rawLine: string): string | null {
  const clean = rawLine.replace(/^[-•*]\s+/, "").trim();
  const boldColon = clean.match(/^\*\*([^*]{4,72})\*\*\s*[:—-]/);
  if (boldColon) return boldColon[1].trim();
  const plainColon = clean.match(/^([A-ZÁÉÍÓÚÑ][A-Za-zÁÉÍÓÚÜÑáéíóúüñ0-9\s/+()-]{3,56}):\s+\S/);
  if (plainColon && !/^(nota|ver|nota importante|ejemplo|nota breve)$/i.test(plainColon[1].trim())) {
    return plainColon[1].trim();
  }
  return null;
}

function classifyLine(line: string): LayerCardKind {
  const t = line.trim();
  const low = t.toLowerCase();

  if (
    t.startsWith("✏️") ||
    /^(ejercicio|ejercicios|c[oó]mo practicar|c[oó]mo se usa|mecanizalo|consejo|tip|nota metodol[oó]gica|regla|recomendaci|asignaci|assignment|objetivo pedag)/i.test(
      t
    )
  ) {
    return "consejo";
  }

  if (
    /^(ejemplo|ej\.|aplicaci|tune\s+\d|parte\s+[abc]|track\s+\d|progression\s+\d|progresi[oó]n\s+\d|tema\s+\d|repertorio|melod[ií]a\s+#?\d|por ejemplo|bajo\s+con\s+)/i.test(
      t.replace(/^[-•*]\s+/, "").replace(/\*\*/g, "")
    )
  ) {
    return "ejemplo";
  }

  if (
    /^(f[oó]rmula|notas de|acordes sobre|escala:|estructura:|grilla|grid|intervalos|construcci|tabla de|permutaci|las \d+ combinaciones)/i.test(
      t
    ) ||
    /(→|↦|♭|♯|Δ7|m7♭5|ii[–-]v[–-]i|^[A-G][b#♭♯]?\s*\/\s*[A-G])/i.test(t) ||
    (t.includes("–") && /\b[A-G][b#♭♯]?\b/.test(t) && t.length < 180)
  ) {
    if (low.length < 260) return "formula";
  }

  return "idea";
}

function parseIntoVisualCards(raw: string): ParsedBlock[] {
  if (!raw || !raw.trim()) return [];
  const rawLines = raw.split(/\r?\n/);
  const blocks: ParsedBlock[] = [];

  let currentHeading: string | undefined;
  let currentKind: LayerCardKind | null = null;
  let currentLines: string[] = [];

  const flush = () => {
    if (currentKind && currentLines.length > 0) {
      blocks.push({ kind: currentKind, heading: currentHeading, lines: [...currentLines] });
      currentLines = [];
      currentHeading = undefined;
      currentKind = null;
    }
  };

  for (const l of rawLines) {
    const t = l.trim();
    if (!t || t === "---") continue;

    if (/^#{1,4}\s+/.test(t)) {
      flush();
      currentHeading = t.replace(/^#{1,4}\s+/, "").trim();
      continue;
    }

    const kind = classifyLine(t);
    if (currentKind && currentKind === kind && currentLines.length < 8) {
      currentLines.push(t);
    } else {
      flush();
      currentKind = kind;
      currentLines = [t];
    }
  }
  flush();

  const merged: ParsedBlock[] = [];
  for (const b of blocks) {
    const prev = merged[merged.length - 1];
    if (
      prev &&
      prev.kind === b.kind &&
      !b.heading &&
      prev.lines.length + b.lines.length <= 10
    ) {
      prev.lines.push(...b.lines);
    } else {
      merged.push(b);
    }
  }
  return merged;
}

const CARD_META: Record<
  LayerCardKind,
  { label: string; wrapper: string; header: string; icon: typeof Lightbulb }
> = {
  idea: {
    label: "Idea principal",
    wrapper: "bg-surface border-line",
    header: "text-ink",
    icon: BookOpen
  },
  formula: {
    label: "Fórmulas, escalas e intervalos",
    wrapper: "bg-subtle/70 border-line",
    header: "text-accent",
    icon: Sliders
  },
  ejemplo: {
    label: "Ejemplos aplicados",
    wrapper: "bg-surface border-accent/35",
    header: "text-accent",
    icon: Music2
  },
  consejo: {
    label: "Ejercicio y consejo del autor",
    wrapper: "bg-accent-soft/70 border-accent/25",
    header: "text-accent",
    icon: Lightbulb
  }
};

const STATUS_OPTIONS: Array<{ id: CardStudyStatus; label: string; hint: string }> = [
  { id: "dificil", label: "Difícil", hint: "Prioriza este tema en Hoy / Rutinas" },
  { id: "en_practica", label: "En práctica", hint: "En rotación activa por tonalidades" },
  { id: "dominado", label: "Dominado", hint: "Listo y espaciado en tu archivo" }
];

export function SectionReader({
  sectionId,
  contextList,
  activeRoute,
  completedIds,
  bookmarkedIds,
  masteredKeys,
  cardStatus,
  noteValue,
  onChangeNote,
  onToggleKeyMastery,
  onChangeCardStatus,
  onBack,
  onToggleComplete,
  onToggleBookmark,
  onOpenSection,
  onOpenConcept,
  onStartPractice,
  onOpenBook,
  onOpenAuthor,
  onOpenConnections
}: SectionReaderProps) {
  const sec = SECTION_BY_ID[sectionId];
  const { focus, instrumentProfile, transpositionMeta } = useInstrument();
  const activeInstrumentLabel = getActiveInstrumentLabel(instrumentProfile, transpositionMeta);
  const [popoverConcept, setPopoverConcept] = useState<RichGlossaryEntry | null>(null);
  const [isIdiomModalOpen, setIsIdiomModalOpen] = useState(false);
  const popoverRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setPopoverConcept(null);
  }, [sectionId]);

  useEffect(() => {
    if (!popoverConcept) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setPopoverConcept(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [popoverConcept]);

  const parsedCards = useMemo(() => (sec ? parseIntoVisualCards(sec.content) : []), [sec]);
  const practicePreset = useMemo(() => (sec ? inferPracticePreset(sec) : null), [sec]);
  const sourceMeta = useMemo(() => (sec ? getSectionSourceMeta(sec) : null), [sec]);

  if (!sec || !sourceMeta) return null;

  const isDone = completedIds.has(sec.id);
  const isSaved = bookmarkedIds.has(sec.id);

  const fallbackIds = useMemo(() => ALL_SECTIONS.map((s) => s.id), []);
  const navIds = activeRoute
    ? activeRoute.pasos
    : contextList.length > 0
    ? contextList
    : fallbackIds;
  const idx = navIds.indexOf(sec.id);
  const prevId = idx > 0 ? navIds[idx - 1] : null;
  const nextId = idx >= 0 && idx < navIds.length - 1 ? navIds[idx + 1] : null;
  const prevSec = prevId ? SECTION_BY_ID[prevId] : null;
  const nextSec = nextId ? SECTION_BY_ID[nextId] : null;

  const allConceptIds = Array.from(
    new Set([...sec.tags, ...(sec.citations?.conceptIds ?? [])])
  ).filter((c) => GLOSSARY_RICH_MAP[c]);

  const relatedSections = (sec.relacionados ?? [])
    .map((rid) => SECTION_BY_ID[rid])
    .filter(Boolean);

  const layerCounts = parsedCards.reduce(
    (acc, c) => {
      acc[c.kind] = (acc[c.kind] ?? 0) + 1;
      return acc;
    },
    {} as Record<LayerCardKind, number>
  );

  return (
    <div className="max-w-[1280px] mx-auto px-5 md:px-8 pt-6 pb-24 overflow-x-hidden">
      <div className="screen-only-chrome min-w-0">
      {/* CAPA 1: Barra superior de navegación y cambio rápido a Modo Libro */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-line">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 text-sm font-medium text-muted hover:text-ink cursor-pointer transition-colors whitespace-nowrap shrink-0"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>{activeRoute ? `Volver (${activeRoute.titulo})` : "Volver al listado"}</span>
        </button>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setIsIdiomModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg border border-accent/35 bg-accent-soft text-accent hover:bg-accent hover:text-white transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Adaptar ejercicio a mi instrumento</span>
          </button>

          <button
            type="button"
            onClick={triggerPrintStudySheet}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg border border-line bg-surface text-ink hover:border-ink/30 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Printer className="w-3.5 h-3.5 text-accent" aria-hidden="true" />
            <span>Imprimir / Guardar PDF de estudio</span>
          </button>

          {sourceMeta.primaryBookId && onOpenBook && (
            <button
              type="button"
              onClick={() => onOpenBook(sourceMeta.primaryBookId!, sec.id)}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg border border-accent/35 bg-accent-soft text-accent hover:bg-accent hover:text-white transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <BookMarked className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Abrir Modo Libro</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => onToggleBookmark(sec.id)}
            className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              isSaved
                ? "bg-accent-soft border-accent/25 text-accent"
                : "bg-surface border-line text-ink hover:border-ink/30"
            }`}
          >
            <Bookmark className="w-3.5 h-3.5" fill={isSaved ? "currentColor" : "none"} />
            <span>{isSaved ? "Guardada" : "Guardar"}</span>
          </button>

          <button
            type="button"
            onClick={() => onToggleComplete(sec.id)}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              isDone
                ? "bg-emerald-50 text-emerald-800 border border-emerald-200"
                : "bg-accent text-white hover:bg-accent-hover"
            }`}
          >
            <Check className="w-3.5 h-3.5" />
            <span>{isDone ? "Dominado" : "Marcar como dominado"}</span>
          </button>

          {nextSec && (
            <button
              type="button"
              onClick={() => onOpenSection(nextSec.id, contextList, activeRoute)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-accent bg-accent-soft hover:bg-accent hover:text-white rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <span>Siguiente paso</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      {/* Main 3-layer reading layout */}
      <div className="pt-7 grid grid-cols-1 lg:grid-cols-12 gap-6 xl:gap-8 items-start min-w-0">
        <article className="lg:col-span-8 min-w-0 space-y-7">
          {/* CAPA 1: Contexto + Metadatos exactos */}
          <header className="bg-surface border border-line rounded-xl p-6 md:p-8">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-medium text-accent">
                <span className="font-mono">Vista por tarjetas</span>
                {activeRoute && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="inline-flex items-center gap-1">
                      <Compass className="w-3 h-3" aria-hidden="true" />
                      {activeRoute.titulo} (Paso {idx + 1}/{activeRoute.pasos.length})
                    </span>
                  </>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {onOpenConnections && (
                  <>
                    <button
                      type="button"
                      onClick={() =>
                        onOpenConnections({
                          type: "section",
                          id: sec.id,
                          title: sec.titulo,
                          subtitle: sec.autor,
                          openCrossInstrument: true
                        })
                      }
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium text-ink bg-subtle hover:bg-line rounded-md cursor-pointer transition-colors whitespace-nowrap shrink-0"
                    >
                      <ArrowLeftRight className="w-3.5 h-3.5 text-accent" aria-hidden="true" />
                      <span>Otros instrumentos</span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onOpenConnections({
                          type: "section",
                          id: sec.id,
                          title: sec.titulo,
                          subtitle: sec.autor
                        })
                      }
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium text-accent bg-accent-soft hover:bg-accent hover:text-white rounded-md cursor-pointer transition-colors whitespace-nowrap shrink-0"
                    >
                      <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Ver conexiones y libros</span>
                    </button>
                  </>
                )}
                <span className="font-mono text-[11px] text-muted">{sec.id}</span>
              </div>
            </div>

            <h1 className="font-display text-2xl md:text-[2.15rem] font-semibold leading-[1.15] tracking-tight text-ink text-balance">
              {sec.titulo}
            </h1>

            <p className="mt-3 text-[15px] md:text-base leading-relaxed text-muted">
              {sec.resumen}
            </p>

            {/* Exact visible metadata: Concepto base · Capítulo · Página PDF · Autor */}
            <div className="mt-4 pt-3.5 border-t border-line flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs text-muted tabular-nums">
              <span>
                Concepto base:{" "}
                <strong className="font-semibold text-ink">{sourceMeta.baseConceptLabel}</strong>
              </span>
              <span aria-hidden="true">·</span>
              <span>
                Capítulo: <strong className="font-semibold text-ink">{sourceMeta.exactChapter}</strong>
              </span>
              <span aria-hidden="true">·</span>
              <span>
                PDF: <strong className="font-semibold text-accent">{sourceMeta.exactPdfPage}</strong>
              </span>
            </div>

            <dl className="mt-4 pt-4 border-t border-line grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
              <div>
                <dt className="text-muted">Autor / Fuente</dt>
                <dd className="mt-0.5 font-semibold text-ink">
                  {onOpenAuthor ? (
                    <button
                      type="button"
                      onClick={() => onOpenAuthor(sec.autor)}
                      className="text-accent hover:underline cursor-pointer text-left"
                    >
                      {sec.autor}
                    </button>
                  ) : (
                    sec.autor
                  )}
                </dd>
              </div>
              <div>
                <dt className="text-muted">Instrumento</dt>
                <dd className="mt-0.5 font-semibold text-ink">
                  {sec.instrumento.map((i) => INSTRUMENTO_LABELS[i]).join(", ")}
                </dd>
              </div>
              <div>
                <dt className="text-muted">Nivel</dt>
                <dd className="mt-0.5 font-semibold text-ink">
                  Nivel {sec.nivel} · {NIVEL_LABELS[sec.nivel]}
                </dd>
              </div>
              <div>
                <dt className="text-muted">Pilar</dt>
                <dd className="mt-0.5 font-semibold text-ink">
                  {PILAR_LABELS[sec.pilar].label.split(" ")[0]}
                </dd>
              </div>
            </dl>
          </header>

          {/* Instrument focus synchronization bar so sub-block practice hits the exact active instrument */}
          <InstrumentFocusBar compact />

          {/* Tracker de 12 tonalidades, estado de dominio y "Aplicar en repertorio" */}
          <section
            aria-label="Seguimiento por tonalidades, dominio y repertorio"
            className="bg-surface border border-line rounded-xl p-5 md:p-6 space-y-5"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-sm font-semibold text-ink">
                  Control de práctica en 12 tonalidades y prioridad de repaso
                </h2>
                <p className="text-xs text-muted mt-0.5 tabular-nums">
                  {masteredKeys.length}/12 tonalidades dominadas · Los temas marcados como Difícil suben al frente en Hoy / Rutinas.
                </p>
              </div>

              {/* Estado: Difícil / En práctica / Dominado */}
              <div
                className="flex items-center gap-1 p-1 bg-subtle rounded-lg self-start"
                role="group"
                aria-label="Estado de dominio"
              >
                {STATUS_OPTIONS.map((opt) => {
                  const active = cardStatus === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      title={opt.hint}
                      onClick={() => onChangeCardStatus(sec.id, opt.id)}
                      className={`px-2.5 py-1 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                        active
                          ? opt.id === "dificil"
                            ? "bg-amber-600 text-white"
                            : opt.id === "dominado"
                            ? "bg-emerald-700 text-white"
                            : "bg-surface text-accent shadow-xs"
                          : "text-muted hover:text-ink"
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Interactive 12-key row */}
            <div className="grid grid-cols-6 sm:grid-cols-12 gap-1.5" role="group" aria-label="12 tonalidades">
              {NOTE_NAMES.map((name, pc) => {
                const mastered = masteredKeys.includes(pc);
                return (
                  <button
                    key={name}
                    type="button"
                    aria-pressed={mastered}
                    onClick={() => onToggleKeyMastery(sec.id, pc)}
                    className={`py-2 px-1 rounded-lg border text-xs font-semibold tabular-nums transition-colors cursor-pointer ${
                      mastered
                        ? "bg-accent text-white border-accent"
                        : "bg-canvas text-ink border-line hover:border-accent/50"
                    }`}
                  >
                    {name}
                  </button>
                );
              })}
            </div>

            {/* Aplicar en repertorio (2-3 jazz standards / progressions) */}
            <div className="pt-4 border-t border-line space-y-2.5">
              <p className="text-xs font-semibold text-ink">Aplicar en repertorio</p>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {sourceMeta.standards.map((st, sIdx) => (
                  <div
                    key={sIdx}
                    className="p-3 rounded-lg bg-canvas border border-line flex flex-col justify-between gap-2"
                  >
                    <div>
                      <p className="text-xs font-semibold text-ink">{st.title}</p>
                      <p className="text-[11px] text-muted mt-0.5 leading-snug">
                        {st.progressionHint}
                      </p>
                    </div>
                    {st.progressionId && (
                      <button
                        type="button"
                        onClick={() =>
                          onStartPractice({
                            tab: "progresiones",
                            improTool: "progresiones",
                            progressionId: st.progressionId,
                            focusInstrument: focus,
                            preserveInstrument: true,
                            rootPc: 0,
                            sourceSectionId: sec.id,
                            sourceTitle: `${sec.titulo} en ${st.title}`,
                            practiceGuide: `Aplicá "${sec.titulo}" sobre ${st.title} (${st.progressionHint}).`
                          })
                        }
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-accent hover:underline cursor-pointer self-start"
                      >
                        <Play className="w-3 h-3" aria-hidden="true" />
                        <span>Probar en Cabina</span>
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* CAPA 2: Teoría Visual en tarjetas escaneables con botón por tarjeta y sub-bloque */}
          <section aria-label="Teoría visual" className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 px-1">
              <p className="font-mono text-xs font-medium text-accent">
                CAPA 2 · TARJETAS Y SUB-BLOQUES
              </p>
              <p className="text-xs text-muted">
                Tocá los términos <span className="underline decoration-dotted decoration-accent/70 underline-offset-4">subrayados</span> para ver su definición · Cada tarjeta abre directo en{" "}
                <strong className="text-ink">{activeInstrumentLabel}</strong>
              </p>
            </div>

            {parsedCards.length > 0 && (
              <div className="flex flex-wrap gap-2 text-[11px] text-muted px-1">
                {layerCounts.idea ? <span>Idea principal ({layerCounts.idea})</span> : null}
                {layerCounts.formula ? <span>· Fórmulas/Intervalos ({layerCounts.formula})</span> : null}
                {layerCounts.ejemplo ? <span>· Ejemplos ({layerCounts.ejemplo})</span> : null}
                {layerCounts.consejo ? <span>· Ejercicios/Consejos ({layerCounts.consejo})</span> : null}
              </div>
            )}

            {parsedCards.length === 0 ? (
              <div className="bg-surface border border-line rounded-xl p-6 space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-line pb-3">
                  <div className="space-y-1 min-w-0">
                    <span className="inline-block px-2 py-0.5 rounded-md font-mono text-[10px] font-semibold bg-accent-soft text-accent">
                      Ficha bibliográfica · Módulo de referencia
                    </span>
                    <h3 className="font-display text-xl font-semibold text-ink leading-snug">
                      {sec.titulo}
                    </h3>
                    <p className="text-sm text-muted">
                      {sec.autor}
                      {sourceMeta.primaryBookTitle ? ` · ${sourceMeta.primaryBookTitle}` : ""}
                      {sourceMeta.exactPdfPage ? ` · ${sourceMeta.exactPdfPage}` : ""}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-1.5 text-[11px] font-mono text-muted">
                    <span className="px-2 py-0.5 rounded-md bg-subtle border border-line">
                      {PILAR_LABELS[sec.pilar]?.label ?? sec.pilar}
                    </span>
                    <span className="px-2 py-0.5 rounded-md bg-subtle border border-line">
                      {NIVEL_LABELS[sec.nivel] ?? sec.nivel}
                    </span>
                  </div>
                </div>

                {sec.resumen && (
                  <p className="text-sm text-ink/90 leading-relaxed">{sec.resumen}</p>
                )}

                {!sec.resumen && (
                  <p className="text-sm text-muted leading-relaxed">
                    Esta entrada cataloga la obra/referencia en tu biblioteca personal y no incluye texto plano embebido. Usá la acción inferior para practicar sus conceptos directamente en la Cabina.
                  </p>
                )}

                {allConceptIds.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {allConceptIds.slice(0, 10).map((cid) => (
                      <button
                        key={cid}
                        type="button"
                        onClick={() => onOpenConcept(cid)}
                        className="px-2.5 py-1 rounded-full bg-subtle border border-line text-[11px] text-ink hover:border-accent/50 hover:text-accent cursor-pointer transition-colors"
                      >
                        #{GLOSSARY_RICH_MAP[cid]?.label ?? cid}
                      </button>
                    ))}
                  </div>
                )}

                <div className="pt-3 border-t border-line flex flex-wrap items-center gap-2.5">
                  {practicePreset && (
                    <button
                      type="button"
                      onClick={() => onStartPractice(practicePreset)}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-accent hover:bg-accent-hover text-white text-xs font-semibold cursor-pointer transition-colors"
                    >
                      <Play className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Practicar en {activeInstrumentLabel} →</span>
                    </button>
                  )}
                  {onOpenBook && sourceMeta.primaryBookId && (
                    <button
                      type="button"
                      onClick={() => onOpenBook(sourceMeta.primaryBookId!, sec.id)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-line bg-canvas text-xs font-semibold text-ink hover:border-accent/50 cursor-pointer transition-colors"
                    >
                      <BookOpen className="w-3.5 h-3.5 text-accent" aria-hidden="true" />
                      <span>Ver ficha del libro</span>
                    </button>
                  )}
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                {parsedCards.map((card, cIdx) => {
                  const cardMeta = CARD_META[card.kind];
                  const Icon = cardMeta.icon;
                  const cardPracticeCfg = inferPracticePresetForBlock(
                    sec,
                    card.heading ?? cardMeta.label,
                    card.lines,
                    focus
                  );

                  return (
                    <div
                      key={cIdx}
                      className={`border rounded-xl p-5 md:p-6 space-y-3 min-w-0 overflow-hidden ${cardMeta.wrapper}`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className={`flex items-center gap-2 text-xs font-semibold min-w-0 ${cardMeta.header}`}>
                          <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                          <span>{cardMeta.label}</span>
                          {card.heading && (
                            <>
                              <span className="text-muted font-normal" aria-hidden="true">·</span>
                              <span className="text-ink font-medium break-words">{card.heading}</span>
                            </>
                          )}
                        </div>

                        <button
                          type="button"
                          onClick={() => onStartPractice(cardPracticeCfg)}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-semibold text-accent bg-accent-soft hover:bg-accent hover:text-white rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0"
                        >
                          <Play className="w-3 h-3" aria-hidden="true" />
                          <span>Practicar en {activeInstrumentLabel}</span>
                        </button>
                      </div>

                      {card.heading && (
                        <h3 className="font-display text-lg md:text-xl font-semibold text-ink leading-snug break-words">
                          {card.heading}
                        </h3>
                      )}

                      <div className="space-y-2.5 min-w-0">
                        {card.lines.map((line, lIdx) => {
                          const isBullet = /^[-•*]\s+/.test(line);
                          const clean = isBullet ? line.replace(/^[-•*]\s+/, "") : line;
                          const subBlockLabel = extractSubBlockLabel(line);

                          const rowBody = isBullet ? (
                            <div className="flex items-start gap-2.5 text-[15px] leading-relaxed text-ink/90 min-w-0 flex-1">
                              <span
                                className="mt-2.5 w-1.5 h-1.5 rounded-full bg-accent/60 shrink-0"
                                aria-hidden="true"
                              />
                              <p className="min-w-0 flex-1 break-words">
                                {renderInlineTextWithFullGlossary(clean, setPopoverConcept)}
                              </p>
                            </div>
                          ) : (
                            <p
                              className={`text-[15px] leading-[1.68] min-w-0 flex-1 break-words ${
                                card.kind === "formula"
                                  ? "font-mono text-[13.5px] text-ink bg-surface/80 px-3 py-2 rounded-lg border border-line/80"
                                  : "text-ink/90"
                              }`}
                            >
                              {renderInlineTextWithFullGlossary(clean, setPopoverConcept)}
                            </p>
                          );

                          if (subBlockLabel) {
                            return (
                              <div
                                key={lIdx}
                                className="pt-2 border-t border-line/60 first:pt-0 first:border-t-0 flex flex-col sm:flex-row sm:items-start justify-between gap-2 min-w-0"
                              >
                                {rowBody}
                                <button
                                  type="button"
                                  onClick={() =>
                                    onStartPractice(
                                      inferPracticePresetForBlock(sec, subBlockLabel, [clean], focus)
                                    )
                                  }
                                  title={`Llevar "${subBlockLabel}" directo a ${activeInstrumentLabel} en Cabina`}
                                  className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-semibold text-ink bg-canvas border border-line hover:border-accent hover:text-accent rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 self-start"
                                >
                                  <Play className="w-2.5 h-2.5 text-accent" aria-hidden="true" />
                                  <span>Practicar en {activeInstrumentLabel}</span>
                                </button>
                              </div>
                            );
                          }

                          return <div key={lIdx}>{rowBody}</div>;
                        })}
                      </div>

                      {/* Exact source footing inside card */}
                      <div className="pt-2.5 border-t border-line/70 flex flex-wrap items-center justify-between gap-2 text-[11px] text-muted tabular-nums">
                        <span>
                          {sourceMeta.baseConceptLabel} · {sourceMeta.exactChapter} · {sourceMeta.exactPdfPage}
                        </span>
                        {onOpenAuthor ? (
                          <button
                            type="button"
                            onClick={() => onOpenAuthor(sec.autor)}
                            className="font-mono text-accent hover:underline cursor-pointer"
                          >
                            {sec.autor}
                          </button>
                        ) : (
                          <span className="font-mono">{sec.autor}</span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* CAPA 3: Práctica Directa */}
          {practicePreset && (
            <section
              aria-label="Práctica directa"
              className="bg-ink text-white rounded-xl p-6 md:p-7 flex flex-col sm:flex-row sm:items-center justify-between gap-5"
            >
              <div className="min-w-0">
                <p className="font-mono text-[11px] tracking-wide text-white/65">
                  CAPA 3 · PRÁCTICA DIRECTA
                </p>
                <h2 className="mt-1 font-display text-xl md:text-2xl font-semibold text-white">
                  Llevalo al instrumento ahora
                </h2>
                <p className="mt-1.5 text-sm text-white/75 leading-relaxed">
                  Abrí el Estudio de Práctica ya configurado para{" "}
                  <span className="text-white font-medium">{practicePreset.label}</span> (audio Web Audio API, metrónomo, bordón y 12 tonalidades).
                </p>
              </div>
              <button
                type="button"
                onClick={() => onStartPractice(practicePreset)}
                className="inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold text-ink bg-white hover:bg-accent-soft rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Play className="w-4 h-4 text-accent" aria-hidden="true" />
                <span>Practicar en {activeInstrumentLabel}</span>
              </button>
            </section>
          )}

          {/* Prev / Next Navigation */}
          <nav
            aria-label="Navegación entre secciones"
            className="pt-4 border-t border-line grid grid-cols-1 sm:grid-cols-2 gap-4"
          >
            {prevSec ? (
              <button
                type="button"
                onClick={() => onOpenSection(prevSec.id, contextList, activeRoute)}
                className="p-4 text-left bg-surface border border-line rounded-xl hover:border-ink/30 transition-colors cursor-pointer group"
              >
                <span className="inline-flex items-center gap-1.5 text-xs text-muted">
                  <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                  Anterior
                </span>
                <p className="mt-1 text-sm font-semibold text-ink group-hover:text-accent transition-colors truncate">
                  {prevSec.titulo}
                </p>
              </button>
            ) : (
              <div />
            )}

            {nextSec ? (
              <button
                type="button"
                onClick={() => onOpenSection(nextSec.id, contextList, activeRoute)}
                className="p-4 text-left sm:text-right bg-surface border border-line rounded-xl hover:border-ink/30 transition-colors cursor-pointer group"
              >
                <span className="inline-flex items-center gap-1.5 text-xs text-muted">
                  Siguiente paso de la ruta
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </span>
                <p className="mt-1 text-sm font-semibold text-ink group-hover:text-accent transition-colors truncate">
                  {nextSec.titulo}
                </p>
              </button>
            ) : (
              <div />
            )}
          </nav>
        </article>

        {/* Quiet sidebar metadata, Bergonzi links & glossary concepts */}
        <aside className="lg:col-span-4 min-w-0 w-full space-y-6 lg:sticky lg:top-20">
          {practicePreset && (
            <button
              type="button"
              onClick={() => onStartPractice(practicePreset)}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 text-sm font-semibold text-white bg-accent hover:bg-accent-hover rounded-xl transition-colors cursor-pointer"
            >
              <Play className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span className="truncate">Practicar en {activeInstrumentLabel}</span>
            </button>
          )}

          {/* Mis apuntes (autosaved in localStorage) */}
          <div className="bg-surface border border-line rounded-xl p-5 min-w-0 overflow-hidden">
            <div className="flex items-center justify-between gap-2 mb-2.5">
              <label
                htmlFor={`note-${sec.id}`}
                className="text-xs font-semibold text-ink tracking-wide inline-flex items-center gap-1.5"
              >
                <StickyNote className="w-3.5 h-3.5 text-amber-600 shrink-0" aria-hidden="true" />
                <span>Mis apuntes</span>
              </label>
              <span className="text-[11px] text-muted shrink-0">
                {noteValue.trim().length > 0 ? "Guardado localmente" : "Autoguardado"}
              </span>
            </div>
            <textarea
              id={`note-${sec.id}`}
              value={noteValue}
              onChange={(e) => onChangeNote(sec.id, e.target.value)}
              rows={4}
              placeholder="Anotá digitaciones, tonalidades pendientes, dudas o ideas para aplicar en tu instrumento..."
              className="w-full px-3 py-2 text-xs leading-relaxed text-ink bg-canvas border border-line rounded-lg placeholder:text-muted focus:outline-none focus:ring-2 focus:ring-accent/25 focus:border-accent resize-y"
            />
          </div>

          {/* Ficha bibliográfica exacta */}
          <div className="bg-surface border border-line rounded-xl p-5 space-y-3 min-w-0 overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-xs font-semibold text-ink tracking-wide">Ficha bibliográfica</h2>
              {sourceMeta.primaryBookId && onOpenBook && (
                <button
                  type="button"
                  onClick={() => onOpenBook(sourceMeta.primaryBookId!, sec.id)}
                  className="text-[11px] font-semibold text-accent hover:underline cursor-pointer whitespace-nowrap"
                >
                  Leer libro entero →
                </button>
              )}
            </div>
            <dl className="space-y-2.5 text-xs divide-y divide-line">
              <div className="pt-2 first:pt-0 flex items-start justify-between gap-3 min-w-0">
                <dt className="text-muted shrink-0">Concepto base</dt>
                <dd className="text-ink text-right font-semibold min-w-0 break-words">{sourceMeta.baseConceptLabel}</dd>
              </div>
              <div className="pt-2.5 flex items-start justify-between gap-3 min-w-0">
                <dt className="text-muted shrink-0">Capítulo</dt>
                <dd className="text-ink text-right font-medium min-w-0 break-words">{sourceMeta.exactChapter}</dd>
              </div>
              <div className="pt-2.5 flex items-start justify-between gap-3 min-w-0">
                <dt className="text-muted shrink-0">Página PDF</dt>
                <dd className="text-accent text-right font-semibold tabular-nums min-w-0 break-words">{sourceMeta.exactPdfPage}</dd>
              </div>
              <div className="pt-2.5 flex items-start justify-between gap-3 min-w-0">
                <dt className="text-muted shrink-0">Estilo</dt>
                <dd className="text-ink text-right font-medium min-w-0 break-words">
                  {sec.estilo.map((e) => ESTILO_LABELS[e]).join(", ")}
                </dd>
              </div>
              <div className="pt-2.5 flex items-start justify-between gap-3 min-w-0">
                <dt className="text-muted shrink-0">Categoría</dt>
                <dd className="text-ink text-right min-w-0 break-words">{sec.categoriaOriginal}</dd>
              </div>
              <div className="pt-2.5 flex items-start justify-between gap-3 min-w-0">
                <dt className="text-muted shrink-0">Modo</dt>
                <dd className="text-ink text-right min-w-0 break-words">
                  {sec.modo === "practica" ? "Práctica" : "Lectura"}
                </dd>
              </div>
            </dl>

            {sec.citations && sec.citations.books.length > 0 && (
              <div className="pt-3 border-t border-line min-w-0">
                <p className="text-[11px] font-semibold text-muted mb-1.5">Fuentes citadas</p>
                <ul className="space-y-1.5 text-xs text-ink/85 leading-relaxed break-words">
                  {sec.citations.books.map((book, bIdx) => (
                    <li key={bIdx} className="break-words">{book}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          {/* Related sections */}
          {relatedSections.length > 0 && (
            <div className="bg-surface border border-line rounded-xl p-5 min-w-0 overflow-hidden">
              <h2 className="text-xs font-semibold text-ink tracking-wide mb-3 inline-flex items-center gap-1.5">
                <Link2 className="w-3.5 h-3.5 text-accent shrink-0" aria-hidden="true" />
                <span>Capítulos y secciones relacionadas ({relatedSections.length})</span>
              </h2>
              <ul className="divide-y divide-line max-h-[280px] overflow-y-auto pr-1">
                {relatedSections.map((rel) => (
                  <li key={rel.id} className="py-2 first:pt-0 last:pb-0 min-w-0">
                    <button
                      type="button"
                      onClick={() =>
                        onOpenSection(
                          rel.id,
                          relatedSections.map((r) => r.id),
                          null
                        )
                      }
                      className="text-left w-full group cursor-pointer min-w-0"
                    >
                      <p className="text-xs font-semibold text-ink group-hover:text-accent leading-snug break-words">
                        {rel.titulo}
                      </p>
                      <p className="text-[11px] text-muted mt-0.5 break-words">
                        Nivel {rel.nivel} · {rel.autor}
                      </p>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Conceptos vinculados */}
          {allConceptIds.length > 0 && (
            <div className="bg-surface border border-line rounded-xl p-5 min-w-0 overflow-hidden">
              <h2 className="text-xs font-semibold text-ink tracking-wide mb-3">
                Glosario de esta sección ({allConceptIds.length})
              </h2>
              <ul className="divide-y divide-line">
                {allConceptIds.map((cid) => {
                  const entry = GLOSSARY_RICH_MAP[cid];
                  if (!entry) return null;
                  return (
                    <li key={cid} className="py-2.5 first:pt-0 last:pb-0 min-w-0">
                      <button
                        type="button"
                        onClick={() => setPopoverConcept(entry)}
                        className="text-left w-full group cursor-pointer min-w-0"
                      >
                        <p className="text-sm font-semibold text-accent group-hover:underline break-words">
                          {entry.label}
                        </p>
                        <p className="text-xs text-muted mt-0.5 leading-relaxed line-clamp-2 break-words">
                          {entry.def}
                        </p>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}
        </aside>
      </div>

      {/* Floating Glossary Quick Card / Popover */}
      {popoverConcept && (
        <div
          ref={popoverRef}
          role="dialog"
          aria-label={`Definición de ${popoverConcept.label}`}
          className="fixed bottom-5 right-5 z-50 w-[min(92vw,390px)] bg-surface border border-accent/30 rounded-xl shadow-2xl p-5"
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="font-mono text-[10px] uppercase tracking-wide text-accent">
                {popoverConcept.category} · {popoverConcept.id}
              </p>
              <h3 className="font-display text-lg font-semibold text-ink mt-0.5">
                {popoverConcept.label}
              </h3>
            </div>
            <button
              type="button"
              onClick={() => setPopoverConcept(null)}
              aria-label="Cerrar definición"
              className="p-1 rounded-md text-muted hover:text-ink hover:bg-subtle cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <p className="mt-2.5 text-sm text-ink/90 leading-relaxed">
            {popoverConcept.def}
          </p>
          <p className="mt-3 text-xs text-muted bg-subtle/80 rounded-lg p-2.5 leading-relaxed">
            <strong className="text-ink font-medium">Ejemplo: </strong>
            {popoverConcept.example}
          </p>
          <div className="mt-4 flex items-center justify-between gap-2">
            <span className="text-xs text-muted tabular-nums">
              {popoverConcept.sectionIds.length}{" "}
              {popoverConcept.sectionIds.length === 1 ? "sección" : "secciones"}
            </span>
            <button
              type="button"
              onClick={() => {
                const cid = popoverConcept.id;
                setPopoverConcept(null);
                onOpenConcept(cid);
              }}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-accent hover:underline cursor-pointer"
            >
              <span>Ver todas las aplicaciones</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}
      </div>

      {/* Hoja de estudio imprimible limpia para el atril */}
      <section className="hidden print-study-only text-slate-900 space-y-5">
        <header className="border-b-2 border-slate-900 pb-3 space-y-1">
          <p className="font-mono text-[11px] uppercase tracking-wider text-slate-600">
            Hoja de Estudio · {sec.autor} · Nivel {sec.nivel} ({NIVEL_LABELS[sec.nivel]})
          </p>
          <h1 className="font-display text-2xl font-bold text-slate-950">{sec.titulo}</h1>
          <p className="text-xs text-slate-700 tabular-nums">
            Concepto base: {sourceMeta.baseConceptLabel} · {sourceMeta.exactChapter} · {sourceMeta.exactPdfPage}
          </p>
        </header>

        <p className="text-sm font-medium text-slate-800 leading-relaxed">{sec.resumen}</p>

        <div className="border border-slate-300 rounded-lg p-3 bg-slate-50 text-xs space-y-1.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <strong>Tonalidades dominadas ({masteredKeys.length}/12)</strong>
            <span>
              Estado:{" "}
              {cardStatus === "dificil"
                ? "Difícil"
                : cardStatus === "dominado"
                ? "Dominado"
                : "En práctica"}
            </span>
          </div>
          <p className="font-mono text-[11px] tracking-wide">
            {NOTE_NAMES.map((name, pc) =>
              masteredKeys.includes(pc) ? `[✓ ${name}]` : `[  ${name} ]`
            ).join("  ")}
          </p>
        </div>

        <div className="space-y-4">
          {parsedCards.map((card, cIdx) => {
            const cardLabel = CARD_META[card.kind].label;
            return (
              <div key={cIdx} className="border border-slate-300 rounded-lg p-3.5 space-y-1.5 break-inside-avoid">
                <p className="font-mono text-[10px] uppercase tracking-wider text-slate-600">
                  {cardLabel}
                  {card.heading ? ` · ${card.heading}` : ""}
                </p>
                {card.lines.map((line, lIdx) => {
                  const clean = line.replace(/^[-•*]\s+/, "").replace(/\*\*/g, "");
                  return (
                    <p
                      key={lIdx}
                      className={`text-[13px] leading-relaxed ${
                        card.kind === "formula" ? "font-mono text-[12px]" : ""
                      }`}
                    >
                      {/^[-•*]\s+/.test(line) ? `• ${clean}` : clean}
                    </p>
                  );
                })}
              </div>
            );
          })}
        </div>

        {sourceMeta.standards.length > 0 && (
          <div className="border-t border-slate-300 pt-3 space-y-1">
            <h2 className="text-xs font-bold uppercase tracking-wide text-slate-800">
              Aplicar en repertorio
            </h2>
            <ul className="text-xs text-slate-800 space-y-1">
              {sourceMeta.standards.map((st, idx) => (
                <li key={idx}>
                  <strong>{st.title}:</strong> {st.progressionHint}
                </li>
              ))}
            </ul>
          </div>
        )}

        <div className="border-t border-slate-400 pt-3 space-y-1.5">
          <h2 className="text-xs font-bold uppercase tracking-wide text-slate-800">
            Apuntes personales para el atril
          </h2>
          {noteValue.trim().length > 0 ? (
            <p className="text-xs leading-relaxed whitespace-pre-wrap text-slate-900">
              {noteValue}
            </p>
          ) : (
            <div className="space-y-4 pt-2">
              <div className="border-b border-dashed border-slate-400 h-4" />
              <div className="border-b border-dashed border-slate-400 h-4" />
              <div className="border-b border-dashed border-slate-400 h-4" />
            </div>
          )}
        </div>
      </section>

      <IdiomaticTranslationModal
        isOpen={isIdiomModalOpen}
        onClose={() => setIsIdiomModalOpen(false)}
        exerciseTitle={sec.titulo}
        conceptName={sec.autor}
        onSendToCabina={(inst) => {
          if (practicePreset) {
            onStartPractice({
              ...practicePreset,
              focusInstrument: inst.includes("guitar") ? "guitar" : inst.includes("bass") ? "bass" : "piano",
              fretInstrument: inst as any
            });
          }
        }}
      />
    </div>
  );
}
