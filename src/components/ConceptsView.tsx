import { useEffect, useMemo, useState } from "react";
import { ArrowRight, BookOpen, Play, RotateCcw, Search, Sparkles, Volume2 } from "lucide-react";
import { NIVEL_LABELS } from "../data/navMap";
import { SCALE_PRESETS, playChord, playTimedSequence } from "../lib/audio";
import {
  CONCEPT_CATEGORIES,
  GLOSSARY_RICH_LIST,
  SECTION_BY_ID,
  inferPracticePresetFromConcept,
  type ConceptCategory,
  type PracticeConfig
} from "../lib/data";

type GlossaryRichEntry = (typeof GLOSSARY_RICH_LIST)[number];
import type { ConceptMasteryStatus } from "../lib/storage";
import { usePractice } from "../context/PracticeContext";
import type { ConnectionsTarget } from "./ConnectionsDrawer";

interface ConceptsViewProps {
  initialConceptId?: string | null;
  conceptMastery?: Record<string, ConceptMasteryStatus>;
  onChangeConceptMastery?: (conceptId: string, status: ConceptMasteryStatus) => void;
  onOpenSection: (id: string, list: string[]) => void;
  onPracticeConfig: (config: PracticeConfig) => void;
  onOpenConnections?: (target: ConnectionsTarget) => void;
}

type ConceptTab = "regla" | "comparador" | "cabina";

const MASTERY_META: Array<{ id: ConceptMasteryStatus; label: string; cls: string }> = [
  { id: "por_aprender", label: "Por aprender", cls: "bg-subtle text-muted border-line" },
  { id: "en_practica", label: "En práctica", cls: "bg-amber-50 text-amber-800 border-amber-200" },
  { id: "dominado", label: "Dominado", cls: "bg-emerald-50 text-emerald-800 border-emerald-200" }
];

function buildABComparison(concept: GlossaryRichEntry): {
  labelA: string;
  descA: string;
  playA: () => void;
  labelB: string;
  descB: string;
  playB: () => void;
} {
  const hay = norm(`${concept.label} ${concept.def} ${concept.category}`);
  if (hay.includes("menor") || hay.includes("doric") || hay.includes("frigi") || hay.includes("eolic")) {
    return {
      labelA: "A · Mayor (referencia)",
      descA: "C – E – G – B (3ª mayor y 7ª mayor)",
      playA: () => playChord([60, 64, 67, 71], 1.2, 0.04),
      labelB: "B · Color menor / modal",
      descB: "C – E♭ – G – B♭ (♭3 y ♭7)",
      playB: () => playChord([60, 63, 67, 70], 1.2, 0.04)
    };
  }
  if (hay.includes("drop") || hay.includes("cuartal") || hay.includes("voicing") || hay.includes("tension")) {
    return {
      labelA: "A · Posición cerrada",
      descA: "C – E – G – B en bloque compacto",
      playA: () => playChord([60, 64, 67, 71], 1.2, 0.02),
      labelB: "B · Voicing abierto / cuartal",
      descB: "C – F – B♭ – D (sonoridad moderna)",
      playB: () => playChord([48, 53, 58, 62], 1.3, 0.05)
    };
  }
  if (hay.includes("tritono") || hay.includes("sustit") || hay.includes("alter") || hay.includes("dominante")) {
    return {
      labelA: "A · V7 → I directo",
      descA: "G7 resolviendo a Cmaj7",
      playA: () => playTimedSequence([{ midis: [55, 59, 65], duration: 0.7, offset: 0 }, { midis: [48, 52, 59], duration: 1.0, offset: 0.75 }]),
      labelB: "B · ♭II7 → I (tritonal)",
      descB: "D♭7 compartiendo tritono hacia Cmaj7",
      playB: () => playTimedSequence([{ midis: [49, 53, 59], duration: 0.7, offset: 0 }, { midis: [48, 52, 59], duration: 1.0, offset: 0.75 }])
    };
  }
  if (hay.includes("bebop") || hay.includes("cromat") || hay.includes("aproxim")) {
    return {
      labelA: "A · Diatónico puro",
      descA: "Escala mayor ascendente (7 notas)",
      playA: () => playTimedSequence([0, 2, 4, 5, 7, 9, 11, 12].map((s, i) => ({ midis: [60 + s], duration: 0.25, offset: i * 0.2 }))),
      labelB: "B · Con nota de paso cromática",
      descB: "Escala bebop (8 notas con ♭7 cromática)",
      playB: () => playTimedSequence([0, 2, 4, 5, 7, 9, 10, 11, 12].map((s, i) => ({ midis: [60 + s], duration: 0.25, offset: i * 0.18 })))
    };
  }
  return {
    labelA: "A · Tónica estable (I)",
    descA: "Cmaj7 (reposo armónico)",
    playA: () => playChord([48, 52, 55, 59], 1.2, 0.04),
    labelB: "B · Contraste (IV / Color)",
    descB: "Fmaj7(♯11) (apertura lidia)",
    playB: () => playChord([53, 57, 60, 64, 71], 1.3, 0.05)
  };
}

