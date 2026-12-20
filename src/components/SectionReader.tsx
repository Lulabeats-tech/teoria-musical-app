import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Bookmark,
  Check,
  Compass,
  Lightbulb,
  Link2,
  Music2,
  Play,
  Sliders,
  StickyNote,
  X
} from "lucide-react";
import {
  ESTILO_LABELS,
  INSTRUMENTO_LABELS,
  NIVEL_LABELS,
  PILAR_LABELS,
  type RutaEstudio
} from "../data/navMap";
import {
  GLOSSARY_RICH_MAP,
  SECTION_BY_ID,
  inferPracticePreset,
  type PracticeConfig,
  type RichGlossaryEntry
} from "../lib/data";

interface SectionReaderProps {
  sectionId: string;
  contextList: string[];
  activeRoute: RutaEstudio | null;
  completedIds: Set<string>;
  bookmarkedIds: Set<string>;
  noteValue: string;
  onChangeNote: (id: string, text: string) => void;
  onBack: () => void;
  onToggleComplete: (id: string) => void;
  onToggleBookmark: (id: string) => void;
  onOpenSection: (id: string, list?: string[], route?: RutaEstudio | null) => void;
  onOpenConcept: (conceptId: string) => void;
  onStartPractice: (config: PracticeConfig) => void;
}

type LayerCardKind = "idea" | "formula" | "ejemplo" | "consejo";

interface ParsedBlock {
  kind: LayerCardKind;
  heading?: string;
  lines: string[];
}

// Curated phrase-to-glossary-id matcher so natural Spanish terms inside the text get subtle interactive popovers
const INLINE_TERM_ENTRIES: Array<{ term: string; conceptId: string }> = [
  { term: "estructuras superiores", conceptId: "estructurasuperior" },
  { term: "estructura superior", conceptId: "estructurasuperior" },
  { term: "pares de tríadas", conceptId: "pardostriadas" },
  { term: "análisis funcional", conceptId: "analisisfuncional" },
  { term: "dominantes secundarios", conceptId: "domsecundario" },
  { term: "dominante secundario", conceptId: "domsecundario" },
  { term: "acercamiento cromático", conceptId: "aproximaciones" },
  { term: "aproximaciones", conceptId: "aproximaciones" },
  { term: "aproximación", conceptId: "aproximaciones" },
  { term: "notas evitadas", conceptId: "notaevitada" },
  { term: "nota evitada", conceptId: "notaevitada" },
  { term: "nota pivote", conceptId: "acordepivote" },
  { term: "acorde pivote", conceptId: "acordepivote" },
  { term: "notas meta", conceptId: "notameta" },
  { term: "nota meta", conceptId: "notameta" },
  { term: "target notes", conceptId: "notameta" },
  { term: "target note", conceptId: "notameta" },
  { term: "notas guía", conceptId: "guidetone" },
  { term: "guide-tone", conceptId: "guidetone" },
  { term: "barry harris", conceptId: "barryharris" },
  { term: "block chords", conceptId: "blockchord" },
  { term: "block chord", conceptId: "blockchord" },
  { term: "chord melody", conceptId: "chordmelody" },
  { term: "hexatónicas", conceptId: "hexatonica" },
  { term: "hexatónica", conceptId: "hexatonica" },
  { term: "pentatónicas", conceptId: "pentatonica" },
  { term: "pentatónica", conceptId: "pentatonica" },
  { term: "tetracordios", conceptId: "tetracordios" },
  { term: "tetracordio", conceptId: "tetracordios" },
  { term: "sustitución", conceptId: "sustitucion" },
  { term: "drop 2", conceptId: "drop2" },
  { term: "comping", conceptId: "comping" },
  { term: "voicings", conceptId: "menuvoicings" },
  { term: "voicing", conceptId: "menuvoicings" },
  { term: "cuartales", conceptId: "cuartal" },
  { term: "cuartal", conceptId: "cuartal" },
  { term: "cadencias", conceptId: "cadencias" },
  { term: "cadencia", conceptId: "cadencias" },
  { term: "contrapunto", conceptId: "contrapunto" },
  { term: "polirritmos", conceptId: "desplazamiento" },
  { term: "polirritmo", conceptId: "desplazamiento" },
  { term: "hemiolas", conceptId: "desplazamiento" },
  { term: "hemiola", conceptId: "desplazamiento" },
  { term: "síncopa", conceptId: "sincopajazz" },
  { term: "anticipación", conceptId: "anticipacion" },
  { term: "bebop", conceptId: "patronesjazz" },
  { term: "montuno", conceptId: "salsapiano" },
  { term: "candombe", conceptId: "candombe" },
  { term: "bordoneos", conceptId: "guitarratango" },
  { term: "bordoneo", conceptId: "guitarratango" },
  { term: "3-3-2", conceptId: "ritmotango" },
  { term: "clave", conceptId: "clave" },
  { term: "motivo", conceptId: "motivo" },
  { term: "tensiones", conceptId: "tensiones" },
  { term: "tensión", conceptId: "tensiones" },
  { term: "tríadas", conceptId: "gtstriada" },
  { term: "tríada", conceptId: "gtstriada" },
  { term: "big band", conceptId: "bigband" },
  { term: "orquestación", conceptId: "orquestacion" },
  { term: "serie armónica", conceptId: "seriearmonica" }
].filter((item) => Boolean(GLOSSARY_RICH_MAP[item.conceptId]));

