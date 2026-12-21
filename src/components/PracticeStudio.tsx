// src/components/PracticeStudio.tsx

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Play,
  RotateCcw,
  Volume2,
  CheckCircle2,
  XCircle,
  ArrowLeft,
  ArrowRight,
  BookOpen,
  X,
  ChevronLeft,
  ChevronRight,
  Pause,
  Music2,
  Download,
  Sparkles,
} from "lucide-react";
import { IdiomaticTranslationModal } from "./IdiomaticTranslationModal";
import { FunctionalEarTrainer } from "./FunctionalEarTrainer";
import {
  AudioPrecisionScheduler,
  CHORD_PRESETS,
  EAR_CADENCES,
  EAR_CHORDS,
  EAR_INTERVALS,
  MetroSoundType,
  NOTE_NAMES,
  NOTE_NAMES_ES,
  PROGRESSION_PRESETS,
  SCALE_PRESETS,
  playBassNote,
  playChord,
  playPianoNote,
  playRideCymbal,
  playTimedSequence,
} from "../lib/audio";
import {
  STANDARDS_CORPUS,
  STANDARDS_PROGRESSION_PRESETS,
  type ReharmonizationLayerId,
} from "../data/standardsCorpus";
import type { PracticeConfig as LegacyPracticeConfig } from "../lib/data";
import type {
  CustomCell,
  CustomProgression,
  EarStats,
} from "../lib/storage";
import { usePractice, type PracticeConfig } from "../context/PracticeContext";
import { useInstrument } from "../context/InstrumentContext";
import {
  generatePianoSequence,
  type PatternType,
  type PianoStep,
} from "../lib/pianoEngine";
import {
  generateFretboardPattern,
  type BassFingeringStyle,
  type BassHarmonyPreset,
  type FingeringSystem,
  type GuitarStringSet,
  type GuitarVoicingFamily,
  type InstrumentPreset,
} from "../lib/fretboardEngine";
import { downloadSequenceAsMidi } from "../lib/midiExporter";
import {
  Piano88,
  type HandDisplay,
  type PianoLabelMode,
} from "./Piano88";
import FretboardVisualizer from "./FretboardVisualizer";
import {
  MelodicCellPlayer,
  type MelodicApproach,
  type MelodicTransposition,
} from "./MelodicCellPlayer";
import { AudioSelfRecorder } from "./AudioSelfRecorder";
import { RhythmRadarPanel } from "./RhythmRadarPanel";
import { VoiceLeadingPanel } from "./VoiceLeadingPanel";
import { PhraseGeneratorPanel } from "./PhraseGeneratorPanel";
import { TranscribeStation } from "./TranscribeStation";
import { LiveInputAnalyzerPanel } from "./LiveInputAnalyzerPanel";
import { AdvancedEarGym } from "./AdvancedEarGym";
import { BackingTrackPanel } from "./BackingTrackPanel";
import { AbcQuickNotationPanel } from "./AbcQuickNotationPanel";
import { WorkbookPrintPanel } from "./WorkbookPrintPanel";
import { VocalPitchCurvePanel } from "./VocalPitchCurvePanel";
import { SongbookPanel } from "./SongbookPanel";
import { FsrsReviewPanel } from "./FsrsReviewPanel";
import { ChordFlashcardGym } from "./ChordFlashcardGym";
import { StrumPatternBuilder } from "./StrumPatternBuilder";
import { RhythmicDictationPanel } from "./RhythmicDictationPanel";
import { SubdivisionsElasticLab } from "./rhythm/SubdivisionsElasticLab";
import { DisplacementNegativeLab } from "./rhythm/DisplacementNegativeLab";
import { ClavesGroovesPolyLab } from "./rhythm/ClavesGroovesPolyLab";
import { BombometroFolkloreLab } from "./rhythm/BombometroFolkloreLab";
import { StemMixerPanel } from "./StemMixerPanel";
import { UniversalVoicingLab } from "./UniversalVoicingLab";
import { PitchConstellationSVG } from "./PitchConstellationSVG";
import { FrequencyEarTrainer } from "./FrequencyEarTrainer";
import { PianoFingeringPanel } from "./PianoFingeringPanel";
import { GoodrickCyclesPanel } from "./GoodrickCyclesPanel";
import { PedagogicalHeader } from "./PedagogicalHeader";
import { DropVoicingLab } from "./DropVoicingLab";
import { AdaptiveInstrumentScore } from "./AdaptiveInstrumentScore";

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

type PianoVoicingMode = NonNullable<LegacyPracticeConfig["pianoVoicingMode"]>;
type PianoScaleApproach = NonNullable<LegacyPracticeConfig["pianoScaleApproach"]>;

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
  { id: "one_hand", label: "1 mano", tip: "Foco en paso de pulgar 1-2-3 / 1-2-3-4 en una octava." },
  { id: "two_hands_parallel", label: "2 manos paralelo", tip: "Ambas manos a distancia de octava vigilando cruce de dedos." },
  { id: "two_hands_contrary", label: "2 manos contrario", tip: "Movimiento simétrico opuesto desde la tónica central." },
  { id: "thirds_sixths_tenths", label: "3ªs / 6ªs / 10ªs", tip: "Escala armonizada por intervalos paralelos entre LH y RH." },
];

interface AtrilStep {
  midi: number;
  noteName: string;
  finger: number;
  degree: number;
  isRoot: boolean;
  duration: number;
}

interface AtrilScaleEntry {
  id: string;
  name: string;
  intervals: number[];
}

const ANALYZER_SCALES: AtrilScaleEntry[] = [
  { id: "major", name: "Mayor", intervals: [0, 2, 4, 5, 7, 9, 11] },
  { id: "minor_nat", name: "Menor natural", intervals: [0, 2, 3, 5, 7, 8, 10] },
  { id: "dorian", name: "Dórica", intervals: [0, 2, 3, 5, 7, 9, 10] },
  { id: "phrygian", name: "Frigia", intervals: [0, 1, 3, 5, 7, 8, 10] },
  { id: "lydian", name: "Lidia", intervals: [0, 2, 4, 6, 7, 9, 11] },
  { id: "mixolydian", name: "Mixolidia", intervals: [0, 2, 4, 5, 7, 9, 10] },
  { id: "locrian", name: "Locria", intervals: [0, 1, 3, 5, 6, 8, 10] },
  { id: "harmonic_minor", name: "Menor armónica", intervals: [0, 2, 3, 5, 7, 8, 11] },
  { id: "melodic_minor", name: "Menor melódica", intervals: [0, 2, 3, 5, 7, 9, 11] },
  { id: "pent_major", name: "Pentatónica mayor", intervals: [0, 2, 4, 7, 9] },
  { id: "pent_minor", name: "Pentatónica menor", intervals: [0, 3, 5, 7, 10] },
  { id: "blues", name: "Blues", intervals: [0, 3, 5, 6, 7, 10] },
];

function buildAtrilSteps(config: PracticeConfig): AtrilStep[] {
  const {
    instrument,
    rootPitchClass,
    scaleIntervals,
    octaves = 1,
    movementPattern = "linear_up_down",
    fingeringSystem = "all_neck",
  } = config;

  if (instrument === "piano_88") {
    const pianoSteps = generatePianoSequence({
      rootMidi: 60 + rootPitchClass,
      scaleIntervals,
      octaves,
      pattern: movementPattern,
      stepDuration: 0.5,
    });
    return pianoSteps.map((s) => ({
      midi: s.midi,
      noteName: s.noteName,
      finger: s.fingerRH,
      degree: s.degree,
      isRoot: scaleIntervals.length > 0 && s.degree % scaleIntervals.length === 0,
      duration: s.duration,
    }));
  }

  const fretNotes = generateFretboardPattern(
    rootPitchClass,
    scaleIntervals,
    instrument,
    fingeringSystem
  );
  return fretNotes.map((n) => ({
    midi: n.midi,
    noteName: n.noteName,
    finger: n.finger,
    degree: n.degree,
    isRoot: n.isRoot,
    duration: 0.5,
  }));
}

interface AtrilModeProps {
  config: PracticeConfig;
  onExit: () => void;
}