function norm(s: string): string {
  return s
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "");
}

export function ConceptsView({
  initialConceptId,
  conceptMastery = {},
  onChangeConceptMastery,
  onOpenSection,
  onPracticeConfig,
  onOpenConnections
}: ConceptsViewProps) {
  const { launchPractice } = usePractice();
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<ConceptCategory | "todas">("todas");
  const [masteryFilter, setMasteryFilter] = useState<ConceptMasteryStatus | "todos">("todos");
  const [letter, setLetter] = useState<string>("TODAS");
  const [selectedId, setSelectedId] = useState<string | null>(initialConceptId ?? null);
  const [detailTab, setDetailTab] = useState<ConceptTab>("regla");

  const getMastery = (id: string): ConceptMasteryStatus => conceptMastery[id] ?? "por_aprender";

  const launchConceptInAtril = (concept: GlossaryRichEntry) => {
    const preset = inferPracticePresetFromConcept(concept);
    const scalePreset = SCALE_PRESETS.find((p) => p.id === preset.presetId);
    const hay = norm(`${concept.label} ${concept.category}`);
    const instrument = hay.includes("bajo")
      ? "bass_4"
      : hay.includes("guitarra") || hay.includes("diapason")
      ? "guitar_6"
      : "piano_88";
    launchPractice({
      title: `Concepto: ${concept.label}`,
      rootPitchClass: preset.rootPc ?? 0,
      scaleIntervals: scalePreset?.intervals ?? [0, 2, 4, 5, 7, 9, 11],
      scaleName: scalePreset?.label ?? "Mayor",
      instrument,
      octaves: 1,
      movementPattern: "linear_up_down",
      fingeringSystem: "all_neck",
      bpm: preset.bpm ?? 90,
      atrilMode: true,
      sourceConceptId: concept.id
    });
  };

  useEffect(() => {
    if (initialConceptId) {
      setSelectedId(initialConceptId);
      setQuery("");
      setCategory("todas");
      setLetter("TODAS");
    }
  }, [initialConceptId]);

  const categoryCounts = useMemo(() => {
    const map: Record<string, number> = { todas: GLOSSARY_RICH_LIST.length };
    for (const c of CONCEPT_CATEGORIES) map[c] = 0;
    for (const g of GLOSSARY_RICH_LIST) {
      map[g.category] = (map[g.category] ?? 0) + 1;
    }
    return map;
  }, []);

  const availableLetters = useMemo(() => {
    const set = new Set<string>();
    for (const c of GLOSSARY_RICH_LIST) {
      if (category !== "todas" && c.category !== category) continue;
      const ch = norm(c.label).charAt(0).toUpperCase();
      if (/[A-Z]/.test(ch)) set.add(ch);
    }
    return Array.from(set).sort();
  }, [category]);

  const enriched = useMemo(() => {
    const q = norm(query.trim());
    return GLOSSARY_RICH_LIST.filter((g) => {
      if (category !== "todas" && g.category !== category) return false;
      if (masteryFilter !== "todos" && getMastery(g.id) !== masteryFilter) return false;
      if (letter !== "TODAS" && norm(g.label).charAt(0).toUpperCase() !== letter) return false;
      if (q && !norm(`${g.id} ${g.label} ${g.def} ${g.category} ${g.example}`).includes(q)) {
        return false;
      }
      return true;
    }).sort((a, b) => a.label.localeCompare(b.label, "es"));
  }, [query, category, masteryFilter, letter, conceptMastery]);

  const activeConcept = selectedId
    ? enriched.find((c) => c.id === selectedId) ??
      GLOSSARY_RICH_LIST.find((c) => c.id === selectedId) ??
      null
    : enriched[0] ?? null;

  const hasFilters = query !== "" || category !== "todas" || masteryFilter !== "todos" || letter !== "TODAS";

  const resetFilters = () => {
    setQuery("");
    setCategory("todas");
    setMasteryFilter("todos");
    setLetter("TODAS");
  };

  return (
    <div className="max-w-[1280px] mx-auto px-5 md:px-8 pt-10 pb-20">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-line">
        <div>
          <h1 className="font-display text-3xl md:text-4xl font-semibold tracking-tight text-ink">
            Conceptos por apartados
          </h1>
          <p className="mt-2 text-sm md:text-[15px] text-muted">
            Los {GLOSSARY_RICH_LIST.length} conceptos del glosario organizados en 6 apartados temáticos con definición clara, ejemplo práctico, secciones teóricas y acceso directo a práctica.
          </p>
        </div>
        <p className="text-sm text-muted tabular-nums whitespace-nowrap shrink-0">
          Mostrando <strong className="text-ink font-semibold">{enriched.length}</strong> de {GLOSSARY_RICH_LIST.length}
        </p>
      </div>

      {/* 7 Thematic Tabs with live counts */}
      <div className="py-4 border-b border-line overflow-x-auto no-scrollbar">
        <div className="flex items-center gap-2 min-w-max">
          <button
            type="button"
            onClick={() => {
              setCategory("todas");
              setLetter("TODAS");
            }}
            className={`px-3.5 py-2 text-xs font-semibold rounded-lg border cursor-pointer transition-colors inline-flex items-center gap-1.5 ${
              category === "todas"
                ? "bg-accent text-white border-accent"
                : "bg-surface text-ink border-line hover:border-ink/30"
            }`}
          >
            <span>Todos</span>
            <span
              className={`font-mono text-[11px] tabular-nums ${
                category === "todas" ? "text-white/80" : "text-muted"
              }`}
            >
              {categoryCounts.todas}
            </span>
          </button>

          {CONCEPT_CATEGORIES.map((cat) => {
            const isSel = category === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => {
                  setCategory(cat);
                  setLetter("TODAS");
                }}
                className={`px-3.5 py-2 text-xs font-semibold rounded-lg border cursor-pointer transition-colors inline-flex items-center gap-1.5 ${
                  isSel
                    ? "bg-accent text-white border-accent"
                    : "bg-surface text-ink border-line hover:border-ink/30"
                }`}
              >
                <span>{cat}</span>
                <span
                  className={`font-mono text-[11px] tabular-nums ${
                    isSel ? "text-white/80" : "text-muted"
                  }`}
                >
                  {categoryCounts[cat] ?? 0}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Search + A-Z bar */}
      <div className="py-4 space-y-3 border-b border-line">
        <div className="flex flex-col sm:flex-row sm:items-center gap-3">
          <div className="relative flex-1 max-w-md">
            <Search
              className="w-4 h-4 text-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Buscar concepto, definición o ejemplo…"
              className="w-full pl-9 pr-3 py-2 text-sm bg-surface border border-line rounded-lg text-ink placeholder:text-muted focus:border-accent focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setMasteryFilter("todos")}
              className={`px-2.5 py-1.5 text-[11px] font-semibold rounded-lg border cursor-pointer ${
                masteryFilter === "todos"
                  ? "bg-ink text-white border-ink"
                  : "bg-surface text-muted border-line hover:text-ink"
              }`}
            >
              Todos los estados
            </button>
            {MASTERY_META.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setMasteryFilter(m.id)}
                className={`px-2.5 py-1.5 text-[11px] font-semibold rounded-lg border cursor-pointer ${
                  masteryFilter === m.id ? "ring-2 ring-accent/40 " + m.cls : "bg-surface text-muted border-line hover:text-ink"
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>

          {hasFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-accent hover:bg-accent-soft rounded-lg cursor-pointer self-start"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Limpiar filtros</span>
            </button>
          )}
        </div>

        <div className="flex items-center gap-1 overflow-x-auto no-scrollbar pb-0.5">
          <button
            type="button"
            onClick={() => setLetter("TODAS")}
            className={`px-2.5 py-1 text-[11px] font-semibold rounded-md whitespace-nowrap cursor-pointer transition-colors ${
              letter === "TODAS"
                ? "bg-accent text-white"
                : "text-muted hover:bg-subtle hover:text-ink"
            }`}
          >
            A–Z
          </button>
          {availableLetters.map((l) => (
            <button
              key={l}
              type="button"
              onClick={() => setLetter(l)}
              className={`w-7 h-7 text-[11px] font-mono font-medium rounded-md shrink-0 cursor-pointer transition-colors ${
                letter === l
                  ? "bg-accent text-white"
                  : "text-muted hover:bg-subtle hover:text-ink"
              }`}
            >
              {l}
            </button>
          ))}
        </div>
      </div>

      {/* Cards Grid + Detail Panel */}
      <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-[72vh] overflow-y-auto pr-1">
          {enriched.length === 0 ? (
            <div className="sm:col-span-2 py-12 text-center bg-surface border border-line rounded-xl">
              <p className="font-display text-lg text-ink">Ningún concepto coincide</p>
              <button
                type="button"
                onClick={resetFilters}
                className="mt-3 px-4 py-2 text-xs font-semibold text-white bg-accent hover:bg-accent-hover rounded-lg cursor-pointer"
              >
                Ver todos
              </button>
            </div>
          ) : (
            enriched.map((c) => {
              const isSelected = activeConcept?.id === c.id;
              return (
                <article
                  key={c.id}
                  onClick={() => setSelectedId(c.id)}
                  className={`p-4 rounded-xl border transition-colors cursor-pointer flex flex-col justify-between gap-3 ${
                    isSelected
                      ? "bg-accent-soft border-accent/40"
                      : "bg-surface border-line hover:border-ink/25"
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 text-[10px] font-medium text-muted">
                      <span className="truncate">{c.category}</span>
                      <span className="font-mono tabular-nums shrink-0">{c.sectionIds.length} sec.</span>
                    </div>
                    <h3
                      className={`mt-1 text-sm font-semibold leading-snug ${
                        isSelected ? "text-accent" : "text-ink"
                      }`}
                    >
                      {c.label}
                    </h3>
                    <p className="mt-1.5 text-xs text-muted leading-relaxed line-clamp-2">
                      {c.def}
                    </p>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-line/70">
                    <span
                      className={`px-1.5 py-0.5 rounded border text-[10px] font-semibold ${
                        MASTERY_META.find((m) => m.id === getMastery(c.id))?.cls ?? ""
                      }`}
                    >
                      {MASTERY_META.find((m) => m.id === getMastery(c.id))?.label}
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          launchConceptInAtril(c);
                        }}
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-indigo-700 hover:underline cursor-pointer"
                        title="Practicar en Modo Atril"
                      >
                        <Sparkles className="w-3 h-3" aria-hidden="true" />
                        <span>Atril</span>
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onPracticeConfig(inferPracticePresetFromConcept(c));
                        }}
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-accent hover:underline cursor-pointer"
                      >
                        <Play className="w-3 h-3" aria-hidden="true" />
                        <span>Practicar</span>
                      </button>
                    </div>
                  </div>
                </article>
              );
            })
          )}
        </div>

        <aside className="lg:col-span-5 lg:sticky lg:top-20 bg-surface border border-line rounded-xl p-6 md:p-7">
          {activeConcept ? (
            <>
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-[11px] font-medium text-accent">
                  {activeConcept.category}
                </span>
                <span className="font-mono text-[11px] text-muted">{activeConcept.id}</span>
              </div>

              <div className="mt-2 flex items-start justify-between gap-2">
                <h2 className="font-display text-2xl font-semibold text-ink leading-snug">
                  {activeConcept.label}
                </h2>
                {onOpenConnections && (
                  <button
                    type="button"
                    onClick={() =>
                      onOpenConnections({
                        type: "concept",
                        id: activeConcept.id,
                        title: activeConcept.label,
                        subtitle: activeConcept.category
                      })
                    }
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-accent bg-accent-soft hover:bg-accent hover:text-white rounded-md cursor-pointer transition-colors shrink-0"
                  >
                    <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Libros</span>
                  </button>
                )}
              </div>

              {/* Persisted mastery selector */}
              <div className="mt-3 flex flex-wrap items-center gap-1.5">
                {MASTERY_META.map((m) => {
                  const isCurrent = getMastery(activeConcept.id) === m.id;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => onChangeConceptMastery?.(activeConcept.id, m.id)}
                      className={`px-2.5 py-1 text-[11px] font-semibold rounded-md border cursor-pointer transition-colors ${
                        isCurrent ? "ring-2 ring-accent/40 " + m.cls : "bg-canvas text-muted border-line hover:text-ink"
                      }`}
                    >
                      {m.label}
                    </button>
                  );
                })}
              </div>

              {/* 3 Quick Sub-tabs: Regla en 1 min | Comparador A/B | Entrenar en Cabina */}
              <div className="mt-4 grid grid-cols-3 gap-1 p-1 bg-subtle rounded-lg">
                {(
                  [
                    { id: "regla", label: "Regla en 1 min" },
                    { id: "comparador", label: "Auditivo A/B" },
                    { id: "cabina", label: "Cabina" }
                  ] as Array<{ id: ConceptTab; label: string }>
                ).map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setDetailTab(t.id)}
                    className={`px-2 py-1.5 text-[11px] font-semibold rounded-md cursor-pointer transition-colors ${
                      detailTab === t.id ? "bg-surface text-accent shadow-xs" : "text-muted hover:text-ink"
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>

              {detailTab === "regla" && (
                <>
                  <p className="mt-4 text-[15px] text-ink/90 leading-relaxed">
                    {activeConcept.def}
                  </p>
                  <div className="mt-4 p-4 rounded-lg bg-subtle/80 border border-line">
                    <p className="text-[11px] font-semibold text-ink inline-flex items-center gap-1.5 mb-1">
                      <BookOpen className="w-3.5 h-3.5 text-accent" aria-hidden="true" />
                      Ejemplo práctico
                    </p>
                    <p className="text-xs text-muted leading-relaxed">{activeConcept.example}</p>
                  </div>
                </>
              )}

              {detailTab === "comparador" && (() => {
                const cmp = buildABComparison(activeConcept);
                return (
                  <div className="mt-4 space-y-2.5">
                    <div className="p-3.5 rounded-lg bg-canvas border border-line flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-ink">{cmp.labelA}</p>
                        <p className="text-[11px] text-muted mt-0.5">{cmp.descA}</p>
                      </div>
                      <button
                        type="button"
                        onClick={cmp.playA}
                        className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-ink bg-subtle hover:bg-line rounded-lg cursor-pointer shrink-0"
                      >
                        <Volume2 className="w-3.5 h-3.5" />
                        <span>Oír A</span>
                      </button>
                    </div>
                    <div className="p-3.5 rounded-lg bg-accent-soft/60 border border-accent/25 flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-accent">{cmp.labelB}</p>
                        <p className="text-[11px] text-ink/75 mt-0.5">{cmp.descB}</p>
                      </div>
                      <button
                        type="button"
                        onClick={cmp.playB}
                        className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-white bg-accent hover:bg-accent-hover rounded-lg cursor-pointer shrink-0"
                      >
                        <Volume2 className="w-3.5 h-3.5" />
                        <span>Oír B</span>
                      </button>
                    </div>
                  </div>
                );
              })()}

              {detailTab === "cabina" && (
                <div className="mt-4 p-4 rounded-lg bg-indigo-50/80 border border-indigo-200 space-y-3">
                  <p className="text-xs text-indigo-950 leading-relaxed">
                    Llevá «<strong>{activeConcept.label}</strong>» directamente al Modo Atril para practicarlo con digitación en vivo, loop A/B, MIDI y exportación `.MID`.
                  </p>
                  <button
                    type="button"
                    onClick={() => launchConceptInAtril(activeConcept)}
                    className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg transition-colors cursor-pointer"
                  >
                    <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Practicar en Modo Atril</span>
                  </button>
                </div>
              )}

              <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => launchConceptInAtril(activeConcept)}
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg transition-colors cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Modo Atril</span>
                </button>
                <button
                  type="button"
                  onClick={() => onPracticeConfig(inferPracticePresetFromConcept(activeConcept))}
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 text-xs font-semibold text-accent bg-accent-soft hover:bg-accent hover:text-white rounded-lg transition-colors cursor-pointer"
                >
                  <Play className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Abrir Cabina</span>
                </button>
              </div>

              <div className="mt-6 pt-5 border-t border-line">
                <p className="text-xs font-semibold text-muted mb-3 tabular-nums">
                  Secciones teóricas vinculadas ({activeConcept.sectionIds.length})
                </p>
                {activeConcept.sectionIds.length === 0 ? (
                  <p className="text-sm text-muted">
                    Este concepto aún no tiene secciones directamente vinculadas.
                  </p>
                ) : (
                  <ul className="divide-y divide-line max-h-[280px] overflow-y-auto pr-1">
                    {activeConcept.sectionIds.map((sid) => {
                      const sec = SECTION_BY_ID[sid];
                      if (!sec) return null;
                      return (
                        <li key={sid}>
                          <button
                            type="button"
                            onClick={() => onOpenSection(sid, activeConcept.sectionIds)}
                            className="w-full py-2.5 flex items-center justify-between gap-3 text-left group cursor-pointer"
                          >
                            <div className="min-w-0">
                              <p className="text-sm font-medium text-ink group-hover:text-accent transition-colors truncate">
                                {sec.titulo}
                              </p>
                              <p className="text-xs text-muted mt-0.5">
                                Nivel {sec.nivel} ({NIVEL_LABELS[sec.nivel]}) · {sec.autor}
                              </p>
                            </div>
                            <ArrowRight
                              className="w-4 h-4 text-muted group-hover:text-accent shrink-0"
                              aria-hidden="true"
                            />
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            </>
          ) : (
            <p className="text-sm text-muted">Seleccioná un concepto de la lista.</p>
          )}
        </aside>
      </div>
    </div>
  );
}
