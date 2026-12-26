// src/components/MechanicalPracticeView.tsx
// TAREA 3 + TAREA 4: Integrated 3-stage Practice Pipeline:
//   1. Modo Mecánica (Fixed-C score reference, NO auto-transposition, Reveal Transposition, Hard Mode timer, 12-key mastery)
//   2. Modo Improvisar (Fixed Chord, II-V-I, Blues, Rhythm Changes, Turnaround + Web Audio backing/metronome + hidden cell toggle)
//   3. Modo Tocar (STANDARDS_CORPUS integration: Autumn Leaves, Blue Bossa, All The Things You Are, Giant Steps, etc.)

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  Compass,
  Eye,
  EyeOff,
  Flame,
  Layers,
  Music2,
  Play,
  Radio,
  Search,
  Sparkles,
  Square,
  Timer,
  Volume2,
} from "lucide-react";
import {
  CONCEPT_CATEGORY_V2_META,
  CURRICULUM_AREAS,
  CURRICULUM_LEVEL_META,
  type ConceptGraph,
  type ConceptNode,
  type CurriculumAreaId,
  type CurriculumLevel,
  type KeyName,
  type SourceExercise,
} from "../types/concepts";
import {
  ALL_12_KEYS,
  adaptEventsForMonophonicInstrument,
  filterConceptsCascade,
  getHydratedConceptGraph,
  getInstrumentHintForConcept,
  getSubcategoriesForArea,
  keyNameToPc,
  sourceExerciseToAdaptiveEvents,
  subscribeGraphUpdates,
} from "../lib/conceptGraphEngine";
import {
  AdaptiveInstrumentScore,
  type AdaptiveScoreEvent,
} from "./AdaptiveInstrumentScore";
import {
  INSTRUMENT_PROFILE_OPTIONS,
  useInstrument,
  type InstrumentProfile,
} from "../context/InstrumentContext";
import {
  STANDARDS_CORPUS,
  getTransposedChordName,
  type ReharmonizationLayerId,
  type StandardChord,
  type StandardSong,
} from "../data/standardsCorpus";
import {
  NOTE_NAMES,
  clearTrackedAudioTimer,
  playAcousticBassNote,
  playChord,
  playHiHatChick,
  playMetronomeClick,
  playPianoNote,
  playRideCymbal,
  registerAudioInterval,
  stopAllAudio,
} from "../lib/audio";

export type PracticePipelineStage = "mecanica" | "improvisar" | "tocar";

export interface MechanicalPracticeViewProps {
  initialConceptId?: string | null;
  initialExerciseId?: string | null;
  initialKey?: KeyName;
  initialStage?: PracticePipelineStage;
  onBack?: () => void;
  onOpenConcept?: (conceptId: string) => void;
  onLogMinutes?: (minutes: number) => void;
}

type ImproContextId = "acorde_fijo" | "ii_v_i" | "blues" | "rhythm_changes" | "turnaround";

interface MechanicalMasteryStore {
  /** key: `${conceptId}::${exerciseId}::${keyName}` -> ISO timestamp */
  masteredKeys: Record<string, string>;
  /** key: `${conceptId}::${contextId}::${keyName}` -> ISO timestamp */
  improPracticed: Record<string, string>;
  /** key: `${conceptId}::${standardId}` -> ISO timestamp */
  standardPracticed: Record<string, string>;
}

const MASTERY_STORAGE_KEY = "cuaderno_v2_mechanical_mastery_v1";

function loadMasteryStore(): MechanicalMasteryStore {
  if (typeof window === "undefined") {
    return { masteredKeys: {}, improPracticed: {}, standardPracticed: {} };
  }
  try {
    const raw = window.localStorage.getItem(MASTERY_STORAGE_KEY);
    if (!raw) return { masteredKeys: {}, improPracticed: {}, standardPracticed: {} };
    const parsed = JSON.parse(raw) as Partial<MechanicalMasteryStore>;
    return {
      masteredKeys: parsed.masteredKeys ?? {},
      improPracticed: parsed.improPracticed ?? {},
      standardPracticed: parsed.standardPracticed ?? {},
    };
  } catch {
    return { masteredKeys: {}, improPracticed: {}, standardPracticed: {} };
  }
}

function saveMasteryStore(next: MechanicalMasteryStore): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(MASTERY_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // ignore quota errors
  }
}

interface ContextBar {
  bar: number;
  degree: string;
  rootOffset: number;
  suffix: string;
  intervals: number[]; // relative to chord root
  guideToneOffset: number; // 3rd or 7th relative to chord root
}

const IMPRO_CONTEXTS: Record<
  ImproContextId,
  { label: string; subtitle: string; defaultBpm: number; bars: ContextBar[] }
> = {
  acorde_fijo: {
    label: "Acorde fijo",
    subtitle: "Modal / vamp estático de 4 compases para explorar colores del concepto sin prisa.",
    defaultBpm: 96,
    bars: [
      { bar: 1, degree: "IΔ7", rootOffset: 0, suffix: "maj7", intervals: [0, 4, 7, 11], guideToneOffset: 4 },
      { bar: 2, degree: "IΔ7", rootOffset: 0, suffix: "maj7", intervals: [0, 4, 7, 11], guideToneOffset: 11 },
      { bar: 3, degree: "IΔ7", rootOffset: 0, suffix: "maj7", intervals: [0, 4, 7, 11], guideToneOffset: 4 },
      { bar: 4, degree: "IΔ7", rootOffset: 0, suffix: "maj7", intervals: [0, 4, 7, 11], guideToneOffset: 11 },
    ],
  },
  ii_v_i: {
    label: "II–V–I",
    subtitle: "Cadencia jazzística fundamental (ii7 → V7 → IΔ7) en 4 compases.",
    defaultBpm: 112,
    bars: [
      { bar: 1, degree: "ii7", rootOffset: 2, suffix: "m7", intervals: [0, 3, 7, 10], guideToneOffset: 3 },
      { bar: 2, degree: "V7", rootOffset: 7, suffix: "7", intervals: [0, 4, 7, 10], guideToneOffset: 10 },
      { bar: 3, degree: "IΔ7", rootOffset: 0, suffix: "maj7", intervals: [0, 4, 7, 11], guideToneOffset: 4 },
      { bar: 4, degree: "IΔ7", rootOffset: 0, suffix: "6/9", intervals: [0, 4, 7, 9], guideToneOffset: 9 },
    ],
  },
  blues: {
    label: "Blues (12 comp.)",
    subtitle: "Jazz Blues completo de 12 compases con quick-IV y turnaround ii–V.",
    defaultBpm: 120,
    bars: [
      { bar: 1, degree: "I7", rootOffset: 0, suffix: "7", intervals: [0, 4, 7, 10], guideToneOffset: 4 },
      { bar: 2, degree: "IV7", rootOffset: 5, suffix: "7", intervals: [0, 4, 7, 10], guideToneOffset: 10 },
      { bar: 3, degree: "I7", rootOffset: 0, suffix: "7", intervals: [0, 4, 7, 10], guideToneOffset: 4 },
      { bar: 4, degree: "I7", rootOffset: 0, suffix: "7", intervals: [0, 4, 7, 10], guideToneOffset: 10 },
      { bar: 5, degree: "IV7", rootOffset: 5, suffix: "7", intervals: [0, 4, 7, 10], guideToneOffset: 4 },
      { bar: 6, degree: "#IV°7", rootOffset: 6, suffix: "dim7", intervals: [0, 3, 6, 9], guideToneOffset: 3 },
      { bar: 7, degree: "I7", rootOffset: 0, suffix: "7", intervals: [0, 4, 7, 10], guideToneOffset: 4 },
      { bar: 8, degree: "VI7", rootOffset: 9, suffix: "7(b9)", intervals: [0, 4, 7, 10], guideToneOffset: 4 },
      { bar: 9, degree: "ii7", rootOffset: 2, suffix: "m7", intervals: [0, 3, 7, 10], guideToneOffset: 3 },
      { bar: 10, degree: "V7", rootOffset: 7, suffix: "7", intervals: [0, 4, 7, 10], guideToneOffset: 10 },
      { bar: 11, degree: "I7", rootOffset: 0, suffix: "7", intervals: [0, 4, 7, 10], guideToneOffset: 4 },
      { bar: 12, degree: "V7", rootOffset: 7, suffix: "7", intervals: [0, 4, 7, 10], guideToneOffset: 4 },
    ],
  },
  rhythm_changes: {
    label: "Rhythm Changes",
    subtitle: "Sección A (8 compases) con ciclo I–VI–ii–V y resolución IV–#IV°–I–V.",
    defaultBpm: 144,
    bars: [
      { bar: 1, degree: "IΔ7", rootOffset: 0, suffix: "maj7", intervals: [0, 4, 7, 11], guideToneOffset: 4 },
      { bar: 2, degree: "vi7", rootOffset: 9, suffix: "m7", intervals: [0, 3, 7, 10], guideToneOffset: 3 },
      { bar: 3, degree: "ii7", rootOffset: 2, suffix: "m7", intervals: [0, 3, 7, 10], guideToneOffset: 3 },
      { bar: 4, degree: "V7", rootOffset: 7, suffix: "7", intervals: [0, 4, 7, 10], guideToneOffset: 10 },
      { bar: 5, degree: "iii7", rootOffset: 4, suffix: "m7", intervals: [0, 3, 7, 10], guideToneOffset: 3 },
      { bar: 6, degree: "VI7", rootOffset: 9, suffix: "7", intervals: [0, 4, 7, 10], guideToneOffset: 4 },
      { bar: 7, degree: "ii7", rootOffset: 2, suffix: "m7", intervals: [0, 3, 7, 10], guideToneOffset: 3 },
      { bar: 8, degree: "V7", rootOffset: 7, suffix: "7", intervals: [0, 4, 7, 10], guideToneOffset: 10 },
    ],
  },
  turnaround: {
    label: "Turnaround",
    subtitle: "Ciclo armónico IΔ7 – VI7 – ii7 – V7 ideal para encadenar frases sin detenerse.",
    defaultBpm: 116,
    bars: [
      { bar: 1, degree: "IΔ7", rootOffset: 0, suffix: "maj7", intervals: [0, 4, 7, 11], guideToneOffset: 4 },
      { bar: 2, degree: "VI7", rootOffset: 9, suffix: "7(b9)", intervals: [0, 4, 7, 10], guideToneOffset: 4 },
      { bar: 3, degree: "ii7", rootOffset: 2, suffix: "m7", intervals: [0, 3, 7, 10], guideToneOffset: 3 },
      { bar: 4, degree: "V7", rootOffset: 7, suffix: "7", intervals: [0, 4, 7, 10], guideToneOffset: 10 },
    ],
  },
};

