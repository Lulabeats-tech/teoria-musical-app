// src/components/practice/PracticeAtrilMode.tsx

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Download,
  Music2,
  Pause,
  Play,
  Sparkles,
  X,
} from "lucide-react";
import { IdiomaticTranslationModal } from "../IdiomaticTranslationModal";
import {
  AudioPrecisionScheduler,
  MetroSoundType,
  NOTE_NAMES,
  STOP_ALL_AUDIO_EVENT,
  playPianoNote,
} from "../../lib/audio";
import type { PracticeConfig } from "../../context/PracticeContext";
import { generatePianoSequence, type PianoStep } from "../../lib/pianoEngine";
import { generateFretboardPattern } from "../../lib/fretboardEngine";
import { downloadSequenceAsMidi } from "../../lib/midiExporter";
import { Piano88, type HandDisplay } from "../Piano88";
import FretboardVisualizer from "../FretboardVisualizer";
import { AudioSelfRecorder } from "../AudioSelfRecorder";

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

export interface PracticeAtrilModeProps {
  config: PracticeConfig;
  onExit: () => void;
}

export function PracticeAtrilMode({ config, onExit }: PracticeAtrilModeProps) {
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

  useEffect(() => {
    const onStopAll = () => {
      if (schedulerRef.current) {
        schedulerRef.current.stop();
        schedulerRef.current = null;
      }
      setIsPlaying(false);
    };
    window.addEventListener(STOP_ALL_AUDIO_EVENT, onStopAll);
    return () => window.removeEventListener(STOP_ALL_AUDIO_EVENT, onStopAll);
  }, []);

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
      },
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
      else if (e.key === "ArrowRight") {
        e.preventDefault();
        goToStep(currentIndex + 1);
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        goToStep(currentIndex - 1);
      } else if (e.key === " ") {
        e.preventDefault();
        setIsPlaying((p) => !p);
      }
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
              access.inputs.forEach((input: any) => {
                input.onmidimessage = null;
              });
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
        access.inputs.forEach((input: any) => {
          input.onmidimessage = null;
        });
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
                    <span
                      key={i}
                      className="px-2.5 py-1 text-xs rounded bg-emerald-500/15 text-emerald-200 border border-emerald-500/30"
                    >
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
