import { useEffect, useMemo, useRef, useState } from "react";
import {
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Play,
  Plus,
  Repeat,
  Search,
  Sparkles,
  Square,
  Trash2,
  TrendingUp,
} from "lucide-react";
import {
  NOTE_NAMES,
  NOTE_NAMES_ES,
  PROGRESSION_PRESETS,
  STOP_ALL_AUDIO_EVENT,
  playAcousticBassNote,
  playChord,
  playGuitarNote,
  playPianoNote,
  playWindNote,
} from "../lib/audio";
import type { CustomCell } from "../lib/storage";
import { getWrittenKeyInfo } from "./VexFlowScore";
import { AdaptiveInstrumentScore } from "./AdaptiveInstrumentScore";
import { usePractice } from "../context/PracticeContext";
import {
  GLOBAL_TRANSPOSITION_OPTIONS,
  useInstrument,
  type ScoreClef,
} from "../context/InstrumentContext";
import {
  PATTERN_CATEGORIES,
  adaptSemitonesForChordSuffix,
  transformPatternSemitones,
  type MelodicPatternEntry,
  type PatternCategoryId,
  type PatternTransformId,
} from "../data/melodicPatternsCatalog";
import {
  PHRASES_AUTHOR_LIST,
  PHRASES_CATALOG_STATS,
  PHRASES_LICKS_CATALOG,
  searchPhrasesCatalog,
} from "../data/phrasesLicksCatalog";

export type MelodicTransposition = "C" | "Bb" | "Eb" | "F";
export type MelodicApproach =
  | "arpeggios"
  | "permutations"
  | "guide_tones"
  | "bergonzi"
  | "barry_harris"
  | "lefkowitz";

export const TRANSPOSITION_OPTIONS: Array<{
  id: MelodicTransposition;
  label: string;
  instruments: string;
  semitonesUp: number;
}> = [
  { id: "C", label: "Do (Concert)", instruments: "Flauta, Violín, Cello, Voz, Piano", semitonesUp: 0 },
  { id: "Bb", label: "Si♭", instruments: "Trompeta, Saxo Tenor, Clarinete", semitonesUp: 2 },
  { id: "Eb", label: "Mi♭", instruments: "Saxo Alto, Saxo Barítono", semitonesUp: 9 },
  { id: "F", label: "Fa", instruments: "Corno Francés / Corno Inglés", semitonesUp: 7 },
];

const VALVE_HINTS: Record<number, string> = {
  0: "0", 1: "1-2-3", 2: "1-3", 3: "2-3", 4: "1-2", 5: "1", 6: "2", 7: "0", 8: "2-3", 9: "1-2", 10: "1", 11: "2",
};

export interface MelodicCellPreset {
  id: string;
  label: string;
  source: string;
  formula: string;
  semitones: number[];
  desc: string;
  bookPage?: string;
  chordApplication?: string;
  category?: Exclude<PatternCategoryId, "all">;
  beamSize?: 2 | 4;
  isCustom?: boolean;
}

export const MELODIC_CELL_PRESETS: MelodicCellPreset[] = PHRASES_LICKS_CATALOG.map((p) => ({
  id: p.id,
  label: p.label,
  source: p.source,
  formula: p.formula,
  semitones: p.semitones,
  desc: p.desc,
  bookPage: p.bookPage,
  chordApplication: p.chordApplication,
  category: p.category,
  beamSize: p.beamSize,
}));

interface MelodicCellPlayerProps {
  rootPc: number;
  cellId: string;
  onChangeCellId: (id: string) => void;
  bpm: number;
  onChangeBpm: (bpm: number) => void;
  onActiveMidiChange: (midi: number | null) => void;
  customCells: CustomCell[];
  onAddCustomCell: (cell: CustomCell) => void;
  onDeleteCustomCell: (id: string) => void;
  transposition?: MelodicTransposition;
  onChangeTransposition?: (t: MelodicTransposition) => void;
  melodicApproach?: MelodicApproach;
}

const DEGREE_LABELS = ["1", "♭2", "2", "♭3", "3", "4", "♭5", "5", "♭6", "6", "♭7", "7"];

const TRANSFORM_LABELS: Record<PatternTransformId, string> = {
  original: "Original",
  inversion: "Inversión (espejo)",
  retrograde: "Retrógrada (al revés)",
  diatonic_seq: "Secuencia por grados",
};