/** Lead-sheet guide melodies (semitone offsets from standard's defaultKeyRoot) for Modo Tocar */
const STANDARD_MELODY_OFFSETS: Record<string, Array<{ semi: number; dur: "h" | "q" | "8" }>> = {
  autumn_leaves: [
    { semi: 5, dur: "q" }, { semi: 7, dur: "q" }, { semi: 8, dur: "q" }, { semi: 15, dur: "h" },
    { semi: 14, dur: "q" }, { semi: 12, dur: "q" }, { semi: 10, dur: "q" }, { semi: 14, dur: "h" },
    { semi: 12, dur: "q" }, { semi: 10, dur: "q" }, { semi: 8, dur: "q" }, { semi: 12, dur: "h" },
    { semi: 11, dur: "q" }, { semi: 9, dur: "q" }, { semi: 7, dur: "h" }, { semi: 7, dur: "h" },
  ],
  blue_bossa: [
    { semi: 7, dur: "h" }, { semi: 5, dur: "q" }, { semi: 3, dur: "q" },
    { semi: 2, dur: "h" }, { semi: 0, dur: "h" },
    { semi: 10, dur: "h" }, { semi: 8, dur: "q" }, { semi: 7, dur: "q" },
    { semi: 5, dur: "h" }, { semi: 3, dur: "h" },
    { semi: 8, dur: "h" }, { semi: 7, dur: "q" }, { semi: 5, dur: "q" },
    { semi: 3, dur: "h" }, { semi: 2, dur: "h" },
    { semi: 3, dur: "h" }, { semi: 0, dur: "h" },
  ],
  all_the_things_you_are: [
    { semi: 8, dur: "h" }, { semi: 8, dur: "h" },
    { semi: 12, dur: "h" }, { semi: 10, dur: "h" },
    { semi: 7, dur: "h" }, { semi: 5, dur: "h" },
    { semi: 3, dur: "h" }, { semi: 7, dur: "h" },
    { semi: 12, dur: "h" }, { semi: 11, dur: "h" },
    { semi: 9, dur: "h" }, { semi: 7, dur: "h" },
  ],
  giant_steps: [
    { semi: 6, dur: "h" }, { semi: 2, dur: "h" },
    { semi: -1, dur: "h" }, { semi: -5, dur: "h" },
    { semi: 2, dur: "h" }, { semi: 6, dur: "h" },
    { semi: 2, dur: "h" }, { semi: -1, dur: "h" },
  ],
};

function buildStandardLeadSheetEvents(song: StandardSong, chords: StandardChord[]): AdaptiveScoreEvent[] {
  const customMel = STANDARD_MELODY_OFFSETS[song.id];
  const baseMidi = 60 + (song.defaultKeyRoot > 6 ? song.defaultKeyRoot - 12 : song.defaultKeyRoot);

  if (customMel && customMel.length >= 8) {
    return customMel.map((m, idx) => {
      const chord = chords[Math.min(chords.length - 1, Math.floor(idx / 2))];
      const label = idx % 2 === 0 && chord ? chord.chordName : undefined;
      return {
        midis: [Math.max(48, Math.min(82, baseMidi + m.semi))],
        duration: m.dur,
        label,
      };
    });
  }

  // Build authentic guide-tone melody from standard's chords
  const evs: AdaptiveScoreEvent[] = [];
  for (const ch of chords.slice(0, 8)) {
    const chordRoot = 60 + ((song.defaultKeyRoot + ch.rootOffset) % 12);
    const guide1 = ch.voicing.length >= 2 ? 60 + ((song.defaultKeyRoot + ch.voicing[1]) % 12) : chordRoot + 4;
    const guide2 = ch.voicing.length >= 3 ? 60 + ((song.defaultKeyRoot + ch.voicing[2]) % 12) : chordRoot + 7;
    evs.push({ midis: [guide1], duration: "h", label: ch.chordName });
    evs.push({ midis: [guide2], duration: "h" });
  }
  return evs;
}

