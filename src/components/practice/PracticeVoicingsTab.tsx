// src/components/practice/PracticeVoicingsTab.tsx

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Download, Pause, Play, Volume2 } from "lucide-react";
import {
  CHORD_PRESETS,
  NOTE_NAMES,
  NOTE_NAMES_ES,
  SCALE_PRESETS,
  STOP_ALL_AUDIO_EVENT,
  playBassNote,
  playChord,
  playPianoNote,
  startChordDrone,
  stopAllAudio,
  stopDrone,
} from "../../lib/audio";
import type { PracticeConfig as LegacyPracticeConfig } from "../../lib/data";
import type { InstrumentProfile } from "../../context/InstrumentContext";
import type { PracticeConfig } from "../../context/PracticeContext";
import {
  generatePianoSequence,
  type PatternType,
  type PianoStep,
} from "../../lib/pianoEngine";
import {
  generateFretboardPattern,
  TUNINGS,
  type BassFingeringStyle,
  type BassHarmonyPreset,
  type FingeringSystem,
  type GuitarStringSet,
  type GuitarVoicingFamily,
  type InstrumentPreset,
} from "../../lib/fretboardEngine";
import { downloadSequenceAsMidi } from "../../lib/midiExporter";
import { Piano88, type HandDisplay, type PianoLabelMode } from "../Piano88";
import FretboardVisualizer from "../FretboardVisualizer";
import { UniversalVoicingLab } from "../UniversalVoicingLab";
import { PitchConstellationSVG } from "../PitchConstellationSVG";
import { PianoFingeringPanel } from "../PianoFingeringPanel";
import { GoodrickCyclesPanel } from "../GoodrickCyclesPanel";
import { ChordFlashcardGym } from "../ChordFlashcardGym";
import { DropVoicingLab } from "../DropVoicingLab";
import { PedagogicalHeader } from "../PedagogicalHeader";
import { AdaptiveInstrumentScore, type AdaptiveScoreEvent } from "../AdaptiveInstrumentScore";
import { buildScalePassageMidis, solveOptimalFingering } from "../../lib/pianoFingeringHelper";
import {
  BASE_CHORD_OPTIONS,
  CARDINALITY_FILTERS,
  SCALES_CATALOG,
  TRAVERSAL_MODE_OPTIONS,
  buildTraversalEvents,
  classifyMelodicEnergy,
  filterScalesCatalog,
  rotateScaleIntervals,
  type BaseChordQuality,
  type ScaleCardinalityFilter,
  type TraversalModeId,
} from "../../data/scalesAndTraversalsCatalog";

export type VoicingToolId =
  | "universal"
  | "piano88"
  | "diapason"
  | "goodrick"
  | "fingering"
  | "flashcards"
  | "drop_legacy";

export type PianoVoicingMode = NonNullable<LegacyPracticeConfig["pianoVoicingMode"]>;
export type PianoScaleApproach = NonNullable<LegacyPracticeConfig["pianoScaleApproach"]>;

const MOVEMENT_PATTERN_OPTIONS: Array<{ id: PatternType; label: string }> = [
  { id: "linear_up_down", label: "Lineal (sube y baja)" },
  { id: "thirds_step_up_down", label: "Terceras paso a paso" },
  { id: "thirds_all_up_then_down", label: "Terceras en bloque" },
  { id: "broken_chords_up_down", label: "Acordes quebrados" },
];

const FRET_INSTRUMENT_OPTIONS: Array<{ id: InstrumentPreset; label: string }> = [
  { id: "guitar_6", label: "Guitarra 6 cuerdas" },
  { id: "guitar_7", label: "Guitarra 7 cuerdas" },
  { id: "drop_d", label: "Guitarra Drop D" },
  { id: "bass_4", label: "Bajo 4 cuerdas" },
  { id: "bass_5", label: "Bajo 5 cuerdas" },
];

const FRET_SYSTEM_OPTIONS: Array<{ id: FingeringSystem; label: string }> = [
  { id: "all_neck", label: "Todo el mástil" },
  { id: "pos_1", label: "Posición 1 (Vertical)" },
  { id: "pos_2", label: "Posición 2 (Vertical)" },
  { id: "pos_3", label: "Posición 3 (Vertical)" },
  { id: "pos_4", label: "Posición 4 (Vertical)" },
  { id: "pos_5", label: "Posición 5 (Vertical)" },
  { id: "pos_6", label: "Posición 6 (Vertical)" },
  { id: "pos_7", label: "Posición 7 (Vertical)" },
  { id: "horiz_1", label: "Horizontal (1 cuerda)" },
  { id: "horiz_2", label: "Horizontal (2 cuerdas)" },
  { id: "set_1234", label: "Set cuerdas 1-2-3-4" },
  { id: "set_2345", label: "Set cuerdas 2-3-4-5" },
  { id: "set_3456", label: "Set cuerdas 3-4-5-6" },
  { id: "diag_tl_br", label: "Diagonal ↘ (Arriba-izq → Abajo-der)" },
  { id: "diag_tr_bl", label: "Diagonal ↙ (Arriba-der → Abajo-izq)" },
  { id: "bass_low_pos", label: "Bajo · Posición grave" },
  { id: "bass_octaves", label: "Bajo · Conexión de octavas" },
];

const PIANO_VOICING_OPTIONS: Array<{ id: PianoVoicingMode; label: string; tip: string }> = [
  { id: "standard", label: "Bloque cerrado", tip: "Posición fundamental compacta en mano derecha." },
  { id: "drop2", label: "Drop 2 (LH/RH)", tip: "2ª voz desde arriba baja 1 octava a la mano izquierda." },
  { id: "drop3", label: "Drop 3", tip: "3ª voz desde arriba baja 1 octava ampliando el rango." },
  { id: "lh_rh_split", label: "Reparto LH + RH", tip: "Fundamental y 5ª en LH, tétrada/tensiones en RH." },
  { id: "shell", label: "Shell (1–3–7)", tip: "Esqueleto armónico esencial en mano izquierda (LH)." },
  { id: "rootless_a", label: "Rootless Pos. A", tip: "Sin fundamental (3–5–7–9) en registro medio (Bill Evans)." },
  { id: "rootless_b", label: "Rootless Pos. B", tip: "Sin fundamental invertida (7–9–3–5) en registro medio." },
  { id: "moody", label: "Paleta de Moody", tip: "Armonización amplia sobre el bajo con conducción mínima." },
];

const PIANO_SCALE_APPROACH_OPTIONS: Array<{ id: PianoScaleApproach; label: string; tip: string }> = [
  { id: "one_hand", label: "1 Mano (Sol)", tip: "Solo mano derecha en Clave de Sol, sin repetir la nota pivote." },
  { id: "two_hands_parallel", label: "2 Manos · Octavas Paralelas", tip: "MD (C4→C5→C4) + MI una octava abajo (C3→C4→C3)." },
  { id: "parallel_tenths", label: "2 Manos · Paralelo a 10ªs", tip: "MI arranca en tónica grave y MD una 10ª diatónica arriba." },
  { id: "two_hands_contrary", label: "2 Manos · Movimiento Contrario", tip: "MD sube mientras MI baja en espejo simétrico diatónico." },
  { id: "canon_2beats", label: "2 Manos · Canon (Desfase 2 tiempos)", tip: "MD inicia en tiempo 1; MI entra 2 tiempos después tras silencio de blanca." },
  { id: "cross_speed_2_1", label: "2 Manos · Velocidad Cruzada (2:1)", tip: "MD toca 2 octavas en corcheas mientras MI toca 1 octava en negras." },
];

type ScoreDur = "w" | "h" | "q" | "8" | "16";

function durationToBeatsLocal(dur?: string): number {
  if (dur === "w") return 4;
  if (dur === "h") return 2;
  if (dur === "q") return 1;
  if (dur === "8") return 0.5;
  if (dur === "16") return 0.25;
  return 0.5;
}

function appendRestsForBeats(events: AdaptiveScoreEvent[], targetExtraBeats: number): AdaptiveScoreEvent[] {
  let rem = targetExtraBeats;
  if (rem < 0.25 - 1e-6) return events;
  const out = [...events];
  while (rem >= 0.25 - 1e-6) {
    if (rem >= 4 - 1e-6) {
      out.push({ midis: [], duration: "w", isRest: true });
      rem -= 4;
    } else if (rem >= 2 - 1e-6) {
      out.push({ midis: [], duration: "h", isRest: true });
      rem -= 2;
    } else if (rem >= 1 - 1e-6) {
      out.push({ midis: [], duration: "q", isRest: true });
      rem -= 1;
    } else if (rem >= 0.5 - 1e-6) {
      out.push({ midis: [], duration: "8", isRest: true });
      rem -= 0.5;
    } else {
      out.push({ midis: [], duration: "16", isRest: true });
      rem -= 0.25;
    }
  }
  return out;
}

/**
 * Pads events so total beats equals `targetBeats` (default: next exact multiple of 4 beats).
 */
function padEventsToExactBeats(events: AdaptiveScoreEvent[], targetBeats?: number): AdaptiveScoreEvent[] {
  if (events.length === 0) return events;
  const beats = events.reduce((sum, ev) => sum + durationToBeatsLocal(ev.duration), 0);
  const goal = targetBeats ?? Math.ceil(beats / 4 - 1e-6) * 4;
  return appendRestsForBeats(events, goal - beats);
}

/**
 * Returns the diatonic MIDI pitch at `degreeOffset` steps above/below `rootMidi`.
 */