const APPROACH_CATEGORY_MAP: Record<MelodicApproach, PatternCategoryId> = {
  bergonzi: "bergonzi",
  arpeggios: "coker_weiskopf",
  guide_tones: "bebop_harris",
  permutations: "bergonzi",
  barry_harris: "bebop_harris",
  lefkowitz: "escalas_modos",
};

export function MelodicCellPlayer({
  rootPc,
  cellId,
  onChangeCellId,
  bpm,
  onChangeBpm,
  onActiveMidiChange,
  customCells,
  onAddCustomCell,
  onDeleteCustomCell,
  transposition: transpositionProp,
  onChangeTransposition,
  melodicApproach: melodicApproachProp,
}: MelodicCellPlayerProps) {
  const { launchPractice } = usePractice();
  const {
    transpositionMeta,
    setTranspositionPreset,
    clef,
    setClef,
    instrumentProfile,
  } = useInstrument();

  const allEntries = useMemo<MelodicPatternEntry[]>(() => {
    const customs: MelodicPatternEntry[] = customCells.map((c) => ({
      ...c,
      category: "coker_weiskopf",
      source: "Célula propia",
      bookPage: "Guardada en tu backup .json",
      chordApplication: "Personalizada — aplicable en cualquier tonalidad y progresión.",
      isCustom: true,
    }));
    return [...PHRASES_LICKS_CATALOG, ...customs];
  }, [customCells]);

  const [selectedCategory, setSelectedCategory] = useState<PatternCategoryId>(() => {
    const initialEntry = allEntries.find((p) => p.id === cellId);
    if (initialEntry?.category) return initialEntry.category;
    return melodicApproachProp ? APPROACH_CATEGORY_MAP[melodicApproachProp] : "all";
  });
  const [selectedAuthor, setSelectedAuthor] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [playing, setPlaying] = useState(false);
  const [loop, setLoop] = useState(true);
  const [activeIdx, setActiveIdx] = useState<number>(-1);
  const [transform, setTransform] = useState<PatternTransformId>("original");
  const [progModeId, setProgModeId] = useState<string>("none");
  const [chordStepIdx, setChordStepIdx] = useState<number>(0);
  const [showLabels, setShowLabels] = useState(true);

  // Ensure externally routed cellId (e.g. Coker 1-2-3-5 from SectionReader) is always visible & selected
  const lastSyncedCellIdRef = useRef<string>(cellId);
  useEffect(() => {
    if (lastSyncedCellIdRef.current === cellId) return;
    lastSyncedCellIdRef.current = cellId;
    const match = allEntries.find((p) => p.id === cellId);
    if (!match) return;
    setSearchQuery("");
    setSelectedAuthor("all");
    setTransform("original");
    if (match.category) {
      setSelectedCategory((prev) => (prev === "all" || prev === match.category ? prev : match.category));
    }
  }, [cellId, allEntries]);

  // Auto-BPM speed ramp
  const [rampEnabled, setRampEnabled] = useState(false);
  const [rampStep, setRampStep] = useState<2 | 4>(2);
  const [rampCap, setRampCap] = useState(160);
  const [roundCount, setRoundCount] = useState(0);

  // Custom cell creator form
  const [showCreator, setShowCreator] = useState(false);
  const [newLabel, setNewLabel] = useState("");
  const [newSemitonesText, setNewSemitonesText] = useState("0, 3, 5, 7, 10, 12, 10, 7");
  const [newDesc, setNewDesc] = useState("");
  const [creatorError, setCreatorError] = useState<string | null>(null);

  const timerRef = useRef<number | null>(null);
  const bpmRef = useRef(bpm);
  bpmRef.current = bpm;

  const filteredEntries = useMemo(() => {
    const customs = allEntries.filter((e) => e.isCustom);
    return searchPhrasesCatalog(searchQuery, selectedCategory, selectedAuthor, customs);
  }, [allEntries, selectedCategory, selectedAuthor, searchQuery]);

  const preset = useMemo<MelodicPatternEntry>(() => {
    const byId = allEntries.find((p) => p.id === cellId);
    if (byId && (!searchQuery.trim() || filteredEntries.some((f) => f.id === byId.id))) {
      return byId;
    }
    return filteredEntries[0] ?? byId ?? allEntries[0];
  }, [allEntries, cellId, filteredEntries, searchQuery]);

  const currentIdxInFiltered = useMemo(
    () => Math.max(0, filteredEntries.findIndex((p) => p.id === preset.id)),
    [filteredEntries, preset.id]
  );

  const goRelative = (delta: number) => {
    if (filteredEntries.length === 0) return;
    setPlaying(false);
    const nextIdx = (currentIdxInFiltered + delta + filteredEntries.length) % filteredEntries.length;
    onChangeCellId(filteredEntries[nextIdx].id);
  };

  const activeTranspMeta = useMemo(() => {
    if (!transpositionProp || transpositionProp === transpositionMeta.key) {
      return transpositionMeta;
    }
    return (
      GLOBAL_TRANSPOSITION_OPTIONS.find((o) => o.key === transpositionProp) ??
      transpositionMeta
    );
  }, [transpositionProp, transpositionMeta]);

  const handleSelectTranspositionPreset = (
    presetId: (typeof GLOBAL_TRANSPOSITION_OPTIONS)[number]["id"]
  ) => {
    const nextMeta =
      GLOBAL_TRANSPOSITION_OPTIONS.find((o) => o.id === presetId) ??
      GLOBAL_TRANSPOSITION_OPTIONS[0];
    setTranspositionPreset(nextMeta.id);
    onChangeTransposition?.(nextMeta.key);
  };

  const activeProg = useMemo(() => {
    if (progModeId === "none") return null;
    return PROGRESSION_PRESETS.find((p) => p.id === progModeId) ?? null;
  }, [progModeId]);

  const iiViPresetId = useMemo(
    () =>
      PROGRESSION_PRESETS.find(
        (p) => p.id.includes("251") || p.label.toLowerCase().includes("ii–v–i") || p.label.toLowerCase().includes("ii-v-i")
      )?.id ?? PROGRESSION_PRESETS[0]?.id,
    []
  );

  const currentChord = activeProg
    ? activeProg.chords[chordStepIdx % activeProg.chords.length]
    : null;
  const effectiveRootPc = currentChord ? (rootPc + currentChord.rootOffset) % 12 : rootPc;

  const transformedSemitones = useMemo(
    () => transformPatternSemitones(preset.semitones, transform, currentChord?.suffix),
    [preset.semitones, transform, currentChord]
  );

  const midis = useMemo(() => {
    const base = instrumentProfile === "bass" ? 36 + effectiveRootPc : 60 + effectiveRootPc;
    return transformedSemitones.map((s) => base + s);
  }, [transformedSemitones, effectiveRootPc, instrumentProfile]);

  const clefDisplayShift = clef === "bass" ? -12 : 0;

  const writtenKeyInfo = useMemo(
    () => getWrittenKeyInfo(effectiveRootPc, activeTranspMeta.semitonesUp),
    [effectiveRootPc, activeTranspMeta.semitonesUp]
  );

  const writtenMidis = useMemo(
    () => midis.map((m) => m + activeTranspMeta.semitonesUp + clefDisplayShift),
    [midis, activeTranspMeta.semitonesUp, clefDisplayShift]
  );

  const playInstrumentNote = (midiNote: number, durSec: number) => {
    if (instrumentProfile === "bass") {
      playAcousticBassNote(midiNote, durSec);
    } else if (instrumentProfile === "guitar") {
      playGuitarNote(midiNote, durSec);
    } else if (instrumentProfile === "melodic") {
      playWindNote(midiNote, durSec);
    } else {
      playPianoNote(midiNote, durSec, 0, 0.25);
    }
  };

  useEffect(() => {
    setChordStepIdx(0);
  }, [progModeId]);

  useEffect(() => {
    const onStopAll = () => {
      if (timerRef.current) {
        window.clearTimeout(timerRef.current);
        timerRef.current = null;
      }
      setPlaying(false);
      setActiveIdx(-1);
      onActiveMidiChange(null);
    };
    window.addEventListener(STOP_ALL_AUDIO_EVENT, onStopAll);
    return () => {
      window.removeEventListener(STOP_ALL_AUDIO_EVENT, onStopAll);
      if (timerRef.current) window.clearTimeout(timerRef.current);
      onActiveMidiChange(null);
    };
  }, [onActiveMidiChange]);

  useEffect(() => {
    if (timerRef.current) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    if (!playing) {
      setActiveIdx(-1);
      onActiveMidiChange(null);
      return;
    }

    let cancelled = false;
    let i = 0;
    let localChordIdx = chordStepIdx;

    const getMidisForChord = (cIdx: number) => {
      const ch = activeProg ? activeProg.chords[cIdx % activeProg.chords.length] : null;
      const rPc = ch ? (rootPc + ch.rootOffset) % 12 : rootPc;
      const transformed = transformPatternSemitones(preset.semitones, transform, ch?.suffix);
      const base = instrumentProfile === "bass" ? 36 + rPc : 60 + rPc;
      return {
        chord: ch,
        rPc,
        notes: transformed.map((s) => base + s),
      };
    };

    const tick = () => {
      if (cancelled) return;
      const data = getMidisForChord(localChordIdx);
      const noteMidi = data.notes[i];

      if (i === 0 && data.chord) {
        const keyBase = instrumentProfile === "bass" ? 48 + rootPc : 60 + rootPc;
        playChord(
          data.chord.voicing.map((v) => keyBase + v),
          Math.max(1.2, (60 / bpmRef.current) * 3.8),
          0.015
        );
      }

      setActiveIdx(i);
      onActiveMidiChange(noteMidi);
      const stepMs = Math.max(165, Math.round((60000 / bpmRef.current) * 0.5));
      playInstrumentNote(noteMidi, Math.max(0.32, (stepMs / 1000) * 1.15));

      timerRef.current = window.setTimeout(() => {
        if (cancelled) return;
        i += 1;
        if (i >= data.notes.length) {
          i = 0;
          if (activeProg) {
            localChordIdx = (localChordIdx + 1) % activeProg.chords.length;
            setChordStepIdx(localChordIdx);
            if (localChordIdx === 0) {
              setRoundCount((c) => c + 1);
              if (rampEnabled && bpmRef.current < rampCap) {
                onChangeBpm(Math.min(rampCap, bpmRef.current + rampStep));
              }
              if (!loop) {
                setPlaying(false);
                setActiveIdx(-1);
                onActiveMidiChange(null);
                return;
              }
            }
          } else {
            setRoundCount((c) => c + 1);
            if (rampEnabled && bpmRef.current < rampCap) {
              onChangeBpm(Math.min(rampCap, bpmRef.current + rampStep));
            }
            if (!loop) {
              setPlaying(false);
              setActiveIdx(-1);
              onActiveMidiChange(null);
              return;
            }
          }
        }
        tick();
      }, stepMs);
    };

    tick();
    return () => {
      cancelled = true;
      if (timerRef.current) {
        window.clearTimeout(timerRef.current);
        timerRef.current = null;
      }
    };
  }, [
    playing,
    rootPc,
    preset,
    transform,
    activeProg,
    loop,
    rampEnabled,
    rampStep,
    rampCap,
    instrumentProfile,
    onActiveMidiChange,
    onChangeBpm,
  ]);

  const handleSaveCustomCell = () => {
    const label = newLabel.trim();
    if (!label) {
      setCreatorError("Poné un nombre para la célula.");
      return;
    }
    const nums = newSemitonesText
      .split(/[\s,;]+/)
      .map((t) => Number(t))
      .filter((n) => Number.isFinite(n) && n >= -12 && n <= 24);
    if (nums.length < 3) {
      setCreatorError("Ingresá al menos 3 semitonos separados por coma (ej: 0, 2, 4, 7).");
      return;
    }
    const trimmed = nums.slice(0, 16);
    const id = `custom_${Date.now()}`;
    const formula = trimmed.map((s) => DEGREE_LABELS[((s % 12) + 12) % 12]).join(" · ");
    onAddCustomCell({
      id,
      label,
      formula,
      semitones: trimmed,
      desc: newDesc.trim() || "Célula personalizada creada por vos.",
    });
    onChangeCellId(id);
    setNewLabel("");
    setNewDesc("");
    setCreatorError(null);
    setShowCreator(false);
  };

  const beamGroupSize = preset.beamSize ?? 4;
  const vexEvents = useMemo(
    () =>
      midis.map((concertMidi, i) => {
        const wMidi = writtenMidis[i] ?? concertMidi;
        const baseForRel = instrumentProfile === "bass" ? 36 + effectiveRootPc : 60 + effectiveRootPc;
        const relSemi = ((concertMidi - baseForRel) % 12 + 12) % 12;
        const writtenPc = ((wMidi % 12) + 12) % 12;
        const displayPc =
          instrumentProfile === "melodic" ? writtenPc : ((concertMidi % 12) + 12) % 12;
        const noteLbl =
          instrumentProfile === "melodic"
            ? writtenKeyInfo.noteLabels[writtenPc] ?? NOTE_NAMES[writtenPc]
            : NOTE_NAMES[displayPc];
        const degLabel = DEGREE_LABELS[relSemi];
        const valveHint = VALVE_HINTS[displayPc];
        const suffix =
          melodicApproachProp === "lefkowitz" && instrumentProfile === "melodic"
            ? valveHint
            : degLabel;
        return {
          midis: [concertMidi],
          duration: "8" as const,
          label: showLabels ? `${noteLbl}·${suffix}` : noteLbl,
        };
      }),
    [
      writtenMidis,
      midis,
      effectiveRootPc,
      writtenKeyInfo,
      showLabels,
      melodicApproachProp,
      instrumentProfile,
    ]
  );

  // Build unique intervals for Fretboard/scale highlighting
  const activeScaleIntervals = useMemo(
    () =>
      Array.from(
        new Set(
          (currentChord
            ? adaptSemitonesForChordSuffix(preset.semitones, currentChord.suffix)
            : preset.semitones
          ).map((s) => ((s % 12) + 12) % 12)
        )
      ).sort((a, b) => a - b),
    [preset.semitones, currentChord]
  );

  const countForCategory = (catId: PatternCategoryId) => {
    if (catId === "all") return PHRASES_CATALOG_STATS.totalPatterns + customCells.length;
    return PHRASES_CATALOG_STATS.byCategory[catId];
  };

  return (
    <div className="space-y-4">
      {/* Level 1: Category / Book Filter Pills */}
      <div className="space-y-2.5 p-3.5 bg-canvas border border-line rounded-xl">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-semibold text-ink">
            <BookOpen className="w-4 h-4 text-accent" aria-hidden="true" />
            <span>
              Enciclopedia Unificada: {PHRASES_CATALOG_STATS.totalSources} Fuentes ·{" "}
              {PHRASES_CATALOG_STATS.totalPatterns + customCells.length} Patrones en 4/4
            </span>
          </div>

          {instrumentProfile === "melodic" && (
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] font-semibold text-muted">Transposición:</span>
              <div className="flex flex-wrap items-center gap-1 p-0.5 bg-subtle rounded-lg">
                {GLOBAL_TRANSPOSITION_OPTIONS.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    title={t.instruments}
                    onClick={() => handleSelectTranspositionPreset(t.id)}
                    className={`px-2 py-1 text-[11px] font-semibold rounded-md cursor-pointer transition-colors ${
                      activeTranspMeta.id === t.id
                        ? "bg-surface text-accent shadow-xs"
                        : "text-muted hover:text-ink"
                    }`}
                  >
                    {t.shortLabel}
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-1 p-0.5 bg-subtle rounded-lg">
                {(["treble", "bass"] as ScoreClef[]).map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setClef(c)}
                    className={`px-2 py-1 text-[11px] font-semibold rounded-md cursor-pointer ${
                      clef === c ? "bg-surface text-accent shadow-xs" : "text-muted hover:text-ink"
                    }`}
                  >
                    {c === "treble" ? "𝄞 Sol" : "𝄢 Fa"}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filtrar por categoría o libro">
          {PATTERN_CATEGORIES.map((cat) => {
            const active = selectedCategory === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                aria-pressed={active}
                title={cat.description}
                onClick={() => {
                  setSelectedCategory(cat.id);
                  setPlaying(false);
                  const firstMatch = allEntries.find(
                    (e) => cat.id === "all" || e.category === cat.id
                  );
                  if (firstMatch && cat.id !== "all" && preset.category !== cat.id) {
                    onChangeCellId(firstMatch.id);
                  }
                }}
                className={`px-2.5 py-1.5 text-[11px] font-semibold rounded-lg border transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? "bg-accent text-white border-accent shadow-xs"
                    : "bg-surface text-muted border-line hover:text-ink hover:border-accent/40"
                }`}
              >
                {cat.shortLabel} ({countForCategory(cat.id)})
              </button>
            );
          })}
        </div>

        {/* Level 2: Author/Book Filter + Search + Exercise Selector + Prev/Next */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-2 pt-1">
          <div className="relative lg:col-span-3">
            <Search
              className="w-3.5 h-3.5 text-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Buscar libro, escala, Vol. 1–7..."
              aria-label="Buscar patrón o libro"
              className="w-full pl-8 pr-3 py-2 text-xs bg-surface border border-line rounded-lg text-ink"
            />
          </div>

          <div className="lg:col-span-3">
            <select
              aria-label="Filtrar por autor o libro"
              value={selectedAuthor}
              onChange={(e) => {
                setSelectedAuthor(e.target.value);
                setPlaying(false);
              }}
              className="w-full px-3 py-2 text-xs font-medium bg-surface border border-line rounded-lg text-ink cursor-pointer"
            >
              <option value="all">Todos los autores ({PHRASES_AUTHOR_LIST.length} fuentes)</option>
              {PHRASES_AUTHOR_LIST.map((author) => (
                <option key={author} value={author}>
                  {author}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-1.5 lg:col-span-6">
            <button
              type="button"
              onClick={() => goRelative(-1)}
              aria-label="Ejercicio anterior"
              className="p-2 bg-surface border border-line rounded-lg text-ink hover:border-accent cursor-pointer shrink-0"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>

            <select
              aria-label="Ejercicio o capítulo"
              value={preset.id}
              onChange={(e) => {
                setPlaying(false);
                onChangeCellId(e.target.value);
              }}
              className="flex-1 min-w-0 px-3 py-2 text-xs font-medium bg-surface border border-line rounded-lg text-ink cursor-pointer"
            >
              {filteredEntries.length === 0 ? (
                <option value={preset.id}>Sin coincidencias (mostrando actual)</option>
              ) : (
                filteredEntries.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.isCustom ? "★ " : ""}
                    {p.label}
                  </option>
                ))
              )}
            </select>

            <button
              type="button"
              onClick={() => goRelative(1)}
              aria-label="Siguiente ejercicio"
              className="p-2 bg-surface border border-line rounded-lg text-ink hover:border-accent cursor-pointer shrink-0"
            >
              <ChevronRight className="w-3.5 h-3.5" />
            </button>

            <span className="hidden sm:inline-block font-mono text-[11px] text-muted px-1.5 shrink-0 tabular-nums">
              {filteredEntries.length > 0 ? `${currentIdxInFiltered + 1}/${filteredEntries.length}` : "0/0"}
            </span>
          </div>
        </div>
      </div>

      {/* Controls: Transformation + Harmonic Context + Actions */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex flex-wrap items-center gap-1 p-1 bg-subtle rounded-lg" role="group" aria-label="Transformación melódica">
            {(Object.keys(TRANSFORM_LABELS) as PatternTransformId[]).map((id) => (
              <button
                key={id}
                type="button"
                aria-pressed={transform === id}
                onClick={() => setTransform(id)}
                className={`px-2.5 py-1 text-[11px] font-semibold rounded-md cursor-pointer transition-colors whitespace-nowrap ${
                  transform === id ? "bg-surface text-accent shadow-xs" : "text-muted hover:text-ink"
                }`}
              >
                {TRANSFORM_LABELS[id]}
              </button>
            ))}
          </div>

          <select
            aria-label="Contexto armónico"
            value={progModeId}
            onChange={(e) => {
              setPlaying(false);
              setProgModeId(e.target.value);
            }}
            className="px-3 py-2 text-xs font-medium bg-surface border border-line rounded-lg text-ink cursor-pointer"
          >
            <option value="none">Contexto: Acorde fijo ({NOTE_NAMES[rootPc]})</option>
            {iiViPresetId && (
              <option value={iiViPresetId}>Contexto: II–V–I en {NOTE_NAMES[rootPc]}</option>
            )}
            {PROGRESSION_PRESETS.filter((p) => p.id !== iiViPresetId)
              .slice(0, 5)
              .map((p) => (
                <option key={p.id} value={p.id}>
                  Enlazar en: {p.label}
                </option>
              ))}
          </select>

          <button
            type="button"
            onClick={() => setShowCreator((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-accent bg-accent-soft hover:bg-accent hover:text-white rounded-lg cursor-pointer transition-colors"
          >
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Crear célula</span>
          </button>

          {preset.isCustom && (
            <button
              type="button"
              onClick={() => {
                setPlaying(false);
                onDeleteCustomCell(preset.id);
                onChangeCellId(PHRASES_LICKS_CATALOG[0].id);
              }}
              aria-label="Eliminar célula propia"
              className="p-2 text-rose-700 bg-rose-50 hover:bg-rose-100 rounded-lg cursor-pointer"
              title="Eliminar célula personalizada"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => {
              launchPractice({
                title: `Célula: ${preset.label}`,
                rootPitchClass: effectiveRootPc,
                scaleIntervals: activeScaleIntervals.length > 0 ? activeScaleIntervals : [0, 2, 4, 7],
                scaleName: preset.label,
                instrument:
                  instrumentProfile === "bass"
                    ? "bass_4"
                    : instrumentProfile === "guitar"
                    ? "guitar_6"
                    : "piano_88",
                octaves: 1,
                movementPattern: "linear_up_down",
                bpm,
                atrilMode: true,
                melodicTransposition: activeTranspMeta.key,
                sourceTitle: preset.label,
              });
            }}
            className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg transition-colors cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Modo Atril</span>
          </button>

          <button
            type="button"
            onClick={() => {
              if (!playing) setRoundCount(0);
              setPlaying((v) => !v);
            }}
            className={`inline-flex items-center justify-center gap-2 px-5 py-2.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer shrink-0 ${
              playing
                ? "bg-ink text-white hover:bg-ink/90"
                : "bg-accent text-white hover:bg-accent-hover"
            }`}
          >
            {playing ? <Square className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            <span>{playing ? "Detener" : "Reproducir y sincronizar"}</span>
          </button>
        </div>
      </div>

      {/* Tempo, loop, labels & Auto-BPM Ramp */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 bg-canvas border border-line rounded-xl text-xs">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2">
            <span className="font-mono font-semibold text-ink tabular-nums">{bpm} BPM</span>
            <input
              type="range"
              min={50}
              max={190}
              value={bpm}
              onChange={(e) => onChangeBpm(Number(e.target.value))}
              aria-label="Tempo de la célula"
              className="w-24 accent-[#1E3A8A] cursor-pointer"
            />
          </div>

          <button
            type="button"
            onClick={() => setLoop((v) => !v)}
            className={`inline-flex items-center gap-1 px-2.5 py-1 font-semibold rounded-md border cursor-pointer ${
              loop ? "bg-accent-soft text-accent border-accent/30" : "bg-surface text-muted border-line"
            }`}
          >
            <Repeat className="w-3 h-3" aria-hidden="true" />
            <span>Bucle</span>
          </button>

          <label className="inline-flex items-center gap-1.5 text-ink cursor-pointer">
            <input
              type="checkbox"
              checked={showLabels}
              onChange={(e) => setShowLabels(e.target.checked)}
              className="accent-[#1E3A8A]"
            />
            <span>{melodicApproachProp === "lefkowitz" && instrumentProfile === "melodic" ? "Grados y válvulas" : "Notas y grados"}</span>
          </label>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setRampEnabled((v) => !v)}
            className={`inline-flex items-center gap-1 px-2.5 py-1 font-semibold rounded-md border cursor-pointer ${
              rampEnabled
                ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                : "bg-surface text-muted border-line"
            }`}
          >
            <TrendingUp className="w-3 h-3" aria-hidden="true" />
            <span>Auto-BPM {rampEnabled ? "ON" : "OFF"}</span>
          </button>
          {rampEnabled && (
            <>
              <select
                aria-label="Incremento de BPM"
                value={rampStep}
                onChange={(e) => setRampStep(Number(e.target.value) as 2 | 4)}
                className="px-2 py-1 bg-surface border border-line rounded-md text-[11px] font-mono"
              >
                <option value={2}>+2 BPM/vuelta</option>
                <option value={4}>+4 BPM/vuelta</option>
              </select>
              <span className="text-[11px] text-muted">
                Tope:
                <input
                  type="number"
                  min={80}
                  max={220}
                  value={rampCap}
                  onChange={(e) => setRampCap(Math.max(80, Math.min(220, Number(e.target.value) || 160)))}
                  className="ml-1 w-14 px-1.5 py-0.5 bg-surface border border-line rounded font-mono text-ink"
                />
              </span>
              {roundCount > 0 && (
                <span className="font-mono text-[11px] text-emerald-700">Vuelta {roundCount}</span>
              )}
            </>
          )}
        </div>
      </div>

      {/* Inline Custom Cell Builder */}
      {showCreator && (
        <div className="p-4 bg-accent-soft/50 border border-accent/25 rounded-xl space-y-3">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold text-accent">
              Nueva célula melódica propia (se guarda en tu backup .json)
            </p>
            <button
              type="button"
              onClick={() => setShowCreator(false)}
              className="text-xs text-muted hover:text-ink cursor-pointer"
            >
              Cancelar
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
            <input
              type="text"
              value={newLabel}
              onChange={(e) => setNewLabel(e.target.value)}
              placeholder="Ej: Encloser dórico 1-b3-2"
              className="px-3 py-2 text-xs bg-surface border border-line rounded-lg text-ink"
            />
            <input
              type="text"
              value={newSemitonesText}
              onChange={(e) => setNewSemitonesText(e.target.value)}
              placeholder="Semitonos: 0, 3, 5, 7, 10, 12"
              className="px-3 py-2 text-xs font-mono bg-surface border border-line rounded-lg text-ink"
            />
            <input
              type="text"
              value={newDesc}
              onChange={(e) => setNewDesc(e.target.value)}
              placeholder="Nota o aplicación opcional"
              className="px-3 py-2 text-xs bg-surface border border-line rounded-lg text-ink"
            />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-[11px] text-muted">
              Referencia: 0=1, 2=2, 3=♭3, 4=3, 5=4, 6=♭5, 7=5, 9=6, 10=♭7, 11=7, 12=8
            </p>
            <button
              type="button"
              onClick={handleSaveCustomCell}
              className="px-4 py-1.5 text-xs font-semibold text-white bg-accent hover:bg-accent-hover rounded-lg cursor-pointer"
            >
              Guardar célula
            </button>
          </div>
          {creatorError && <p className="text-xs text-rose-700 font-medium">{creatorError}</p>}
        </div>
      )}

      {/* Full Pedagogical Card (verified book, page, explanation, chord application) */}
      <div className="p-4 bg-canvas border border-line rounded-xl space-y-2">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
          <div className="space-y-1">
            <p className="font-mono text-[11px] text-accent">
              {preset.source}
              {preset.bookPage ? ` · ${preset.bookPage}` : ""}
              {transform !== "original" ? ` · ${TRANSFORM_LABELS[transform]}` : ""}
            </p>
            <h3 className="font-display text-xl font-semibold text-ink">
              {NOTE_NAMES[effectiveRootPc]} ({NOTE_NAMES_ES[effectiveRootPc]})
              {currentChord ? currentChord.suffix : ""} · {preset.label}
            </h3>
          </div>
          <p className="font-mono text-xs text-ink bg-surface border border-line px-3 py-1.5 rounded-md shrink-0">
            {preset.formula}
          </p>
        </div>

        <p className="text-xs text-ink/90 leading-relaxed">{preset.desc}</p>

        <p className="text-[11px] text-muted">
          <strong className="text-ink font-semibold">Aplicación sobre acordes:</strong>{" "}
          {preset.chordApplication}
        </p>
      </div>

      {activeProg && (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[11px] font-semibold text-muted">Acorde actual:</span>
          {activeProg.chords.map((ch, idx) => {
            const cName = NOTE_NAMES[(rootPc + ch.rootOffset) % 12];
            const active = idx === chordStepIdx;
            return (
              <button
                key={`${idx}-${ch.degree}`}
                type="button"
                onClick={() => {
                  setChordStepIdx(idx);
                  const keyBase = instrumentProfile === "bass" ? 48 + rootPc : 60 + rootPc;
                  playChord(ch.voicing.map((v) => keyBase + v), 1.2, 0.015);
                }}
                className={`px-3 py-1.5 rounded-lg font-mono text-xs font-semibold border cursor-pointer transition-colors ${
                  active
                    ? "bg-accent text-white border-accent"
                    : "bg-canvas text-ink border-line hover:border-accent/40"
                }`}
              >
                {ch.degree}: {cName}
                {ch.suffix}
              </button>
            );
          })}
        </div>
      )}

      {/* Single Editorial Score Engine: AdaptiveInstrumentScore (exact 4/4, max-4 half-bar beams, real TAB/clefs/transposition/registers) */}
      <AdaptiveInstrumentScore
        events={vexEvents}
        concertRootPc={effectiveRootPc}
        timeSignature="4/4"
        barsPerSystem={2}
        activeIndex={activeIdx}
        beamSize={beamGroupSize}
        showInteractiveInstrument={false}
        scaleIntervals={activeScaleIntervals}
        scaleName={preset.label}
        title={`${preset.label} · ${
          instrumentProfile === "melodic" && activeTranspMeta.semitonesUp !== 0
            ? `Escrito: ${writtenKeyInfo.noteLabels[writtenKeyInfo.writtenRootPc]} (${activeTranspMeta.shortLabel})`
            : `Tono real: ${NOTE_NAMES[effectiveRootPc]}`
        }`}
        subtitle="Partitura 4/4 adaptada automáticamente al instrumento, transposición y registro activo · Hacé clic en cualquier nota"
        onNoteClick={(idx, evMidis) => {
          const concertMidi = evMidis[0] ?? midis[idx];
          setActiveIdx(idx);
          onActiveMidiChange(concertMidi);
          playInstrumentNote(concertMidi, 0.75);
        }}
      />
    </div>
  );
}