export function MechanicalPracticeView({
  initialConceptId,
  initialExerciseId,
  initialKey = "F",
  initialStage = "mecanica",
  onBack,
  onOpenConcept,
  onLogMinutes,
}: MechanicalPracticeViewProps) {
  const { instrumentProfile, setInstrumentProfile, activeKeyPc, setActiveKeyPc } =
    useInstrument();

  const [graph, setGraph] = useState<ConceptGraph | null>(null);
  const [stage, setStage] = useState<PracticePipelineStage>(initialStage);
  const [conceptId, setConceptId] = useState<string>(initialConceptId || "");
  const [exerciseId, setExerciseId] = useState<string>(initialExerciseId || "");
  const [targetKey, setTargetKey] = useState<KeyName>(initialKey);
  const [conceptQuery, setConceptQuery] = useState<string>("");
  const [levelFilter, setLevelFilter] = useState<CurriculumLevel | "all">("all");
  const [areaFilter, setAreaFilter] = useState<CurriculumAreaId | "all">("all");
  const [subFilter, setSubFilter] = useState<string | "all">("all");
  const [mastery, setMastery] = useState<MechanicalMasteryStore>(() => loadMasteryStore());

  // Modo Mecánica state
  const [revealTransposition, setRevealTransposition] = useState<boolean>(false);
  const [hardMode, setHardMode] = useState<boolean>(false);
  const [hardModeSeconds, setHardModeSeconds] = useState<number>(5);
  const [hardCountdown, setHardCountdown] = useState<number | null>(null);
  const [scoreHiddenByHardMode, setScoreHiddenByHardMode] = useState<boolean>(false);

  // Modo Improvisar state
  const [improContext, setImproContext] = useState<ImproContextId>("ii_v_i");
  const [improBpm, setImproBpm] = useState<number>(112);
  const [improMetronomeOn, setImproMetronomeOn] = useState<boolean>(true);
  const [improBackingOn, setImproBackingOn] = useState<boolean>(true);
  const [showCellInImpro, setShowCellInImpro] = useState<boolean>(false);
  const [improPlaying, setImproPlaying] = useState<boolean>(false);
  const [activeBarIdx, setActiveBarIdx] = useState<number>(0);
  const [activeBeatIdx, setActiveBeatIdx] = useState<number>(0);
  const backingTimerRef = useRef<number | null>(null);

  // Modo Tocar state
  const [standardId, setStandardId] = useState<string>(STANDARDS_CORPUS[0]?.id ?? "autumn_leaves");
  const [standardLayer, setStandardLayer] = useState<ReharmonizationLayerId>("original");
  const [tocarSubMode, setTocarSubMode] = useState<"melodia" | "improvisar">("melodia");
  const [tocarBpm, setTocarBpm] = useState<number>(STANDARDS_CORPUS[0]?.defaultBpm ?? 120);
  const [tocarPlaying, setTocarPlaying] = useState<boolean>(false);
  const [showCellInTocar, setShowCellInTocar] = useState<boolean>(false);

  const [toast, setToast] = useState<string | null>(null);

  // Sync stage prop updates
  useEffect(() => {
    setStage(initialStage);
  }, [initialStage]);

  // Sync initialConceptId / initialExerciseId / initialKey (1-to-1 lock from cards)
  useEffect(() => {
    if (initialConceptId) {
      setConceptId(initialConceptId);
      setLevelFilter("all");
      setAreaFilter("all");
      setSubFilter("all");
      setConceptQuery("");
    }
    if (initialExerciseId) {
      setExerciseId(initialExerciseId);
    } else if (initialConceptId) {
      setExerciseId("");
    }
    if (initialKey) {
      setTargetKey(initialKey);
    }
  }, [initialConceptId, initialExerciseId, initialKey]);

  // Load hydrated graph lazily
  useEffect(() => {
    let active = true;
    const load = async () => {
      const g = await getHydratedConceptGraph();
      if (!active) return;
      setGraph(g);
    };
    load();
    const unsub = subscribeGraphUpdates(load);
    return () => {
      active = false;
      unsub();
    };
  }, []);

  // Default concept once graph loads
  useEffect(() => {
    if (graph && !conceptId && graph.nodes.length > 0) {
      const preferred =
        graph.nodes.find((n) => n.category === "jazz-language" && n.totalSources >= 3) ??
        graph.nodes[0];
      setConceptId(preferred.id);
    }
  }, [graph, conceptId]);

  const activeConcept = useMemo<ConceptNode | null>(() => {
    if (!graph || graph.nodes.length === 0) return null;
    return graph.nodes.find((n) => n.id === conceptId) ?? graph.nodes[0];
  }, [graph, conceptId]);

  useEffect(() => {
    if (!activeConcept) return;
    const targetExId = exerciseId || initialExerciseId || "";
    const hasCurrent = activeConcept.sourceExercises.some((e) => e.id === targetExId);
    if (hasCurrent) {
      if (targetExId && targetExId !== exerciseId) {
        setExerciseId(targetExId);
      }
    } else {
      const feat =
        activeConcept.sourceExercises.find((e) => e.isFeatured) ??
        activeConcept.sourceExercises[0];
      setExerciseId(feat?.id ?? "");
    }
    setRevealTransposition(false);
    setScoreHiddenByHardMode(false);
    setHardCountdown(null);
  }, [activeConcept?.id, initialExerciseId]);

  const activeExercise = useMemo<SourceExercise | null>(() => {
    if (!activeConcept || activeConcept.sourceExercises.length === 0) return null;
    return (
      activeConcept.sourceExercises.find((e) => e.id === exerciseId) ??
      (initialExerciseId
        ? activeConcept.sourceExercises.find((e) => e.id === initialExerciseId)
        : undefined) ??
      activeConcept.sourceExercises.find((e) => e.isFeatured) ??
      activeConcept.sourceExercises[0]
    );
  }, [activeConcept, exerciseId, initialExerciseId]);

  // Hard Mode countdown timer
  useEffect(() => {
    if (hardCountdown === null) return;
    if (hardCountdown <= 0) {
      setScoreHiddenByHardMode(true);
      setHardCountdown(null);
      return;
    }
    const tid = window.setTimeout(() => {
      setHardCountdown((c) => (c !== null ? c - 1 : null));
    }, 1000);
    return () => window.clearTimeout(tid);
  }, [hardCountdown]);

  // Cleanup audio backing track on unmount or stage change
  const stopBackingLoop = useCallback(() => {
    if (backingTimerRef.current !== null) {
      clearTrackedAudioTimer(backingTimerRef.current);
      backingTimerRef.current = null;
    }
    stopAllAudio();
    setImproPlaying(false);
    setTocarPlaying(false);
  }, []);

  useEffect(() => {
    stopBackingLoop();
    return () => stopBackingLoop();
  }, [stage, stopBackingLoop]);

  // Fixed-C score events (GOLDEN RULE OF MODO MECÁNICA: NEVER auto-transpose!)
  // For Winds (melodic), Bass, and Voice on harmonic concepts, auto-unfolds into monophonic arpeggio + guide tones (3rd-7th)
  const fixedCAdapted = useMemo(() => {
    if (!activeExercise) return { events: [] as AdaptiveScoreEvent[], wasTranslated: false };
    const raw = sourceExerciseToAdaptiveEvents(activeExercise, "C");
    return adaptEventsForMonophonicInstrument(raw, activeConcept, instrumentProfile);
  }, [activeExercise, activeConcept, instrumentProfile]);
  const fixedCEvents = fixedCAdapted.events;

  // Target-key score events (ONLY shown when user clicks "👁️ Revelar transposición")
  const revealedTargetEvents = useMemo<AdaptiveScoreEvent[]>(() => {
    if (!activeExercise) return [];
    const raw = sourceExerciseToAdaptiveEvents(activeExercise, targetKey);
    return adaptEventsForMonophonicInstrument(raw, activeConcept, instrumentProfile).events;
  }, [activeExercise, targetKey, activeConcept, instrumentProfile]);

  const isMinorConcept = useMemo(() => {
    if (!activeConcept) return false;
    const t = `${activeConcept.title} ${activeConcept.description}`.toLowerCase();
    return /\bmenor\b|\bm7\b|\bdorico\b|\beolico\b|\bminor\b/.test(t);
  }, [activeConcept]);

  const availableSubs = useMemo(() => getSubcategoriesForArea(areaFilter), [areaFilter]);
  useEffect(() => {
    if (subFilter !== "all" && !availableSubs.includes(subFilter)) {
      setSubFilter("all");
    }
  }, [availableSubs, subFilter]);

  const filteredConcepts = useMemo(() => {
    if (!graph) return [];
    const list = filterConceptsCascade(graph.nodes, {
      level: levelFilter,
      areaId: areaFilter,
      subcategory: subFilter,
      query: conceptQuery,
    });
    const base = list.length > 0 ? list : graph.nodes;
    if (activeConcept && !base.some((n) => n.id === activeConcept.id)) {
      return [activeConcept, ...base];
    }
    return base;
  }, [graph, levelFilter, areaFilter, subFilter, conceptQuery, activeConcept]);

  // Active Impro context bars in Target Key
  const targetKeyPc = keyNameToPc(targetKey);
  const currentImproDef = IMPRO_CONTEXTS[improContext];

  const improHarmonyScoreEvents = useMemo<AdaptiveScoreEvent[]>(() => {
    return currentImproDef.bars.map((b) => {
      const rootPc = (targetKeyPc + b.rootOffset) % 12;
      const chordName = `${NOTE_NAMES[rootPc]}${b.suffix}`;
      const baseMidi = 48 + rootPc;
      const chordMidis = b.intervals.map((iv) => baseMidi + iv);
      return {
        midis: chordMidis,
        duration: "w" as const,
        label: chordName,
      };
    });
  }, [currentImproDef, targetKeyPc]);

  // Active Standard (Modo Tocar)
  const activeStandard = useMemo<StandardSong>(() => {
    return (
      STANDARDS_CORPUS.find((s) => s.id === standardId) ?? STANDARDS_CORPUS[0]
    );
  }, [standardId]);

  const activeStandardLayer = useMemo(() => {
    return activeStandard.layers[standardLayer] ?? activeStandard.layers.original;
  }, [activeStandard, standardLayer]);

  const standardLeadSheetEvents = useMemo(
    () => buildStandardLeadSheetEvents(activeStandard, activeStandardLayer.chords),
    [activeStandard, activeStandardLayer]
  );

  // Start Web Audio backing track for Modo Improvisar
  const startImproBacking = () => {
    stopBackingLoop();
    const bars = currentImproDef.bars;
    const beatMs = Math.max(200, Math.round(60000 / improBpm));
    let totalBeats = 0;

    const tick = () => {
      const barIdx = Math.floor(totalBeats / 4) % bars.length;
      const beatInBar = totalBeats % 4;
      setActiveBarIdx(barIdx);
      setActiveBeatIdx(beatInBar);

      const bar = bars[barIdx];
      const rootPc = (targetKeyPc + bar.rootOffset) % 12;
      const bassMidi = 36 + rootPc;
      const chordBase = 48 + rootPc;
      const chordMidis = bar.intervals.map((iv) => chordBase + iv);

      if (improMetronomeOn) {
        playMetronomeClick(beatInBar === 0, beatInBar === 0 ? 0.24 : 0.14);
        if (beatInBar === 1 || beatInBar === 3) {
          playHiHatChick(0.07);
        }
        playRideCymbal(undefined, beatInBar === 0, 0.08);
      }
      if (improBackingOn) {
        if (beatInBar === 0) {
          playChord(chordMidis, (beatMs * 3.2) / 1000, 0.018);
          playAcousticBassNote(bassMidi, (beatMs * 0.95) / 1000, 0.28);
        } else if (beatInBar === 2) {
          playChord(chordMidis, (beatMs * 1.6) / 1000, 0.01);
          playAcousticBassNote(bassMidi + 7, (beatMs * 0.9) / 1000, 0.22);
        } else {
          const walkStep = beatInBar === 1 ? 4 : 11;
          playAcousticBassNote(bassMidi + walkStep, (beatMs * 0.85) / 1000, 0.2);
        }
      }
      totalBeats++;
    };

    tick();
    backingTimerRef.current = registerAudioInterval(tick, beatMs);
    setImproPlaying(true);
  };

  // Start Web Audio backing track for Modo Tocar (Standard)
  const startStandardBacking = () => {
    stopBackingLoop();
    const chords = activeStandardLayer.chords;
    if (chords.length === 0) return;
    const beatMs = Math.max(180, Math.round(60000 / tocarBpm));
    let totalBeats = 0;

    const tick = () => {
      const barIdx = Math.floor(totalBeats / 4) % chords.length;
      const beatInBar = totalBeats % 4;
      setActiveBarIdx(barIdx);
      setActiveBeatIdx(beatInBar);

      const ch = chords[barIdx];
      const rootPc = (activeStandard.defaultKeyRoot + ch.rootOffset) % 12;
      const bassMidi = 36 + rootPc;
      const chordMidis = ch.voicing
        .slice(1)
        .map((v) => Math.max(48, Math.min(76, 60 + activeStandard.defaultKeyRoot + v)));

      playMetronomeClick(beatInBar === 0, beatInBar === 0 ? 0.18 : 0.1);
      if (beatInBar === 1 || beatInBar === 3) playHiHatChick(0.075);
      playRideCymbal(undefined, beatInBar === 0, 0.085);

      if (beatInBar === 0) {
        if (chordMidis.length > 0) {
          playChord(chordMidis, (beatMs * 3.1) / 1000, 0.018);
        }
        playAcousticBassNote(bassMidi, (beatMs * 0.95) / 1000, 0.3);
        if (tocarSubMode === "melodia" && standardLeadSheetEvents[barIdx * 2]) {
          const melMidi = standardLeadSheetEvents[barIdx * 2].midis[0];
          if (melMidi) playPianoNote(melMidi, (beatMs * 1.8) / 1000, 0.28);
        }
      } else if (beatInBar === 2) {
        if (chordMidis.length > 0) {
          playChord(chordMidis, (beatMs * 1.4) / 1000, 0.01);
        }
        playAcousticBassNote(bassMidi + 7, (beatMs * 0.9) / 1000, 0.22);
        if (tocarSubMode === "melodia" && standardLeadSheetEvents[barIdx * 2 + 1]) {
          const melMidi = standardLeadSheetEvents[barIdx * 2 + 1].midis[0];
          if (melMidi) playPianoNote(melMidi, (beatMs * 1.8) / 1000, 0.28);
        }
      } else {
        playAcousticBassNote(
          bassMidi + (beatInBar === 1 ? 3 : 10),
          (beatMs * 0.85) / 1000,
          0.2
        );
      }

      totalBeats++;
    };

    tick();
    backingTimerRef.current = registerAudioInterval(tick, beatMs);
    setTocarPlaying(true);
  };

  const flashMsg = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 3200);
  };

  const handleToggleMasteredKey = () => {
    if (!activeConcept || !activeExercise) return;
    const k = `${activeConcept.id}::${activeExercise.id}::${targetKey}`;
    const next: MechanicalMasteryStore = {
      ...mastery,
      masteredKeys: { ...mastery.masteredKeys },
    };
    if (next.masteredKeys[k]) {
      delete next.masteredKeys[k];
      flashMsg(`Desmarcado dominio en ${targetKey}.`);
    } else {
      next.masteredKeys[k] = new Date().toISOString();
      onLogMinutes?.(5);
      flashMsg(`✓ Marcado como dominado en ${targetKey} (+5 min registrados).`);
    }
    setMastery(next);
    saveMasteryStore(next);
  };

  const handleMarkImproPracticed = () => {
    if (!activeConcept) return;
    const k = `${activeConcept.id}::${improContext}::${targetKey}`;
    const next: MechanicalMasteryStore = {
      ...mastery,
      improPracticed: {
        ...mastery.improPracticed,
        [k]: new Date().toISOString(),
      },
    };
    setMastery(next);
    saveMasteryStore(next);
    onLogMinutes?.(10);
    flashMsg(
      `✓ Improvisación en ${currentImproDef.label} (${targetKey}) marcada como practicada (+10 min).`
    );
  };

  const handleMarkStandardPracticed = () => {
    if (!activeConcept) return;
    const k = `${activeConcept.id}::${activeStandard.id}`;
    const next: MechanicalMasteryStore = {
      ...mastery,
      standardPracticed: {
        ...mastery.standardPracticed,
        [k]: new Date().toISOString(),
      },
    };
    setMastery(next);
    saveMasteryStore(next);
    onLogMinutes?.(15);
    flashMsg(
      `✓ «${activeStandard.title}» marcado como practicado con «${activeConcept.title}» (+15 min).`
    );
  };

  if (!graph || !activeConcept || !activeExercise) {
    return (
      <div className="p-8 text-center text-sm text-muted">
        Cargando Modo Mecánica / Improvisar / Tocar…
      </div>
    );
  }

  const masteredCountForCurrent = ALL_12_KEYS.filter(
    (k) => Boolean(mastery.masteredKeys[`${activeConcept.id}::${activeExercise.id}::${k}`])
  ).length;
  const isCurrentKeyMastered = Boolean(
    mastery.masteredKeys[`${activeConcept.id}::${activeExercise.id}::${targetKey}`]
  );
  const isCurrentImproPracticed = Boolean(
    mastery.improPracticed[`${activeConcept.id}::${improContext}::${targetKey}`]
  );
  const isCurrentStandardPracticed = Boolean(
    mastery.standardPracticed[`${activeConcept.id}::${activeStandard.id}`]
  );

  const activeStandardChord =
    activeStandardLayer.chords[activeBarIdx % Math.max(1, activeStandardLayer.chords.length)];

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      {/* PIPELINE HEADER + 3-STAGE FLOW BAR */}
      <div className="bg-surface border border-line rounded-2xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            {onBack && (
              <button
                type="button"
                onClick={() => {
                  stopBackingLoop();
                  onBack();
                }}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-line bg-canvas text-xs font-semibold text-ink hover:border-accent cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Volver</span>
              </button>
            )}
            <div>
              <h1 className="font-display text-xl sm:text-2xl font-semibold text-ink">
                Entrenamiento Progresivo: Mecánica → Improvisar → Tocar
              </h1>
              <p className="text-xs text-muted">
                Asimilá el concepto en C fijo, transpóngalo de oído sobre contexto armónico y aplicalo a un standard real.
              </p>
            </div>
          </div>

          {/* Instrument Quick Switcher (syncs with InstrumentContext) */}
          <div className="flex items-center gap-2">
            <label htmlFor="mech-inst-select" className="text-xs font-medium text-muted">
              Instrumento:
            </label>
            <select
              id="mech-inst-select"
              value={instrumentProfile}
              onChange={(e) => setInstrumentProfile(e.target.value as InstrumentProfile)}
              className="px-2.5 py-1.5 rounded-lg bg-canvas border border-line text-xs font-semibold text-ink cursor-pointer"
            >
              {INSTRUMENT_PROFILE_OPTIONS.map((opt) => (
                <option key={opt.id} value={opt.id}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* 3 Stage Tabs */}
        <div
          className="grid grid-cols-1 sm:grid-cols-3 gap-2"
          role="tablist"
          aria-label="Etapas del entrenamiento progresivo"
        >
          {(
            [
              {
                id: "mecanica" as const,
                step: "1",
                title: "Modo Mecánica",
                desc: "Partitura fija en C · Transponé mentalmente",
                icon: Compass,
              },
              {
                id: "improvisar" as const,
                step: "2",
                title: "Modo Improvisar",
                desc: "Solo contexto armónico + Backing Track",
                icon: Radio,
              },
              {
                id: "tocar" as const,
                step: "3",
                title: "Modo Tocar (Standards)",
                desc: "Aplicalo a 10 standards reales del corpus",
                icon: Music2,
              },
            ]
          ).map((tab) => {
            const Icon = tab.icon;
            const active = stage === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setStage(tab.id)}
                className={`p-3 rounded-xl border text-left transition-colors cursor-pointer flex items-start gap-3 ${
                  active
                    ? "bg-accent text-white border-accent shadow-sm"
                    : "bg-canvas text-ink border-line hover:border-accent"
                }`}
              >
                <div
                  className={`p-2 rounded-lg shrink-0 ${
                    active ? "bg-white/20 text-white" : "bg-surface text-accent border border-line"
                  }`}
                >
                  <Icon className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-bold">
                    {tab.step}. {tab.title}
                  </div>
                  <div
                    className={`text-[11px] mt-0.5 ${
                      active ? "text-white/85" : "text-muted"
                    }`}
                  >
                    {tab.desc}
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        {/* Cascading Curriculum Filters (Nivel · Área 10 · Subcategoría 48 · Perfil Instrumental) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 pt-2 border-t border-line">
          <select
            aria-label="Filtrar por nivel curricular"
            value={levelFilter}
            onChange={(e) => setLevelFilter(e.target.value as CurriculumLevel | "all")}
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
            aria-label="Filtrar por área curricular"
            value={areaFilter}
            onChange={(e) => setAreaFilter(e.target.value as CurriculumAreaId | "all")}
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
            aria-label="Filtrar por subcategoría curricular"
            value={subFilter}
            onChange={(e) => setSubFilter(e.target.value)}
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
            aria-label="Perfil instrumental"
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

        {/* Shared Concept + Variant + Target Key Selector Strip */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 pt-2 border-t border-line">
          <div className="md:col-span-5 space-y-1">
            <label className="text-[11px] font-semibold uppercase tracking-wider text-muted flex items-center justify-between">
              <span>
                Concepto ({filteredConcepts.length}/{graph.nodes.length})
                {activeConcept.levelOrder ? ` · Paso #${activeConcept.levelOrder}` : ""}
              </span>
              {onOpenConcept && (
                <button
                  type="button"
                  onClick={() => onOpenConcept(activeConcept.id)}
                  className="text-accent hover:underline normal-case font-semibold cursor-pointer"
                >
                  Ver ficha →
                </button>
              )}
            </label>
            <div className="flex gap-1.5">
              <div className="relative w-32 shrink-0">
                <Search className="w-3 h-3 text-muted absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={conceptQuery}
                  onChange={(e) => setConceptQuery(e.target.value)}
                  placeholder="Filtrar…"
                  aria-label="Filtrar conceptos"
                  className="w-full pl-7 pr-2 py-1.5 text-xs bg-canvas border border-line rounded-lg text-ink"
                />
              </div>
              <select
                value={activeConcept.id}
                onChange={(e) => setConceptId(e.target.value)}
                aria-label="Seleccionar concepto"
                className="flex-1 min-w-0 px-2.5 py-1.5 text-xs font-semibold bg-canvas border border-line rounded-lg text-ink"
              >
                {filteredConcepts.map((n) => (
                  <option key={n.id} value={n.id}>
                    #{String(n.levelOrder ?? 0).padStart(2, "0")} {n.title} ({CONCEPT_CATEGORY_V2_META[n.category].shortLabel})
                  </option>
                ))}
              </select>
            </div>
            <p className="text-[11px] text-muted bg-canvas border border-line/70 rounded-lg px-2.5 py-1.5 mt-1">
              {getInstrumentHintForConcept(activeConcept, instrumentProfile)}
            </p>
          </div>

          <div className="md:col-span-4 space-y-1">
            <label className="text-[11px] font-semibold uppercase tracking-wider text-muted">
              Fuente / Variante ({activeConcept.sourceExercises.length})
            </label>
            <select
              value={activeExercise.id}
              onChange={(e) => setExerciseId(e.target.value)}
              aria-label="Seleccionar fuente o variante"
              className="w-full px-2.5 py-1.5 text-xs font-semibold bg-canvas border border-line rounded-lg text-ink"
            >
              {activeConcept.sourceExercises.map((ex) => (
                <option key={ex.id} value={ex.id}>
                  {ex.isFeatured ? "★ " : ""}
                  {ex.authorName || ex.sourceId} — {(ex.sourceTitle || activeConcept.title).slice(0, 32)}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-3 space-y-1">
            <label className="text-[11px] font-semibold uppercase tracking-wider text-muted">
              Tonalidad objetivo
            </label>
            <div className="flex items-center gap-2">
              <select
                value={targetKey}
                onChange={(e) => {
                  const nextK = e.target.value as KeyName;
                  setTargetKey(nextK);
                  setActiveKeyPc(keyNameToPc(nextK));
                }}
                aria-label="Seleccionar tonalidad objetivo"
                className="flex-1 px-2.5 py-1.5 text-xs font-bold bg-accent-soft text-accent border border-accent/40 rounded-lg"
              >
                {ALL_12_KEYS.map((k) => (
                  <option key={k} value={k}>
                    {k} {mastery.masteredKeys[`${activeConcept.id}::${activeExercise.id}::${k}`] ? "✓" : ""}
                  </option>
                ))}
              </select>
              <span className="text-[11px] font-mono text-muted shrink-0">
                {masteredCountForCurrent}/12
              </span>
            </div>
          </div>
        </div>
      </div>

      {toast && (
        <div className="px-4 py-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center gap-2">
          <Check className="w-4 h-4 shrink-0" />
          <span>{toast}</span>
        </div>
      )}

      {/* ==================================================================== */}
      {/* STAGE 1: MODO MECÁNICA (FIXED-C REFERENCE, NO AUTO-TRANSPOSITION)     */}
      {/* ==================================================================== */}
      {stage === "mecanica" && (
        <div className="space-y-5">
          {/* 12 Target Key Buttons with Mastery Checkmarks */}
          <div className="bg-surface border border-line rounded-2xl p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-lg font-semibold text-ink">
                  Elegí la Tonalidad Objetivo (la partitura de referencia queda fija en C)
                </h2>
                <p className="text-xs text-muted">
                  Tu misión: leer la fórmula escrita en <strong>{isMinorConcept ? "C menor" : "C mayor"}</strong> y tocarla mentalmente en{" "}
                  <strong className="text-accent">{targetKey}</strong> sin ayuda visual.
                </p>
              </div>
              <button
                type="button"
                onClick={handleToggleMasteredKey}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold border cursor-pointer transition-colors ${
                  isCurrentKeyMastered
                    ? "bg-emerald-600 text-white border-emerald-600"
                    : "bg-canvas text-ink border-line hover:border-emerald-500"
                }`}
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>
                  {isCurrentKeyMastered
                    ? `Dominado en ${targetKey}`
                    : `Marcar dominado en ${targetKey}`}
                </span>
              </button>
            </div>

            {fixedCAdapted.wasTranslated && fixedCAdapted.badgeLabel && (
              <div className="px-3 py-2 rounded-lg bg-accent-soft border border-accent/30 text-accent text-xs font-semibold flex items-center gap-2">
                <Sparkles className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>{fixedCAdapted.badgeLabel}</span>
              </div>
            )}

            <div
              className="grid grid-cols-6 sm:grid-cols-12 gap-1.5"
              role="radiogroup"
              aria-label="Tonalidad objetivo en Modo Mecánica"
            >
              {ALL_12_KEYS.map((k) => {
                const active = targetKey === k;
                const done = Boolean(
                  mastery.masteredKeys[`${activeConcept.id}::${activeExercise.id}::${k}`]
                );
                return (
                  <button
                    key={k}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => {
                      setTargetKey(k);
                      setActiveKeyPc(keyNameToPc(k));
                      setRevealTransposition(false);
                    }}
                    className={`py-2 rounded-lg text-xs font-bold border cursor-pointer transition-colors relative ${
                      active
                        ? "bg-accent text-white border-accent shadow-xs"
                        : done
                        ? "bg-emerald-50 text-emerald-800 border-emerald-300"
                        : "bg-canvas text-ink border-line hover:border-accent"
                    }`}
                  >
                    <span>{k}</span>
                    {done && (
                      <span className="ml-0.5 text-[10px]" aria-label="dominado">
                        ✓
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* FIXED-C REFERENCE SCORE CARD */}
          <div className="bg-surface border border-line rounded-2xl p-5 sm:p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-3">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="px-2.5 py-0.5 rounded-md bg-ink text-white text-xs font-bold">
                    REFERENCIA FIJA EN {isMinorConcept ? "C MENOR" : "C MAYOR"} (NO AUTO-TRANSPONE)
                  </span>
                  <span className="px-2.5 py-0.5 rounded-md bg-accent-soft text-accent text-xs font-bold">
                    Objetivo: tocar en {targetKey}
                  </span>
                </div>
                <p className="text-xs text-muted">
                  Fuente: <strong>{activeExercise.authorName}</strong> — {activeExercise.sourceTitle}
                  {activeExercise.pageRef ? ` (${activeExercise.pageRef})` : ""} · El botón ▶ Escuchar reproduce la referencia en C.
                </p>
              </div>

              {/* Hard Mode Controls */}
              <div className="flex flex-wrap items-center gap-2">
                <label className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-canvas border border-line text-xs font-semibold text-ink cursor-pointer">
                  <input
                    type="checkbox"
                    checked={hardMode}
                    onChange={(e) => {
                      const on = e.target.checked;
                      setHardMode(on);
                      if (!on) {
                        setScoreHiddenByHardMode(false);
                        setHardCountdown(null);
                      }
                    }}
                    className="accent-rose-600 cursor-pointer"
                  />
                  <Flame className="w-3.5 h-3.5 text-rose-600" />
                  <span>Modo difícil</span>
                </label>

                {hardMode && (
                  <>
                    <select
                      value={hardModeSeconds}
                      onChange={(e) => setHardModeSeconds(Number(e.target.value))}
                      aria-label="Segundos antes de ocultar partitura"
                      className="px-2 py-1.5 rounded-lg bg-canvas border border-line text-xs font-semibold text-ink"
                    >
                      <option value={3}>3 seg</option>
                      <option value={5}>5 seg</option>
                      <option value={8}>8 seg</option>
                      <option value={12}>12 seg</option>
                    </select>
                    <button
                      type="button"
                      onClick={() => {
                        setScoreHiddenByHardMode(false);
                        setHardCountdown(hardModeSeconds);
                      }}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold cursor-pointer"
                    >
                      <Timer className="w-3.5 h-3.5" />
                      <span>
                        {hardCountdown !== null
                          ? `Ocultando en ${hardCountdown}s…`
                          : "Memorizar y ocultar"}
                      </span>
                    </button>
                  </>
                )}
              </div>
            </div>

            {scoreHiddenByHardMode ? (
              <div className="p-10 rounded-xl bg-canvas border border-dashed border-rose-300 text-center space-y-3">
                <EyeOff className="w-8 h-8 text-rose-500 mx-auto" />
                <div className="space-y-1">
                  <h3 className="font-display text-base font-semibold text-ink">
                    Partitura oculta (Modo difícil activo)
                  </h3>
                  <p className="text-xs text-muted">
                    Tocá «{activeConcept.title}» de memoria en <strong className="text-accent">{targetKey}</strong> y luego verificá revelando la transposición.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setScoreHiddenByHardMode(false)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-surface border border-line text-xs font-semibold text-ink hover:border-accent cursor-pointer"
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>Volver a mostrar referencia en C</span>
                </button>
              </div>
            ) : (
              <div className="rounded-xl border border-line bg-canvas p-3">
                <AdaptiveInstrumentScore
                  events={fixedCEvents}
                  concertRootPc={0}
                  keySignature="C"
                  timeSignature="4/4"
                  barsPerSystem={2}
                  defaultBpm={activeExercise.defaultTempo ?? 96}
                  defaultLoop={true}
                  showInteractiveInstrument={true}
                />
              </div>
            )}

            {activeExercise.notesText && (
              <p className="text-xs text-muted bg-canvas border border-line rounded-xl p-3.5 leading-relaxed">
                <strong className="text-ink">Consigna de práctica:</strong> {activeExercise.notesText}
              </p>
            )}

            {/* REVEAL TRANSPOSITION + FLOW BUTTONS */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-line">
              <button
                type="button"
                onClick={() => setRevealTransposition((v) => !v)}
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold border cursor-pointer transition-colors ${
                  revealTransposition
                    ? "bg-amber-100 border-amber-400 text-amber-950"
                    : "bg-canvas border-line text-ink hover:border-accent"
                }`}
              >
                {revealTransposition ? (
                  <EyeOff className="w-4 h-4" />
                ) : (
                  <Eye className="w-4 h-4 text-accent" />
                )}
                <span>
                  {revealTransposition
                    ? `Ocultar transposición en ${targetKey}`
                    : `👁️ Revelar transposición en ${targetKey}`}
                </span>
              </button>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setStage("improvisar")}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer"
                >
                  <Play className="w-3.5 h-3.5" />
                  <span>Improvisar sobre esto →</span>
                </button>
                <button
                  type="button"
                  onClick={() => setStage("tocar")}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-accent hover:bg-accent-hover text-white text-xs font-semibold cursor-pointer"
                >
                  <Music2 className="w-3.5 h-3.5" />
                  <span>Aplicar a standard →</span>
                </button>
              </div>
            </div>
          </div>

          {/* REVEALED TRANSPOSITION COMPARISON PANEL */}
          {revealTransposition && (
            <div className="bg-amber-50/60 border border-amber-300 rounded-2xl p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="font-display text-base font-semibold text-amber-950 flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-amber-600" />
                    <span>Chequeo: Versión transpuesta a {targetKey}</span>
                  </h3>
                  <p className="text-xs text-amber-900">
                    Usá el botón ▶ Escuchar de esta partitura para oír y comparar el resultado real en <strong>{targetKey}</strong>.
                  </p>
                </div>
              </div>

              <div className="rounded-xl border border-amber-200 bg-white p-3">
                <AdaptiveInstrumentScore
                  events={revealedTargetEvents}
                  concertRootPc={targetKeyPc}
                  keySignature={targetKey}
                  timeSignature="4/4"
                  barsPerSystem={2}
                  defaultBpm={activeExercise.defaultTempo ?? 96}
                  defaultLoop={true}
                  showInteractiveInstrument={true}
                />
              </div>
            </div>
          )}
        </div>
      )}

      {/* ==================================================================== */}
      {/* STAGE 2: MODO IMPROVISAR (HARMONIC CONTEXT + WEB AUDIO BACKING)       */}
      {/* ==================================================================== */}
      {stage === "improvisar" && (
        <div className="space-y-5">
          <div className="bg-surface border border-line rounded-2xl p-5 sm:p-6 space-y-5">
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-line pb-4">
              <div>
                <h2 className="font-display text-lg font-semibold text-ink flex items-center gap-2">
                  <Radio className="w-5 h-5 text-emerald-600" />
                  <span>Modo Improvisar · «{activeConcept.title}» en {targetKey}</span>
                </h2>
                <p className="text-xs text-muted mt-0.5">
                  La célula melódica está oculta por defecto para que improvises de oído sobre el contexto armónico elegido.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleMarkImproPracticed}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold border cursor-pointer ${
                    isCurrentImproPracticed
                      ? "bg-emerald-600 text-white border-emerald-600"
                      : "bg-canvas text-ink border-line hover:border-emerald-500"
                  }`}
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>
                    {isCurrentImproPracticed ? "Practicado ✓" : "Marcar practicado"}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => setStage("tocar")}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-accent hover:bg-accent-hover text-white text-xs font-semibold cursor-pointer"
                >
                  <Music2 className="w-3.5 h-3.5" />
                  <span>Aplicar a standard →</span>
                </button>
              </div>
            </div>

            {/* 5 Harmonic Context Selector Buttons */}
            <div className="flex flex-wrap gap-2" role="tablist" aria-label="Contexto armónico">
              {(Object.keys(IMPRO_CONTEXTS) as ImproContextId[]).map((cid) => {
                const active = improContext === cid;
                return (
                  <button
                    key={cid}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => {
                      stopBackingLoop();
                      setImproContext(cid);
                      setImproBpm(IMPRO_CONTEXTS[cid].defaultBpm);
                      setActiveBarIdx(0);
                    }}
                    className={`px-3.5 py-2 rounded-xl text-xs font-semibold border cursor-pointer transition-colors ${
                      active
                        ? "bg-ink text-white border-ink"
                        : "bg-canvas text-ink border-line hover:border-accent"
                    }`}
                  >
                    {IMPRO_CONTEXTS[cid].label}
                  </button>
                );
              })}
            </div>

            {/* Web Audio Backing + Metronome Transport */}
            <div className="p-4 rounded-xl bg-canvas border border-line flex flex-wrap items-center justify-between gap-4">
              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={improPlaying ? stopBackingLoop : startImproBacking}
                  className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold cursor-pointer ${
                    improPlaying
                      ? "bg-rose-600 hover:bg-rose-700 text-white"
                      : "bg-emerald-600 hover:bg-emerald-700 text-white"
                  }`}
                >
                  {improPlaying ? (
                    <>
                      <Square className="w-3.5 h-3.5" />
                      <span>Detener acompañamiento</span>
                    </>
                  ) : (
                    <>
                      <Play className="w-3.5 h-3.5" />
                      <span>Iniciar Backing + Metrónomo</span>
                    </>
                  )}
                </button>

                <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-surface border border-line text-xs">
                  <span className="font-semibold text-muted">BPM:</span>
                  <input
                    type="range"
                    min={60}
                    max={210}
                    value={improBpm}
                    onChange={(e) => setImproBpm(Number(e.target.value))}
                    aria-label="Tempo de improvisación en BPM"
                    className="w-24 accent-accent cursor-pointer"
                  />
                  <span className="font-mono font-bold text-ink w-8 tabular-nums">
                    {improBpm}
                  </span>
                </div>

                <label className="inline-flex items-center gap-1.5 text-xs font-medium text-ink cursor-pointer">
                  <input
                    type="checkbox"
                    checked={improMetronomeOn}
                    onChange={(e) => setImproMetronomeOn(e.target.checked)}
                    className="accent-accent"
                  />
                  <span>Metrónomo + Ride</span>
                </label>

                <label className="inline-flex items-center gap-1.5 text-xs font-medium text-ink cursor-pointer">
                  <input
                    type="checkbox"
                    checked={improBackingOn}
                    onChange={(e) => setImproBackingOn(e.target.checked)}
                    className="accent-accent"
                  />
                  <span>Acordes + Walking Bass</span>
                </label>
              </div>

              <button
                type="button"
                onClick={() => setShowCellInImpro((v) => !v)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-surface border border-line text-xs font-semibold text-ink hover:border-accent cursor-pointer"
              >
                {showCellInImpro ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5 text-accent" />}
                <span>{showCellInImpro ? "Ocultar célula" : "Mostrar célula"}</span>
              </button>
            </div>

            {/* Live Chord Grid */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs text-muted">
                <span>{currentImproDef.subtitle}</span>
                {improPlaying && (
                  <span className="font-mono font-bold text-emerald-700">
                    Compás {activeBarIdx + 1} · Pulso {activeBeatIdx + 1}/4
                  </span>
                )}
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {currentImproDef.bars.map((bar, idx) => {
                  const rootPc = (targetKeyPc + bar.rootOffset) % 12;
                  const chordName = `${NOTE_NAMES[rootPc]}${bar.suffix}`;
                  const isNow = improPlaying && activeBarIdx === idx;
                  return (
                    <div
                      key={bar.bar}
                      className={`p-3.5 rounded-xl border transition-all ${
                        isNow
                          ? "bg-emerald-50 border-emerald-500 ring-2 ring-emerald-300"
                          : "bg-canvas border-line"
                      }`}
                    >
                      <div className="flex items-center justify-between text-[11px] text-muted">
                        <span>c.{bar.bar}</span>
                        <span className="font-mono">{bar.degree}</span>
                      </div>
                      <div className="font-display text-lg font-bold text-ink mt-1">
                        {chordName}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Harmonic Context Score (VexFlow) */}
            <div className="space-y-1.5">
              <h3 className="text-xs font-bold uppercase tracking-wider text-muted">
                Partitura del contexto armónico ({currentImproDef.label} en {targetKey})
              </h3>
              <div className="rounded-xl border border-line bg-canvas p-3">
                <AdaptiveInstrumentScore
                  events={improHarmonyScoreEvents}
                  concertRootPc={targetKeyPc}
                  keySignature={targetKey}
                  timeSignature="4/4"
                  barsPerSystem={4}
                  defaultBpm={improBpm}
                  defaultLoop={true}
                  showInteractiveInstrument={false}
                />
              </div>
            </div>

            {/* Optional Consultable Cell (Hidden by Default!) */}
            {showCellInImpro && (
              <div className="p-4 rounded-xl bg-blue-50/60 border border-blue-200 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-blue-950">
                    Consulta rápida: Célula «{activeConcept.title}» ({activeExercise.authorName}) en {targetKey}
                  </span>
                  <span className="text-[11px] text-blue-800">
                    Cerrala para volver a improvisar de oído
                  </span>
                </div>
                <div className="rounded-lg bg-white border border-blue-200 p-2">
                  <AdaptiveInstrumentScore
                    events={revealedTargetEvents}
                    concertRootPc={targetKeyPc}
                    keySignature={targetKey}
                    timeSignature="4/4"
                    barsPerSystem={2}
                    defaultBpm={improBpm}
                    showInteractiveInstrument={false}
                  />
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ==================================================================== */}
      {/* STAGE 3: MODO TOCAR (APLICAR A STANDARD REAL DE STANDARDS_CORPUS)     */}
      {/* ==================================================================== */}
      {stage === "tocar" && (
        <div className="space-y-5">
          <div className="bg-surface border border-line rounded-2xl p-5 sm:p-6 space-y-5">
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-line pb-4">
              <div>
                <h2 className="font-display text-lg font-semibold text-ink flex items-center gap-2">
                  <Music2 className="w-5 h-5 text-accent" />
                  <span>Modo Tocar · Aplicar «{activeConcept.title}» a un Standard Real</span>
                </h2>
                <p className="text-xs text-muted mt-0.5">
                  Conectado al corpus de {STANDARDS_CORPUS.length} standards con capas de armonía original, Mark Levine, Barry Harris y Voice Leading.
                </p>
              </div>

              <button
                type="button"
                onClick={handleMarkStandardPracticed}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold border cursor-pointer ${
                  isCurrentStandardPracticed
                    ? "bg-emerald-600 text-white border-emerald-600"
                    : "bg-canvas text-ink border-line hover:border-emerald-500"
                }`}
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>
                  {isCurrentStandardPracticed
                    ? "Standard practicado ✓"
                    : "Marcar standard practicado"}
                </span>
              </button>
            </div>

            {/* Standard Picker + Layer Picker + Mode Switcher */}
            <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
              <div className="md:col-span-5 space-y-1">
                <label className="text-[11px] font-semibold uppercase tracking-wider text-muted">
                  Elegir Standard ({STANDARDS_CORPUS.length})
                </label>
                <select
                  value={activeStandard.id}
                  onChange={(e) => {
                    stopBackingLoop();
                    const nextSong =
                      STANDARDS_CORPUS.find((s) => s.id === e.target.value) ??
                      STANDARDS_CORPUS[0];
                    setStandardId(nextSong.id);
                    setTocarBpm(nextSong.defaultBpm);
                    setActiveBarIdx(0);
                  }}
                  aria-label="Elegir standard de jazz"
                  className="w-full px-3 py-2 text-xs font-bold bg-canvas border border-line rounded-lg text-ink"
                >
                  {STANDARDS_CORPUS.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.title} ({s.style} · {s.defaultKeyName})
                    </option>
                  ))}
                </select>
              </div>

              <div className="md:col-span-4 space-y-1">
                <label className="text-[11px] font-semibold uppercase tracking-wider text-muted">
                  Capa armónica del standard
                </label>
                <select
                  value={standardLayer}
                  onChange={(e) => {
                    stopBackingLoop();
                    setStandardLayer(e.target.value as ReharmonizationLayerId);
                  }}
                  aria-label="Capa armónica del standard"
                  className="w-full px-3 py-2 text-xs font-semibold bg-canvas border border-line rounded-lg text-ink"
                >
                  <option value="original">Original / Real Book</option>
                  <option value="levine">Mark Levine (Sustituciones)</option>
                  <option value="barry_harris">Barry Harris (6ª Disminuida)</option>
                  <option value="voice_leading">Voice Leading / Ted Greene</option>
                </select>
              </div>

              <div className="md:col-span-3 space-y-1">
                <label className="text-[11px] font-semibold uppercase tracking-wider text-muted">
                  Modalidad de práctica
                </label>
                <div className="grid grid-cols-2 gap-1 p-1 rounded-lg bg-canvas border border-line">
                  <button
                    type="button"
                    onClick={() => setTocarSubMode("melodia")}
                    className={`py-1 rounded text-[11px] font-semibold cursor-pointer ${
                      tocarSubMode === "melodia"
                        ? "bg-accent text-white"
                        : "text-muted hover:text-ink"
                    }`}
                  >
                    Con melodía
                  </button>
                  <button
                    type="button"
                    onClick={() => setTocarSubMode("improvisar")}
                    className={`py-1 rounded text-[11px] font-semibold cursor-pointer ${
                      tocarSubMode === "improvisar"
                        ? "bg-accent text-white"
                        : "text-muted hover:text-ink"
                    }`}
                  >
                    Improvisar
                  </button>
                </div>
              </div>
            </div>

            {/* Standard Info + Live Backing Transport */}
            <div className="p-4 rounded-xl bg-canvas border border-line flex flex-wrap items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="font-bold text-ink">{activeStandard.title}</span>
                  <span className="text-muted">· {activeStandard.composer} ({activeStandard.year})</span>
                  <span className="px-2 py-0.5 rounded bg-surface border border-line text-[11px] font-semibold text-accent">
                    {activeStandard.form}
                  </span>
                </div>
                <p className="text-xs text-muted">{activeStandardLayer.keyPedagogy}</p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={tocarPlaying ? stopBackingLoop : startStandardBacking}
                  className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold cursor-pointer ${
                    tocarPlaying
                      ? "bg-rose-600 hover:bg-rose-700 text-white"
                      : "bg-accent hover:bg-accent-hover text-white"
                  }`}
                >
                  {tocarPlaying ? (
                    <>
                      <Square className="w-3.5 h-3.5" />
                      <span>Detener standard</span>
                    </>
                  ) : (
                    <>
                      <Volume2 className="w-3.5 h-3.5" />
                      <span>
                        {tocarSubMode === "melodia"
                          ? "Tocar melodía + base"
                          : "Play base para improvisar"}
                      </span>
                    </>
                  )}
                </button>

                <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-surface border border-line text-xs">
                  <span className="text-muted font-semibold">BPM:</span>
                  <input
                    type="range"
                    min={64}
                    max={240}
                    value={tocarBpm}
                    onChange={(e) => setTocarBpm(Number(e.target.value))}
                    aria-label="BPM del standard"
                    className="w-20 accent-accent cursor-pointer"
                  />
                  <span className="font-mono font-bold text-ink w-8 tabular-nums">
                    {tocarBpm}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => setShowCellInTocar((v) => !v)}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-surface border border-line text-xs font-semibold text-ink hover:border-accent cursor-pointer"
                >
                  <Layers className="w-3.5 h-3.5 text-accent" />
                  <span>{showCellInTocar ? "Ocultar concepto" : "Ver célula del concepto"}</span>
                </button>
              </div>
            </div>

            {/* Lead Sheet VexFlow Score (Melody + Chords) */}
            <div className="space-y-1.5">
              <h3 className="text-xs font-bold uppercase tracking-wider text-muted">
                {tocarSubMode === "melodia"
                  ? `Melodía guía + cifrado de «${activeStandard.title}»`
                  : `Guía armónica para improvisar sobre «${activeStandard.title}»`}
              </h3>
              <div className="rounded-xl border border-line bg-canvas p-3">
                <AdaptiveInstrumentScore
                  events={standardLeadSheetEvents}
                  concertRootPc={activeStandard.defaultKeyRoot}
                  keySignature={NOTE_NAMES[activeStandard.defaultKeyRoot] ?? "C"}
                  timeSignature={activeStandard.timeSignature}
                  barsPerSystem={4}
                  defaultBpm={tocarBpm}
                  defaultLoop={true}
                  showInteractiveInstrument={true}
                />
              </div>
            </div>

            {/* Bar-by-bar Concept Application Map over Standard Chords */}
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-xs font-bold uppercase tracking-wider text-ink">
                  Cómo aplicar «{activeConcept.title}» sobre cada compás de «{activeStandard.title}»
                </h3>
                {activeStandardChord && (
                  <span className="text-xs text-accent font-semibold">
                    Foco actual: {activeStandardChord.chordName} → {activeStandardChord.scaleSuggestion}
                  </span>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                {activeStandardLayer.chords.map((ch, idx) => {
                  const isNow = tocarPlaying && activeBarIdx === idx;
                  const chordDisplay = getTransposedChordName(
                    ch.rootOffset,
                    activeStandard.defaultKeyRoot,
                    ch.suffix,
                    ch.bassOffset
                  );
                  return (
                    <div
                      key={`${ch.measure}-${idx}`}
                      className={`p-3 rounded-xl border space-y-1 transition-all ${
                        isNow
                          ? "bg-accent-soft border-accent ring-2 ring-accent/40"
                          : "bg-canvas border-line"
                      }`}
                    >
                      <div className="flex items-center justify-between text-[11px] text-muted">
                        <span>Compás {ch.measure}</span>
                        <span className="font-mono font-semibold text-accent">
                          {ch.degree}
                        </span>
                      </div>
                      <div className="font-display text-base font-bold text-ink">
                        {chordDisplay}
                      </div>
                      <div className="text-[11px] font-semibold text-emerald-700">
                        Aplicá «{activeConcept.title}» en {ch.scaleSuggestion}
                      </div>
                      <p className="text-[11px] text-muted leading-snug">
                        {ch.harmonicAnalysis}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>

            {showCellInTocar && (
              <div className="p-4 rounded-xl bg-blue-50/60 border border-blue-200 space-y-2">
                <div className="text-xs font-bold text-blue-950">
                  Célula de referencia en C: «{activeConcept.title}» ({activeExercise.authorName})
                </div>
                <div className="rounded-lg bg-white border border-blue-200 p-2">
                  <AdaptiveInstrumentScore
                    events={fixedCEvents}
                    concertRootPc={0}
                    keySignature="C"
                    timeSignature="4/4"
                    barsPerSystem={2}
                    defaultBpm={tocarBpm}
                    showInteractiveInstrument={false}
                  />
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