function getDiatonicMidi(rootMidi: number, uniqueIv: number[], degreeOffset: number): number {
  const n = uniqueIv.length;
  const oct = Math.floor(degreeOffset / n);
  const idx = ((degreeOffset % n) + n) % n;
  return rootMidi + oct * 12 + uniqueIv[idx];
}

function noteNameFromMidi(midi: number): string {
  return NOTE_NAMES[((midi % 12) + 12) % 12];
}

interface TimelinePlaybackStep {
  beat: number;
  stepBeats: number;
  attackMidis: number[];
  rhMidis: number[];
  lhMidis: number[];
  activeRhIdx: number;
  activeLhIdx: number;
}

function buildBeatAlignedTimeline(
  rhEvents: AdaptiveScoreEvent[],
  lhEvents: AdaptiveScoreEvent[]
): TimelinePlaybackStep[] {
  interface Placed {
    startBeat: number;
    endBeat: number;
    midis: number[];
    idx: number;
  }
  const placeStream = (list: AdaptiveScoreEvent[]): Placed[] => {
    const out: Placed[] = [];
    let b = 0;
    list.forEach((ev, idx) => {
      const dur = durationToBeatsLocal(ev.duration);
      if (!ev.isRest && ev.midis.length > 0) {
        out.push({ startBeat: b, endBeat: b + dur, midis: ev.midis, idx });
      }
      b += dur;
    });
    return out;
  };
  const rhPlaced = placeStream(rhEvents);
  const lhPlaced = placeStream(lhEvents);
  const beatSet = new Set<number>();
  for (const p of rhPlaced) beatSet.add(Math.round(p.startBeat * 100) / 100);
  for (const p of lhPlaced) beatSet.add(Math.round(p.startBeat * 100) / 100);
  const sortedBeats = Array.from(beatSet).sort((a, b) => a - b);

  return sortedBeats.map((beat, i) => {
    const rhHit = rhPlaced.find((p) => Math.abs(p.startBeat - beat) < 1e-4);
    const lhHit = lhPlaced.find((p) => Math.abs(p.startBeat - beat) < 1e-4);
    const rhActive = rhPlaced.find((p) => p.startBeat <= beat + 1e-4 && beat < p.endBeat - 1e-4);
    const lhActive = lhPlaced.find((p) => p.startBeat <= beat + 1e-4 && beat < p.endBeat - 1e-4);
    const nextBeat = sortedBeats[i + 1];
    const lastEnd = Math.max(rhActive?.endBeat ?? beat, lhActive?.endBeat ?? beat, beat + 0.5);
    const stepBeats = nextBeat !== undefined ? Math.max(0.25, nextBeat - beat) : Math.max(0.5, lastEnd - beat);
    const attackMidis = Array.from(new Set([...(lhHit?.midis ?? []), ...(rhHit?.midis ?? [])]));
    return {
      beat,
      stepBeats,
      attackMidis,
      rhMidis: rhActive?.midis ?? [],
      lhMidis: lhActive?.midis ?? [],
      activeRhIdx: rhActive?.idx ?? -1,
      activeLhIdx: lhActive?.idx ?? -1,
    };
  });
}

export interface PracticeVoicingsTabProps {
  instrumentProfile: InstrumentProfile;
  voicingTool: VoicingToolId;
  onChangeVoicingTool: (tool: VoicingToolId) => void;
  rootPc: number;
  onChangeRootPc: (pc: number) => void;
  explorerMode: "acorde" | "escala";
  onSwitchMode: (mode: "acorde" | "escala") => void;
  presetId: string;
  onChangePresetId: (id: string) => void;
  pianoOctaves: 1 | 2;
  onChangePianoOctaves: (octaves: 1 | 2) => void;
  movementPattern: PatternType;
  onChangeMovementPattern: (pattern: PatternType) => void;
  pianoHand: HandDisplay;
  onChangePianoHand: (hand: HandDisplay) => void;
  pianoVoicingMode: PianoVoicingMode;
  onChangePianoVoicingMode: (mode: PianoVoicingMode) => void;
  pianoScaleApproach: PianoScaleApproach;
  onChangePianoScaleApproach: (approach: PianoScaleApproach) => void;
  fretInstrument: InstrumentPreset;
  onChangeFretInstrument: (inst: InstrumentPreset) => void;
  fretSystem: FingeringSystem;
  onChangeFretSystem: (sys: FingeringSystem) => void;
  fretBpm: number;
  guitarVoicingFamily: GuitarVoicingFamily;
  guitarStringSet: GuitarStringSet;
  bassStyle: BassFingeringStyle;
  bassHarmonyPreset: BassHarmonyPreset;
  onOpenInAtril: (instrument: PracticeConfig["instrument"]) => void;
}

