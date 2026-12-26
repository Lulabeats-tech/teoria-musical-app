import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { BookOpen, ChevronLeft, ChevronRight, Layers, Play, Square, Target } from "lucide-react";
import {
  BERGONZI_VOLUMES,
  PENTATONIC_FORMS,
  PENTATONIC_FORMULAS_24,
  PENTATONIC_SUBSTITUTIONS,
  VOL1_PERMUTATIONS_1235,
  VOL7_TRIAD_PAIRS,
  buildPentatonicEvents,
  resolveChapterMusicalExercise,
  type PentatonicSubstitutionRow,
  type Vol7TriadPairId,
} from "../data/bergonziBridge";
import { useInstrument } from "../context/InstrumentContext";
import { useBergonziData } from "../lib/lazyDataLoader";
import { NOTE_NAMES, STOP_ALL_AUDIO_EVENT, playChord, playPianoNote } from "../lib/audio";
import { AdaptiveInstrumentScore } from "./AdaptiveInstrumentScore";
import { ViewLoadingFallback } from "./ViewLoadingFallback";

interface BergonziLibraryPanelProps {
  rootPc: number;
  bpm: number;
  onActiveMidiChange?: (midi: number | null) => void;
}

const CHORD_QUALITY_FILTERS: Array<PentatonicSubstitutionRow["chordQuality"]> = [
  "Maj7",
  "m7",
  "7",
  "m7b5",
  "7alt",
];

const CHORD_VOICING_BY_QUALITY: Record<PentatonicSubstitutionRow["chordQuality"], number[]> = {
  Maj7: [48, 52, 55, 59],
  m7: [48, 51, 55, 58],
  "7": [48, 52, 55, 58],
  m7b5: [48, 51, 54, 58],
  "7alt": [48, 52, 56, 58],
};

