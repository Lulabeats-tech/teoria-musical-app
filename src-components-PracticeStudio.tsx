// src/components/PracticeStudio.tsx

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Play,
  RotateCcw,
  Volume2,
  CheckCircle2,
  XCircle,
  ArrowRight,
  X,
  ChevronLeft,
  ChevronRight,
  Pause,
  Music2,
} from "lucide-react";
import {
  CHORD_PRESETS,
  EAR_CADENCES,
  EAR_CHORDS,
  EAR_INTERVALS,
  NOTE_NAMES,
  NOTE_NAMES_ES,
  SCALE_PRESETS,
  playChord,
  playPianoNote,
  playTimedSequence,
} from "../lib/audio";
import type { EarStats } from "../lib/storage";
import { usePractice, type PracticeConfig } from "../context/PracticeContext";
import { generatePianoSequence } from "../lib/pianoEngine";
import { generateFretboardPattern } from "../lib/fretboardEngine";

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
  const [analyzerOpen, setAnalyzerOpen] = useState(false);
  const [analyzerNotes, setAnalyzerNotes] = useState<Set<number>>(new Set());
  const [midiStatus, setMidiStatus] = useState<"none" | "requesting" | "connected">("none");
  const [midiFeedback, setMidiFeedback] = useState<"correct" | "wrong" | null>(null);

  const timerRef = useRef<number | null>(null);
  const lastBpmIncreaseRef = useRef(0);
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
    if (!isPlaying || !currentStep) {
      if (timerRef.current) {
        window.clearTimeout(timerRef.current);
        timerRef.current = null;
      }
      return;
    }
    const durationMs = Math.max(60, (currentStep.duration * 60 * 1000) / bpm);
    playPianoNote(currentStep.midi, Math.min(0.42, (durationMs / 1000) * 0.85));
    timerRef.current = window.setTimeout(() => {
      const isLoopActive = loopA !== null && loopB !== null;
      let next = currentIndex + 1;
      if (isLoopActive) {
        if (next > (loopB as number)) {
          next = loopA as number;
          setLoopCount((c) => c + 1);
        }
      } else if (next >= steps.length) {
        next = 0;
      }
      setCurrentIndex(next);
    }, durationMs);
    return () => {
      if (timerRef.current) {
        window.clearTimeout(timerRef.current);
        timerRef.current = null;
      }
    };
  }, [isPlaying, currentIndex, bpm, loopA, loopB, steps.length, currentStep]);

  useEffect(() => {
    if (loopCount > lastBpmIncreaseRef.current + 3) {
      lastBpmIncreaseRef.current = loopCount;
      setBpm((b) => Math.min(240, Math.max(40, Math.round(b * 1.05))));
    }
  }, [loopCount]);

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
    lastBpmIncreaseRef.current = 0;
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
      lastBpmIncreaseRef.current = 0;
      setIsPlaying(false);
      const first = newSteps[0];
      if (first) playPianoNote(first.midi, 0.5);
    },
    [config, currentRootPc]
  );

  useEffect(() => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const nav = navigator as any;
    if (!nav || typeof nav.requestMIDIAccess !== "function") {
      setMidiStatus("none");
      return;
    }
    setMidiStatus("requesting");
    nav.requestMIDIAccess()
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      .then((access: any) => {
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
      .catch(() => setMidiStatus("none"));

    return () => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const access = midiAccessRef.current as any;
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
    <div className="fixed inset-0 z-50 bg-slate-950 text-slate-100 flex flex-col">
      <header className="flex items-center justify-between gap-4 px-6 py-4 border-b border-white/10">
        <div className="min-w-0">
          <h2 className="font-display text-lg font-semibold truncate">{config.title}</h2>
          <p className="text-xs text-white/50 truncate">
            {NOTE_NAMES[currentRootPc]} {config.scaleName} · {config.instrument} · {steps.length} pasos
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <span className="text-xs font-mono text-white/60 bg-white/5 px-2 py-1 rounded">BPM {bpm}</span>
          {loopA !== null && loopB !== null && (
            <span className="text-xs font-mono text-amber-300 bg-amber-500/10 px-2 py-1 rounded border border-amber-500/30">
              Loop {loopA + 1}–{loopB + 1} · {loopCount}×
            </span>
          )}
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
                ? "bg-amber-400 animate-pulse"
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
    </div>
  );
}

interface PracticeStudioProps {
  earStats: EarStats;
  onUpdateEarStats: (next: EarStats) => void;
}

type StudioTab = "oido" | "piano";
type EarCategory = "intervalos" | "acordes" | "cadencias";
type EarLevel = "basico" | "completo";

interface Question {
  answerId: string;
  answerLabel: string;
  rootMidi: number;
  intervals: number[];
  cadenceSteps?: number[][];
}

const WHITE_KEYS = [0, 2, 4, 5, 7, 9, 11];
const BLACK_KEY_OFFSET: Record<number, number> = { 1: 0, 3: 1, 6: 3, 8: 4, 10: 5 };

export function PracticeStudio({ earStats, onUpdateEarStats }: PracticeStudioProps) {
  const { activePracticeConfig, isAtrilMode, closeAtrilMode, launchPractice } = usePractice();

  const [tab, setTab] = useState<StudioTab>("oido");
  const [category, setCategory] = useState<EarCategory>("intervalos");
  const [level, setLevel] = useState<EarLevel>("basico");
  const [question, setQuestion] = useState<Question | null>(null);
  const [selectedAnswer, setSelectedAnswer] = useState<string | null>(null);
  const [rootPc, setRootPc] = useState<number>(0);
  const [explorerMode, setExplorerMode] = useState<"acorde" | "escala">("acorde");
  const [presetId, setPresetId] = useState<string>("maj7");
  const [activeMidi, setActiveMidi] = useState<number | null>(null);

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
    onUpdateEarStats({
      correct: earStats.correct + (isCorrect ? 1 : 0),
      total: earStats.total + 1,
      streak: nextStreak,
      bestStreak: Math.max(earStats.bestStreak, nextStreak),
    });
  };

  const presetList = explorerMode === "acorde" ? CHORD_PRESETS : SCALE_PRESETS;
  const activePreset = presetList.find((p) => p.id === presetId) ?? presetList[0];

  const highlightedMidis = useMemo(() => {
    const base = 60 + rootPc;
    return activePreset.intervals.map((semi) => base + semi);
  }, [rootPc, activePreset]);

  const highlightedSet = useMemo(() => new Set(highlightedMidis), [highlightedMidis]);

  const pianoKeys = useMemo(() => {
    const whites: number[] = [];
    const blacks: Array<{ midi: number; whiteIndex: number }> = [];
    let wCount = 0;
    for (let oct = 0; oct < 2; oct++) {
      for (let pc = 0; pc < 12; pc++) {
        const midi = 60 + oct * 12 + pc;
        if (WHITE_KEYS.includes(pc)) {
          whites.push(midi);
          wCount++;
        } else {
          blacks.push({ midi, whiteIndex: oct * 7 + BLACK_KEY_OFFSET[pc] });
        }
      }
    }
    return { whites, blacks, totalWhites: wCount };
  }, []);

  const handleSwitchMode = (mode: "acorde" | "escala") => {
    setExplorerMode(mode);
    setPresetId(mode === "acorde" ? CHORD_PRESETS[2].id : SCALE_PRESETS[1].id);
  };

  const accuracy = earStats.total > 0 ? Math.round((earStats.correct / earStats.total) * 100) : 0;

  if (isAtrilMode && activePracticeConfig) {
    return <AtrilMode config={activePracticeConfig} onExit={closeAtrilMode} />;
  }

  return (
    <div className="max-w-[1280px] mx-auto px-5 md:px-8 pt-10 pb-20">
      {activePracticeConfig && (
        <div className="mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 py-3 bg-indigo-50 border border-indigo-200 rounded-lg">
          <div className="text-sm text-indigo-900">
            Sesión activa: <strong className="font-semibold">{activePracticeConfig.title}</strong>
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

      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-line">
        <div>
          <h1 className="font-display text-3xl md:text-4xl font-semibold tracking-tight text-ink">
            Estudio de práctica
          </h1>
          <p className="mt-2 text-sm md:text-[15px] text-muted">
            Entrenamiento auditivo con síntesis en vivo y explorador de acordes y escalas en teclado de dos octavas.
          </p>
        </div>
        <div className="flex items-center gap-1 p-1 bg-subtle rounded-lg self-start">
          <button
            type="button"
            onClick={() => setTab("oido")}
            className={`px-4 py-2 text-xs font-semibold rounded-md cursor-pointer transition-colors whitespace-nowrap ${
              tab === "oido" ? "bg-surface text-accent shadow-xs" : "text-muted hover:text-ink"
            }`}
          >
            Entrenamiento de oído
          </button>
          <button
            type="button"
            onClick={() => setTab("piano")}
            className={`px-4 py-2 text-xs font-semibold rounded-md cursor-pointer transition-colors whitespace-nowrap ${
              tab === "piano" ? "bg-surface text-accent shadow-xs" : "text-muted hover:text-ink"
            }`}
          >
            Piano, acordes y escalas
          </button>
        </div>
      </div>

      {tab === "oido" ? (
        <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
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
                    onClick={() => onUpdateEarStats({ correct: 0, total: 0, streak: 0, bestStreak: 0 })}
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
      ) : (
        <section className="mt-8 bg-surface border border-line rounded-xl p-6 md:p-8 space-y-8">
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
                onChange={(e) => setRootPc(Number(e.target.value))}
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

            <div className="flex items-center gap-2.5">
              {explorerMode === "acorde" && (
                <button
                  type="button"
                  onClick={() => playChord(highlightedMidis, 1.8, 0)}
                  className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-accent hover:bg-accent-hover rounded-lg cursor-pointer transition-colors"
                >
                  <Play className="w-3.5 h-3.5" />
                  <span>Tocar bloque</span>
                </button>
              )}
              <button
                type="button"
                onClick={() =>
                  playChord(
                    highlightedMidis,
                    explorerMode === "acorde" ? 1.5 : 0.75,
                    explorerMode === "acorde" ? 0.1 : 0.24
                  )
                }
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-ink bg-subtle hover:bg-line rounded-lg cursor-pointer transition-colors"
              >
                <Volume2 className="w-3.5 h-3.5" />
                <span>{explorerMode === "acorde" ? "Arpegiar" : "Escuchar escala"}</span>
              </button>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2">
            <div>
              <h2 className="font-display text-2xl font-semibold text-ink">
                {NOTE_NAMES[rootPc]} {activePreset.label}
              </h2>
              <p className="mt-1 text-sm text-muted">
                Estructura: <span className="font-mono text-ink">{activePreset.desc}</span>
              </p>
            </div>
            <p className="font-mono text-sm text-accent">
              {highlightedMidis.map((m) => NOTE_NAMES[m % 12]).join(" – ")}
            </p>
          </div>

          <div className="overflow-x-auto pb-2">
            <div className="relative min-w-[680px] h-[190px] select-none flex">
              {pianoKeys.whites.map((midi) => {
                const isRoot = midi === 60 + rootPc;
                const isHighlighted = highlightedSet.has(midi);
                const isPressed = activeMidi === midi;
                return (
                  <button
                    key={midi}
                    type="button"
                    onClick={() => {
                      setActiveMidi(midi);
                      playPianoNote(midi, 0.9);
                      setTimeout(() => setActiveMidi(null), 220);
                    }}
                    aria-label={`Nota ${NOTE_NAMES[midi % 12]}`}
                    className={`flex-1 h-full border border-line rounded-b-lg flex flex-col justify-end items-center pb-3 transition-colors cursor-pointer ${
                      isPressed
                        ? "bg-accent text-white"
                        : isRoot
                        ? "bg-accent text-white font-semibold"
                        : isHighlighted
                        ? "bg-accent-soft text-accent font-semibold"
                        : "bg-surface text-muted hover:bg-subtle"
                    }`}
                  >
                    <span className="font-mono text-[11px]">{NOTE_NAMES[midi % 12]}</span>
                  </button>
                );
              })}

              {pianoKeys.blacks.map(({ midi, whiteIndex }) => {
                const isRoot = midi === 60 + rootPc;
                const isHighlighted = highlightedSet.has(midi);
                const isPressed = activeMidi === midi;
                const leftPct = ((whiteIndex + 0.66) / pianoKeys.totalWhites) * 100;
                const widthPct = (0.68 / pianoKeys.totalWhites) * 100;
                return (
                  <button
                    key={midi}
                    type="button"
                    onClick={() => {
                      setActiveMidi(midi);
                      playPianoNote(midi, 0.9);
                      setTimeout(() => setActiveMidi(null), 220);
                    }}
                    style={{ left: `${leftPct}%`, width: `${widthPct}%` }}
                    aria-label={`Nota ${NOTE_NAMES[midi % 12]}`}
                    className={`absolute top-0 h-[116px] rounded-b-md border border-ink flex flex-col justify-end items-center pb-2 z-10 transition-colors cursor-pointer ${
                      isPressed || isRoot
                        ? "bg-accent text-white"
                        : isHighlighted
                        ? "bg-accent/85 text-white"
                        : "bg-ink text-white/70 hover:bg-ink/85"
                    }`}
                  >
                    <span className="font-mono text-[10px]">
                      {isHighlighted || isRoot ? NOTE_NAMES[midi % 12] : ""}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
          <p className="text-xs text-muted">
            Hacé clic en cualquier tecla para escuchar la nota suelta. La raíz se resalta en azul oscuro y el resto de las notas del acorde o escala en azul claro.
          </p>
        </section>
      )}
    </div>
  );
}