export function PracticeVoicingsTab({
  instrumentProfile,
  voicingTool,
  onChangeVoicingTool,
  rootPc,
  onChangeRootPc,
  explorerMode,
  onSwitchMode,
  presetId,
  onChangePresetId,
  pianoOctaves,
  onChangePianoOctaves,
  movementPattern,
  onChangeMovementPattern,
  pianoHand,
  onChangePianoHand,
  pianoVoicingMode,
  onChangePianoVoicingMode,
  pianoScaleApproach,
  onChangePianoScaleApproach,
  fretInstrument,
  onChangeFretInstrument,
  fretSystem,
  onChangeFretSystem,
  fretBpm,
  guitarVoicingFamily,
  guitarStringSet,
  bassStyle,
  bassHarmonyPreset,
  onOpenInAtril,
}: PracticeVoicingsTabProps) {
  const [pianoLabelMode, setPianoLabelMode] = useState<PianoLabelMode>("note");
  const [pianoActiveIdx, setPianoActiveIdx] = useState<number | null>(null);
  const [pianoPlaying, setPianoPlaying] = useState(false);
  const pianoTimerRef = useRef<number | null>(null);

  // Melody & Improvisation Consolidation controls
  const [cardinalityFilter, setCardinalityFilter] = useState<ScaleCardinalityFilter>("all");
  const [scaleSearch, setScaleSearch] = useState("");
  const [baseChordQuality, setBaseChordQuality] = useState<BaseChordQuality>("Maj7");
  const [chordDroneOn, setChordDroneOn] = useState(false);
  const [showEnergyColli, setShowEnergyColli] = useState(false);
  const [startDegreeIdx, setStartDegreeIdx] = useState(0);
  const [traversalMode, setTraversalMode] = useState<TraversalModeId>("scale_mode");
  const [autoAccelOn, setAutoAccelOn] = useState(false);
  const [accelBpm, setAccelBpm] = useState<number>(fretBpm);
  const [playbackLoops, setPlaybackLoops] = useState(0);
  const accelBpmRef = useRef<number>(fretBpm);
  const autoAccelRef = useRef<boolean>(false);

  useEffect(() => {
    setAccelBpm(fretBpm);
    accelBpmRef.current = fretBpm;
  }, [fretBpm]);

  useEffect(() => {
    autoAccelRef.current = autoAccelOn;
  }, [autoAccelOn]);

  const effectiveScaleApproach: PianoScaleApproach =
    pianoScaleApproach === "thirds_sixths_tenths" ? "parallel_tenths" : pianoScaleApproach;

  const filteredCatalogScales = useMemo(
    () => filterScalesCatalog(cardinalityFilter, scaleSearch),
    [cardinalityFilter, scaleSearch]
  );

  const presetList = useMemo(() => {
    if (explorerMode === "acorde") return CHORD_PRESETS;
    // Merge catalog entries matching active cardinality/search first, keeping fallback to SCALE_PRESETS
    if (filteredCatalogScales.length > 0) {
      return filteredCatalogScales.map((sc) => ({
        id: sc.id,
        label: `${sc.label} (${sc.cardinality}n)`,
        intervals: sc.intervals,
        desc: `${sc.formula} · ${sc.author}`,
        author: sc.author,
        book: sc.book,
        cardinality: sc.cardinality,
        suggestedChord: sc.suggestedChord,
      }));
    }
    return SCALE_PRESETS;
  }, [explorerMode, filteredCatalogScales]);

  const activePreset = useMemo(() => {
    if (explorerMode === "acorde") {
      return CHORD_PRESETS.find((p) => p.id === presetId) ?? CHORD_PRESETS[0];
    }
    const inFiltered = presetList.find((p) => p.id === presetId);
    if (inFiltered) return inFiltered;
    const inCatalog = SCALES_CATALOG.find((s) => s.id === presetId);
    if (inCatalog && cardinalityFilter === "all" && !scaleSearch.trim()) {
      return {
        id: inCatalog.id,
        label: `${inCatalog.label} (${inCatalog.cardinality}n)`,
        intervals: inCatalog.intervals,
        desc: `${inCatalog.formula} · ${inCatalog.author}`,
      };
    }
    return presetList[0] ?? SCALE_PRESETS[0];
  }, [explorerMode, presetId, presetList, cardinalityFilter, scaleSearch]);

  const baseUniqueScalePcs = useMemo(
    () =>
      Array.from(
        new Set(activePreset.intervals.map((iv) => ((iv % 12) + 12) % 12))
      ).sort((a, b) => a - b),
    [activePreset.intervals]
  );

  // Clamp startDegreeIdx when switching to a smaller cardinality scale
  useEffect(() => {
    if (startDegreeIdx >= baseUniqueScalePcs.length) {
      setStartDegreeIdx(0);
    }
  }, [baseUniqueScalePcs.length, startDegreeIdx]);

  const rotationInfo = useMemo(
    () => rotateScaleIntervals(activePreset.intervals, startDegreeIdx),
    [activePreset.intervals, startDegreeIdx]
  );

  // Manage fixed chord drone cleanly
  useEffect(() => {
    if (!chordDroneOn) {
      stopDrone();
      return;
    }
    const def = BASE_CHORD_OPTIONS.find((c) => c.id === baseChordQuality) ?? BASE_CHORD_OPTIONS[0];
    const safeRoot = ((Math.round(rootPc) % 12) + 12) % 12;
    startChordDrone(def.droneVoicing.map((off) => 48 + safeRoot + off), 0.085);
    return () => {
      stopDrone();
    };
  }, [chordDroneOn, baseChordQuality, rootPc]);

  useEffect(() => {
    const onStop = () => setChordDroneOn(false);
    window.addEventListener(STOP_ALL_AUDIO_EVENT, onStop);
    return () => window.removeEventListener(STOP_ALL_AUDIO_EVENT, onStop);
  }, []);

  const activeCatalogMeta = useMemo(
    () => SCALES_CATALOG.find((s) => s.id === activePreset.id) ?? null,
    [activePreset.id]
  );

  const highlightedMidis = useMemo(() => {
    const base = 60 + rootPc;
    return activePreset.intervals.map((semi) => base + semi);
  }, [rootPc, activePreset]);

  const pianoSplitVoicing = useMemo<{
    lhMidis: number[];
    rhMidis: number[];
    guideMidis: number[];
  }>(() => {
    const base = 60 + rootPc;
    const ivs = activePreset.intervals;
    const guideSemis = new Set([3, 4, 10, 11]);
    const gMidis: number[] = [];

    if (explorerMode === "acorde") {
      const m0 = base + (ivs[0] ?? 0);
      const m1 = base + (ivs[1] ?? 4);
      const m2 = base + (ivs[2] ?? 7);
      const m3 = base + (ivs[3] ?? ivs[2] ?? 11);

      if (pianoVoicingMode === "drop2") {
        const lh = [m0 - 12, m2 - 12];
        const rh = [m1, m3];
        [...lh, ...rh].forEach((m) => {
          if (guideSemis.has((m - base + 24) % 12)) gMidis.push(m);
        });
        return { lhMidis: lh, rhMidis: rh, guideMidis: gMidis };
      }
      if (pianoVoicingMode === "drop3") {
        const lh = [m0 - 12, m1 - 12];
        const rh = [m2, m3];
        [...lh, ...rh].forEach((m) => {
          if (guideSemis.has((m - base + 24) % 12)) gMidis.push(m);
        });
        return { lhMidis: lh, rhMidis: rh, guideMidis: gMidis };
      }
      if (pianoVoicingMode === "lh_rh_split") {
        const lh = [m0 - 12, m0 - 12 + (ivs[2] ?? 7)];
        const rh = highlightedMidis;
        rh.forEach((m) => {
          if (guideSemis.has((m - base + 24) % 12)) gMidis.push(m);
        });
        return { lhMidis: lh, rhMidis: rh, guideMidis: gMidis };
      }
      if (pianoVoicingMode === "shell") {
        const third = ivs.find((s) => s === 3 || s === 4) ?? 4;
        const sev = ivs.find((s) => s === 10 || s === 11 || s === 9) ?? 10;
        const lh = [base - 12, base - 12 + third, base - 12 + sev];
        return { lhMidis: lh, rhMidis: [], guideMidis: [base - 12 + third, base - 12 + sev] };
      }
      if (pianoVoicingMode === "rootless_a" || pianoVoicingMode === "rootless_b") {
        const third = ivs.find((s) => s === 3 || s === 4) ?? 4;
        const fifth = ivs.find((s) => s === 6 || s === 7 || s === 8) ?? 7;
        const sev = ivs.find((s) => s === 10 || s === 11) ?? 10;
        const ninth = 14;
        const lh =
          pianoVoicingMode === "rootless_a"
            ? [base - 12 + third, base - 12 + fifth, base - 12 + sev, base - 12 + ninth]
            : [base - 12 + sev - 12, base - 12 + ninth - 12, base - 12 + third, base - 12 + fifth];
        return {
          lhMidis: lh,
          rhMidis: [base + 12],
          guideMidis: lh.filter((m) => guideSemis.has(((m - base) % 12 + 12) % 12)),
        };
      }
      if (pianoVoicingMode === "moody") {
        const lh = [base - 24, base - 12];
        const rh = [m1, m2, m3, base + 14];
        return {
          lhMidis: lh,
          rhMidis: rh,
          guideMidis: rh.filter((m) => guideSemis.has(((m - base) % 12 + 12) % 12)),
        };
      }
      return { lhMidis: [], rhMidis: highlightedMidis, guideMidis: [] };
    }

    // Never show a static ghost chord (e.g. LH C-E-G) during scale, interval, or arpeggio runs.
    return { lhMidis: [], rhMidis: [], guideMidis: [] };
  }, [rootPc, activePreset.intervals, explorerMode, pianoVoicingMode, highlightedMidis]);

  const pianoSequence = useMemo<PianoStep[]>(() => {
    return generatePianoSequence({
      rootMidi: 60 + rootPc,
      scaleIntervals: activePreset.intervals,
      octaves: pianoOctaves,
      pattern: movementPattern,
      stepDuration: 0.45,
    });
  }, [rootPc, activePreset.intervals, pianoOctaves, movementPattern]);

  const pianoModePassage = useMemo<{
    rhEvents: AdaptiveScoreEvent[];
    lhEvents: AdaptiveScoreEvent[];
    timeline: TimelinePlaybackStep[];
    steps: PianoStep[];
    singleHandOnly?: "RH" | "LH";
    previewRh: number[];
    previewLh: number[];
    noteCount: number;
    hasTwoHands: boolean;
  }>(() => {
    const uniqueIv = Array.from(
      new Set(activePreset.intervals.map((iv) => ((iv % 12) + 12) % 12))
    ).sort((a, b) => a - b);
    const rootMidi = 60 + (((Math.round(rootPc) % 12) + 12) % 12);
    const degreeCount = uniqueIv.length * pianoOctaves;

    const toSteps = (rhMidis: number[], lhMidis: number[]): PianoStep[] => {
      const rhFingers = solveOptimalFingering(rhMidis, "RH", [], "academic");
      const lhFingers =
        lhMidis.length === rhMidis.length
          ? solveOptimalFingering(lhMidis, "LH", [], "academic")
          : solveOptimalFingering(
              rhMidis.map((m) => m - 12),
              "LH",
              [],
              "academic"
            );
      const blackPcs = new Set([1, 3, 6, 8, 10]);
      return rhMidis.map((m, i) => {
        const pc = ((m % 12) + 12) % 12;
        const semi = (((m - rootMidi) % 12) + 12) % 12;
        const degIdx = uniqueIv.indexOf(semi);
        return {
          index: i,
          midi: m,
          noteName: noteNameFromMidi(m),
          isBlack: blackPcs.has(pc),
          degree: degIdx >= 0 ? degIdx + 1 : 1,
          fingerRH: rhFingers[i] ?? 1,
          fingerLH: lhFingers[i] ?? 5,
          duration: i === rhMidis.length - 1 ? 1 : 0.5,
        };
      });
    };

    const formatEventLabel = (midi: number, fallback?: string): string => {
      const noteName = fallback ?? noteNameFromMidi(midi);
      if (!showEnergyColli) return noteName;
      const semiFromChordRoot = (((midi - (60 + rootPc)) % 12) + 12) % 12;
      const energy = classifyMelodicEnergy(semiFromChordRoot, baseChordQuality);
      return `${noteName}${energy.symbol}`;
    };

    const mkEvents = (midis: number[], durLast: ScoreDur = "q", durBody: ScoreDur = "8", showLabels = true): AdaptiveScoreEvent[] =>
      midis.map((m, i) => ({
        midis: [m],
        duration: i === midis.length - 1 ? durLast : durBody,
        ...(showLabels ? { label: formatEventLabel(m) } : {}),
      }));

    const finalize = (
      rhRaw: AdaptiveScoreEvent[],
      lhRaw: AdaptiveScoreEvent[],
      steps: PianoStep[],
      previewRh: number[],
      previewLh: number[],
      noteCount: number,
      singleHandOnly?: "RH" | "LH"
    ) => {
      const hasTwoHands = lhRaw.some((e) => !e.isRest && e.midis.length > 0);
      const rhBeats = rhRaw.reduce((s, e) => s + durationToBeatsLocal(e.duration), 0);
      const lhBeats = lhRaw.reduce((s, e) => s + durationToBeatsLocal(e.duration), 0);
      const targetBeats = Math.max(4, Math.ceil(Math.max(rhBeats, lhBeats) / 4 - 1e-6) * 4);
      const rhEvents = padEventsToExactBeats(rhRaw, targetBeats);
      const lhEvents = hasTwoHands ? padEventsToExactBeats(lhRaw, targetBeats) : [];
      const timeline = buildBeatAlignedTimeline(rhEvents, lhEvents);
      return {
        rhEvents,
        lhEvents,
        timeline,
        steps,
        singleHandOnly: hasTwoHands ? undefined : singleHandOnly ?? "RH",
        previewRh,
        previewLh,
        noteCount,
        hasTwoHands,
      };
    };

    // 0. Cyclic Chains, Chord Traversals, or 7 Arpegio+Escala variants
    if (traversalMode !== "scale_mode") {
      const generated = buildTraversalEvents(
        traversalMode,
        rootPc,
        activePreset.intervals,
        startDegreeIdx,
        4
      );
      const rhRaw: AdaptiveScoreEvent[] = generated.events.map((ev) => {
        if (ev.isRest) return { midis: [], duration: ev.duration, isRest: true };
        const label =
          ev.midis.length > 1
            ? ev.label
            : showEnergyColli
            ? formatEventLabel(ev.midis[0], ev.label)
            : ev.label;
        return { midis: ev.midis, duration: ev.duration, label };
      });
      const flatPreview = generated.events
        .filter((e) => !e.isRest && e.midis.length > 0)
        .map((e) => e.midis[0]);
      return finalize(
        rhRaw,
        [],
        toSteps(flatPreview, []),
        flatPreview,
        [],
        flatPreview.length,
        "RH"
      );
    }

    // Apply starting-note rotation while keeping the exact scale & fixed chord drone
    const effRootPc = (rootPc + rotationInfo.startOffset) % 12;
    const effIntervals = rotationInfo.rotatedIntervals;
    const effRootMidi = 60 + effRootPc;
    const effUniqueIv = Array.from(
      new Set(effIntervals.map((iv) => ((iv % 12) + 12) % 12))
    ).sort((a, b) => a - b);

    // 1. 1 Mano (Sol): RH only, zero duplicate pivot
    if (effectiveScaleApproach === "one_hand") {
      const rhMidis = buildScalePassageMidis(effRootPc, effIntervals, 4, pianoOctaves);
      return finalize(mkEvents(rhMidis), [], toSteps(rhMidis, []), rhMidis, [], rhMidis.length, "RH");
    }

    // Helper override for 2-hand rotated runs
    const runRotatedTwoHand = (rhMidis: number[], lhMidis: number[], rhRaw?: AdaptiveScoreEvent[]) =>
      finalize(
        rhRaw ?? mkEvents(rhMidis),
        mkEvents(lhMidis, "q", "8", false),
        toSteps(rhMidis, lhMidis),
        rhMidis,
        lhMidis,
        rhMidis.length
      );

    if (effectiveScaleApproach === "two_hands_parallel") {
      const rhMidis = buildScalePassageMidis(effRootPc, effIntervals, 4, pianoOctaves);
      const lhMidis = rhMidis.map((m) => m - 12);
      return runRotatedTwoHand(rhMidis, lhMidis);
    }

    if (effectiveScaleApproach === "parallel_tenths") {
      const upDegrees: number[] = [];
      for (let d = 0; d <= effUniqueIv.length * pianoOctaves; d++) upDegrees.push(d);
      const degrees = [...upDegrees, ...upDegrees.slice(0, -1).reverse()];
      const lhMidis = degrees.map((d) => getDiatonicMidi(effRootMidi - 12, effUniqueIv, d));
      const rhMidis = degrees.map((d) => getDiatonicMidi(effRootMidi - 12, effUniqueIv, d + 9));
      const rhRaw: AdaptiveScoreEvent[] = rhMidis.map((m, i) => ({
        midis: [m],
        duration: i === rhMidis.length - 1 ? "q" : "8",
        label: showEnergyColli
          ? formatEventLabel(m)
          : `${noteNameFromMidi(lhMidis[i])}–${noteNameFromMidi(m)}`,
      }));
      return runRotatedTwoHand(rhMidis, lhMidis, rhRaw);
    }

    if (effectiveScaleApproach === "two_hands_contrary") {
      const upDegrees: number[] = [];
      for (let d = 0; d <= effUniqueIv.length * pianoOctaves; d++) upDegrees.push(d);
      const degrees = [...upDegrees, ...upDegrees.slice(0, -1).reverse()];
      const rhMidis = degrees.map((d) => getDiatonicMidi(effRootMidi, effUniqueIv, d));
      const lhMidis = degrees.map((d) => getDiatonicMidi(effRootMidi, effUniqueIv, -d));
      const rhRaw: AdaptiveScoreEvent[] = rhMidis.map((m, i) => ({
        midis: [m],
        duration: i === rhMidis.length - 1 ? "q" : "8",
        label: showEnergyColli
          ? formatEventLabel(m)
          : m === lhMidis[i]
          ? noteNameFromMidi(m)
          : `${noteNameFromMidi(lhMidis[i])}/${noteNameFromMidi(m)}`,
      }));
      return runRotatedTwoHand(rhMidis, lhMidis, rhRaw);
    }

    if (effectiveScaleApproach === "canon_2beats") {
      const rhMidis = buildScalePassageMidis(effRootPc, effIntervals, 4, pianoOctaves);
      const lhMidis = rhMidis.map((m) => m - 12);
      const rhRaw = mkEvents(rhMidis);
      const lhRaw: AdaptiveScoreEvent[] = [
        { midis: [], duration: "h", isRest: true },
        ...mkEvents(lhMidis, "q", "8", false),
      ];
      return finalize(rhRaw, lhRaw, toSteps(rhMidis, lhMidis), rhMidis, lhMidis, rhMidis.length);
    }

    const rhMidis = buildScalePassageMidis(effRootPc, effIntervals, 4, 2);
    const lhMidis = buildScalePassageMidis(effRootPc, effIntervals, 3, 1);
    return finalize(
      mkEvents(rhMidis, "q", "8", true),
      mkEvents(lhMidis, "q", "q", false),
      toSteps(rhMidis, []),
      rhMidis,
      lhMidis,
      rhMidis.length
    );
  }, [
    rootPc,
    activePreset.intervals,
    pianoOctaves,
    effectiveScaleApproach,
    traversalMode,
    startDegreeIdx,
    rotationInfo,
    showEnergyColli,
    baseChordQuality,
  ]);

  const stopPianoPlayback = useCallback(() => {
    if (pianoTimerRef.current !== null) {
      window.clearTimeout(pianoTimerRef.current);
      pianoTimerRef.current = null;
    }
    setPianoPlaying(false);
    setPianoActiveIdx(null);
    setPlaybackLoops(0);
  }, []);

  useEffect(() => () => stopPianoPlayback(), [stopPianoPlayback]);

  useEffect(() => {
    window.addEventListener(STOP_ALL_AUDIO_EVENT, stopPianoPlayback);
    return () => window.removeEventListener(STOP_ALL_AUDIO_EVENT, stopPianoPlayback);
  }, [stopPianoPlayback]);

  useEffect(() => {
    stopPianoPlayback();
  }, [
    rootPc,
    activePreset.id,
    pianoOctaves,
    movementPattern,
    effectiveScaleApproach,
    traversalMode,
    startDegreeIdx,
    voicingTool,
    stopPianoPlayback,
  ]);

  const activeTimelineStep =
    explorerMode === "escala" && pianoActiveIdx !== null
      ? pianoModePassage.timeline[pianoActiveIdx] ?? null
      : null;

  const handlePlayPianoSequence = () => {
    if (pianoPlaying) {
      stopPianoPlayback();
      return;
    }
    if (explorerMode === "escala") {
      const tl = pianoModePassage.timeline;
      if (tl.length === 0) return;
      setPianoPlaying(true);
      setPlaybackLoops(0);
      let idx = 0;
      let loops = 0;
      const tick = () => {
        if (idx >= tl.length) {
          loops += 1;
          setPlaybackLoops(loops);
          if (autoAccelRef.current) {
            if (loops % 2 === 0 && accelBpmRef.current < 200) {
              const next = Math.min(200, accelBpmRef.current + 4);
              accelBpmRef.current = next;
              setAccelBpm(next);
            }
            idx = 0;
          } else {
            stopPianoPlayback();
            return;
          }
        }
        const step = tl[idx];
        const beatMs = Math.max(190, Math.round((60 / Math.max(40, accelBpmRef.current)) * 1000 * 1.05));
        const stepMs = Math.max(120, Math.round(beatMs * step.stepBeats));
        setPianoActiveIdx(idx);
        if (step.attackMidis.length > 1) {
          playChord(step.attackMidis, Math.max(0.32, stepMs / 1000), 0);
        } else if (step.attackMidis.length === 1) {
          playPianoNote(step.attackMidis[0], Math.max(0.25, stepMs / 1000));
        }
        idx += 1;
        pianoTimerRef.current = window.setTimeout(tick, stepMs);
      };
      tick();
      return;
    }

    if (pianoSequence.length === 0) return;
    setPianoPlaying(true);
    let idx = 0;
    const stepMs = Math.max(160, Math.round((60 / fretBpm) * 1000 * 0.55));
    const tick = () => {
      if (idx >= pianoSequence.length) {
        stopPianoPlayback();
        return;
      }
      setPianoActiveIdx(idx);
      playPianoNote(pianoSequence[idx].midi, Math.max(0.25, stepMs / 1000));
      idx += 1;
      pianoTimerRef.current = window.setTimeout(tick, stepMs);
    };
    tick();
  };

  const orderedVoicingTools = useMemo(() => {
    const all = [
      { id: "universal" as const, label: "Universal Voicing Lab (Drops)" },
      { id: "fingering" as const, label: "Digitación de Piano (1–5)" },
      { id: "piano88" as const, label: "Piano 88 y Escalas" },
      {
        id: "diapason" as const,
        label: instrumentProfile === "bass" ? "Bajo (Diapasón 4/5c)" : "Guitarra y Bajo (Mástil)",
      },
      { id: "goodrick" as const, label: "Ciclos de Mick Goodrick" },
      { id: "flashcards" as const, label: "Gimnasio de Acordes" },
      { id: "drop_legacy" as const, label: "Drop Lab (Inversiones)" },
    ];
    const orderByInst: Record<string, Array<(typeof all)[number]["id"]>> = {
      piano: ["universal", "fingering", "piano88", "goodrick", "flashcards", "drop_legacy", "diapason"],
      guitar: ["diapason", "universal", "goodrick", "drop_legacy", "flashcards", "piano88", "fingering"],
      bass: ["diapason", "universal", "goodrick", "flashcards", "drop_legacy", "piano88", "fingering"],
      melodic: ["flashcards", "goodrick", "universal", "piano88", "diapason", "fingering", "drop_legacy"],
      percussion: ["universal", "piano88", "diapason", "goodrick", "flashcards", "fingering", "drop_legacy"],
      theory: ["universal", "piano88", "goodrick", "flashcards", "diapason", "fingering", "drop_legacy"],
    };
    const order = orderByInst[instrumentProfile] ?? orderByInst.piano;
    return order.map((id) => all.find((t) => t.id === id)!);
  }, [instrumentProfile]);

  const fretboardPreviewEvents = useMemo(() => {
    const numStrings = TUNINGS[fretInstrument].openMidis.length;
    return generateFretboardPattern(rootPc, activePreset.intervals, fretInstrument, fretSystem)
      .slice(0, 32)
      .map((n) => ({
        midis: [n.midi],
        duration: "8" as const,
        label: n.noteName,
        tabPositions: [{ str: numStrings - n.stringIndex, fret: n.fret }],
      }));
  }, [rootPc, activePreset.intervals, fretInstrument, fretSystem]);

  return (
    <div className="mt-4 space-y-6">
      <div className="flex flex-wrap gap-1.5">
        {orderedVoicingTools.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => {
              if (t.id !== voicingTool) stopAllAudio();
              onChangeVoicingTool(t.id);
            }}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${
              voicingTool === t.id
                ? "bg-accent text-white border-accent"
                : "bg-surface border-line text-ink hover:border-accent"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {voicingTool === "universal" ? (
        <section>
          <PedagogicalHeader
            title="Laboratorio Universal de Voicings (Piano · Guitarra · Bajo)"
            goal="Construye tríadas, tétradas e inversiones en posiciones cerradas, abiertas, Drop 2, Drop 3 y Drop 2&4 con física real de cada instrumento."
            steps={[
              "Elige el instrumento y la calidad de acorde en la parte superior.",
              "Alterna entre posición cerrada, Drop 2 o Drop 3 para escuchar cómo se abre el voicing.",
              "Revisa los límites interválicos graves (LIL) y prueba los sets de cuerdas o dos manos.",
            ]}
          />
          <UniversalVoicingLab />
        </section>
      ) : voicingTool === "goodrick" ? (
        <section>
          <PedagogicalHeader
            title="Ciclos de Conducción de Voces (Mick Goodrick)"
            goal="Domina el enlace de acordes manteniendo las notas comunes inmóviles a través de los ciclos diatónicos del Almanac."
            steps={[
              "Selecciona la tónica, la escala (Mayor, Menor Melódica, Armónica) y la estructura.",
              "Elige entre Cycle 2 y Cycle 7 junto a tu set de cuerdas o rango de piano.",
              "Pulsa Escuchar Ciclo (o practica encima de un groove brasileño) observando las notas comunes.",
            ]}
          />
          <GoodrickCyclesPanel />
        </section>
      ) : voicingTool === "fingering" ? (
        <section>
          <PedagogicalHeader
            title="Asistente Biomecánico de Digitación de Piano (1–5)"
            goal="Calcula digitaciones cómodas para escalas del mundo, simétricas y arpegios en las 12 tonalidades evitando choques de pulgar."
            steps={[
              "Elige la escala o modo que vas a mecanizar.",
              "Fija manualmente un dedo (1–5) en cualquier nota si lo prefieres y el solver recalcula el resto.",
              "Practica lento siguiendo los números sobre el teclado y la constelación cromática.",
            ]}
          />
          <PianoFingeringPanel rootPc={rootPc} />
        </section>
      ) : voicingTool === "flashcards" ? (
        <section>
          <PedagogicalHeader
            title="Gimnasio Visual de Acordes (Flashcards)"
            goal="Entrena el reconocimiento instantáneo de estructuras armónicas por lectura de cifrado y sonoridad."
            steps={[
              "Lee el cifrado en pantalla e imagina sus notas antes de escuchar.",
              "Pulsa para verificar en el teclado y escuchar el acorde.",
              "Marca si lo dominaste para acelerar tu agilidad armónica.",
            ]}
          />
          <ChordFlashcardGym />
        </section>
      ) : voicingTool === "drop_legacy" ? (
        <section>
          <PedagogicalHeader
            title="Explorador Clásico de Inversiones Drop en Guitarra"
            goal="Visualiza diagramas de mástil de las 4 inversiones en posiciones Cerrada, Drop 2, Drop 3 y Drop 2&4."
            steps={[
              "Elige la tónica y la especie de tétrada.",
              "Compara las cuatro inversiones lado a lado en el diapasón.",
              "Toca cada diagrama para comprobar el color de la voz superior.",
            ]}
          />
          <DropVoicingLab />
        </section>
      ) : voicingTool === "diapason" ? (
        <section className="space-y-6">
          <PedagogicalHeader
            title="Mástil Interactivo de Guitarra y Bajo"
            goal="Mapea escalas, posiciones CAGED/Sistema V, tríadas por sets de cuerdas y líneas de bajo en 4, 5, 6 o 7 cuerdas."
            steps={[
              "Elige tu instrumento (Guitarra 6/7/Drop D o Bajo 4/5) y el sistema de digitación.",
              "Alterna entre recorridos de escala o voicings/Drops sobre grupos reales de cuerdas.",
              "Escucha cualquier traste o abre la tablatura/partitura en Modo Atril.",
            ]}
          />
          <div className="bg-surface border border-line rounded-xl p-6 md:p-8 space-y-6">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-6 border-b border-line">
              <div className="flex flex-wrap items-center gap-3">
                <div className="flex items-center gap-1 p-1 bg-subtle rounded-lg">
                  <button
                    type="button"
                    onClick={() => onSwitchMode("escala")}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-md cursor-pointer whitespace-nowrap shrink-0 ${
                      explorerMode === "escala" ? "bg-surface text-accent shadow-xs" : "text-muted hover:text-ink"
                    }`}
                  >
                    Escalas y recorridos
                  </button>
                  <button
                    type="button"
                    onClick={() => onSwitchMode("acorde")}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-md cursor-pointer whitespace-nowrap shrink-0 ${
                      explorerMode === "acorde" ? "bg-surface text-accent shadow-xs" : "text-muted hover:text-ink"
                    }`}
                  >
                    Acordes, Drops y Armonía
                  </button>
                </div>

                <label className="sr-only" htmlFor="fret-inst">Instrumento</label>
                <select
                  id="fret-inst"
                  value={fretInstrument}
                  onChange={(e) => onChangeFretInstrument(e.target.value as InstrumentPreset)}
                  className="px-3 py-2 text-xs font-semibold bg-surface border border-line rounded-lg text-ink cursor-pointer"
                >
                  {FRET_INSTRUMENT_OPTIONS.map((opt) => (
                    <option key={opt.id} value={opt.id}>{opt.label}</option>
                  ))}
                </select>

                <label className="sr-only" htmlFor="fret-root">Nota raíz</label>
                <select
                  id="fret-root"
                  value={rootPc}
                  onChange={(e) => onChangeRootPc(Number(e.target.value))}
                  className="px-3 py-2 text-xs font-medium bg-surface border border-line rounded-lg text-ink cursor-pointer"
                >
                  {NOTE_NAMES.map((n, idx) => (
                    <option key={n} value={idx}>
                      Raíz: {n} ({NOTE_NAMES_ES[idx]})
                    </option>
                  ))}
                </select>

                <label className="sr-only" htmlFor="fret-scale">Escala o acorde</label>
                <select
                  id="fret-scale"
                  value={activePreset.id}
                  onChange={(e) => onChangePresetId(e.target.value)}
                  className="px-3 py-2 text-xs font-medium bg-surface border border-line rounded-lg text-ink cursor-pointer"
                >
                  {presetList.map((p) => (
                    <option key={p.id} value={p.id}>{p.label}</option>
                  ))}
                </select>

                <label className="sr-only" htmlFor="fret-system">Posición</label>
                <select
                  id="fret-system"
                  value={fretSystem}
                  onChange={(e) => onChangeFretSystem(e.target.value as FingeringSystem)}
                  className="px-3 py-2 text-xs font-medium bg-surface border border-line rounded-lg text-ink cursor-pointer"
                >
                  {FRET_SYSTEM_OPTIONS.map((opt) => (
                    <option key={opt.id} value={opt.id}>{opt.label}</option>
                  ))}
                </select>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const notes = generateFretboardPattern(
                      rootPc,
                      activePreset.intervals,
                      fretInstrument,
                      fretSystem
                    );
                    downloadSequenceAsMidi(
                      notes.map((n) => ({ midi: n.midi, duration: 60 / fretBpm, velocity: n.isRoot ? 102 : 88 })),
                      `${NOTE_NAMES[rootPc]}_${activePreset.label}_${fretInstrument}_${fretSystem}`,
                      fretBpm
                    );
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-ink bg-subtle hover:bg-line rounded-lg cursor-pointer transition-colors"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>.MID</span>
                </button>
                <button
                  type="button"
                  onClick={() => onOpenInAtril(fretInstrument)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-accent bg-accent-soft border border-accent/25 hover:bg-accent/15 rounded-lg cursor-pointer transition-colors"
                >
                  <span>Modo Atril →</span>
                </button>
              </div>
            </div>

            <AdaptiveInstrumentScore
              events={fretboardPreviewEvents}
              concertRootPc={rootPc}
              timeSignature="4/4"
              barsPerSystem={2}
              instrumentOverride={fretInstrument.startsWith("bass") ? "bass" : "guitar"}
              guitarPresetOverride={
                fretInstrument === "guitar_7"
                  ? "guitar_7"
                  : fretInstrument === "drop_d"
                  ? "drop_d"
                  : "guitar_6"
              }
              guitarStringsOverride={fretInstrument === "guitar_7" ? 7 : 6}
              bassStringsOverride={fretInstrument === "bass_5" ? 5 : 4}
              allowPercussion={false}
              allowVisualToggle={false}
              scaleIntervals={activePreset.intervals}
              scaleName={activePreset.label}
              title={`Partitura + Tablatura · ${NOTE_NAMES[rootPc]} ${activePreset.label}`}
              subtitle="Lectura simultánea en pentagrama y TAB · Clic en cualquier nota para oírla"
              onNoteClick={(_, midis) => {
                if (!midis[0]) return;
                if (fretInstrument.startsWith("bass")) playBassNote(midis[0], 0.6);
                else playPianoNote(midis[0], 0.5);
              }}
            />

            <FretboardVisualizer
              key={`studio-${fretInstrument}-${fretSystem}-${explorerMode}-${guitarVoicingFamily}-${guitarStringSet}-${bassStyle}-${bassHarmonyPreset}-${rootPc}-${activePreset.intervals.join(",")}`}
              rootPitchClass={rootPc}
              scaleIntervals={activePreset.intervals}
              scaleName={activePreset.label}
              instrument={fretInstrument}
              system={fretSystem}
              chordMode={explorerMode === "acorde"}
              chordIntervals={activePreset.intervals}
              voicingFamily={guitarVoicingFamily}
              stringSet={guitarStringSet}
              bassStyle={bassStyle}
              bassHarmonyPreset={bassHarmonyPreset}
              bpm={fretBpm}
              onPlayNote={(midi, dur) =>
                fretInstrument.startsWith("bass")
                  ? playBassNote(midi, dur ?? 0.6)
                  : playPianoNote(midi, dur ?? 0.45)
              }
            />
          </div>
        </section>
      ) : (
        <section className="space-y-6">
          <PedagogicalHeader
            title="Piano 88, Escalas y Constelación Armónica"
            goal="Visualiza escalas, acordes y repartos LH/RH en el teclado completo de 88 teclas junto al reloj cromático."
            steps={[
              "Elige si estudiarás Acordes/Voicings o Escalas/Modos en tu tonalidad activa.",
              "Selecciona el reparto pianístico (Drop 2, Shell, Rootless A/B o dos manos).",
              "Pulsa Reproducir secuencia, exporta MIDI o abre la partitura en Modo Atril.",
            ]}
          />
          <div className="bg-surface border border-line rounded-xl p-6 md:p-8 space-y-6">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-6 border-b border-line">
              <div className="flex flex-wrap items-center gap-3">
                <div className="flex items-center gap-1 p-1 bg-subtle rounded-lg">
                  <button
                    type="button"
                    onClick={() => onSwitchMode("acorde")}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-md cursor-pointer ${
                      explorerMode === "acorde" ? "bg-surface text-accent shadow-xs" : "text-muted hover:text-ink"
                    }`}
                  >
                    Acordes y voicings
                  </button>
                  <button
                    type="button"
                    onClick={() => onSwitchMode("escala")}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-md cursor-pointer ${
                      explorerMode === "escala" ? "bg-surface text-accent shadow-xs" : "text-muted hover:text-ink"
                    }`}
                  >
                    Escalas y modos
                  </button>
                </div>

                <label className="sr-only" htmlFor="root-note">Nota raíz</label>
                <select
                  id="root-note"
                  value={rootPc}
                  onChange={(e) => onChangeRootPc(Number(e.target.value))}
                  className="px-3 py-2 text-xs font-medium bg-surface border border-line rounded-lg text-ink cursor-pointer"
                >
                  {NOTE_NAMES.map((n, idx) => (
                    <option key={n} value={idx}>
                      Raíz: {n} ({NOTE_NAMES_ES[idx]})
                    </option>
                  ))}
                </select>

                <label className="sr-only" htmlFor="preset-select">Tipo</label>
                <select
                  id="preset-select"
                  value={activePreset.id}
                  onChange={(e) => onChangePresetId(e.target.value)}
                  className="px-3 py-2 text-xs font-medium bg-surface border border-line rounded-lg text-ink cursor-pointer"
                >
                  {presetList.map((p) => (
                    <option key={p.id} value={p.id}>{p.label}</option>
                  ))}
                </select>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {explorerMode === "acorde" && (
                  <button
                    type="button"
                    onClick={() => {
                      const chordNotes =
                        pianoSplitVoicing.lhMidis.length > 0 || pianoSplitVoicing.rhMidis.length > 0
                          ? [...pianoSplitVoicing.lhMidis, ...pianoSplitVoicing.rhMidis]
                          : highlightedMidis;
                      playChord(chordNotes, 1.8, 0);
                    }}
                    className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-accent hover:bg-accent-hover rounded-lg cursor-pointer transition-colors"
                  >
                    <Play className="w-3.5 h-3.5" />
                    <span>Tocar voicing</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={handlePlayPianoSequence}
                  className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-accent hover:bg-accent-hover rounded-lg cursor-pointer transition-colors"
                >
                  {pianoPlaying ? <Pause className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
                  <span>{pianoPlaying ? "Detener" : "Reproducir secuencia"}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const source =
                      explorerMode === "escala"
                        ? pianoModePassage.rhEvents
                            .filter((ev) => !ev.isRest)
                            .flatMap((ev) =>
                              Array.from(new Set(ev.midis)).map((midi) => ({
                                midi,
                                duration: (durationToBeatsLocal(ev.duration) * 60) / fretBpm,
                                velocity: 92,
                              }))
                            )
                        : pianoSequence.map((s) => ({
                            midi: s.midi,
                            duration: 60 / fretBpm,
                            velocity: 92,
                          }));
                    downloadSequenceAsMidi(
                      source,
                      `${NOTE_NAMES[rootPc]}_${activePreset.label}_${effectiveScaleApproach}_piano`,
                      fretBpm
                    );
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-ink bg-subtle hover:bg-line rounded-lg cursor-pointer transition-colors"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>.MID</span>
                </button>
                <button
                  type="button"
                  onClick={() => onOpenInAtril("piano_88")}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-accent bg-accent-soft border border-accent/25 hover:bg-accent/15 rounded-lg cursor-pointer transition-colors"
                >
                  <span>Modo Atril →</span>
                </button>
              </div>
            </div>

            {/* Piano88 Selectors: Octaves, Movement Pattern, Hand, Label Mode */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 bg-canvas border border-line rounded-xl p-4">
              <div className="space-y-1.5">
                <p className="text-[11px] font-semibold text-muted uppercase tracking-wider">Octavas</p>
                <div className="flex items-center gap-1 p-1 bg-subtle rounded-lg">
                  {([1, 2] as const).map((o) => (
                    <button
                      key={o}
                      type="button"
                      onClick={() => onChangePianoOctaves(o)}
                      className={`flex-1 px-2.5 py-1.5 text-xs font-semibold rounded-md cursor-pointer transition-colors ${
                        pianoOctaves === o ? "bg-surface text-accent shadow-xs" : "text-muted hover:text-ink"
                      }`}
                    >
                      {o} {o === 1 ? "octava" : "octavas"}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="piano-pattern" className="block text-[11px] font-semibold text-muted uppercase tracking-wider">
                  Patrón de movimiento
                </label>
                <select
                  id="piano-pattern"
                  value={movementPattern}
                  onChange={(e) => onChangeMovementPattern(e.target.value as PatternType)}
                  className="w-full px-3 py-2 text-xs font-medium bg-surface border border-line rounded-lg text-ink cursor-pointer"
                >
                  {MOVEMENT_PATTERN_OPTIONS.map((opt) => (
                    <option key={opt.id} value={opt.id}>{opt.label}</option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <p className="text-[11px] font-semibold text-muted uppercase tracking-wider">Mano</p>
                <div className="flex items-center gap-1 p-1 bg-subtle rounded-lg">
                  {(
                    [
                      { id: "RH", label: "RH" },
                      { id: "LH", label: "LH" },
                      { id: "both", label: "Ambas" },
                    ] as Array<{ id: HandDisplay; label: string }>
                  ).map((h) => (
                    <button
                      key={h.id}
                      type="button"
                      onClick={() => onChangePianoHand(h.id)}
                      className={`flex-1 px-2 py-1.5 text-xs font-semibold rounded-md cursor-pointer transition-colors ${
                        pianoHand === h.id ? "bg-surface text-accent shadow-xs" : "text-muted hover:text-ink"
                      }`}
                    >
                      {h.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5">
                <p className="text-[11px] font-semibold text-muted uppercase tracking-wider">Etiquetas</p>
                <div className="flex items-center gap-1 p-1 bg-subtle rounded-lg">
                  {(
                    [
                      { id: "note", label: "Nota" },
                      { id: "degree", label: "Grado" },
                      { id: "finger", label: "Dedo" },
                    ] as Array<{ id: PianoLabelMode; label: string }>
                  ).map((lm) => (
                    <button
                      key={lm.id}
                      type="button"
                      onClick={() => setPianoLabelMode(lm.id)}
                      className={`flex-1 px-2 py-1.5 text-xs font-semibold rounded-md cursor-pointer transition-colors ${
                        pianoLabelMode === lm.id ? "bg-surface text-accent shadow-xs" : "text-muted hover:text-ink"
                      }`}
                    >
                      {lm.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Consolidation Controls: Cardinality Filter (5-9), Fixed Base Chord + Drone, Colli/UNLP Energy, Starting-Note Rotation, Cyclic Chains & Arp+Scale */}
            {explorerMode === "escala" && (
              <div className="bg-canvas border border-line rounded-xl p-4 space-y-4">
                {/* Row 1: Cardinality Filter + Author/Book search */}
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2.5">
                  <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filtrar escalas por cantidad de notas">
                    <span className="text-[11px] font-semibold text-muted uppercase tracking-wider mr-1">Notas:</span>
                    {CARDINALITY_FILTERS.map((cf) => (
                      <button
                        key={String(cf.id)}
                        type="button"
                        onClick={() => {
                          setCardinalityFilter(cf.id);
                          const nextList = filterScalesCatalog(cf.id, scaleSearch);
                          if (nextList.length > 0 && !nextList.some((s) => s.id === activePreset.id)) {
                            onChangePresetId(nextList[0].id);
                            setBaseChordQuality(nextList[0].suggestedChord);
                          }
                        }}
                        className={`px-2.5 py-1 text-[11px] font-semibold rounded-md border cursor-pointer transition-colors ${
                          cardinalityFilter === cf.id
                            ? "bg-accent text-white border-accent"
                            : "bg-surface text-muted border-line hover:text-ink"
                        }`}
                      >
                        {cf.label}
                      </button>
                    ))}
                  </div>
                  <input
                    type="search"
                    value={scaleSearch}
                    onChange={(e) => setScaleSearch(e.target.value)}
                    placeholder="Filtrar autor o escala (Russell, Flamenca, Blues 9n...)"
                    aria-label="Filtrar escala por autor o nombre"
                    className="w-full lg:w-72 px-3 py-1.5 text-xs bg-surface border border-line rounded-lg text-ink"
                  />
                </div>

                {/* Row 2: Fixed Base Chord + Drone Toggle + Colli/UNLP Energy Toggle + Auto-Accel */}
                <div className="flex flex-wrap items-center justify-between gap-2.5 pt-2.5 border-t border-line">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-[11px] font-semibold text-muted uppercase tracking-wider mr-1">Acorde fijo:</span>
                    {BASE_CHORD_OPTIONS.map((ch) => (
                      <button
                        key={ch.id}
                        type="button"
                        title={ch.description}
                        onClick={() => setBaseChordQuality(ch.id)}
                        className={`px-2.5 py-1 text-[11px] font-mono font-semibold rounded-md border cursor-pointer ${
                          baseChordQuality === ch.id
                            ? "bg-indigo-600 text-white border-indigo-600"
                            : "bg-surface text-ink border-line hover:border-accent/50"
                        }`}
                      >
                        {NOTE_NAMES[rootPc]}{ch.label}
                      </button>
                    ))}
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setChordDroneOn((v) => !v)}
                      aria-pressed={chordDroneOn}
                      className={`px-3 py-1.5 text-[11px] font-semibold rounded-lg border cursor-pointer transition-colors ${
                        chordDroneOn
                          ? "bg-emerald-600 text-white border-emerald-600"
                          : "bg-surface text-ink border-line hover:border-accent/50"
                      }`}
                    >
                      {chordDroneOn ? "🔊 Drone Activo" : "🔊 Drone Acorde"}
                    </button>

                    <button
                      type="button"
                      onClick={() => setShowEnergyColli((v) => !v)}
                      aria-pressed={showEnergyColli}
                      className={`px-3 py-1.5 text-[11px] font-semibold rounded-lg border cursor-pointer transition-colors ${
                        showEnergyColli
                          ? "bg-amber-600 text-white border-amber-600"
                          : "bg-surface text-ink border-line hover:border-accent/50"
                      }`}
                    >
                      🎨 Energía Melódica (Colli / UNLP)
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setAutoAccelOn((v) => {
                          const next = !v;
                          if (next) {
                            accelBpmRef.current = fretBpm;
                            setAccelBpm(fretBpm);
                          }
                          return next;
                        });
                      }}
                      aria-pressed={autoAccelOn}
                      title="Acelera automáticamente +4 BPM cada 2 vueltas completas en reproducción"
                      className={`px-3 py-1.5 text-[11px] font-semibold rounded-lg border cursor-pointer transition-colors ${
                        autoAccelOn
                          ? "bg-accent text-white border-accent"
                          : "bg-surface text-ink border-line hover:border-accent/50"
                      }`}
                    >
                      ⚡ +4 BPM / 2 vueltas{autoAccelOn ? ` (${accelBpm} BPM${playbackLoops > 0 ? ` · v${playbackLoops}` : ""})` : ""}
                    </button>
                  </div>
                </div>

                {/* Colli / ILMT UNLP Energy Legend & Scale Degrees Breakdown */}
                {showEnergyColli && (
                  <div className="p-3 rounded-lg bg-surface border border-line space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                      <span className="font-semibold text-ink">
                        Análisis de Energía Melódica (Colli / ILMT UNLP) sobre {NOTE_NAMES[rootPc]}{baseChordQuality}:
                      </span>
                      <div className="flex flex-wrap gap-2 text-[10px] font-mono">
                        <span className="px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-700 border border-emerald-500/30">● Estable (acorde)</span>
                        <span className="px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-800 border border-amber-500/35">↑/↓ Dinamizante (½ tono)</span>
                        <span className="px-1.5 py-0.5 rounded bg-rose-500/15 text-rose-700 border border-rose-500/30">◆ Tensionante (color)</span>
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {baseUniqueScalePcs.map((semi, idx) => {
                        const noteLabel = NOTE_NAMES[(rootPc + semi) % 12];
                        const en = classifyMelodicEnergy(semi, baseChordQuality);
                        return (
                          <span
                            key={semi}
                            title={en.resolutionHint}
                            className={`px-2 py-1 rounded-md border text-[11px] font-mono font-semibold ${en.badgeClass}`}
                          >
                            {idx + 1}ª {noteLabel} {en.symbol}
                          </span>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Row 3: Starting-Note Rotation (keep scale & fixed chord drone!) */}
                <div className="flex flex-wrap items-center gap-1.5 pt-2.5 border-t border-line">
                  <span className="text-[11px] font-semibold text-muted uppercase tracking-wider mr-1">
                    Empezar en (escala fija):
                  </span>
                  {baseUniqueScalePcs.map((semi, idx) => {
                    const degNote = NOTE_NAMES[(rootPc + semi) % 12];
                    return (
                      <button
                        key={`${idx}-${semi}`}
                        type="button"
                        onClick={() => setStartDegreeIdx(idx)}
                        className={`px-2.5 py-1 text-[11px] font-mono font-semibold rounded-md border cursor-pointer ${
                          startDegreeIdx === idx
                            ? "bg-accent text-white border-accent"
                            : "bg-surface text-ink border-line hover:border-accent/50"
                        }`}
                      >
                        {idx + 1}ª ({degNote})
                      </button>
                    );
                  })}
                </div>

                {/* Row 4: Continuous Cyclic Chains, Recorrido por Acordes & 7 Arp+Escala Variants */}
                <div className="space-y-2 pt-2.5 border-t border-line">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[11px] font-semibold text-muted uppercase tracking-wider">
                      Cadenas Cíclicas · Recorrido por Acordes · Arpegio + Escala (7 variantes)
                    </span>
                    <span className="text-[11px] text-muted">
                      {TRAVERSAL_MODE_OPTIONS.find((t) => t.id === traversalMode)?.tip}
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {TRAVERSAL_MODE_OPTIONS.map((tm) => (
                      <button
                        key={tm.id}
                        type="button"
                        onClick={() => setTraversalMode(tm.id)}
                        className={`px-2.5 py-1 text-[11px] font-semibold rounded-md border cursor-pointer transition-colors ${
                          traversalMode === tm.id
                            ? tm.group === "cyclic"
                              ? "bg-indigo-600 text-white border-indigo-600"
                              : tm.group === "chord_traversal"
                              ? "bg-emerald-600 text-white border-emerald-600"
                              : tm.group === "arp_scale"
                              ? "bg-amber-600 text-white border-amber-600"
                              : "bg-accent text-white border-accent"
                            : "bg-surface text-ink border-line hover:border-accent/50"
                        }`}
                      >
                        {tm.shortLabel}
                      </button>
                    ))}
                  </div>
                  {activeCatalogMeta && (
                    <p className="text-[11px] text-muted">
                      Fuente: <span className="font-semibold text-ink">{activeCatalogMeta.author}</span> ·{" "}
                      <span>{activeCatalogMeta.book}</span> ·{" "}
                      <span className="font-mono text-accent">{activeCatalogMeta.cardinality} notas</span>
                    </p>
                  )}
                </div>
              </div>
            )}

            {/* Piano physical mechanics bar: Voicing modes (Acordes) OR Scale pathways (Escalas) */}
            <div className="bg-canvas border border-line rounded-xl p-4 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-[11px] font-semibold text-muted uppercase tracking-wider">
                  {explorerMode === "acorde"
                    ? "Mecánica pianística de Voicings (LH / RH / Notas guía)"
                    : "Enfoque de digitación en Piano (1 y 2 manos)"}
                </p>
                <span className="text-xs text-muted">
                  {explorerMode === "acorde"
                    ? PIANO_VOICING_OPTIONS.find((v) => v.id === pianoVoicingMode)?.tip
                    : PIANO_SCALE_APPROACH_OPTIONS.find((s) => s.id === pianoScaleApproach)?.tip}
                </span>
              </div>
              {explorerMode === "acorde" ? (
                <div className="flex flex-wrap gap-1.5">
                  {PIANO_VOICING_OPTIONS.map((v) => (
                    <button
                      key={v.id}
                      type="button"
                      onClick={() => {
                        onChangePianoVoicingMode(v.id);
                        if (v.id !== "standard") onChangePianoHand("both");
                      }}
                      className={`px-3 py-1.5 text-xs font-semibold rounded-lg border cursor-pointer transition-colors whitespace-nowrap shrink-0 ${
                        pianoVoicingMode === v.id
                          ? "bg-accent text-white border-accent"
                          : "bg-surface text-ink border-line hover:border-accent/50"
                      }`}
                    >
                      {v.label}
                    </button>
                  ))}
                </div>
              ) : (
                <div className="flex flex-wrap gap-1.5">
                  {PIANO_SCALE_APPROACH_OPTIONS.map((sc) => (
                    <button
                      key={sc.id}
                      type="button"
                      onClick={() => {
                        setTraversalMode("scale_mode");
                        onChangePianoScaleApproach(sc.id);
                        onChangePianoHand(sc.id === "one_hand" ? "RH" : "both");
                      }}
                      className={`px-3 py-1.5 text-xs font-semibold rounded-lg border cursor-pointer transition-colors whitespace-nowrap shrink-0 ${
                        traversalMode === "scale_mode" && effectiveScaleApproach === sc.id
                          ? "bg-accent text-white border-accent"
                          : "bg-surface text-ink border-line hover:border-accent/50"
                      }`}
                    >
                      {sc.label}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2">
              <div>
                <h2 className="font-display text-2xl font-semibold text-ink">
                  {NOTE_NAMES[rootPc]} {activePreset.label}
                </h2>
                <p className="mt-1 text-sm text-muted">
                  Estructura: <span className="font-mono text-ink">{activePreset.desc}</span> ·{" "}
                  <span className="font-mono text-xs">
                    {explorerMode === "escala" ? pianoModePassage.noteCount : pianoSequence.length} pasos
                  </span>
                </p>
              </div>
              <p className="font-mono text-sm text-accent">
                {highlightedMidis.map((m) => NOTE_NAMES[m % 12]).join(" – ")}
              </p>
            </div>

            <AdaptiveInstrumentScore
              events={
                explorerMode === "acorde"
                  ? [
                      {
                        midis:
                          pianoSplitVoicing.lhMidis.length > 0 || pianoSplitVoicing.rhMidis.length > 0
                            ? [...pianoSplitVoicing.lhMidis, ...pianoSplitVoicing.rhMidis]
                            : highlightedMidis,
                        rhMidis: pianoSplitVoicing.rhMidis.length > 0 ? pianoSplitVoicing.rhMidis : undefined,
                        lhMidis: pianoSplitVoicing.lhMidis.length > 0 ? pianoSplitVoicing.lhMidis : undefined,
                        duration: "w" as const,
                        label: `${NOTE_NAMES[rootPc]} ${activePreset.label}`,
                      },
                    ]
                  : pianoModePassage.rhEvents
              }
              rhEvents={
                explorerMode === "escala" && pianoModePassage.hasTwoHands
                  ? pianoModePassage.rhEvents
                  : undefined
              }
              lhEvents={
                explorerMode === "escala" && pianoModePassage.hasTwoHands
                  ? pianoModePassage.lhEvents
                  : undefined
              }
              activeRhIndex={activeTimelineStep?.activeRhIdx ?? -1}
              activeLhIndex={activeTimelineStep?.activeLhIdx ?? -1}
              instrumentOverride={
                explorerMode === "escala" && pianoModePassage.hasTwoHands ? "piano" : undefined
              }
              singleHandOnly={explorerMode === "escala" ? pianoModePassage.singleHandOnly : undefined}
              timeSignature="4/4"
              barsPerSystem={2}
              concertRootPc={rootPc}
              activeIndex={
                explorerMode === "escala" && !pianoModePassage.hasTwoHands
                  ? activeTimelineStep?.activeRhIdx ?? -1
                  : -1
              }
              allowPercussion={false}
              allowVisualToggle={false}
              scaleIntervals={activePreset.intervals}
              scaleName={activePreset.label}
              title={`Partitura en vivo · ${NOTE_NAMES[rootPc]} ${activePreset.label}`}
              subtitle={
                instrumentProfile === "melodic" && !(explorerMode === "escala" && pianoModePassage.hasTwoHands)
                  ? "Partitura transportada en tamaño ampliado (sin teclado ni diapasón superpuestos)"
                  : explorerMode === "escala"
                  ? `Modo activo: ${
                      PIANO_SCALE_APPROACH_OPTIONS.find((s) => s.id === effectiveScaleApproach)?.label ?? ""
                    } · ${pianoModePassage.hasTwoHands ? "Grand Staff (Sol + Fa)" : "Clave de Sol"} · 4/4`
                  : "Adaptada al instrumento activo (Grand Staff / TAB / Transporte real)"
              }
              className={instrumentProfile === "melodic" ? "p-5" : ""}
              onNoteClick={(_idx, midis) => {
                if (midis.length === 0) return;
                const uniq = Array.from(new Set(midis));
                if (uniq.length > 1) playChord(uniq, 1.1, 0);
                else if (uniq[0]) playPianoNote(uniq[0], 0.65);
              }}
            />

            {instrumentProfile === "guitar" || instrumentProfile === "bass" ? (
              <div className="bg-surface rounded-xl p-4 border border-line w-full max-w-full overflow-x-auto">
                <FretboardVisualizer
                  key={`auto-fret-${instrumentProfile}-${fretSystem}-${explorerMode}-${rootPc}-${activePreset.intervals.join(",")}`}
                  rootPitchClass={rootPc}
                  scaleIntervals={activePreset.intervals}
                  scaleName={activePreset.label}
                  instrument={instrumentProfile === "bass" ? "bass_4" : "guitar_6"}
                  system={
                    instrumentProfile === "bass"
                      ? fretSystem.startsWith("bass_")
                        ? fretSystem
                        : "bass_low_pos"
                      : fretSystem === "all_neck"
                      ? "pos_1"
                      : fretSystem
                  }
                  chordMode={explorerMode === "acorde"}
                  chordIntervals={activePreset.intervals}
                  bpm={fretBpm}
                  onPlayNote={(midi, dur) =>
                    instrumentProfile === "bass"
                      ? playBassNote(midi, dur ?? 0.6)
                      : playPianoNote(midi, dur ?? 0.45)
                  }
                />
              </div>
            ) : instrumentProfile === "melodic" ? (
              <p className="text-xs text-muted bg-subtle/60 border border-line rounded-xl px-4 py-3">
                Modo instrumento melódico / viento activo: la partitura superior muestra la transposición escrita real sin teclados ni diapasones superpuestos.
              </p>
            ) : (
              <>
                <div className="bg-surface rounded-xl p-4 border border-line w-full max-w-full overflow-hidden">
                  <Piano88
                    steps={explorerMode === "escala" ? pianoModePassage.steps : pianoSequence}
                    hand={pianoHand}
                    labelMode={pianoLabelMode}
                    activeIndex={
                      explorerMode === "escala" && pianoModePassage.hasTwoHands
                        ? null
                        : explorerMode === "escala"
                        ? activeTimelineStep?.activeRhIdx ?? null
                        : pianoActiveIdx
                    }
                    lhMidis={
                      explorerMode === "acorde"
                        ? pianoSplitVoicing.lhMidis
                        : activeTimelineStep
                        ? activeTimelineStep.lhMidis
                        : pianoModePassage.previewLh
                    }
                    rhMidis={
                      explorerMode === "acorde"
                        ? pianoSplitVoicing.rhMidis
                        : activeTimelineStep
                        ? activeTimelineStep.rhMidis
                        : pianoModePassage.hasTwoHands
                        ? pianoModePassage.previewRh
                        : []
                    }
                    guideMidis={explorerMode === "acorde" ? pianoSplitVoicing.guideMidis : []}
                    onKeyClick={(midi) => playPianoNote(midi, 0.8)}
                    autoScroll
                    showMinimap
                    defaultFocused
                    showFocusToggle
                  />
                </div>
                <p className="text-xs text-muted">
                  Vista focalizada de 3 octavas por defecto para lectura clara. Usá <strong>Ver 88 teclas</strong> para desplegar el teclado completo o <strong>Dedo</strong> para ver digitaciones 1–5.
                </p>
              </>
            )}

            <PitchConstellationSVG
              rootPc={rootPc}
              initialIntervals={activePreset.intervals}
              onRootChange={onChangeRootPc}
            />
          </div>
        </section>
      )}
    </div>
  );
}