function AtrilMode({ config, onExit }: AtrilModeProps) {
  const [currentRootPc, setCurrentRootPc] = useState(config.rootPitchClass);
  const [steps, setSteps] = useState<AtrilStep[]>(() => buildAtrilSteps(config));
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [bpm, setBpm] = useState(config.bpm ?? 80);
  const [loopA, setLoopA] = useState<number | null>(null);
  const [loopB, setLoopB] = useState<number | null>(null);
  const [loopCount, setLoopCount] = useState(0);
  const [swingFactor, setSwingFactor] = useState(0.50);
  const [metroSound, setMetroSound] = useState<MetroSoundType>("ride");
  const [bpmLadder, setBpmLadder] = useState(false);
  const schedulerRef = useRef<AudioPrecisionScheduler | null>(null);
  const [analyzerOpen, setAnalyzerOpen] = useState(false);
  const [analyzerNotes, setAnalyzerNotes] = useState<Set<number>>(new Set());
  const [midiStatus, setMidiStatus] = useState<"none" | "requesting" | "connected">("none");
  const [midiFeedback, setMidiFeedback] = useState<"correct" | "wrong" | null>(null);
  const [atrilHand, setAtrilHand] = useState<HandDisplay>("RH");
  const [isIdiomModalOpen, setIsIdiomModalOpen] = useState(false);

  const atrilPianoSteps = useMemo<PianoStep[]>(() => {
    if (config.instrument !== "piano_88") return [];
    return generatePianoSequence({
      rootMidi: 60 + currentRootPc,
      scaleIntervals: config.scaleIntervals,
      octaves: config.octaves ?? 1,
      pattern: config.movementPattern ?? "linear_up_down",
      stepDuration: 0.5,
    });
  }, [config.instrument, config.scaleIntervals, config.octaves, config.movementPattern, currentRootPc]);

  const handleDownloadMidi = useCallback(() => {
    downloadSequenceAsMidi(
      steps.map((s) => ({ midi: s.midi, duration: 60 / bpm, velocity: s.isRoot ? 104 : 88 })),
      `${NOTE_NAMES[currentRootPc]}_${config.scaleName}_${config.instrument}`,
      bpm
    );
  }, [steps, bpm, currentRootPc, config.scaleName, config.instrument]);

  const midiAccessRef = useRef<unknown>(null);
  const stepsRef = useRef(steps);
  const currentIndexRef = useRef(currentIndex);
  const goToStepRef = useRef<(i: number) => void>(() => {});

  const currentStep = steps[currentIndex];

  const goToStep = useCallback(
    (idx: number) => {
      if (steps.length === 0) return;
      const wrapped = ((idx % steps.length) + steps.length) % steps.length;
      setCurrentIndex(wrapped);
      const step = steps[wrapped];
      if (step) playPianoNote(step.midi, Math.min(0.45, (60 / bpm) * 0.45));
    },
    [steps, bpm]
  );

  useEffect(() => {
    stepsRef.current = steps;
    currentIndexRef.current = currentIndex;
    goToStepRef.current = goToStep;
  }, [steps, currentIndex, goToStep]);

  useEffect(() => {
    if (!isPlaying) {
      if (schedulerRef.current) {
        schedulerRef.current.stop();
        schedulerRef.current = null;
      }
      return;
    }

    const isLoopActive = loopA !== null && loopB !== null && loopB >= loopA;
    const offset = isLoopActive ? loopA : 0;
    const activeLength = isLoopActive ? loopB - loopA + 1 : steps.length;

    const sched = new AudioPrecisionScheduler({
      bpm,
      swingFactor,
      metroSound,
      bpmLadder,
      subdivisionsPerBeat: 2,
      beatsPerBar: 4,
      onStep: ({ stepIndex, audioTime, isOffBeat }) => {
        const actualIdx = offset + (stepIndex % activeLength);
        setCurrentIndex(actualIdx);
        const step = steps[actualIdx];
        if (step) {
          const beatSec = 60 / bpm;
          const noteDur = (isOffBeat ? beatSec * (1 - swingFactor) : beatSec * swingFactor) * 0.88;
          playPianoNote(step.midi, Math.max(0.18, noteDur), 0, 0.22, audioTime);
        }
      },
      onLoopComplete: (count, nextBpm) => {
        setLoopCount(count);
        if (bpmLadder && nextBpm !== bpm) {
          setBpm(nextBpm);
        }
      },
      onBpmChange: (nextBpm) => {
        setBpm(nextBpm);
      }
    });

    schedulerRef.current = sched;
    const initialStep = Math.max(0, currentIndex - offset);
    sched.start(activeLength, initialStep);

    return () => {
      sched.stop();
      schedulerRef.current = null;
    };
  }, [isPlaying, steps, loopA, loopB, bpm, swingFactor, metroSound, bpmLadder]);

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (analyzerOpen) {
        if (e.key === "Escape") setAnalyzerOpen(false);
        return;
      }
      if (e.key === "Escape") onExit();
      else if (e.key === "ArrowRight") { e.preventDefault(); goToStep(currentIndex + 1); }
      else if (e.key === "ArrowLeft") { e.preventDefault(); goToStep(currentIndex - 1); }
      else if (e.key === " ") { e.preventDefault(); setIsPlaying((p) => !p); }
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [currentIndex, goToStep, onExit, analyzerOpen]);

  const setLoopPointA = () => {
    setLoopA(currentIndex);
    if (loopB !== null && currentIndex > loopB) setLoopB(null);
  };
  const setLoopPointB = () => {
    if (loopA !== null && currentIndex < loopA) {
      setLoopA(currentIndex);
      setLoopB(loopA);
    } else setLoopB(currentIndex);
  };
  const clearLoop = () => {
    setLoopA(null);
    setLoopB(null);
    setLoopCount(0);
  };

  const transposeRoot = useCallback(
    (delta: number) => {
      const newPc = (((currentRootPc + delta) % 12) + 12) % 12;
      setCurrentRootPc(newPc);
      const newConfig: PracticeConfig = { ...config, rootPitchClass: newPc };
      const newSteps = buildAtrilSteps(newConfig);
      setSteps(newSteps);
      setCurrentIndex(0);
      setLoopA(null);
      setLoopB(null);
      setLoopCount(0);
      setIsPlaying(false);
      const first = newSteps[0];
      if (first) playPianoNote(first.midi, 0.5);
    },
    [config, currentRootPc]
  );

  useEffect(() => {
    let cancelled = false;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const nav = typeof navigator !== "undefined" ? (navigator as any) : null;
    if (!nav || typeof nav.requestMIDIAccess !== "function") {
      setMidiStatus("none");
      return;
    }
    setMidiStatus("requesting");
    try {
      const midiPromise = nav.requestMIDIAccess();
      if (!midiPromise || typeof midiPromise.then !== "function") {
        setMidiStatus("none");
        return;
      }
      midiPromise
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        .then((access: any) => {
          if (cancelled) {
            if (access?.inputs) {
              // eslint-disable-next-line @typescript-eslint/no-explicit-any
              access.inputs.forEach((input: any) => { input.onmidimessage = null; });
            }
            return;
          }
          midiAccessRef.current = access;
          setMidiStatus("connected");
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          access.inputs.forEach((input: any) => {
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            input.onmidimessage = (e: any) => {
              if (!e?.data) return;
              const [status, note, velocity] = e.data;
              const command = status & 0xf0;
              if (command === 0x90 && velocity > 0) {
                const step = stepsRef.current[currentIndexRef.current];
                if (step && note === step.midi) {
                  setMidiFeedback("correct");
                  goToStepRef.current(currentIndexRef.current + 1);
                } else setMidiFeedback("wrong");
                window.setTimeout(() => setMidiFeedback(null), 600);
              }
            };
          });
        })
        .catch(() => {
          if (!cancelled) setMidiStatus("none");
        });
    } catch {
      setMidiStatus("none");
    }

    return () => {
      cancelled = true;
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const access = midiAccessRef.current as any;
      midiAccessRef.current = null;
      if (access?.inputs) {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        access.inputs.forEach((input: any) => { input.onmidimessage = null; });
      }
    };
  }, []);

  const toggleAnalyzerNote = (pc: number) => {
    setAnalyzerNotes((prev) => {
      const next = new Set(prev);
      if (next.has(pc)) next.delete(pc);
      else next.add(pc);
      return next;
    });
  };

  const analyzerMatches = useMemo(() => {
    if (analyzerNotes.size < 3) return [];
    const out: Array<{ label: string }> = [];
    for (const scale of ANALYZER_SCALES) {
      for (let root = 0; root < 12; root++) {
        const pcs = new Set(scale.intervals.map((iv) => (root + iv) % 12));
        const contains = [...analyzerNotes].every((pc) => pcs.has(pc));
        if (contains) out.push({ label: `${NOTE_NAMES[root]} ${scale.name}` });
      }
    }
    return out.slice(0, 12);
  }, [analyzerNotes]);

  return (
    <div className="atril-overlay fixed inset-0 z-50 bg-slate-950 text-slate-100 flex flex-col">
      <header className="flex items-center justify-between gap-4 px-6 py-4 border-b border-white/10">
        <div className="min-w-0">
          <h2 className="font-display text-lg font-semibold truncate">{config.title}</h2>
          <p className="text-xs text-white/50 truncate">
            {NOTE_NAMES[currentRootPc]} {config.scaleName} · {config.instrument} · {steps.length} pasos
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0 print:hidden">
          <span className="text-xs font-mono text-white/60 bg-white/5 px-2 py-1 rounded">BPM {bpm}</span>
          {loopA !== null && loopB !== null && (
            <span className="text-xs font-mono text-amber-300 bg-amber-500/10 px-2 py-1 rounded border border-amber-500/30">
              Loop {loopA + 1}–{loopB + 1} · {loopCount}×
            </span>
          )}
          <button
            type="button"
            onClick={() => setIsIdiomModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-indigo-500/20 text-indigo-200 border border-indigo-400/40 hover:bg-indigo-500/30 transition-colors cursor-pointer"
            title="Adaptar ejercicio a mi instrumento o comparar en los 4"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Adaptar / Comparar</span>
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-white/10 hover:bg-white/20 transition-colors cursor-pointer"
            title="Imprimir vista de estudio"
          >
            <span>Imprimir</span>
          </button>
          <button
            type="button"
            onClick={handleDownloadMidi}
            disabled={steps.length === 0}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-emerald-500/20 text-emerald-200 border border-emerald-400/40 hover:bg-emerald-500/30 disabled:opacity-40 transition-colors cursor-pointer"
            title="Descargar la secuencia actual como archivo MIDI estándar (.mid)"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Descargar .MID</span>
          </button>
          <button
            type="button"
            onClick={onExit}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-white/10 hover:bg-white/20 transition-colors cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
            <span>Salir (Esc)</span>
          </button>
        </div>
      </header>

      <div className="px-6 py-2.5 border-b border-white/10 bg-slate-950/90 print:hidden">
        <AudioSelfRecorder compact dark contextLabel={`${NOTE_NAMES[currentRootPc]} ${config.scaleName}`} />
      </div>

      {/* Precision Audio Controls: Swing & Ride Cymbal */}
      <div className="px-6 py-2.5 border-b border-white/10 bg-slate-900/60 print:hidden flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex flex-wrap items-center gap-4">
          {/* Swing Slider */}
          <div className="flex items-center gap-2 bg-white/5 px-3 py-1.5 rounded-lg border border-white/10">
            <span className="text-white/60 font-medium">Swing:</span>
            <input
              type="range"
              min={50}
              max={67}
              step={1}
              value={Math.round(swingFactor * 100)}
              onChange={(e) => setSwingFactor(Number(e.target.value) / 100)}
              aria-label="Ajuste de swing"
              className="w-24 accent-indigo-400 cursor-pointer"
            />
            <span className="font-mono text-indigo-300 font-semibold tabular-nums w-24">
              {Math.round(swingFactor * 100)}% {swingFactor <= 0.52 ? "(Recto)" : swingFactor >= 0.65 ? "(Swing Jazz)" : "(Medio)"}
            </span>
          </div>

          {/* Metronome Sound */}
          <div className="flex items-center gap-1 bg-white/5 p-1 rounded-lg border border-white/10">
            <span className="text-white/60 px-1.5 font-medium">Metrónomo:</span>
            {(["ride", "click", "silent"] as const).map((snd) => (
              <button
                key={snd}
                type="button"
                onClick={() => setMetroSound(snd)}
                className={`px-2.5 py-1 rounded text-xs font-semibold transition-colors cursor-pointer ${
                  metroSound === snd
                    ? "bg-indigo-500 text-white shadow-xs"
                    : "text-white/60 hover:text-white"
                }`}
              >
                {snd === "ride" ? "🥁 Ride Jazz" : snd === "click" ? "⏱️ Click" : "Silencio"}
              </button>
            ))}
          </div>

          {/* BPM Ladder */}
          <button
            type="button"
            onClick={() => setBpmLadder((v) => !v)}
            className={`px-3 py-1.5 rounded-lg border text-xs font-semibold transition-colors cursor-pointer ${
              bpmLadder
                ? "bg-amber-500/20 text-amber-300 border-amber-400/50 shadow-xs"
                : "bg-white/5 text-white/60 border-white/10 hover:text-white"
            }`}
            title="Aumenta automáticamente +5 BPM cada 2 vueltas completas de la rutina"
          >
            {bpmLadder ? "⚡ Escalera BPM (+5 / 2 vueltas): ACTIVA" : "Escalera BPM (+5): Inactiva"}
          </button>
        </div>

        {/* BPM Quick Adjust */}
        <div className="flex items-center gap-2 bg-white/5 px-3 py-1.5 rounded-lg border border-white/10">
          <span className="text-white/60 font-medium">Tempo:</span>
          <button
            type="button"
            onClick={() => setBpm((b) => Math.max(30, b - 5))}
            className="w-6 h-6 flex items-center justify-center rounded bg-white/10 hover:bg-white/20 text-white font-semibold cursor-pointer"
          >
            −
          </button>
          <span className="font-mono text-white font-semibold tabular-nums w-12 text-center">{bpm}</span>
          <button
            type="button"
            onClick={() => setBpm((b) => Math.min(260, b + 5))}
            className="w-6 h-6 flex items-center justify-center rounded bg-white/10 hover:bg-white/20 text-white font-semibold cursor-pointer"
          >
            +
          </button>
        </div>
      </div>

      <main className="flex-1 flex flex-col items-center justify-center gap-8 px-6 overflow-y-auto">
        {analyzerOpen ? (
          <div className="w-full max-w-3xl">
            <h3 className="text-base font-semibold mb-1">Analizador inverso</h3>
            <p className="text-xs text-white/50 mb-4">
              Seleccioná 3 o más notas para detectar qué escalas las contienen.
            </p>
            <div className="grid grid-cols-4 sm:grid-cols-6 md:grid-cols-12 gap-2">
              {NOTE_NAMES.map((name, pc) => {
                const active = analyzerNotes.has(pc);
                return (
                  <button
                    key={pc}
                    type="button"
                    onClick={() => toggleAnalyzerNote(pc)}
                    className={`py-2.5 text-sm font-semibold rounded-lg border transition-colors cursor-pointer ${
                      active
                        ? "bg-indigo-500 border-indigo-400 text-white"
                        : "bg-white/5 border-white/10 hover:bg-white/10"
                    }`}
                  >
                    {name}
                  </button>
                );
              })}
            </div>
            {analyzerMatches.length > 0 && (
              <div className="mt-5">
                <p className="text-xs text-white/50 mb-2">Coincidencias ({analyzerMatches.length}):</p>
                <div className="flex flex-wrap gap-2">
                  {analyzerMatches.map((m, i) => (
                    <span key={i} className="px-2.5 py-1 text-xs rounded bg-emerald-500/15 text-emerald-200 border border-emerald-500/30">
                      {m.label}
                    </span>
                  ))}
                </div>
              </div>
            )}
            {analyzerMatches.length === 0 && analyzerNotes.size >= 3 && (
              <p className="mt-5 text-xs text-white/40">
                Ninguna escala del catálogo contiene todas las notas seleccionadas.
              </p>
            )}
          </div>
        ) : (
          <>
            <div className="text-center">
              <p className="text-[11px] uppercase tracking-[0.2em] text-white/40 mb-2">
                Paso {currentIndex + 1} de {steps.length}
              </p>
              <p
                className={`text-[10rem] leading-none font-bold tabular-nums ${
                  midiFeedback === "correct"
                    ? "text-emerald-400"
                    : midiFeedback === "wrong"
                    ? "text-rose-400"
                    : currentStep?.isRoot
                    ? "text-amber-300"
                    : "text-white"
                }`}
              >
                {currentStep?.noteName ?? "—"}
              </p>
              {currentStep && (
                <div className="mt-4 flex items-center justify-center gap-3 text-sm text-white/60">
                  <span className="px-2 py-0.5 rounded bg-white/5">Dedo {currentStep.finger}</span>
                  <span className="px-2 py-0.5 rounded bg-white/5">Grado {currentStep.degree}</span>
                  {currentStep.isRoot && (
                    <span className="px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/30">
                      Tónica
                    </span>
                  )}
                </div>
              )}
            </div>

            <div className="w-full max-w-4xl">
              <div className="flex gap-0.5 h-2">
                {steps.map((_, i) => {
                  const inLoop = loopA !== null && loopB !== null && i >= loopA && i <= loopB;
                  const isA = i === loopA;
                  const isB = i === loopB;
                  const isCurrent = i === currentIndex;
                  let cls = "bg-white/10";
                  if (isCurrent) cls = "bg-indigo-500";
                  else if (isA || isB) cls = "bg-amber-400";
                  else if (inLoop) cls = "bg-amber-400/40";
                  return <div key={i} className={`flex-1 rounded ${cls}`} />;
                })}
              </div>
              <div className="flex justify-between mt-1 text-[10px] text-white/40 font-mono">
                <span>1</span>
                <span>{steps.length}</span>
              </div>
            </div>

            {/* Live instrument visualization inside AtrilMode */}
            <div className="w-full max-w-6xl bg-slate-900/70 border border-white/10 rounded-xl p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-[11px] uppercase tracking-wider text-white/50">
                  Digitación en vivo ·{" "}
                  {config.instrument === "piano_88"
                    ? "Piano 88 teclas"
                    : config.instrument.replace("_", " ")}
                </p>
                {config.instrument === "piano_88" && (
                  <div className="flex items-center gap-1 p-0.5 bg-white/5 rounded-md">
                    {(["RH", "LH", "both"] as HandDisplay[]).map((h) => (
                      <button
                        key={h}
                        type="button"
                        onClick={() => setAtrilHand(h)}
                        className={`px-2 py-0.5 text-[11px] font-semibold rounded cursor-pointer transition-colors ${
                          atrilHand === h
                            ? "bg-indigo-500 text-white"
                            : "text-white/60 hover:text-white"
                        }`}
                      >
                        {h === "both" ? "Ambas" : h}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {config.instrument === "piano_88" ? (
                <Piano88
                  steps={atrilPianoSteps}
                  hand={atrilHand}
                  labelMode="finger"
                  activeIndex={currentIndex}
                  onKeyClick={(m) => playPianoNote(m, 0.45)}
                  autoScroll
                  showMinimap
                />
              ) : (
                <div className="bg-surface text-ink rounded-lg p-3 overflow-x-auto">
                  <FretboardVisualizer
                    key={`atril-${config.instrument}-${config.fingeringSystem ?? "all_neck"}-${currentRootPc}-${config.scaleIntervals.join(",")}`}
                    rootPitchClass={currentRootPc}
                    scaleIntervals={config.scaleIntervals}
                    scaleName={config.scaleName}
                    instrument={config.instrument}
                    system={config.fingeringSystem ?? "all_neck"}
                    bpm={bpm}
                    onPlayNote={(m, d) => playPianoNote(m, d ?? 0.45)}
                  />
                </div>
              )}
            </div>
          </>
        )}
      </main>

      <footer className="px-6 py-4 border-t border-white/10 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => goToStep(currentIndex - 1)}
            className="w-10 h-10 flex items-center justify-center rounded-lg bg-white/10 hover:bg-white/20 transition-colors cursor-pointer"
            aria-label="Paso anterior"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <button
            type="button"
            onClick={() => setIsPlaying((p) => !p)}
            className="w-12 h-12 flex items-center justify-center rounded-lg bg-indigo-500 hover:bg-indigo-400 transition-colors cursor-pointer"
            aria-label={isPlaying ? "Pausa" : "Reproducir"}
          >
            {isPlaying ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5" />}
          </button>
          <button
            type="button"
            onClick={() => goToStep(currentIndex + 1)}
            className="w-10 h-10 flex items-center justify-center rounded-lg bg-white/10 hover:bg-white/20 transition-colors cursor-pointer"
            aria-label="Paso siguiente"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={setLoopPointA}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors cursor-pointer ${
              loopA === currentIndex
                ? "bg-amber-500 text-slate-900 border-amber-400"
                : "bg-white/5 border-white/10 hover:bg-white/10"
            }`}
            title="Marcar inicio de bucle en el paso actual"
          >
            A
          </button>
          <button
            type="button"
            onClick={setLoopPointB}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors cursor-pointer ${
              loopB === currentIndex
                ? "bg-amber-500 text-slate-900 border-amber-400"
                : "bg-white/5 border-white/10 hover:bg-white/10"
            }`}
            title="Marcar fin de bucle en el paso actual"
          >
            B
          </button>
          <button
            type="button"
            onClick={clearLoop}
            disabled={loopA === null && loopB === null}
            className="px-3 py-1.5 text-xs font-semibold rounded-lg bg-white/5 border border-white/10 hover:bg-white/10 disabled:opacity-40 disabled:cursor-default transition-colors cursor-pointer"
          >
            Limpiar loop
          </button>
        </div>

        <div className="flex items-center gap-1.5">
          <span className="text-[11px] text-white/40 uppercase tracking-wider">Quintas</span>
          <button
            type="button"
            onClick={() => transposeRoot(-5)}
            className="px-2.5 py-1.5 text-xs font-semibold rounded-lg bg-white/5 border border-white/10 hover:bg-white/10 transition-colors cursor-pointer"
            title="Bajar una quinta (-5 semitonos)"
          >
            −
          </button>
          <span className="px-2 text-xs font-mono text-white/70">{NOTE_NAMES[currentRootPc]}</span>
          <button
            type="button"
            onClick={() => transposeRoot(7)}
            className="px-2.5 py-1.5 text-xs font-semibold rounded-lg bg-white/5 border border-white/10 hover:bg-white/10 transition-colors cursor-pointer"
            title="Subir una quinta (+7 semitonos)"
          >
            +
          </button>
        </div>

        <button
          type="button"
          onClick={() => setAnalyzerOpen((v) => !v)}
          className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors cursor-pointer ${
            analyzerOpen
              ? "bg-emerald-500 text-slate-900 border-emerald-400"
              : "bg-white/5 border-white/10 hover:bg-white/10"
          }`}
        >
          <Music2 className="w-3.5 h-3.5" />
          <span>{analyzerOpen ? "Volver al atril" : "Analizador inverso"}</span>
        </button>

        <div className="flex items-center gap-2 text-xs">
          <span
            className={`w-2 h-2 rounded-full ${
              midiStatus === "connected"
                ? "bg-emerald-400"
                : midiStatus === "requesting"
                ? "bg-amber-400"
                : "bg-white/20"
            }`}
          />
          <span className="text-white/50">
            MIDI:{" "}
            {midiStatus === "connected"
              ? "conectado"
              : midiStatus === "requesting"
              ? "solicitando…"
              : "no disponible"}
          </span>
        </div>
      </footer>

      <IdiomaticTranslationModal
        isOpen={isIdiomModalOpen}
        onClose={() => setIsIdiomModalOpen(false)}
        exerciseTitle={config.title}
        conceptName={config.scaleName}
        rootPc={currentRootPc}
      />
    </div>
  );
}

interface PracticeStudioProps {
  earStats: EarStats;
  onUpdateEarStats: (next: EarStats) => void;
  initialConfig?: LegacyPracticeConfig | null;
  onConsumeConfig?: () => void;
  onReturnToSection?: (sectionId: string) => void;
  customCells?: CustomCell[];
  onAddCustomCell?: (cell: CustomCell) => void;
  onDeleteCustomCell?: (id: string) => void;
  customProgressions?: CustomProgression[];
  onAddCustomProgression?: (prog: CustomProgression) => void;
  onDeleteCustomProgression?: (id: string) => void;
  onLogMinutes?: (minutes: number) => void;
  externalFocus?: {
    group: "voicings" | "impro" | "ritmo" | "oido" | "cuaderno";
    tool?: string;
    nonce: number;
  } | null;
}

type StudioTab =
  | "oido"
  | "piano"
  | "diapason"
  | "progresiones"
  | "celulas"
  | "ritmo"
  | "transcribir"
  | "en_vivo"
  | "ruta"
  | "acustica"
  | "partituras"
  | "cuaderno";
type EarCategory = "intervalos" | "acordes" | "cadencias";
type EarLevel = "basico" | "completo";

interface TopicBannerState {
  sourceTitle: string;
  practiceGuide?: string;
  sourceSectionId?: string;
  focusInstrument?: string;
}

interface Question {
  answerId: string;
  answerLabel: string;
  rootMidi: number;
  intervals: number[];
  cadenceSteps?: number[][];
}

export function PracticeStudio({
  earStats,
  onUpdateEarStats,
  initialConfig,
  onConsumeConfig,
  onReturnToSection,
  customCells = [],
  onAddCustomCell,
  onDeleteCustomCell,
  customProgressions = [],
  externalFocus,
}: PracticeStudioProps) {
  const {
    activePracticeConfig,
    isAtrilMode,
    closeAtrilMode,
    launchPractice,
    navigationTarget,
    clearNavigationTarget,
  } = usePractice();
  const {
    setFocus,
    instrumentProfile,
    transpositionKey,
    transpositionMeta,
    setTranspositionKey,
    clef,
    activeKeyPc,
    setActiveKeyPc
  } = useInstrument();

  const [practicarGroup, setPracticarGroup] = useState<"voicings" | "impro" | "ritmo" | "oido" | "cuaderno">(() =>
    instrumentProfile === "percussion"
      ? "ritmo"
      : instrumentProfile === "melodic"
      ? "impro"
      : "voicings"
  );
  const [voicingTool, setVoicingTool] = useState<"universal" | "piano88" | "diapason" | "goodrick" | "fingering" | "flashcards" | "drop_legacy">(() =>
    instrumentProfile === "guitar" || instrumentProfile === "bass" ? "diapason" : "universal"
  );
  const [improTool, setImproTool] = useState<"celulas" | "progresiones" | "backing" | "cancionero">(() =>
    instrumentProfile === "bass" ? "backing" : "celulas"
  );
  const [oidoTool, setOidoTool] = useState<"funcional" | "funciones" | "clasico" | "gimnasio" | "transcribir" | "solfeo" | "en_vivo" | "fsrs" | "eq" | "stems">("funcional");

  const [tab, setTab] = useState<StudioTab>(() =>
    instrumentProfile === "percussion"
      ? "ritmo"
      : instrumentProfile === "melodic"
      ? "celulas"
      : instrumentProfile === "guitar" || instrumentProfile === "bass"
      ? "diapason"
      : "piano"
  );
  const [topicBanner, setTopicBanner] = useState<TopicBannerState | null>(null);
  const [category, setCategory] = useState<EarCategory>("intervalos");
  const [ritmoViewMode, setRitmoViewMode] = useState<
    "radar" | "subdivisiones" | "desplaza" | "claves" | "bombometro" | "rasgueo" | "dictado"
  >(() => (instrumentProfile === "guitar" ? "rasgueo" : "radar"));
  const [level, setLevel] = useState<EarLevel>("basico");
  const [question, setQuestion] = useState<Question | null>(null);
  const [selectedAnswer, setSelectedAnswer] = useState<string | null>(null);
  const [rootPc, setRootPc] = useState<number>(activeKeyPc);
  const [explorerMode, setExplorerMode] = useState<"acorde" | "escala">("escala");
  const [presetId, setPresetId] = useState<string>("ionian");
  const prevProfileRef = useRef(instrumentProfile);
  const lastNavNonceRef = useRef<number | null>(null);

  // Piano88 controls
  const [pianoOctaves, setPianoOctaves] = useState<1 | 2>(1);
  const [movementPattern, setMovementPattern] = useState<PatternType>("linear_up_down");
  const [pianoHand, setPianoHand] = useState<HandDisplay>("RH");
  const [pianoLabelMode, setPianoLabelMode] = useState<PianoLabelMode>("note");
  const [pianoVoicingMode, setPianoVoicingMode] = useState<PianoVoicingMode>("drop2");
  const [pianoScaleApproach, setPianoScaleApproach] = useState<PianoScaleApproach>("two_hands_parallel");
  const [pianoActiveIdx, setPianoActiveIdx] = useState<number | null>(null);
  const [pianoPlaying, setPianoPlaying] = useState(false);
  const pianoTimerRef = useRef<number | null>(null);

  // Fretboard controls (Guitarra 6c + Bajo 4/5c)
  const [fretInstrument, setFretInstrument] = useState<InstrumentPreset>("guitar_6");
  const [fretSystem, setFretSystem] = useState<FingeringSystem>("all_neck");
  const [fretBpm, setFretBpm] = useState<number>(90);
  const [guitarVoicingFamily, setGuitarVoicingFamily] = useState<GuitarVoicingFamily>("drop2");
  const [guitarStringSet, setGuitarStringSet] = useState<GuitarStringSet>("1-2-3-4");
  const [bassStyle, setBassStyle] = useState<BassFingeringStyle>("electric_1fpf");
  const [bassHarmonyPreset, setBassHarmonyPreset] = useState<BassHarmonyPreset>("tenths");

  // Progressions & Melodic Cell state
  const [progressionId, setProgressionId] = useState<string>("ii_v_i_maj");
  const [progChordIdx, setProgChordIdx] = useState<number>(0);
  const [progPlaying, setProgPlaying] = useState<boolean>(false);
  const progTimerRef = useRef<number | null>(null);
  const progSchedulerRef = useRef<AudioPrecisionScheduler | null>(null);
  const [fretSwing, setFretSwing] = useState<number>(0.50);
  const [fretMetroSound, setFretMetroSound] = useState<MetroSoundType>("ride");
  const [fretBpmLadder, setFretBpmLadder] = useState<boolean>(false);
  const [cellId, setCellId] = useState<string>("b1_1235");
  const [cellActiveMidi, setCellActiveMidi] = useState<number | null>(null);
  const [melodicTransposition, setMelodicTransposition] = useState<MelodicTransposition>(transpositionKey);

  useEffect(() => {
    setMelodicTransposition(transpositionKey);
  }, [transpositionKey]);
  const [melodicApproach, setMelodicApproach] = useState<MelodicApproach>("bergonzi");
  const [melodicViewMode, setMelodicViewMode] = useState<"celulas" | "generador" | "abc">("celulas");

  const options = useMemo(() => {
    if (category === "intervalos") return EAR_INTERVALS.filter((x) => level === "completo" || x.basic);
    if (category === "acordes") return EAR_CHORDS.filter((x) => level === "completo" || x.basic);
    return EAR_CADENCES.filter((x) => level === "completo" || x.basic);
  }, [category, level]);

  const buildQuestion = useCallback((): Question => {
    const pool = options;
    const picked = pool[Math.floor(Math.random() * pool.length)];
    const rootMidi = 53 + Math.floor(Math.random() * 14);
    if (category === "intervalos") {
      const iv = picked as (typeof EAR_INTERVALS)[number];
      return { answerId: iv.id, answerLabel: iv.label, rootMidi, intervals: [0, iv.semitones] };
    }
    if (category === "acordes") {
      const ch = picked as (typeof EAR_CHORDS)[number];
      return { answerId: ch.id, answerLabel: ch.label, rootMidi, intervals: ch.intervals };
    }
    const cd = picked as (typeof EAR_CADENCES)[number];
    return {
      answerId: cd.id,
      answerLabel: cd.label,
      rootMidi: 55 + Math.floor(Math.random() * 9),
      intervals: [],
      cadenceSteps: cd.steps,
    };
  }, [category, options]);

  const playQuestionAudio = useCallback((q: Question) => {
    if (q.cadenceSteps) {
      playTimedSequence(
        q.cadenceSteps.map((step, i) => ({
          midis: step.map((semi) => q.rootMidi + semi),
          duration: 0.72,
          offset: i * 0.75,
        }))
      );
      return;
    }
    if (q.intervals.length === 2) {
      playPianoNote(q.rootMidi + q.intervals[0], 0.75, 0, 0.24);
      playPianoNote(q.rootMidi + q.intervals[1], 0.85, 0.55, 0.24);
      playPianoNote(q.rootMidi + q.intervals[0], 1.1, 1.3, 0.17);
      playPianoNote(q.rootMidi + q.intervals[1], 1.1, 1.3, 0.17);
      return;
    }
    playChord(q.intervals.map((s) => q.rootMidi + s), 1.35, 0.08);
  }, []);

  useEffect(() => {
    const q = buildQuestion();
    setQuestion(q);
    setSelectedAnswer(null);
  }, [buildQuestion]);

  const handleNext = () => {
    const q = buildQuestion();
    setQuestion(q);
    setSelectedAnswer(null);
    playQuestionAudio(q);
  };

  const handleAnswer = (id: string) => {
    if (!question || selectedAnswer !== null) return;
    setSelectedAnswer(id);
    const isCorrect = id === question.answerId;
    const nextStreak = isCorrect ? earStats.streak + 1 : 0;
    const prevById = earStats.byId?.[question.answerId] ?? { ok: 0, total: 0 };
    onUpdateEarStats({
      correct: earStats.correct + (isCorrect ? 1 : 0),
      total: earStats.total + 1,
      streak: nextStreak,
      bestStreak: Math.max(earStats.bestStreak, nextStreak),
      byId: {
        ...earStats.byId,
        [question.answerId]: {
          ok: prevById.ok + (isCorrect ? 1 : 0),
          total: prevById.total + 1,
        },
      },
    });
  };

  const presetList = explorerMode === "acorde" ? CHORD_PRESETS : SCALE_PRESETS;
  const activePreset = presetList.find((p) => p.id === presetId) ?? presetList[0];

  const highlightedMidis = useMemo(() => {
    const base = 60 + rootPc;
    return activePreset.intervals.map((semi) => base + semi);
  }, [rootPc, activePreset]);

  // Physics-aware LH/RH/Guide split for Piano88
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
          guideMidis: lh.filter((m) => guideSemis.has(((m - base) % 12 + 12) % 12))
        };
      }
      if (pianoVoicingMode === "moody") {
        const lh = [base - 24, base - 12];
        const rh = [m1, m2, m3, base + 14];
        return {
          lhMidis: lh,
          rhMidis: rh,
          guideMidis: rh.filter((m) => guideSemis.has(((m - base) % 12 + 12) % 12))
        };
      }
      return { lhMidis: [], rhMidis: highlightedMidis, guideMidis: [] };
    }

    // Scale exploration: mirror LH/RH approaches visually on Piano88
    if (pianoScaleApproach === "two_hands_parallel") {
      return {
        lhMidis: [base - 12, base - 12 + (ivs[2] ?? 4), base - 12 + (ivs[4] ?? 7)],
        rhMidis: [base, base + (ivs[2] ?? 4), base + (ivs[4] ?? 7)],
        guideMidis: []
      };
    }
    if (pianoScaleApproach === "two_hands_contrary") {
      return {
        lhMidis: [base, base - 2, base - 4, base - 5],
        rhMidis: [base, base + 2, base + 4, base + 5],
        guideMidis: []
      };
    }
    if (pianoScaleApproach === "thirds_sixths_tenths") {
      const third = ivs.find((s) => s === 3 || s === 4) ?? 4;
      return {
        lhMidis: [base - 12, base - 12 + 2, base - 12 + third],
        rhMidis: [base + third, base + 5, base + 7],
        guideMidis: []
      };
    }
    return { lhMidis: [], rhMidis: highlightedMidis, guideMidis: [] };
  }, [rootPc, activePreset.intervals, explorerMode, pianoVoicingMode, pianoScaleApproach, highlightedMidis]);

  const pianoSequence = useMemo<PianoStep[]>(() => {
    return generatePianoSequence({
      rootMidi: 60 + rootPc,
      scaleIntervals: activePreset.intervals,
      octaves: pianoOctaves,
      pattern: movementPattern,
      stepDuration: 0.45,
    });
  }, [rootPc, activePreset.intervals, pianoOctaves, movementPattern]);

  const stopPianoPlayback = useCallback(() => {
    if (pianoTimerRef.current !== null) {
      window.clearTimeout(pianoTimerRef.current);
      pianoTimerRef.current = null;
    }
    setPianoPlaying(false);
    setPianoActiveIdx(null);
  }, []);

  useEffect(() => () => stopPianoPlayback(), [stopPianoPlayback]);

  useEffect(() => {
    stopPianoPlayback();
  }, [rootPc, activePreset.id, pianoOctaves, movementPattern, stopPianoPlayback]);

  // All progressions (built-in + standards corpus + custom)
  const allProgressions = useMemo(() => {
    const customs = customProgressions.map((cp) => ({
      id: cp.id,
      label: `${cp.label} (Propia)`,
      desc: cp.desc,
      chords: cp.chords
    }));
    return [...STANDARDS_PROGRESSION_PRESETS, ...PROGRESSION_PRESETS, ...customs];
  }, [customProgressions]);

  const activeProgression =
    allProgressions.find((p) => p.id === progressionId) ?? allProgressions[0];

  const stopProgressionLoop = useCallback(() => {
    if (progSchedulerRef.current) {
      progSchedulerRef.current.stop();
      progSchedulerRef.current = null;
    }
    if (progTimerRef.current !== null) {
      window.clearTimeout(progTimerRef.current);
      progTimerRef.current = null;
    }
    setProgPlaying(false);
  }, []);

  useEffect(() => () => stopProgressionLoop(), [stopProgressionLoop]);

  useEffect(() => {
    stopProgressionLoop();
    setProgChordIdx(0);
  }, [progressionId, rootPc, stopProgressionLoop]);

  // Sync incoming PracticeContext config
  useEffect(() => {
    if (!activePracticeConfig) return;
    if (typeof activePracticeConfig.rootPitchClass === "number") {
      setRootPc(activePracticeConfig.rootPitchClass);
    }
    if (activePracticeConfig.octaves) setPianoOctaves(activePracticeConfig.octaves);
    if (activePracticeConfig.movementPattern) setMovementPattern(activePracticeConfig.movementPattern);
    if (activePracticeConfig.fingeringSystem) setFretSystem(activePracticeConfig.fingeringSystem);
    if (activePracticeConfig.bpm) setFretBpm(activePracticeConfig.bpm);
    if (activePracticeConfig.melodicTransposition) {
      setMelodicTransposition(activePracticeConfig.melodicTransposition);
      setTranspositionKey(activePracticeConfig.melodicTransposition);
    }
    if (activePracticeConfig.sourceTitle || activePracticeConfig.sourceSectionId || activePracticeConfig.practiceGuide) {
      setTopicBanner({
        sourceTitle: activePracticeConfig.sourceTitle ?? activePracticeConfig.title,
        practiceGuide: activePracticeConfig.practiceGuide,
        sourceSectionId: activePracticeConfig.sourceSectionId,
        focusInstrument: activePracticeConfig.melodicTransposition
          ? "melodic"
          : activePracticeConfig.instrument === "guitar_6" ||
            activePracticeConfig.instrument === "guitar_7" ||
            activePracticeConfig.instrument === "drop_d"
          ? "guitar"
          : activePracticeConfig.instrument.startsWith("bass")
          ? "bass"
          : "piano"
      });
    }
    if (activePracticeConfig.instrument === "piano_88") {
      setPracticarGroup("voicings");
      setVoicingTool("piano88");
      setTab("piano");
    } else {
      setFretInstrument(activePracticeConfig.instrument);
      setPracticarGroup("voicings");
      setVoicingTool("diapason");
      setTab("diapason");
    }
  }, [activePracticeConfig, setTranspositionKey]);

  // Full context preloading when opening PracticeStudio from SectionReader / ConnectionsDrawer / Concepts / Labs / Routines
  useEffect(() => {
    if (!initialConfig) return;

    if (typeof initialConfig.rootPc === "number") setRootPc(initialConfig.rootPc);

    // Resolve chord vs scale mode faithfully
    const presetIsChord = initialConfig.presetId
      ? CHORD_PRESETS.some((c) => c.id === initialConfig.presetId)
      : false;
    const resolvedExplorerMode: "acorde" | "escala" =
      initialConfig.explorerMode ?? (presetIsChord ? "acorde" : "escala");
    setExplorerMode(resolvedExplorerMode);

    if (initialConfig.presetId) {
      setPresetId(initialConfig.presetId);
    } else if (resolvedExplorerMode === "acorde") {
      setPresetId("maj7");
    } else {
      setPresetId("ionian");
    }

    if (initialConfig.bpm) setFretBpm(initialConfig.bpm);
    if (initialConfig.movementPattern) setMovementPattern(initialConfig.movementPattern);
    if (initialConfig.fretInstrument) setFretInstrument(initialConfig.fretInstrument);
    if (initialConfig.fretSystem) setFretSystem(initialConfig.fretSystem);
    if (initialConfig.guitarVoicingFamily) setGuitarVoicingFamily(initialConfig.guitarVoicingFamily);
    if (initialConfig.guitarStringSet) setGuitarStringSet(initialConfig.guitarStringSet);
    if (initialConfig.bassStyle) setBassStyle(initialConfig.bassStyle);
    if (initialConfig.bassHarmonyPreset) setBassHarmonyPreset(initialConfig.bassHarmonyPreset);
    if (initialConfig.pianoVoicingMode) {
      setPianoVoicingMode(initialConfig.pianoVoicingMode);
      if (initialConfig.pianoVoicingMode !== "standard") setPianoHand("both");
    }
    if (initialConfig.pianoScaleApproach) {
      setPianoScaleApproach(initialConfig.pianoScaleApproach);
      if (initialConfig.pianoScaleApproach !== "one_hand") setPianoHand("both");
    }
    if (initialConfig.progressionId) setProgressionId(initialConfig.progressionId);
    if (initialConfig.cellId) setCellId(initialConfig.cellId);
    if (initialConfig.melodicTransposition) {
      setMelodicTransposition(initialConfig.melodicTransposition);
      setTranspositionKey(initialConfig.melodicTransposition);
    }
    if (initialConfig.melodicApproach) setMelodicApproach(initialConfig.melodicApproach);
    if (initialConfig.earCategory) {
      setCategory(initialConfig.earCategory);
      setOidoTool("clasico");
    }
    if (initialConfig.earLevel) setLevel(initialConfig.earLevel);
    if (initialConfig.focusInstrument) setFocus(initialConfig.focusInstrument);

    const normalizedTab: StudioTab =
      initialConfig.tab === "ritmo" ||
      initialConfig.tab === "oido" ||
      initialConfig.tab === "diapason" ||
      initialConfig.tab === "progresiones" ||
      initialConfig.tab === "celulas" ||
      initialConfig.tab === "piano"
        ? initialConfig.tab
        : initialConfig.viewMode === "diapason"
        ? "diapason"
        : "piano";

    setTab(normalizedTab);
    if (normalizedTab === "piano") {
      setPracticarGroup("voicings");
      setVoicingTool("piano88");
    } else if (normalizedTab === "diapason") {
      setPracticarGroup("voicings");
      setVoicingTool("diapason");
    } else if (normalizedTab === "celulas") {
      setPracticarGroup("impro");
      setImproTool("celulas");
    } else if (normalizedTab === "progresiones") {
      setPracticarGroup("impro");
      setImproTool("progresiones");
    } else if (normalizedTab === "ritmo") {
      setPracticarGroup("ritmo");
    } else if (normalizedTab === "oido") {
      setPracticarGroup("oido");
      setOidoTool("clasico");
    }

    setTopicBanner({
      sourceTitle: initialConfig.sourceTitle ?? initialConfig.label ?? "Práctica contextual",
      practiceGuide: initialConfig.practiceGuide,
      sourceSectionId: initialConfig.sourceSectionId,
      focusInstrument: initialConfig.focusInstrument
    });

    onConsumeConfig?.();
  }, [initialConfig, onConsumeConfig, setFocus, setTranspositionKey]);

  // Sync global activeKeyPc -> PracticeStudio rootPc
  useEffect(() => {
    setRootPc(activeKeyPc);
  }, [activeKeyPc]);

  // Adapt primary tool ordering & active fret preset when global instrumentProfile changes in TopBar
  useEffect(() => {
    if (prevProfileRef.current === instrumentProfile) return;
    prevProfileRef.current = instrumentProfile;

    if (instrumentProfile === "guitar") {
      setFretInstrument((prev) => (prev.startsWith("bass") ? "guitar_6" : prev));
      setRitmoViewMode("rasgueo");
      if (!navigationTarget) {
        setPracticarGroup("voicings");
        setVoicingTool("diapason");
        setTab("diapason");
      }
    } else if (instrumentProfile === "bass") {
      setFretInstrument((prev) => (prev.startsWith("bass") ? prev : "bass_4"));
      setRitmoViewMode("radar");
      if (!navigationTarget) {
        setPracticarGroup("voicings");
        setVoicingTool("diapason");
        setTab("diapason");
      }
    } else if (instrumentProfile === "melodic") {
      if (!navigationTarget) {
        setPracticarGroup("impro");
        setImproTool("celulas");
        setTab("celulas");
      }
    } else if (instrumentProfile === "percussion") {
      setRitmoViewMode("radar");
      if (!navigationTarget) {
        setPracticarGroup("ritmo");
        setTab("ritmo");
      }
    } else {
      if (!navigationTarget) {
        setPracticarGroup("voicings");
        setVoicingTool("universal");
        setTab("piano");
      }
    }
  }, [instrumentProfile, navigationTarget]);

  // Apply explicit PracticeContext navigationTarget (e.g. from GuidedRoadmapView cards)
  useEffect(() => {
    if (!navigationTarget || navigationTarget.pillar !== "practicar") return;
    const nonce = navigationTarget.nonce ?? 0;
    if (lastNavNonceRef.current === nonce) return;
    lastNavNonceRef.current = nonce;

    if (typeof navigationTarget.rootKey === "number") {
      setRootPc(navigationTarget.rootKey);
    }
    if (navigationTarget.explorerMode) {
      setExplorerMode(navigationTarget.explorerMode);
    }
    if (navigationTarget.presetId) {
      setPresetId(navigationTarget.presetId);
    }
    if (navigationTarget.instrument === "bass") {
      setFretInstrument("bass_4");
    } else if (navigationTarget.instrument === "guitar") {
      setFretInstrument("guitar_6");
    }

    const sub = (navigationTarget.subTab as typeof practicarGroup | undefined) ?? "voicings";
    setPracticarGroup(sub);

    if (sub === "voicings") {
      const vt = (navigationTarget.toolId as typeof voicingTool | undefined) ?? "universal";
      setVoicingTool(vt);
      setTab(vt === "diapason" ? "diapason" : "piano");
    } else if (sub === "impro") {
      const raw = navigationTarget.toolId;
      if (raw === "generador" || raw === "frases") {
        setImproTool("celulas");
        setTab("celulas");
        setMelodicViewMode("generador");
      } else if (raw === "progresiones") {
        setImproTool("progresiones");
        setTab("progresiones");
      } else if (raw === "backing" || raw === "cancionero") {
        setImproTool(raw);
        setTab("celulas");
      } else {
        setImproTool("celulas");
        setTab("celulas");
        setMelodicViewMode("celulas");
      }
    } else if (sub === "ritmo") {
      setTab("ritmo");
      if (
        navigationTarget.toolId === "radar" ||
        navigationTarget.toolId === "subdivisiones" ||
        navigationTarget.toolId === "desplaza" ||
        navigationTarget.toolId === "claves" ||
        navigationTarget.toolId === "bombometro" ||
        navigationTarget.toolId === "rasgueo" ||
        navigationTarget.toolId === "dictado"
      ) {
        setRitmoViewMode(navigationTarget.toolId);
      }
    } else if (sub === "oido") {
      setTab("oido");
      const ot = navigationTarget.toolId as typeof oidoTool | undefined;
      if (ot) setOidoTool(ot);
    } else if (sub === "cuaderno") {
      setTab("cuaderno");
    }

    // Clear target slightly after children (e.g. UniversalVoicingLab) read its nonce
    const tid = window.setTimeout(() => clearNavigationTarget(), 60);
    return () => window.clearTimeout(tid);
  }, [navigationTarget, clearNavigationTarget]);

  // Sync external pillar / roadmap mission focus
  useEffect(() => {
    if (!externalFocus) return;
    setPracticarGroup(externalFocus.group);
    if (externalFocus.group === "voicings") {
      const vt = externalFocus.tool as typeof voicingTool | undefined;
      if (vt === "diapason") {
        setVoicingTool("diapason");
        setTab("diapason");
      } else {
        setVoicingTool(vt ?? "universal");
        setTab("piano");
      }
    } else if (externalFocus.group === "impro") {
      const rawTool = externalFocus.tool;
      if (rawTool === "celulas" || rawTool === "frases") {
        setImproTool("celulas");
        setTab("celulas");
        setMelodicViewMode(rawTool === "frases" ? "generador" : "celulas");
      } else if (rawTool === "progresiones") {
        setImproTool("progresiones");
        setTab("progresiones");
      } else if (rawTool === "backing" || rawTool === "cancionero") {
        setImproTool(rawTool);
        setTab("celulas");
      } else {
        setTab("celulas");
      }
    } else if (externalFocus.group === "ritmo") {
      setTab("ritmo");
      if (
        externalFocus.tool === "radar" ||
        externalFocus.tool === "subdivisiones" ||
        externalFocus.tool === "desplaza" ||
        externalFocus.tool === "claves" ||
        externalFocus.tool === "bombometro" ||
        externalFocus.tool === "rasgueo" ||
        externalFocus.tool === "dictado"
      ) {
        setRitmoViewMode(externalFocus.tool);
      }
    } else if (externalFocus.group === "oido") {
      setTab("oido");
      const ot = externalFocus.tool as typeof oidoTool | undefined;
      if (ot) setOidoTool(ot);
    } else if (externalFocus.group === "cuaderno") {
      setTab("cuaderno");
    }
  }, [externalFocus]);

  const handleToggleProgression = () => {
    if (progPlaying) {
      stopProgressionLoop();
      return;
    }
    if (!activeProgression || activeProgression.chords.length === 0) return;
    setProgPlaying(true);

    const chords = activeProgression.chords;
    const totalBeats = Math.max(1, chords.reduce((sum, c) => sum + c.beats, 0));
    const totalSteps = totalBeats * 2; // 8th-note subdivisions for authentic ride swing

    const sched = new AudioPrecisionScheduler({
      bpm: fretBpm,
      swingFactor: fretSwing,
      metroSound: fretMetroSound,
      bpmLadder: fretBpmLadder,
      subdivisionsPerBeat: 2,
      beatsPerBar: 4,
      onStep: ({ stepIndex, audioTime, isOffBeat }) => {
        if (isOffBeat) return;
        const beatInCycle = Math.floor(stepIndex / 2) % totalBeats;
        let accumulatedBeats = 0;
        let targetChordIdx = 0;
        let chordStartBeat = 0;

        for (let i = 0; i < chords.length; i++) {
          if (beatInCycle >= accumulatedBeats && beatInCycle < accumulatedBeats + chords[i].beats) {
            targetChordIdx = i;
            chordStartBeat = accumulatedBeats;
            break;
          }
          accumulatedBeats += chords[i].beats;
        }

        setProgChordIdx(targetChordIdx);

        const ch = chords[targetChordIdx];
        if (ch && beatInCycle === chordStartBeat) {
          const midis = ch.voicing.map((s) => 60 + rootPc + s);
          const durSec = Math.max(0.6, (ch.beats * 60) / fretBpm);
          playChord(midis, durSec * 0.92, 0.02);
        } else if (ch && (beatInCycle - chordStartBeat) % 2 === 0) {
          // Subtle bass pulse on beat 3 for rhythmic anchor
          playBassNote(36 + ((rootPc + ch.rootOffset) % 12), 0.35, 0.14, audioTime);
        }
      },
      onLoopComplete: (_count, nextBpm) => {
        if (fretBpmLadder && nextBpm !== fretBpm) {
          setFretBpm(nextBpm);
        }
      },
      onBpmChange: (nextBpm) => {
        setFretBpm(nextBpm);
      }
    });

    progSchedulerRef.current = sched;
    sched.start(totalSteps, 0);
  };

  const handlePlayPianoSequence = () => {
    if (pianoPlaying) {
      stopPianoPlayback();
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
      const step = pianoSequence[idx];
      setPianoActiveIdx(idx);
      playPianoNote(step.midi, Math.max(0.25, stepMs / 1000));
      idx += 1;
      pianoTimerRef.current = window.setTimeout(tick, stepMs);
    };
    tick();
  };

  const handleSwitchMode = (mode: "acorde" | "escala") => {
    setExplorerMode(mode);
    setPresetId(mode === "acorde" ? CHORD_PRESETS[6]?.id ?? CHORD_PRESETS[2].id : SCALE_PRESETS[1].id);
  };

  const handleOpenInAtril = (instrument: PracticeConfig["instrument"]) => {
    launchPractice({
      title: topicBanner?.sourceTitle ?? `${NOTE_NAMES[rootPc]} ${activePreset.label}`,
      sourceTitle: topicBanner?.sourceTitle,
      sourceSectionId: topicBanner?.sourceSectionId,
      practiceGuide: topicBanner?.practiceGuide,
      melodicTransposition,
      rootPitchClass: rootPc,
      scaleIntervals: activePreset.intervals,
      scaleName: activePreset.label,
      instrument,
      octaves: pianoOctaves,
      movementPattern,
      fingeringSystem: fretSystem,
      bpm: fretBpm,
      atrilMode: true,
    });
  };

  const accuracy = earStats.total > 0 ? Math.round((earStats.correct / earStats.total) * 100) : 0;

  const orderedGroups = useMemo(() => {
    const allGroups = [
      { id: "voicings" as const, label: "Voicings & Instrumento" },
      { id: "impro" as const, label: "Improvisación & Repertorio" },
      { id: "ritmo" as const, label: "Ritmo & Groove" },
      { id: "oido" as const, label: "Oído & Transcripción" },
      { id: "cuaderno" as const, label: "Cuaderno PDF" },
    ];
    const orderMap: Record<string, Array<typeof allGroups[number]["id"]>> = {
      piano: ["voicings", "impro", "oido", "ritmo", "cuaderno"],
      guitar: ["voicings", "impro", "ritmo", "oido", "cuaderno"],
      bass: ["voicings", "impro", "ritmo", "oido", "cuaderno"],
      melodic: ["impro", "oido", "voicings", "ritmo", "cuaderno"],
      percussion: ["ritmo", "oido", "impro", "voicings", "cuaderno"],
      theory: ["voicings", "impro", "oido", "ritmo", "cuaderno"],
    };
    const order = orderMap[instrumentProfile] ?? orderMap.piano;
    return order.map((id) => allGroups.find((g) => g.id === id)!);
  }, [instrumentProfile]);

  const orderedVoicingTools = useMemo(() => {
    const all = [
      { id: "universal" as const, label: "Universal Voicing Lab (Drops)" },
      { id: "fingering" as const, label: "Digitación de Piano (1–5)" },
      { id: "piano88" as const, label: "Piano 88 y Escalas" },
      { id: "diapason" as const, label: instrumentProfile === "bass" ? "Bajo (Diapasón 4/5c)" : "Guitarra y Bajo (Mástil)" },
      { id: "goodrick" as const, label: "Ciclos de Mick Goodrick" },
      { id: "flashcards" as const, label: "Gimnasio de Acordes" },
      { id: "drop_legacy" as const, label: "Drop Lab (Inversiones)" },
    ];
    const orderByInst: Record<string, Array<typeof all[number]["id"]>> = {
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

  const orderedImproTools = useMemo(() => {
    const all = [
      { id: "celulas" as const, label: "Células de Bergonzi y Frases" },
      { id: "progresiones" as const, label: "Progresiones y Enlace de Voces" },
      { id: "backing" as const, label: "Backing Tracks" },
      { id: "cancionero" as const, label: "Cancionero (ChordPro)" },
    ];
    const orderByInst: Record<string, Array<typeof all[number]["id"]>> = {
      bass: ["backing", "progresiones", "celulas", "cancionero"],
      melodic: ["celulas", "backing", "progresiones", "cancionero"],
      piano: ["progresiones", "celulas", "backing", "cancionero"],
      guitar: ["progresiones", "backing", "celulas", "cancionero"],
      percussion: ["backing", "progresiones", "celulas", "cancionero"],
      theory: ["celulas", "progresiones", "backing", "cancionero"],
    };
    const order = orderByInst[instrumentProfile] ?? orderByInst.theory;
    return order.map((id) => all.find((t) => t.id === id)!);
  }, [instrumentProfile]);

  const orderedRitmoTools = useMemo(() => {
    const all = [
      { id: "radar" as const, label: "Radar Rítmico" },
      { id: "subdivisiones" as const, label: "Subdivisiones, Amalgamas y Elastic" },
      { id: "desplaza" as const, label: "Desplazamiento, Ritmo Negativo y Modulación" },
      { id: "claves" as const, label: "Claves, Grooves y Polimetría" },
      { id: "bombometro" as const, label: "Bombómetro Folklore" },
      { id: "dictado" as const, label: "Dictado y Lectura RCS" },
      { id: "rasgueo" as const, label: instrumentProfile === "percussion" ? "Grooves y Patrones" : "Constructor de Rasgueos" },
    ];
    const orderByInst: Record<string, Array<typeof all[number]["id"]>> = {
      guitar: ["rasgueo", "bombometro", "claves", "subdivisiones", "desplaza", "radar", "dictado"],
      percussion: ["claves", "subdivisiones", "desplaza", "bombometro", "radar", "dictado", "rasgueo"],
    };
    const order = orderByInst[instrumentProfile] ?? [
      "radar",
      "subdivisiones",
      "desplaza",
      "claves",
      "bombometro",
      "dictado",
      "rasgueo",
    ];
    return order.map((id) => all.find((t) => t.id === id)!);
  }, [instrumentProfile]);

  if (isAtrilMode && activePracticeConfig) {
    return <AtrilMode config={activePracticeConfig} onExit={closeAtrilMode} />;
  }

  return (
    <div className="w-full max-w-[1280px] mx-auto px-4 sm:px-6 md:px-8 pt-6 md:pt-8 pb-20">
      {topicBanner && (
        <div className="mb-5 bg-surface border border-accent/35 rounded-xl px-4 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="min-w-0 space-y-0.5">
            <p className="font-mono text-[11px] font-semibold text-accent uppercase tracking-wide flex items-center gap-1.5">
              <BookOpen className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>
                Tema activo en Cabina
                {topicBanner.focusInstrument
                  ? ` · ${
                      topicBanner.focusInstrument === "guitar"
                        ? "Guitarra"
                        : topicBanner.focusInstrument === "bass"
                        ? "Bajo"
                        : topicBanner.focusInstrument === "melodic"
                        ? "Melódicos"
                        : topicBanner.focusInstrument === "theory"
                        ? "Teoría General"
                        : "Piano"
                    }`
                  : ""}
              </span>
            </p>
            <h2 className="font-display text-lg font-semibold text-ink leading-snug truncate">
              {topicBanner.sourceTitle}
            </h2>
            {topicBanner.practiceGuide && (
              <p className="text-xs text-muted leading-relaxed">{topicBanner.practiceGuide}</p>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {topicBanner.sourceSectionId && onReturnToSection && (
              <button
                type="button"
                onClick={() => onReturnToSection(topicBanner.sourceSectionId!)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-accent bg-accent-soft hover:bg-accent hover:text-white rounded-lg transition-colors cursor-pointer whitespace-nowrap"
              >
                <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Volver a la lectura original</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setTopicBanner(null)}
              aria-label="Cerrar banner de tema activo"
              className="p-1.5 text-muted hover:text-ink rounded-lg hover:bg-subtle cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {activePracticeConfig && (
        <div className="mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 py-3 bg-indigo-50 border border-indigo-200 rounded-lg">
          <div className="text-sm text-indigo-900">
            Sesión de Atril: <strong className="font-semibold">{activePracticeConfig.title}</strong>
            <span className="ml-2 text-xs text-indigo-700/70">
              · {activePracticeConfig.instrument} · {NOTE_NAMES[activePracticeConfig.rootPitchClass]}{" "}
              {activePracticeConfig.scaleName}
            </span>
          </div>
          <button
            type="button"
            onClick={() => launchPractice({ ...activePracticeConfig, atrilMode: true })}
            className="self-start sm:self-auto px-3 py-1.5 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg transition-colors cursor-pointer"
          >
            Reabrir Modo Atril →
          </button>
        </div>
      )}

      <div className="flex flex-col xl:flex-row xl:items-end justify-between gap-4 pb-5 border-b border-line">
        <div className="min-w-0">
          <p className="text-xs font-medium text-accent uppercase tracking-wider">
            Practicar · Cabina Activa ({NOTE_NAMES[rootPc]})
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight leading-tight text-ink mt-1">
            Cabina de estudio instrumental y auditivo
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-1 p-1 bg-subtle rounded-xl self-start xl:self-auto">
          {orderedGroups.map((g) => (
            <button
              key={g.id}
              type="button"
              onClick={() => {
                setPracticarGroup(g.id);
                if (g.id === "voicings") setTab(voicingTool === "diapason" ? "diapason" : "piano");
                if (g.id === "impro") setTab(improTool === "progresiones" ? "progresiones" : "celulas");
                if (g.id === "ritmo") setTab("ritmo");
                if (g.id === "oido") setTab("oido");
                if (g.id === "cuaderno") setTab("cuaderno");
              }}
              className={`px-3.5 py-2 text-xs font-semibold rounded-lg cursor-pointer transition-colors whitespace-nowrap shrink-0 ${
                practicarGroup === g.id ? "bg-surface text-accent shadow-xs" : "text-muted hover:text-ink"
              }`}
            >
              {g.label}
            </button>
          ))}
        </div>
      </div>

      {/* Grabación rápida de autoevaluación local (MediaRecorder) */}
      <div className="mt-5 space-y-4">
        <AudioSelfRecorder contextLabel={topicBanner?.sourceTitle ?? activePreset.label} />

        {practicarGroup === "voicings" && (
          <div className="flex flex-wrap gap-1.5">
            {orderedVoicingTools.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => {
                  setVoicingTool(t.id);
                  if (t.id === "diapason") setTab("diapason");
                  else setTab("piano");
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
        )}

        {practicarGroup === "impro" && (
          <div className="flex flex-wrap gap-1.5">
            {orderedImproTools.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => {
                  setImproTool(t.id);
                  setTab(t.id === "progresiones" ? "progresiones" : "celulas");
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${
                  improTool === t.id
                    ? "bg-accent text-white border-accent"
                    : "bg-surface border-line text-ink hover:border-accent"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        )}

        {practicarGroup === "oido" && (
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                { id: "funcional" as const, label: "Oído Funcional (I–IV–V7–I)" },
                { id: "funciones" as const, label: "Notas Guía (3ª → 7ª)" },
                { id: "clasico" as const, label: "Oído Clásico" },
                { id: "gimnasio" as const, label: "Gimnasio (Enclosures / Tensiones)" },
                { id: "transcribir" as const, label: "Transcripción (Loops A–B)" },
                { id: "solfeo" as const, label: "Solfeo Cantado" },
                { id: "en_vivo" as const, label: "Mic / MIDI en Vivo" },
                { id: "fsrs" as const, label: "Repaso Espaciado (FSRS)" },
                { id: "eq" as const, label: "Oído Tímbrico (EQ)" },
                { id: "stems" as const, label: "Mixer Stems" },
              ]
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => {
                  setOidoTool(t.id);
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${
                  oidoTool === t.id
                    ? "bg-accent text-white border-accent"
                    : "bg-surface border-line text-ink hover:border-accent"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        )}
      </div>

      {practicarGroup === "voicings" && voicingTool === "universal" ? (
        <section className="mt-6">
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
      ) : practicarGroup === "voicings" && voicingTool === "goodrick" ? (
        <section className="mt-6">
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
      ) : practicarGroup === "voicings" && voicingTool === "fingering" ? (
        <section className="mt-6">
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
      ) : practicarGroup === "voicings" && voicingTool === "flashcards" ? (
        <section className="mt-6">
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
      ) : practicarGroup === "voicings" && voicingTool === "drop_legacy" ? (
        <section className="mt-6">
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
      ) : practicarGroup === "impro" && improTool === "backing" ? (
        <section className="mt-6">
          <PedagogicalHeader
            title="Backing Tracks y Acompañamiento Real"
            goal="Practica escalas, celdas melódicas y voicings sobre una base rítmico-armónica con bajo y batería en tiempo real."
            steps={[
              "Elige la progresión y ajusta el tempo en BPM.",
              "Activa la reproducción y sigue los cambios de acorde en pantalla.",
              "Improvisa usando tus tonalidades del día y grábate arriba con la grabadora.",
            ]}
          />
          <BackingTrackPanel />
        </section>
      ) : practicarGroup === "impro" && improTool === "cancionero" ? (
        <section className="mt-6">
          <PedagogicalHeader
            title="Cancionero Interactivo (ChordPro)"
            goal="Importa o edita temas con letra y cifrado, transpón a tu tonalidad cómoda y repasa repertorio completo."
            steps={[
              "Selecciona una canción del cancionero o pega tu propio tema en formato ChordPro.",
              "Usa el transpositor para adaptarlo a tu registro vocal o instrumento.",
              "Haz clic en los cifrados para escuchar el acorde mientras estudias la forma.",
            ]}
          />
          <SongbookPanel />
        </section>
      ) : practicarGroup === "oido" && oidoTool === "transcribir" ? (
        <section className="mt-6">
          <PedagogicalHeader
            title="Estación de Transcripción (Loops A–B y Pitch)"
            goal="Saca solos y melodías de oído sin perder afinación ajustando velocidad y marcando bucles exactos."
            steps={[
              "Carga un archivo de audio local o una referencia de estudio.",
              "Marca los puntos A y B del bucle y reduce la velocidad sin cambiar el tono.",
              "Canta la frase primero y luego transpórtala a tu instrumento.",
            ]}
          />
          <TranscribeStation />
        </section>
      ) : practicarGroup === "oido" && oidoTool === "en_vivo" ? (
        <section className="mt-6">
          <PedagogicalHeader
            title="Analizador en Vivo (Micrófono y MIDI)"
            goal="Detecta en tiempo real qué notas, intervalos o acordes estás tocando o cantando para verificar tu afinación."
            steps={[
              "Conecta tu micrófono o teclado MIDI y autoriza el acceso.",
              "Toca un acorde o melodía sobre la tonalidad activa.",
              "Comprueba la afinación y el análisis armónico instantáneo.",
            ]}
          />
          <LiveInputAnalyzerPanel rootPc={rootPc} />
        </section>
      ) : practicarGroup === "oido" && oidoTool === "fsrs" ? (
        <section className="mt-6">
          <PedagogicalHeader
            title="Repaso Espaciado Inteligente (FSRS)"
            goal="Consolida conceptos, intervalos y voicings justo antes de olvidarlos mediante intervalos de repetición adaptativos."
            steps={[
              "Revisa las tarjetas pendientes del día.",
              "Responde mentalmente o en tu instrumento antes de mostrar la respuesta.",
              "Califica qué tan difícil te resultó para programar el siguiente repaso.",
            ]}
          />
          <FsrsReviewPanel />
        </section>
      ) : practicarGroup === "oido" && oidoTool === "stems" ? (
        <section className="mt-6">
          <PedagogicalHeader
            title="Mezclador Multipista (Stems)"
            goal="Aísla o silencia instrumentos de una mezcla para estudiar el bajo, la armonía o improvisar como solista."
            steps={[
              "Carga pistas separadas o usa los canales disponibles.",
              "Silencia tu instrumento principal para tocar encima del resto de la banda.",
              "Aísla el bajo o el piano si quieres transcribir sus voicings con claridad.",
            ]}
          />
          <StemMixerPanel />
        </section>
      ) : practicarGroup === "oido" || tab === "oido" ? (
        <div className="mt-6 space-y-6">
          <PedagogicalHeader
            title="Entrenamiento Auditivo Progresivo y Solfeo"
            goal="Desarrolla oído relativo funcional dentro de una tonalidad, reconoce tensiones y calibra tu afinación vocal e instrumental."
            steps={[
              "Escucha primero la cadencia de referencia para fijar el centro tonal.",
              "Responde identificando el grado, nota guía o banda de frecuencia.",
              "Aumenta la dificultad gradualmente conforme subas tu racha de aciertos.",
            ]}
          />
          {oidoTool === "eq" ? (
            <FrequencyEarTrainer />
          ) : oidoTool === "solfeo" ? (
            <VocalPitchCurvePanel rootPc={rootPc} />
          ) : oidoTool === "gimnasio" ? (
            <AdvancedEarGym rootPc={rootPc} />
          ) : oidoTool === "funcional" || oidoTool === "funciones" ? (
            <FunctionalEarTrainer
              mode={oidoTool === "funciones" ? "funciones" : "grados"}
              earStats={earStats}
              onUpdateEarStats={onUpdateEarStats}
              initialRootPc={rootPc}
            />
          ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <section className="lg:col-span-8 bg-surface border border-line rounded-xl p-6 md:p-8">
            <div className="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-line">
              <div className="flex items-center gap-1 p-1 bg-subtle rounded-lg">
                {(["intervalos", "acordes", "cadencias"] as EarCategory[]).map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setCategory(c)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md capitalize cursor-pointer transition-colors ${
                      category === c ? "bg-surface text-ink shadow-xs" : "text-muted hover:text-ink"
                    }`}
                  >
                    {c}
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-1 p-1 bg-subtle rounded-lg">
                {(["basico", "completo"] as EarLevel[]).map((lv) => (
                  <button
                    key={lv}
                    type="button"
                    onClick={() => setLevel(lv)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer transition-colors ${
                      level === lv ? "bg-surface text-accent font-semibold shadow-xs" : "text-muted hover:text-ink"
                    }`}
                  >
                    {lv === "basico" ? "Básico" : "Completo"}
                  </button>
                ))}
              </div>
            </div>

            <div className="py-8 flex flex-col items-start gap-5">
              <p className="text-sm text-muted">
                {category === "intervalos"
                  ? "Escuchá dos notas (melódicas y armónicas) e identificá el intervalo."
                  : category === "acordes"
                  ? "Escuchá el acorde arpegiado y reconocé su calidad."
                  : "Escuchá la progresión armónica e identificá la cadencia."}
              </p>
              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => question && playQuestionAudio(question)}
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-accent hover:bg-accent-hover rounded-lg transition-colors cursor-pointer"
                >
                  <Volume2 className="w-4 h-4" aria-hidden="true" />
                  <span>Escuchar</span>
                </button>
                <button
                  type="button"
                  onClick={handleNext}
                  className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-ink bg-surface border border-line hover:border-ink/30 rounded-lg transition-colors cursor-pointer"
                >
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  <span>Nueva pregunta</span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {options.map((opt) => {
                const isPicked = selectedAnswer === opt.id;
                const isCorrect = question?.answerId === opt.id;
                const revealed = selectedAnswer !== null;
                let cls = "bg-surface border-line text-ink hover:border-ink/30";
                if (revealed && isCorrect) cls = "bg-emerald-50 border-emerald-600 text-emerald-900 font-semibold";
                else if (revealed && isPicked && !isCorrect) cls = "bg-rose-50 border-rose-600 text-rose-900";
                else if (revealed) cls = "bg-subtle border-line text-muted";
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => handleAnswer(opt.id)}
                    disabled={revealed}
                    className={`px-3.5 py-3 rounded-lg border text-sm text-left flex items-center justify-between gap-2 transition-colors cursor-pointer disabled:cursor-default ${cls}`}
                  >
                    <span className="truncate">{opt.label}</span>
                    {revealed && isCorrect && (
                      <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" aria-label="Respuesta correcta" />
                    )}
                    {revealed && isPicked && !isCorrect && (
                      <XCircle className="w-4 h-4 text-rose-700 shrink-0" aria-label="Respuesta incorrecta" />
                    )}
                  </button>
                );
              })}
            </div>

            {selectedAnswer !== null && question && (
              <div className="mt-6 pt-5 border-t border-line flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <p className="text-sm font-medium text-ink">
                  {selectedAnswer === question.answerId
                    ? `Correcto: ${question.answerLabel}.`
                    : `Era ${question.answerLabel}. Volvé a escucharlo para fijar el color.`}
                </p>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => playQuestionAudio(question)}
                    className="px-3.5 py-2 text-xs font-semibold text-ink bg-subtle hover:bg-line rounded-lg cursor-pointer"
                  >
                    Repetir
                  </button>
                  <button
                    type="button"
                    onClick={handleNext}
                    className="px-3.5 py-2 text-xs font-semibold text-white bg-accent hover:bg-accent-hover rounded-lg cursor-pointer"
                  >
                    Siguiente
                  </button>
                </div>
              </div>
            )}
          </section>

          <aside className="lg:col-span-4 space-y-6">
            <div className="bg-surface border border-line rounded-xl p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-xs font-semibold text-ink tracking-wide">Tu registro</h2>
                {earStats.total > 0 && (
                  <button
                    type="button"
                    onClick={() => onUpdateEarStats({ correct: 0, total: 0, streak: 0, bestStreak: 0, byId: {} })}
                    className="inline-flex items-center gap-1 text-xs text-muted hover:text-ink cursor-pointer"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>Reiniciar</span>
                  </button>
                )}
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="font-mono text-2xl font-medium text-ink tabular-nums">
                    {earStats.correct}/{earStats.total}
                  </p>
                  <p className="text-xs text-muted mt-0.5">Aciertos</p>
                </div>
                <div>
                  <p className="font-mono text-2xl font-medium text-accent tabular-nums">{accuracy}%</p>
                  <p className="text-xs text-muted mt-0.5">Precisión</p>
                </div>
                <div>
                  <p className="font-mono text-xl font-medium text-ink tabular-nums">{earStats.streak}</p>
                  <p className="text-xs text-muted mt-0.5">Racha actual</p>
                </div>
                <div>
                  <p className="font-mono text-xl font-medium text-ink tabular-nums">{earStats.bestStreak}</p>
                  <p className="text-xs text-muted mt-0.5">Mejor racha</p>
                </div>
              </div>
            </div>
            <div className="bg-surface border border-line rounded-xl p-6">
              <h2 className="text-xs font-semibold text-ink tracking-wide mb-2">Cómo usarlo</h2>
              <p className="text-sm text-muted leading-relaxed">
                Cinco minutos por día rinden más que media hora por semana. Antes de responder, cantá lo que oíste. Quedate en Básico hasta acertar nueve de cada diez; recién ahí pasá a Completo.
              </p>
            </div>
          </aside>
        </div>
          )}
        </div>
      ) : tab === "piano" ? (
        <section className="mt-6 space-y-6">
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
                  onClick={() => handleSwitchMode("acorde")}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-md cursor-pointer ${
                    explorerMode === "acorde" ? "bg-surface text-accent shadow-xs" : "text-muted hover:text-ink"
                  }`}
                >
                  Acordes y voicings
                </button>
                <button
                  type="button"
                  onClick={() => handleSwitchMode("escala")}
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
                onChange={(e) => {
                  const next = Number(e.target.value);
                  setRootPc(next);
                  setActiveKeyPc(next);
                }}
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
                onChange={(e) => setPresetId(e.target.value)}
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
                onClick={() =>
                  downloadSequenceAsMidi(
                    pianoSequence.map((s) => ({
                      midi: s.midi,
                      duration: 60 / fretBpm,
                      velocity: 92,
                    })),
                    `${NOTE_NAMES[rootPc]}_${activePreset.label}_piano`,
                    fretBpm
                  )
                }
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-ink bg-subtle hover:bg-line rounded-lg cursor-pointer transition-colors"
              >
                <Download className="w-3.5 h-3.5" />
                <span>.MID</span>
              </button>
              <button
                type="button"
                onClick={() => handleOpenInAtril("piano_88")}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-indigo-700 bg-indigo-50 border border-indigo-200 hover:bg-indigo-100 rounded-lg cursor-pointer transition-colors"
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
                    onClick={() => setPianoOctaves(o)}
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
                onChange={(e) => setMovementPattern(e.target.value as PatternType)}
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
                    onClick={() => setPianoHand(h.id)}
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
                      setPianoVoicingMode(v.id);
                      if (v.id !== "standard") setPianoHand("both");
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
                      setPianoScaleApproach(sc.id);
                      setPianoHand(sc.id === "one_hand" ? "RH" : "both");
                    }}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-lg border cursor-pointer transition-colors whitespace-nowrap shrink-0 ${
                      pianoScaleApproach === sc.id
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
                <span className="font-mono text-xs">{pianoSequence.length} pasos</span>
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
                      duration: "w" as const,
                      label: `${NOTE_NAMES[rootPc]} ${activePreset.label}`,
                    },
                  ]
                : pianoSequence.slice(0, 16).map((s) => ({
                    midis: [s.midi],
                    duration: "8" as const,
                    label: s.noteName,
                  }))
            }
            concertRootPc={rootPc}
            activeIndex={pianoActiveIdx ?? -1}
            allowVisualToggle={false}
            scaleIntervals={activePreset.intervals}
            scaleName={activePreset.label}
            title={`Partitura en vivo · ${NOTE_NAMES[rootPc]} ${activePreset.label}`}
            subtitle="Adaptada al instrumento activo (Grand Staff / TAB / Transporte / Percusión)"
            onNoteClick={(idx, midis) => {
              setPianoActiveIdx(idx);
              if (midis.length > 1) playChord(midis, 1.1, 0.02);
              else if (midis[0]) playPianoNote(midis[0], 0.65);
            }}
          />

          <AdaptiveInstrumentScore
            events={
              explorerMode === "acorde"
                ? [
                    {
                      midis:
                        pianoSplitVoicing.lhMidis.length > 0 || pianoSplitVoicing.rhMidis.length > 0
                          ? [...pianoSplitVoicing.lhMidis, ...pianoSplitVoicing.rhMidis]
                          : highlightedMidis,
                      duration: "w" as const,
                      label: `${NOTE_NAMES[rootPc]} ${activePreset.label}`,
                    },
                  ]
                : pianoSequence.slice(0, 16).map((s) => ({
                    midis: [s.midi],
                    duration: "8" as const,
                    label: s.noteName,
                  }))
            }
            concertRootPc={rootPc}
            activeIndex={pianoActiveIdx ?? -1}
            allowVisualToggle={false}
            scaleIntervals={activePreset.intervals}
            scaleName={activePreset.label}
            title={`Partitura en vivo · ${NOTE_NAMES[rootPc]} ${activePreset.label}`}
            subtitle="Adaptada al instrumento activo (Grand Staff / TAB / Transporte / Percusión)"
            onNoteClick={(idx, midis) => {
              setPianoActiveIdx(idx);
              if (midis.length > 1) playChord(midis, 1.1, 0.02);
              else if (midis[0]) playPianoNote(midis[0], 0.65);
            }}
          />

          <div className="bg-slate-900 rounded-xl p-4 border border-slate-800">
            <Piano88
              steps={pianoSequence}
              hand={pianoHand}
              labelMode={pianoLabelMode}
              activeIndex={pianoActiveIdx}
              lhMidis={pianoSplitVoicing.lhMidis}
              rhMidis={pianoSplitVoicing.rhMidis}
              guideMidis={pianoSplitVoicing.guideMidis}
              onKeyClick={(midi) => playPianoNote(midi, 0.8)}
              autoScroll
              showMinimap
            />
          </div>

          <p className="text-xs text-muted">
            Usá el minimapa superior (A0–C8) para saltar directo a cualquier octava y hacé clic en cualquier tecla para escucharla.
          </p>

          <PitchConstellationSVG
            rootPc={rootPc}
            initialIntervals={activePreset.intervals}
            onRootChange={(pc) => {
              setRootPc(pc);
              setActiveKeyPc(pc);
            }}
          />
          </div>
        </section>
      ) : tab === "diapason" ? (
        <section className="mt-6 space-y-6">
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
                  onClick={() => handleSwitchMode("escala")}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-md cursor-pointer whitespace-nowrap shrink-0 ${
                    explorerMode === "escala" ? "bg-surface text-accent shadow-xs" : "text-muted hover:text-ink"
                  }`}
                >
                  Escalas y recorridos
                </button>
                <button
                  type="button"
                  onClick={() => handleSwitchMode("acorde")}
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
                onChange={(e) => setFretInstrument(e.target.value as InstrumentPreset)}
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
                onChange={(e) => {
                  const next = Number(e.target.value);
                  setRootPc(next);
                  setActiveKeyPc(next);
                }}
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
                onChange={(e) => setPresetId(e.target.value)}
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
                onChange={(e) => setFretSystem(e.target.value as FingeringSystem)}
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
                onClick={() => handleOpenInAtril(fretInstrument)}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-indigo-700 bg-indigo-50 border border-indigo-200 hover:bg-indigo-100 rounded-lg cursor-pointer transition-colors"
              >
                <span>Modo Atril →</span>
              </button>
            </div>
          </div>

          <AdaptiveInstrumentScore
            events={generateFretboardPattern(
              rootPc,
              activePreset.intervals,
              fretInstrument,
              fretSystem
            )
              .slice(0, 14)
              .map((n) => ({
                midis: [n.midi],
                duration: "8" as const,
                label: n.noteName,
              }))}
            concertRootPc={rootPc}
            instrumentOverride={fretInstrument.startsWith("bass") ? "bass" : "guitar"}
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

          <AdaptiveInstrumentScore
            events={generateFretboardPattern(
              rootPc,
              activePreset.intervals,
              fretInstrument,
              fretSystem
            )
              .slice(0, 14)
              .map((n) => ({
                midis: [n.midi],
                duration: "8" as const,
                label: n.noteName,
              }))}
            concertRootPc={rootPc}
            instrumentOverride={fretInstrument.startsWith("bass") ? "bass" : "guitar"}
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
      ) : tab === "progresiones" ? (
        <section className="mt-6 space-y-6">
          <PedagogicalHeader
            title="Progresiones Armónicas, Estándares y Enlace de Voces"
            goal="Practica cadencias II–V–I y estándares con swing real, plato ride y conducción suave de voces entre acordes."
            steps={[
              "Elige un estándar o cadencia y compara su lente original frente a Mark Levine, Barry Harris o Ted Greene.",
              "Ajusta el tempo, el swing y activa opcionalmente la Escalera de BPM (+5 cada 2 vueltas).",
              "Usa el panel inferior de Enlace de Voces para estudiar los movimientos de semitono entre notas guía.",
            ]}
          />
          <div className="bg-surface border border-line rounded-xl p-6 md:p-8 space-y-6">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-6 border-b border-line">
            <div className="flex flex-wrap items-center gap-3">
              <label className="sr-only" htmlFor="prog-root">Tonalidad</label>
              <select
                id="prog-root"
                value={rootPc}
                onChange={(e) => {
                  const next = Number(e.target.value);
                  setRootPc(next);
                  setActiveKeyPc(next);
                }}
                className="px-3 py-2 text-xs font-medium bg-surface border border-line rounded-lg text-ink cursor-pointer"
              >
                {NOTE_NAMES.map((n, idx) => (
                  <option key={n} value={idx}>
                    Centro tonal: {n} ({NOTE_NAMES_ES[idx]})
                  </option>
                ))}
              </select>

              <label className="sr-only" htmlFor="prog-select">Progresión</label>
              <select
                id="prog-select"
                value={activeProgression.id}
                onChange={(e) => setProgressionId(e.target.value)}
                className="px-3 py-2 text-xs font-semibold bg-surface border border-line rounded-lg text-ink cursor-pointer max-w-xs md:max-w-md truncate"
              >
                <optgroup label="🎷 Estándares del Repertorio (Real Book)">
                  {allProgressions
                    .filter((p) => p.id.startsWith("std_") && p.id.endsWith("_original"))
                    .map((p) => (
                      <option key={p.id} value={p.id}>{p.label}</option>
                    ))}
                </optgroup>
                <optgroup label="⚡ Rearmonización Mark Levine (Tritono & Secundarios)">
                  {allProgressions
                    .filter((p) => p.id.startsWith("std_") && p.id.endsWith("_levine"))
                    .map((p) => (
                      <option key={p.id} value={p.id}>{p.label}</option>
                    ))}
                </optgroup>
                <optgroup label="🔄 Rearmonización Barry Harris (6ª & Disminuidos)">
                  {allProgressions
                    .filter((p) => p.id.startsWith("std_") && p.id.endsWith("_barry_harris"))
                    .map((p) => (
                      <option key={p.id} value={p.id}>{p.label}</option>
                    ))}
                </optgroup>
                <optgroup label="🎯 Conducción Ted Greene / Voice Leading">
                  {allProgressions
                    .filter((p) => p.id.startsWith("std_") && p.id.endsWith("_voice_leading"))
                    .map((p) => (
                      <option key={p.id} value={p.id}>{p.label}</option>
                    ))}
                </optgroup>
                <optgroup label="📚 Cadencias y Fórmulas Jazz Clásicas">
                  {PROGRESSION_PRESETS.map((p) => (
                    <option key={p.id} value={p.id}>{p.label}</option>
                  ))}
                </optgroup>
                {customProgressions.length > 0 && (
                  <optgroup label="⭐ Mis Progresiones Propias">
                    {customProgressions.map((cp) => (
                      <option key={cp.id} value={cp.id}>{cp.label} (Propia)</option>
                    ))}
                  </optgroup>
                )}
              </select>

              <div className="flex items-center gap-2 px-3 py-1.5 bg-canvas border border-line rounded-lg text-xs">
                <span className="font-mono font-semibold text-ink tabular-nums">{fretBpm} BPM</span>
                <input
                  type="range"
                  min={50}
                  max={190}
                  value={fretBpm}
                  onChange={(e) => setFretBpm(Number(e.target.value))}
                  aria-label="Tempo de progresión"
                  className="w-24 accent-[#1E3A8A] cursor-pointer"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleToggleProgression}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-accent hover:bg-accent-hover rounded-lg cursor-pointer transition-colors"
              >
                {progPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                <span>{progPlaying ? "Detener bucle" : "Reproducir progresión"}</span>
              </button>
            </div>
          </div>

          {/* Precision Swing & Ride Cymbal Toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-3 p-3 bg-surface border border-line rounded-xl text-xs">
            <div className="flex flex-wrap items-center gap-3">
              {/* Swing slider */}
              <div className="flex items-center gap-2 bg-canvas px-3 py-1.5 rounded-lg border border-line">
                <span className="text-muted font-medium">Swing:</span>
                <input
                  type="range"
                  min={50}
                  max={67}
                  step={1}
                  value={Math.round(fretSwing * 100)}
                  onChange={(e) => setFretSwing(Number(e.target.value) / 100)}
                  aria-label="Ajuste de swing"
                  className="w-20 accent-accent cursor-pointer"
                />
                <span className="font-mono text-accent font-semibold tabular-nums w-20">
                  {Math.round(fretSwing * 100)}% {fretSwing <= 0.52 ? "(Recto)" : fretSwing >= 0.65 ? "(Swing)" : "(Medio)"}
                </span>
              </div>

              {/* Metronome Sound selector */}
              <div className="flex items-center gap-1 bg-canvas p-1 rounded-lg border border-line">
                <span className="text-muted px-1.5">Metrónomo:</span>
                {(["ride", "click", "silent"] as const).map((snd) => (
                  <button
                    key={snd}
                    type="button"
                    onClick={() => setFretMetroSound(snd)}
                    className={`px-2.5 py-1 rounded text-xs font-semibold transition-colors cursor-pointer ${
                      fretMetroSound === snd
                        ? "bg-accent text-white shadow-xs"
                        : "text-muted hover:text-ink"
                    }`}
                  >
                    {snd === "ride" ? "🥁 Ride Jazz" : snd === "click" ? "⏱️ Click" : "Silencio"}
                  </button>
                ))}
              </div>

              {/* BPM Ladder toggle */}
              <button
                type="button"
                onClick={() => setFretBpmLadder((v) => !v)}
                className={`px-3 py-1.5 rounded-lg border text-xs font-semibold transition-colors cursor-pointer ${
                  fretBpmLadder
                    ? "bg-accent-soft text-accent border-accent/40 shadow-xs"
                    : "bg-canvas text-muted border-line hover:text-ink"
                }`}
                title="Aumenta automáticamente +5 BPM cada 2 vueltas de la progresión"
              >
                {fretBpmLadder ? "⚡ Escalera BPM (+5/2 vueltas): ACTIVA" : "Escalera BPM (+5): Inactiva"}
              </button>
            </div>

            <p className="text-[11px] text-muted italic">
              Planificador determinista Web Audio con subdivisión swing y plato ride de jazz.
            </p>
          </div>

          <div className="space-y-2">
            <h2 className="font-display text-2xl font-semibold text-ink">
              {activeProgression.label} en {NOTE_NAMES[rootPc]}
            </h2>
            <p className="text-xs text-muted">{activeProgression.desc}</p>
            {(() => {
              const stdMatch = STANDARDS_CORPUS.find((s) =>
                activeProgression.id.startsWith(`std_${s.id}_`)
              );
              if (!stdMatch) return null;
              const currentLayerId = activeProgression.id.replace(
                `std_${stdMatch.id}_`,
                ""
              ) as ReharmonizationLayerId;
              const activeLayer = stdMatch.layers[currentLayerId] ?? stdMatch.layers.original;
              const lensOrder: Array<{ id: ReharmonizationLayerId; shortLabel: string }> = [
                { id: "original", shortLabel: "Original / Real Book" },
                { id: "levine", shortLabel: "Mark Levine (Tritono)" },
                { id: "barry_harris", shortLabel: "Barry Harris (6ª/°7)" },
                { id: "voice_leading", shortLabel: "Ted Greene / Voice Leading" }
              ];
              return (
                <div className="mt-2 p-3 bg-canvas border border-line rounded-xl space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[11px] font-semibold uppercase tracking-wide text-accent">
                      Lente Armónica — {stdMatch.title}
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {lensOrder.map((lens) => (
                        <button
                          key={lens.id}
                          type="button"
                          onClick={() => setProgressionId(`std_${stdMatch.id}_${lens.id}`)}
                          className={`px-2.5 py-1 text-[11px] font-semibold rounded-md border transition-colors cursor-pointer ${
                            currentLayerId === lens.id
                              ? "bg-accent text-white border-accent"
                              : "bg-surface text-ink border-line hover:border-accent/60"
                          }`}
                        >
                          {lens.shortLabel}
                        </button>
                      ))}
                    </div>
                  </div>
                  <p className="text-xs text-muted leading-relaxed">
                    <strong className="text-ink">{activeLayer.author}:</strong> {activeLayer.keyPedagogy}
                  </p>
                </div>
              );
            })()}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {activeProgression.chords.map((ch, idx) => {
              const cName = NOTE_NAMES[(rootPc + ch.rootOffset) % 12];
              const isCur = idx === progChordIdx;
              const chordMidis = ch.voicing.map((v) => 60 + rootPc + v);
              return (
                <button
                  key={`${idx}-${ch.degree}`}
                  type="button"
                  onClick={() => {
                    setProgChordIdx(idx);
                    playChord(chordMidis, 1.3, 0.02);
                  }}
                  className={`p-4 rounded-xl border text-left transition-colors cursor-pointer ${
                    isCur
                      ? "bg-accent-soft border-accent text-ink"
                      : "bg-canvas border-line hover:border-accent/50 text-ink"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs font-semibold text-accent">{ch.degree}</span>
                    <span className="font-mono text-[11px] text-muted tabular-nums">{ch.beats} pulsos</span>
                  </div>
                  <p className="mt-1 font-display text-xl font-semibold text-ink">
                    {cName}
                    {ch.suffix}
                  </p>
                  <p className="mt-1 font-mono text-[11px] text-muted">
                    {chordMidis.map((m) => NOTE_NAMES[(m % 12 + 12) % 12]).join(" · ")}
                  </p>
                </button>
              );
            })}
          </div>

          {(() => {
            const cur = activeProgression.chords[progChordIdx % activeProgression.chords.length];
            const chordMidis = cur.voicing.map((s) => 60 + rootPc + s);
            const lh = chordMidis.filter((m) => m < 58);
            const rh = chordMidis.filter((m) => m >= 58);
            return (
              <div className="bg-slate-900 rounded-xl p-4 border border-slate-800">
                <Piano88
                  hand="both"
                  labelMode="note"
                  lhMidis={lh}
                  rhMidis={rh}
                  onKeyClick={(midi) => playPianoNote(midi, 0.8)}
                  autoScroll
                  showMinimap
                />
              </div>
            );
          })()}

          <VoiceLeadingPanel />
          </div>
        </section>
      ) : tab === "ritmo" ? (
        <section className="mt-6 space-y-5">
          <PedagogicalHeader
            title="Laboratorio de Ritmo, Subdivisión y Groove"
            goal="Desarrolla precisión rítmica interna, polirritmos, lectura de rasgueos idiomáticos y dictado rítmico por células."
            steps={[
              "Elige entre Radar, Subdivisiones/Amalgamas, Desplazamiento/Modulación, Claves/Polimetría, Bombómetro, Rasgueos o Dictado/RCS.",
              "Ajusta el tempo y el compás antes de pulsar Iniciar.",
              "Sigue la subdivisión visual en voz alta o tocando sobre el pulso.",
            ]}
          />
          <div className="flex flex-wrap items-center gap-1.5 p-1 bg-subtle rounded-xl w-fit">
            {orderedRitmoTools.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setRitmoViewMode(m.id)}
                className={`px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                  ritmoViewMode === m.id
                    ? "bg-surface text-accent shadow-xs"
                    : "text-muted hover:text-ink"
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>
          {ritmoViewMode === "radar" ? (
            <RhythmRadarPanel />
          ) : ritmoViewMode === "subdivisiones" ? (
            <SubdivisionsElasticLab />
          ) : ritmoViewMode === "desplaza" ? (
            <DisplacementNegativeLab />
          ) : ritmoViewMode === "claves" ? (
            <ClavesGroovesPolyLab />
          ) : ritmoViewMode === "bombometro" ? (
            <BombometroFolkloreLab />
          ) : ritmoViewMode === "rasgueo" ? (
            <StrumPatternBuilder />
          ) : (
            <RhythmicDictationPanel />
          )}
        </section>
      ) : tab === "cuaderno" ? (
        <section className="mt-6 space-y-6">
          <PedagogicalHeader
            title="Cuaderno Imprimible de Estudio (PDF)"
            goal="Genera hojas limpias de ejercicios y diagramas en tu tonalidad activa para estudiar fuera de pantalla."
            steps={[
              "Verifica tu tonalidad y tempo antes de generar el cuaderno.",
              "Selecciona los bloques que deseas incluir en la hoja de práctica.",
              "Pulsa Imprimir / Guardar PDF para llevar tu rutina al atril.",
            ]}
          />
          <WorkbookPrintPanel rootPc={rootPc} bpm={fretBpm} />
        </section>
      ) : (
        <section className="mt-6 space-y-6">
          <PedagogicalHeader
            title="Células Melódicas, Bergonzi y Fraseo"
            goal="Asimila vocabulario de improvisación (permutaciones de Bergonzi, Barry Harris, notas guía) con transposición automática para vientos."
            steps={[
              "Elige entre Células Clásicas, Generador de Frases o Notación ABC en tu tonalidad activa.",
              "Activa el metrónomo o reproduce la célula para interiorizar el fraseo.",
              "Canta primero la línea y luego transpórtala al resto de tus tonalidades del día.",
            ]}
          />
          <div className="bg-surface border border-line rounded-xl p-6 md:p-8 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-line">
              <div>
                <h2 className="font-display text-2xl font-semibold text-ink">
                  Células melódicas y Vientos / Cuerdas ({NOTE_NAMES[rootPc]})
                </h2>
                <p className="text-xs text-muted mt-0.5">
                  Arpegios desplegados, notas guía horizontales 3ª → 7ª, Bergonzi, Barry Harris, Lefkowitz-Brown y transposición transparente Do / Si♭ / Tenor / Mi♭ / Fa.
                </p>
                <p className="mt-2 inline-flex flex-wrap items-center gap-1.5 text-[11px] font-semibold px-2.5 py-1 rounded-md bg-accent-soft text-accent">
                  <span>Audio: Tono real (Do)</span>
                  <span aria-hidden="true">·</span>
                  <span>Partitura: {transpositionMeta.label}</span>
                  <span aria-hidden="true">·</span>
                  <span>Clave de {clef === "bass" ? "Fa" : "Sol"}</span>
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <div className="flex items-center gap-1 p-1 bg-subtle rounded-lg">
                  <button
                    type="button"
                    onClick={() => setMelodicViewMode("celulas")}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-md cursor-pointer transition-colors ${
                      melodicViewMode === "celulas"
                        ? "bg-surface text-accent shadow-xs"
                        : "text-muted hover:text-ink"
                    }`}
                  >
                    Células clásicas
                  </button>
                  <button
                    type="button"
                    onClick={() => setMelodicViewMode("generador")}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-md cursor-pointer transition-colors ${
                      melodicViewMode === "generador"
                        ? "bg-surface text-accent shadow-xs"
                        : "text-muted hover:text-ink"
                    }`}
                  >
                    Generador Bergonzi / Barry Harris
                  </button>
                  <button
                    type="button"
                    onClick={() => setMelodicViewMode("abc")}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-md cursor-pointer transition-colors ${
                      melodicViewMode === "abc"
                        ? "bg-surface text-accent shadow-xs"
                        : "text-muted hover:text-ink"
                    }`}
                  >
                    Notación ABC
                  </button>
                </div>

                <select
                  aria-label="Centro tonal de célula"
                  value={rootPc}
                  onChange={(e) => {
                    const next = Number(e.target.value);
                    setRootPc(next);
                    setActiveKeyPc(next);
                  }}
                  className="px-3 py-2 text-xs font-medium bg-surface border border-line rounded-lg text-ink cursor-pointer"
                >
                  {NOTE_NAMES.map((n, idx) => (
                    <option key={n} value={idx}>
                      Centro tonal real: {n} ({NOTE_NAMES_ES[idx]})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {melodicViewMode === "celulas" ? (
              <MelodicCellPlayer
                rootPc={rootPc}
                cellId={cellId}
                onChangeCellId={setCellId}
                bpm={fretBpm}
                onChangeBpm={setFretBpm}
                onActiveMidiChange={setCellActiveMidi}
                customCells={customCells}
                onAddCustomCell={onAddCustomCell ?? (() => {})}
                onDeleteCustomCell={onDeleteCustomCell ?? (() => {})}
                transposition={melodicTransposition}
                onChangeTransposition={(next) => {
                  setMelodicTransposition(next);
                  setTranspositionKey(next);
                }}
                melodicApproach={melodicApproach}
              />
            ) : melodicViewMode === "generador" ? (
              <PhraseGeneratorPanel rootPc={rootPc} bpm={fretBpm} />
            ) : (
              <AbcQuickNotationPanel rootPc={rootPc} bpm={fretBpm} />
            )}
          </div>

          <div className="bg-slate-900 rounded-xl p-4 border border-slate-800">
            <Piano88
              hand="RH"
              labelMode="note"
              rhMidis={cellActiveMidi !== null ? [cellActiveMidi] : []}
              onKeyClick={(midi) => playPianoNote(midi, 0.7)}
              autoScroll
              showMinimap
            />
          </div>
        </section>
      )}
    </div>
  );
}