function cleanBergonziText(raw: string): string[] {
  return raw
    .split(/\n{2,}/)
    .map((p) => p.replace(/^#{1,4}\s+/, "").trim())
    .filter((p) => p.length > 0 && !p.startsWith("ID sugerido para la app:"));
}

export function BergonziLibraryPanel({
  rootPc,
  bpm,
  onActiveMidiChange,
}: BergonziLibraryPanelProps) {
  const { data: bergonzi, loading } = useBergonziData();
  const { instrumentProfile: instrument, activeKeyPc } = useInstrument();

  const [selectedVol, setSelectedVol] = useState<number>(2);
  const [selectedChapterId, setSelectedChapterId] = useState<string>("");
  const [chapterQuery, setChapterQuery] = useState<string>("");

  // Interactive per-volume controls (auto-reset/synced on every chapter or volume change)
  const [useUserOverrides, setUseUserOverrides] = useState<boolean>(false);
  const [vol2Contour, setVol2Contour] = useState<"standard" | "step_skip" | "inverted">("standard");
  const [vol3Mode, setVol3Mode] = useState<"chapter" | "scale_on_scale" | "chromatic_approach">("chapter");
  const [vol7Pair, setVol7Pair] = useState<Vol7TriadPairId>("D/C");
  const [permId, setPermId] = useState<string>("p1");
  const [pentFormId, setPentFormId] = useState<string>("minor");
  const [pentFormulaId, setPentFormulaId] = useState<string>("F4");
  const [subChordFilter, setSubChordFilter] = useState<PentatonicSubstitutionRow["chordQuality"]>("Maj7");
  const [activeSubIdx, setActiveSubIdx] = useState<number | null>(null);

  const [playing, setPlaying] = useState(false);
  const [activeIdx, setActiveIdx] = useState(-1);
  const timerRef = useRef<number | null>(null);

  const effectiveRootPc = Number.isFinite(rootPc) ? ((rootPc % 12) + 12) % 12 : activeKeyPc;

  const volChapters = useMemo(() => {
    if (!bergonzi) return [];
    const q = chapterQuery.trim().toLowerCase();
    return bergonzi.chapters.filter((c) => {
      if (c.vol !== selectedVol) return false;
      if (!q) return true;
      return c.titulo.toLowerCase().includes(q) || c.id.toLowerCase().includes(q);
    });
  }, [bergonzi, selectedVol, chapterQuery]);

  const selectedChapterIndex = useMemo(() => {
    if (volChapters.length === 0) return -1;
    const idx = volChapters.findIndex((c) => c.id === selectedChapterId);
    return idx >= 0 ? idx : 0;
  }, [volChapters, selectedChapterId]);

  const activeChapter = useMemo(() => {
    if (selectedChapterIndex < 0 || selectedChapterIndex >= volChapters.length) return null;
    return volChapters[selectedChapterIndex];
  }, [volChapters, selectedChapterIndex]);

  useEffect(() => {
    if (volChapters.length > 0 && !volChapters.some((c) => c.id === selectedChapterId)) {
      setSelectedChapterId(volChapters[0].id);
    }
  }, [volChapters, selectedChapterId]);

  const stopPlayback = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    setPlaying(false);
    setActiveIdx(-1);
    onActiveMidiChange?.(null);
  }, [onActiveMidiChange]);

  // Clean state reset & automatic chapter-preset sync whenever volume, chapter, key, or instrument changes
  useEffect(() => {
    stopPlayback();
    setActiveSubIdx(null);
    setUseUserOverrides(false);
    setVol2Contour("standard");

    if (!activeChapter) return;
    const baseEx = resolveChapterMusicalExercise(selectedVol, activeChapter.id, effectiveRootPc);

    if (baseEx.recommendedPermId) {
      setPermId(baseEx.recommendedPermId);
    }
    if (baseEx.recommendedPentFormId) {
      setPentFormId(baseEx.recommendedPentFormId);
    }
    if (baseEx.recommendedPentFormulaId) {
      setPentFormulaId(baseEx.recommendedPentFormulaId);
    }
    if (baseEx.recommendedVol3Mode) {
      setVol3Mode(baseEx.recommendedVol3Mode);
    } else if (selectedVol === 3) {
      setVol3Mode("chapter");
    }
    if (baseEx.recommendedVol7PairId) {
      setVol7Pair(baseEx.recommendedVol7PairId);
    }
  }, [selectedVol, selectedChapterIndex, activeChapter?.id, effectiveRootPc, activeKeyPc, instrument, stopPlayback]);

  const chapterParagraphs = useMemo(() => {
    if (!bergonzi || !activeChapter) return [];
    const raw = bergonzi.content[activeChapter.id] ?? "";
    return cleanBergonziText(raw);
  }, [bergonzi, activeChapter]);

  const filteredSubs = useMemo(
    () => PENTATONIC_SUBSTITUTIONS.filter((s) => s.chordQuality === subChordFilter),
    [subChordFilter]
  );

  const activePerm = useMemo(
    () => VOL1_PERMUTATIONS_1235.find((p) => p.id === permId) ?? VOL1_PERMUTATIONS_1235[0],
    [permId]
  );

  const activePentForm = useMemo(
    () => PENTATONIC_FORMS.find((f) => f.id === pentFormId) ?? PENTATONIC_FORMS[1],
    [pentFormId]
  );

  const chapterExercise = useMemo(() => {
    return resolveChapterMusicalExercise(
      selectedVol,
      activeChapter?.id ?? "",
      effectiveRootPc,
      {
        permOrder: activePerm.order,
        pentFormId,
        pentFormulaId,
        vol2Contour,
        vol3Mode,
        vol7PairId: vol7Pair,
        useUserOverrides,
      }
    );
  }, [
    selectedVol,
    activeChapter?.id,
    effectiveRootPc,
    activePerm.order,
    pentFormId,
    pentFormulaId,
    vol2Contour,
    vol3Mode,
    vol7Pair,
    useUserOverrides,
  ]);

  const scoreEvents = useMemo(() => {
    if (selectedVol === 2 && activeSubIdx !== null && filteredSubs[activeSubIdx]) {
      const sub = filteredSubs[activeSubIdx];
      return buildPentatonicEvents(
        effectiveRootPc,
        sub.pentatonicFormId,
        pentFormulaId,
        sub.pentatonicRootOffset,
        vol2Contour
      );
    }
    return chapterExercise.events;
  }, [selectedVol, activeSubIdx, filteredSubs, effectiveRootPc, pentFormulaId, vol2Contour, chapterExercise.events]);

  useEffect(() => {
    window.addEventListener(STOP_ALL_AUDIO_EVENT, stopPlayback);
    return () => {
      window.removeEventListener(STOP_ALL_AUDIO_EVENT, stopPlayback);
      stopPlayback();
    };
  }, [stopPlayback]);

  useEffect(() => {
    stopPlayback();
  }, [pentFormId, pentFormulaId, vol2Contour, vol3Mode, vol7Pair, permId, activeSubIdx, stopPlayback]);

  const togglePlay = () => {
    if (playing) {
      stopPlayback();
      return;
    }
    if (scoreEvents.length === 0) return;
    setPlaying(true);

    if (selectedVol === 2 && activeSubIdx !== null && filteredSubs[activeSubIdx]) {
      const baseChord = CHORD_VOICING_BY_QUALITY[subChordFilter].map((m) => m + effectiveRootPc);
      playChord(baseChord, 1.4, 0.015);
    }

    let idx = 0;
    const step = () => {
      const ev = scoreEvents[idx];
      if (!ev) {
        stopPlayback();
        return;
      }
      setActiveIdx(idx);
      const beats =
        ev.duration === "w"
          ? 4
          : ev.duration === "h"
          ? 2
          : ev.duration === "q"
          ? 1
          : ev.duration === "16"
          ? 0.25
          : 0.5;
      // In 12/8 triplet chapters, each written eighth is a triplet third of a beat (1/3 beat)
      const scaledBeats = chapterExercise.timeSignature === "12/8" && ev.duration === "8" ? 1 / 3 : beats;
      const durMs = Math.max(95, Math.round((60000 / Math.max(45, bpm)) * scaledBeats));

      if (ev.isRest || ev.midis.length === 0) {
        onActiveMidiChange?.(null);
      } else {
        const midi = ev.midis[0];
        onActiveMidiChange?.(midi);
        const gain = ev.articulation === ">" ? 0.34 : 0.24;
        playPianoNote(midi, Math.max(0.18, durMs / 1000), 0, gain);
      }

      idx += 1;
      if (idx >= scoreEvents.length) idx = 0;
      timerRef.current = window.setTimeout(step, durMs);
    };
    step();
  };

  if (loading || !bergonzi) {
    return <ViewLoadingFallback label="Cargando los 7 volúmenes y 111 capítulos de Bergonzi..." compact />;
  }

  const volMeta = BERGONZI_VOLUMES.find((v) => v.vol === selectedVol) ?? BERGONZI_VOLUMES[0];
  const scoreTimeSig =
    selectedVol === 2 && activeSubIdx !== null ? "4/4" : chapterExercise.timeSignature;
  const barsPerSystem =
    scoreTimeSig === "12/8" || scoreTimeSig === "7/4" || scoreTimeSig === "5/4" ? 1 : 2;

  return (
    <div className="bg-surface border border-line rounded-xl p-5 md:p-6 space-y-5">
      <div className="flex flex-col md:flex-row md:items-start justify-between gap-3 border-b border-line pb-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-2 text-xs font-mono font-semibold text-accent">
            <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
            <span>BIBLIOTECA COMPLETA · INSIDE IMPROVISATION ({bergonzi.chapters.length} CAPÍTULOS)</span>
          </div>
          <h3 className="font-display text-xl font-semibold text-ink">
            Jerry Bergonzi — Volúmenes 1 a 7 en vivo ({NOTE_NAMES[effectiveRootPc]})
          </h3>
          <p className="text-xs text-muted max-w-2xl">{volMeta.focus}</p>
        </div>

        <button
          type="button"
          onClick={togglePlay}
          className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg text-white cursor-pointer shrink-0 ${
            playing ? "bg-rose-600 hover:bg-rose-700" : "bg-accent hover:bg-accent-hover"
          }`}
        >
          {playing ? (
            <>
              <Square className="w-3.5 h-3.5 fill-current" />
              <span>Detener</span>
            </>
          ) : (
            <>
              <Play className="w-3.5 h-3.5 fill-current" />
              <span>Reproducir capítulo</span>
            </>
          )}
        </button>
      </div>

      {/* Volume Selector (Vol. 1 - 7) */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2">
        {BERGONZI_VOLUMES.map((v) => {
          const count = bergonzi.chapters.filter((c) => c.vol === v.vol).length;
          const active = v.vol === selectedVol;
          return (
            <button
              key={v.vol}
              type="button"
              onClick={() => {
                setSelectedVol(v.vol);
                setChapterQuery("");
                setActiveSubIdx(null);
                setUseUserOverrides(false);
              }}
              className={`p-2.5 rounded-xl border text-left transition-colors cursor-pointer ${
                active
                  ? "bg-accent text-white border-accent"
                  : "bg-canvas text-ink border-line hover:border-accent/50"
              }`}
            >
              <div className="text-[11px] font-semibold leading-tight">{v.shortTitle}</div>
              <div className={`text-[10px] font-mono mt-0.5 ${active ? "text-white/80" : "text-muted"}`}>
                {count} capítulos
              </div>
            </button>
          );
        })}
      </div>

      {/* Chapter Search, Selector & Volume-Specific Controls */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-end">
        <div className="lg:col-span-3 space-y-1">
          <label htmlFor="bergonzi-search" className="block text-[11px] font-mono uppercase text-muted">
            Buscar capítulo
          </label>
          <input
            id="bergonzi-search"
            type="search"
            value={chapterQuery}
            onChange={(e) => setChapterQuery(e.target.value)}
            placeholder="Filtrar título o tema..."
            className="w-full px-3 py-2 text-xs rounded-lg bg-canvas border border-line text-ink"
          />
        </div>
        <div className="lg:col-span-5 space-y-1">
          <div className="flex items-center justify-between gap-2">
            <label htmlFor="bergonzi-chapter-select" className="block text-[11px] font-mono uppercase text-muted">
              Capítulo de {volMeta.title} ({selectedChapterIndex + 1}/{volChapters.length})
            </label>
            <div className="inline-flex items-center gap-1">
              <button
                type="button"
                aria-label="Capítulo anterior"
                disabled={selectedChapterIndex <= 0}
                onClick={() => {
                  if (selectedChapterIndex > 0) {
                    setSelectedChapterId(volChapters[selectedChapterIndex - 1].id);
                    setActiveSubIdx(null);
                    setUseUserOverrides(false);
                  }
                }}
                className="p-1 rounded border border-line bg-canvas text-ink hover:border-accent/60 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                aria-label="Capítulo siguiente"
                disabled={selectedChapterIndex < 0 || selectedChapterIndex >= volChapters.length - 1}
                onClick={() => {
                  if (selectedChapterIndex >= 0 && selectedChapterIndex < volChapters.length - 1) {
                    setSelectedChapterId(volChapters[selectedChapterIndex + 1].id);
                    setActiveSubIdx(null);
                    setUseUserOverrides(false);
                  }
                }}
                className="p-1 rounded border border-line bg-canvas text-ink hover:border-accent/60 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
              >
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
          <select
            id="bergonzi-chapter-select"
            value={activeChapter?.id ?? ""}
            onChange={(e) => {
              setSelectedChapterId(e.target.value);
              setActiveSubIdx(null);
              setUseUserOverrides(false);
            }}
            className="w-full px-3 py-2 text-xs font-semibold rounded-lg bg-canvas border border-line text-ink cursor-pointer"
          >
            {volChapters.length === 0 ? (
              <option value="">Sin coincidencias en Vol. {selectedVol}</option>
            ) : (
              volChapters.map((ch) => (
                <option key={ch.id} value={ch.id}>
                  {ch.titulo}
                </option>
              ))
            )}
          </select>
        </div>

        {selectedVol === 1 && (
          <div className="lg:col-span-4 space-y-1">
            <label htmlFor="bergonzi-perm-select" className="block text-[11px] font-mono uppercase text-muted">
              Permutación de 4 notas (24 opciones)
            </label>
            <select
              id="bergonzi-perm-select"
              value={permId}
              onChange={(e) => {
                setPermId(e.target.value);
                setUseUserOverrides(true);
              }}
              className="w-full px-3 py-2 text-xs font-mono font-semibold rounded-lg bg-canvas border border-line text-ink cursor-pointer"
            >
              {VOL1_PERMUTATIONS_1235.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.label}
                </option>
              ))}
            </select>
          </div>
        )}

        {selectedVol === 2 && (
          <div className="lg:col-span-4 space-y-1">
            <label htmlFor="bergonzi-pent-formula" className="block text-[11px] font-mono uppercase text-muted">
              Fórmula Vol. 2 ({PENTATONIC_FORMULAS_24.length} patrones reales)
            </label>
            <div className="flex gap-1.5">
              <select
                id="bergonzi-pent-formula"
                value={pentFormulaId}
                onChange={(e) => {
                  setPentFormulaId(e.target.value);
                  setVol2Contour("standard");
                  setUseUserOverrides(true);
                }}
                className="flex-1 min-w-0 px-2.5 py-2 text-xs font-semibold rounded-lg bg-canvas border border-line text-ink cursor-pointer"
              >
                {PENTATONIC_FORMULAS_24.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.label}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => {
                  setVol2Contour((c) => (c === "step_skip" ? "standard" : "step_skip"));
                  setUseUserOverrides(true);
                }}
                className={`px-2 py-1 text-[10px] font-semibold rounded-lg border cursor-pointer ${
                  vol2Contour === "step_skip"
                    ? "bg-accent text-white border-accent"
                    : "bg-canvas text-ink border-line"
                }`}
              >
                Step–Skip
              </button>
              <button
                type="button"
                onClick={() => {
                  setVol2Contour((c) => (c === "inverted" ? "standard" : "inverted"));
                  setUseUserOverrides(true);
                }}
                className={`px-2 py-1 text-[10px] font-semibold rounded-lg border cursor-pointer ${
                  vol2Contour === "inverted"
                    ? "bg-accent text-white border-accent"
                    : "bg-canvas text-ink border-line"
                }`}
              >
                Invertido
              </button>
            </div>
          </div>
        )}

        {selectedVol === 3 && (
          <div className="lg:col-span-4 space-y-1">
            <span className="block text-[11px] font-mono uppercase text-muted">Enfoque Vol. 3 · Jazz Line</span>
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  { id: "chapter", label: "Capítulo exacto" },
                  { id: "scale_on_scale", label: "Scale on Scale" },
                  { id: "chromatic_approach", label: "Aprox. cromáticas" },
                ] as const
              ).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => {
                    setVol3Mode(m.id);
                    setUseUserOverrides(m.id !== "chapter");
                  }}
                  className={`px-2.5 py-1.5 text-[11px] font-semibold rounded-lg border cursor-pointer ${
                    vol3Mode === m.id
                      ? "bg-accent text-white border-accent"
                      : "bg-canvas text-ink border-line"
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>
        )}

        {(selectedVol === 4 || selectedVol === 5 || selectedVol === 6) && (
          <div className="lg:col-span-4 space-y-1">
            <span className="block text-[11px] font-mono uppercase text-muted">
              Foco activo del capítulo
            </span>
            <div className="px-3 py-2 rounded-lg bg-canvas border border-line text-xs font-mono font-semibold text-accent truncate">
              {chapterExercise.badge} · {scoreTimeSig}
            </div>
          </div>
        )}
      </div>

      {/* Vol. 7 Complete 11-Chapter Triad Pair Selector */}
      {selectedVol === 7 && (
        <div className="rounded-xl border border-line bg-canvas p-3.5 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold text-ink">
              Pares de Tríadas del Vol. 7 (11 capítulos · sincronizado al capítulo)
            </span>
            <span className="font-mono text-[11px] text-accent">
              {VOL7_TRIAD_PAIRS.find((p) => p.id === vol7Pair)?.scaleFormula}
            </span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {VOL7_TRIAD_PAIRS.map((pair) => {
              const isSelected = vol7Pair === pair.id;
              return (
                <button
                  key={pair.id}
                  type="button"
                  onClick={() => {
                    setVol7Pair(pair.id);
                    if (bergonzi.chapters.some((c) => c.id === pair.chapterId)) {
                      setSelectedChapterId(pair.chapterId);
                      setUseUserOverrides(false);
                    } else {
                      setUseUserOverrides(true);
                    }
                  }}
                  className={`px-2.5 py-1.5 text-[11px] font-mono font-semibold rounded-lg border cursor-pointer transition-colors ${
                    isSelected
                      ? "bg-accent text-white border-accent"
                      : "bg-surface text-ink border-line hover:border-accent/50"
                  }`}
                >
                  {pair.label}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Clear Chapter Musical Instruction ("🎯 Qué tenés que tocar en este capítulo") */}
      <div className="rounded-xl border border-accent/30 bg-accent-soft/40 p-4 space-y-1.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-ink">
            <Target className="w-3.5 h-3.5 text-accent" aria-hidden="true" />
            <span>🎯 Qué tenés que tocar en este capítulo</span>
          </div>
          <span className="font-mono text-[11px] font-semibold text-accent bg-surface px-2 py-0.5 rounded border border-line">
            {chapterExercise.badge} · Compás {scoreTimeSig}
          </span>
        </div>
        <p className="text-xs sm:text-[13px] text-ink/90 leading-relaxed">
          {chapterExercise.instruction}
        </p>
      </div>

      {/* Vol. 2 Complete Pentatonic Forms & Substitution Table */}
      {selectedVol === 2 && (
        <div className="space-y-4 rounded-xl border border-line bg-canvas p-4">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold text-ink inline-flex items-center gap-1.5">
                <Layers className="w-3.5 h-3.5 text-accent" />
                Escala pentatónica activa ({PENTATONIC_FORMS.length} formas · cambia según el capítulo)
              </span>
              <span className="font-mono text-[11px] text-accent">{activePentForm.degrees}</span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {PENTATONIC_FORMS.map((form) => (
                <button
                  key={form.id}
                  type="button"
                  onClick={() => {
                    setPentFormId(form.id);
                    setActiveSubIdx(null);
                    setUseUserOverrides(true);
                  }}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border cursor-pointer transition-colors ${
                    pentFormId === form.id && activeSubIdx === null
                      ? "bg-accent text-white border-accent"
                      : "bg-surface text-ink border-line hover:border-accent/50"
                  }`}
                >
                  {form.name}
                </button>
              ))}
            </div>
            <p className="text-xs text-muted">{activePentForm.description}</p>
          </div>

          <div className="pt-3 border-t border-line space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold text-ink">
                Tabla de sustituciones pentatónicas sobre {NOTE_NAMES[effectiveRootPc]}
              </span>
              <div className="flex flex-wrap gap-1">
                {CHORD_QUALITY_FILTERS.map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => {
                      setSubChordFilter(q);
                      setActiveSubIdx(0);
                    }}
                    className={`px-2.5 py-1 rounded-md text-[11px] font-mono font-semibold border cursor-pointer ${
                      subChordFilter === q
                        ? "bg-indigo-600 text-white border-indigo-600"
                        : "bg-surface text-muted border-line hover:text-ink"
                    }`}
                  >
                    {q}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
              {filteredSubs.map((row, idx) => {
                const subRootName = NOTE_NAMES[(effectiveRootPc + row.pentatonicRootOffset) % 12];
                const isSelected = activeSubIdx === idx;
                return (
                  <button
                    key={`${row.chordQuality}-${idx}`}
                    type="button"
                    onClick={() => {
                      setActiveSubIdx(idx);
                      const chordMidis = CHORD_VOICING_BY_QUALITY[row.chordQuality].map(
                        (m) => m + effectiveRootPc
                      );
                      playChord(chordMidis, 1.15, 0.015);
                    }}
                    className={`p-3 rounded-lg border text-left transition-colors cursor-pointer ${
                      isSelected
                        ? "bg-accent-soft border-accent text-ink"
                        : "bg-surface border-line hover:border-accent/50 text-ink"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold">
                        {subRootName} {row.label}
                      </span>
                      <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-subtle text-accent border border-line">
                        {row.color}
                      </span>
                    </div>
                    <p className="font-mono text-[11px] text-accent mt-1">{row.degreesProduced}</p>
                    <p className="text-[11px] text-muted mt-0.5 leading-snug">{row.theory}</p>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Live Adaptive Vector Score rebuilt cleanly for every volume/chapter/key/instrument */}
      <AdaptiveInstrumentScore
        key={`bg-${selectedVol}-${activeChapter?.id ?? "none"}-${effectiveRootPc}-${instrument}-${scoreTimeSig}`}
        events={scoreEvents}
        concertRootPc={effectiveRootPc}
        timeSignature={scoreTimeSig}
        beamSize={chapterExercise.beamSize}
        barsPerSystem={barsPerSystem}
        activeIndex={activeIdx}
        showInteractiveInstrument={false}
        title={
          selectedVol === 2 && activeSubIdx !== null && filteredSubs[activeSubIdx]
            ? `Pentatónica ${NOTE_NAMES[(effectiveRootPc + filteredSubs[activeSubIdx].pentatonicRootOffset) % 12]} sobre ${NOTE_NAMES[effectiveRootPc]}${subChordFilter} (${pentFormulaId})`
            : activeChapter?.titulo ?? volMeta.title
        }
        subtitle={`Audio en tono real (${NOTE_NAMES[effectiveRootPc]}) · ${chapterExercise.badge} · Compás ${scoreTimeSig} · Hacé clic en una nota para oírla`}
        onNoteClick={(idx, midis) => {
          if (!midis || midis.length === 0) return;
          const m = midis[0];
          setActiveIdx(idx);
          onActiveMidiChange?.(m);
          playPianoNote(m, 0.7);
        }}
      />

      {/* Full Chapter Theory Text from bergonzi.json */}
      <div className="rounded-xl border border-line bg-canvas p-4 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line pb-2">
          <h4 className="text-sm font-semibold text-ink">
            {activeChapter?.titulo ?? volMeta.title}
          </h4>
          <span className="font-mono text-[11px] text-muted">
            {volMeta.formulaSummary}
          </span>
        </div>
        <div className="max-h-72 overflow-y-auto pr-1 space-y-2.5 text-xs sm:text-[13px] text-ink/90 leading-relaxed">
          {chapterParagraphs.length === 0 ? (
            <p className="text-muted">
              {volMeta.focus} Seleccioná cualquier capítulo o patrón superior para practicar en vivo.
            </p>
          ) : (
            chapterParagraphs.map((para, idx) => (
              <p key={idx}>{para}</p>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