const INLINE_TERM_REGEX = new RegExp(
  `(?<![\\p{L}\\p{N}])(${INLINE_TERM_ENTRIES.map((e) =>
    e.term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
  ).join("|")})(?![\\p{L}\\p{N}])`,
  "giu"
);

const TERM_LOOKUP = new Map<string, string>(
  INLINE_TERM_ENTRIES.map((e) => [e.term.toLowerCase(), e.conceptId])
);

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
    /^(ejemplo|ej\.|aplicaci|tune\s+\d|parte\s+[abc]|track\s+\d|progression\s+\d|progresi[oó]n\s+\d|tema\s+\d|repertorio|melod[ií]a\s+#?\d|por ejemplo)/i.test(
      t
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
    // Only treat as formula if reasonably concise or explicitly formulaic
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

    // Group short label lines ending with ":" with the classified section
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

  // Merge consecutive blocks of same kind & no heading up to reasonable size for cleaner visual rhythm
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
    wrapper: "bg-surface border-l-4 border-l-accent border-y-line border-r-line",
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

export function SectionReader({
  sectionId,
  contextList,
  activeRoute,
  completedIds,
  bookmarkedIds,
  noteValue,
  onChangeNote,
  onBack,
  onToggleComplete,
  onToggleBookmark,
  onOpenSection,
  onOpenConcept,
  onStartPractice
}: SectionReaderProps) {
  const sec = SECTION_BY_ID[sectionId];
  const [popoverConcept, setPopoverConcept] = useState<RichGlossaryEntry | null>(null);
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

  if (!sec) return null;

  const isDone = completedIds.has(sec.id);
  const isSaved = bookmarkedIds.has(sec.id);

  const navIds = activeRoute ? activeRoute.pasos : contextList;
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

  const renderInlineWithGlossary = (text: string) => {
    // First split by markdown bold **...** and inline code `...`
    const mdParts = text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
    return mdParts.map((part, pIdx) => {
      if (part.startsWith("**") && part.endsWith("**")) {
        return (
          <strong key={pIdx} className="font-semibold text-ink">
            {part.slice(2, -2)}
          </strong>
        );
      }
      if (part.startsWith("`") && part.endsWith("`")) {
        return (
          <code key={pIdx} className="font-mono text-[0.9em] text-accent bg-accent-soft px-1.5 py-0.5 rounded">
            {part.slice(1, -1)}
          </code>
        );
      }

      // Highlight glossary terms inside plain text segments
      const pieces: React.ReactNode[] = [];
      let lastIndex = 0;
      INLINE_TERM_REGEX.lastIndex = 0;
      let match: RegExpExecArray | null;
      while ((match = INLINE_TERM_REGEX.exec(part)) !== null) {
        if (match.index > lastIndex) {
          pieces.push(<span key={`${pIdx}-${lastIndex}`}>{part.slice(lastIndex, match.index)}</span>);
        }
        const matchedText = match[0];
        const conceptId = TERM_LOOKUP.get(matchedText.toLowerCase());
        const entry = conceptId ? GLOSSARY_RICH_MAP[conceptId] : null;
        if (entry) {
          pieces.push(
            <button
              key={`${pIdx}-${match.index}`}
              type="button"
              onClick={() => setPopoverConcept(entry)}
              title={`${entry.label}: ${entry.def}`}
              className="inline underline decoration-dotted decoration-accent/60 underline-offset-4 text-ink hover:text-accent hover:bg-accent-soft/80 rounded-[3px] px-0.5 -mx-0.5 transition-colors cursor-pointer"
            >
              {matchedText}
            </button>
          );
        } else {
          pieces.push(<span key={`${pIdx}-${match.index}`}>{matchedText}</span>);
        }
        lastIndex = match.index + matchedText.length;
      }
      if (lastIndex < part.length) {
        pieces.push(<span key={`${pIdx}-end`}>{part.slice(lastIndex)}</span>);
      }
      return <span key={pIdx}>{pieces}</span>;
    });
  };

  // Summary counts for Layer 2 visual overview
  const layerCounts = parsedCards.reduce(
    (acc, c) => {
      acc[c.kind] = (acc[c.kind] ?? 0) + 1;
      return acc;
    },
    {} as Record<LayerCardKind, number>
  );

  return (
    <div className="max-w-[1280px] mx-auto px-5 md:px-8 pt-6 pb-24">
      {/* CAPA 1: Barra de contexto y acciones principales */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-line">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 text-sm font-medium text-muted hover:text-ink cursor-pointer transition-colors"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>{activeRoute ? `Volver (${activeRoute.titulo})` : "Volver al listado"}</span>
        </button>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onToggleBookmark(sec.id)}
            className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg border transition-colors cursor-pointer ${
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
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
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
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-accent bg-accent-soft hover:bg-accent hover:text-white rounded-lg transition-colors cursor-pointer"
            >
              <span>Siguiente paso</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      {/* Main 3-layer reading layout */}
      <div className="pt-7 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
        <article className="lg:col-span-8 min-w-0 space-y-8">
          {/* CAPA 1: Contexto */}
          <header className="bg-surface border border-line rounded-xl p-6 md:p-8">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-medium text-accent">
                <span className="font-mono">CAPA 1 · CONTEXTO</span>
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
              <span className="font-mono text-[11px] text-muted">{sec.id}</span>
            </div>

            <h1 className="font-display text-2xl md:text-[2.2rem] font-semibold leading-[1.15] tracking-tight text-ink text-balance">
              {sec.titulo}
            </h1>

            <p className="mt-3 text-[15px] md:text-base leading-relaxed text-muted">
              {sec.resumen}
            </p>

            {/* Quick metadata strip */}
            <dl className="mt-5 pt-4 border-t border-line grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
              <div>
                <dt className="text-muted">Autor / Fuente</dt>
                <dd className="mt-0.5 font-semibold text-ink">{sec.autor}</dd>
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

          {/* CAPA 2: Teoría Visual en tarjetas escaneables */}
          <section aria-label="Teoría visual" className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 px-1">
              <p className="font-mono text-xs font-medium text-accent">
                CAPA 2 · TEORÍA VISUAL
              </p>
              <p className="text-xs text-muted">
                Tocá los términos <span className="underline decoration-dotted decoration-accent/70 underline-offset-4">subrayados</span> para ver su definición al instante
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
              <div className="bg-surface border border-line rounded-xl p-6 text-sm text-muted italic">
                Esta ficha funciona como módulo interactivo de síntesis y práctica. Usá el botón inferior para abrir el Estudio de Práctica ya configurado.
              </div>
            ) : (
              <div className="space-y-4">
                {parsedCards.map((card, cIdx) => {
                  const meta = CARD_META[card.kind];
                  const Icon = meta.icon;
                  return (
                    <div
                      key={cIdx}
                      className={`border rounded-xl p-5 md:p-6 space-y-3 ${meta.wrapper}`}
                    >
                      <div className={`flex items-center gap-2 text-xs font-semibold ${meta.header}`}>
                        <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        <span>{meta.label}</span>
                      </div>

                      {card.heading && (
                        <h3 className="font-display text-lg md:text-xl font-semibold text-ink leading-snug">
                          {card.heading}
                        </h3>
                      )}

                      <div className="space-y-2.5">
                        {card.lines.map((line, lIdx) => {
                          const isBullet = /^[-•*]\s+/.test(line);
                          const clean = isBullet ? line.replace(/^[-•*]\s+/, "") : line;
                          return isBullet ? (
                            <div
                              key={lIdx}
                              className="flex items-start gap-2.5 text-[15px] leading-relaxed text-ink/90"
                            >
                              <span
                                className="mt-2.5 w-1.5 h-1.5 rounded-full bg-accent/60 shrink-0"
                                aria-hidden="true"
                              />
                              <p className="min-w-0 flex-1">{renderInlineWithGlossary(clean)}</p>
                            </div>
                          ) : (
                            <p
                              key={lIdx}
                              className={`text-[15px] leading-[1.68] ${
                                card.kind === "formula"
                                  ? "font-mono text-[13.5px] text-ink bg-surface/80 px-3 py-2 rounded-lg border border-line/80"
                                  : "text-ink/90"
                              }`}
                            >
                              {renderInlineWithGlossary(clean)}
                            </p>
                          );
                        })}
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
                  Abrí el Estudio de Práctica ya configurado para <span className="text-white font-medium">{practicePreset.label}</span> (audio Web Audio API, metrónomo, bordón y 12 tonalidades).
                </p>
              </div>
              <button
                type="button"
                onClick={() => onStartPractice(practicePreset)}
                className="inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold text-ink bg-white hover:bg-accent-soft rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Play className="w-4 h-4 text-accent" aria-hidden="true" />
                <span>Practicar este tema ahora</span>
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
        <aside className="lg:col-span-4 space-y-6 lg:sticky lg:top-20">
          {/* Quick Practice CTA in sidebar */}
          {practicePreset && (
            <button
              type="button"
              onClick={() => onStartPractice(practicePreset)}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 text-sm font-semibold text-white bg-accent hover:bg-accent-hover rounded-xl transition-colors cursor-pointer"
            >
              <Play className="w-4 h-4" aria-hidden="true" />
              <span>Practicar este tema ahora</span>
            </button>
          )}

          {/* Mis apuntes (autosaved in localStorage) */}
          <div className="bg-surface border border-line rounded-xl p-5">
            <div className="flex items-center justify-between gap-2 mb-2.5">
              <label
                htmlFor={`note-${sec.id}`}
                className="text-xs font-semibold text-ink tracking-wide inline-flex items-center gap-1.5"
              >
                <StickyNote className="w-3.5 h-3.5 text-amber-600" aria-hidden="true" />
                <span>Mis apuntes</span>
              </label>
              <span className="text-[11px] text-muted">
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

          {/* Related sections / Bergonzi bidirectional links */}
          {relatedSections.length > 0 && (
            <div className="bg-surface border border-line rounded-xl p-5">
              <h2 className="text-xs font-semibold text-ink tracking-wide mb-3 inline-flex items-center gap-1.5">
                <Link2 className="w-3.5 h-3.5 text-accent" aria-hidden="true" />
                <span>Capítulos y secciones relacionadas ({relatedSections.length})</span>
              </h2>
              <ul className="divide-y divide-line max-h-[300px] overflow-y-auto pr-1">
                {relatedSections.map((rel) => (
                  <li key={rel.id} className="py-2 first:pt-0 last:pb-0">
                    <button
                      type="button"
                      onClick={() =>
                        onOpenSection(
                          rel.id,
                          relatedSections.map((r) => r.id),
                          null
                        )
                      }
                      className="text-left w-full group cursor-pointer"
                    >
                      <p className="text-xs font-semibold text-ink group-hover:text-accent leading-snug">
                        {rel.titulo}
                      </p>
                      <p className="text-[11px] text-muted mt-0.5">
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
            <div className="bg-surface border border-line rounded-xl p-5">
              <h2 className="text-xs font-semibold text-ink tracking-wide mb-3">
                Glosario de esta sección ({allConceptIds.length})
              </h2>
              <ul className="divide-y divide-line">
                {allConceptIds.map((cid) => {
                  const entry = GLOSSARY_RICH_MAP[cid];
                  if (!entry) return null;
                  return (
                    <li key={cid} className="py-2.5 first:pt-0 last:pb-0">
                      <button
                        type="button"
                        onClick={() => setPopoverConcept(entry)}
                        className="text-left w-full group cursor-pointer"
                      >
                        <p className="text-sm font-semibold text-accent group-hover:underline">
                          {entry.label}
                        </p>
                        <p className="text-xs text-muted mt-0.5 leading-relaxed line-clamp-2">
                          {entry.def}
                        </p>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}

          {/* Metadata card */}
          <div className="bg-surface border border-line rounded-xl p-5 space-y-3">
            <h2 className="text-xs font-semibold text-ink tracking-wide">Ficha bibliográfica</h2>
            <dl className="space-y-2.5 text-xs divide-y divide-line">
              <div className="pt-2 first:pt-0 flex justify-between gap-4">
                <dt className="text-muted">Estilo</dt>
                <dd className="text-ink text-right font-medium">
                  {sec.estilo.map((e) => ESTILO_LABELS[e]).join(", ")}
                </dd>
              </div>
              <div className="pt-2.5 flex justify-between gap-4">
                <dt className="text-muted">Categoría</dt>
                <dd className="text-ink text-right">{sec.categoriaOriginal}</dd>
              </div>
              <div className="pt-2.5 flex justify-between gap-4">
                <dt className="text-muted">Modo</dt>
                <dd className="text-ink text-right">
                  {sec.modo === "practica" ? "Práctica" : "Lectura"}
                </dd>
              </div>
            </dl>

            {sec.citations && sec.citations.books.length > 0 && (
              <div className="pt-3 border-t border-line">
                <p className="text-[11px] font-semibold text-muted mb-1.5">Fuentes citadas</p>
                <ul className="space-y-1.5 text-xs text-ink/85 leading-relaxed">
                  {sec.citations.books.map((book, bIdx) => (
                    <li key={bIdx}>{book}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </aside>
      </div>

      {/* Floating Glossary Quick Card / Popover (no leaving the reading!) */}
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
  );
}
