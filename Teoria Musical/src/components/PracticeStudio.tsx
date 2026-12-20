import { useCallback, useEffect, useMemo, useState } from "react";
import { Play, RotateCcw, Volume2, CheckCircle2, XCircle, ArrowRight } from "lucide-react";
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
  playTimedSequence
} from "../lib/audio";
import type { EarStats } from "../lib/storage";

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
  const [tab, setTab] = useState<StudioTab>("oido");

  // Ear training state
  const [category, setCategory] = useState<EarCategory>("intervalos");
  const [level, setLevel] = useState<EarLevel>("basico");
  const [question, setQuestion] = useState<Question | null>(null);
  const [selectedAnswer, setSelectedAnswer] = useState<string | null>(null);

  // Piano explorer state
  const [rootPc, setRootPc] = useState<number>(0); // C
  const [explorerMode, setExplorerMode] = useState<"acorde" | "escala">("acorde");
  const [presetId, setPresetId] = useState<string>("maj7");
  const [activeMidi, setActiveMidi] = useState<number | null>(null);

  const options = useMemo(() => {
    if (category === "intervalos") {
      return EAR_INTERVALS.filter((x) => level === "completo" || x.basic);
    }
    if (category === "acordes") {
      return EAR_CHORDS.filter((x) => level === "completo" || x.basic);
    }
    return EAR_CADENCES.filter((x) => level === "completo" || x.basic);
  }, [category, level]);

  const buildQuestion = useCallback((): Question => {
    const pool = options;
    const picked = pool[Math.floor(Math.random() * pool.length)];
    const rootMidi = 53 + Math.floor(Math.random() * 14); // F3..F#4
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
      cadenceSteps: cd.steps
    };
  }, [category, options]);

  const playQuestionAudio = useCallback((q: Question) => {
    if (q.cadenceSteps) {
      playTimedSequence(
        q.cadenceSteps.map((step, i) => ({
          midis: step.map((semi) => q.rootMidi + semi),
          duration: 0.72,
          offset: i * 0.75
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
    playChord(
      q.intervals.map((s) => q.rootMidi + s),
      1.35,
      0.08
    );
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
      bestStreak: Math.max(earStats.bestStreak, nextStreak)
    });
  };

  // Piano explorer calculations
  const presetList = explorerMode === "acorde" ? CHORD_PRESETS : SCALE_PRESETS;
  const activePreset = presetList.find((p) => p.id === presetId) ?? presetList[0];

  const highlightedMidis = useMemo(() => {
    const base = 60 + rootPc; // C4..B4
    return activePreset.intervals.map((semi) => base + semi);
  }, [rootPc, activePreset]);

  const highlightedSet = useMemo(() => new Set(highlightedMidis), [highlightedMidis]);

  // 2 octaves from C4 (60) to B5 (83)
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

  return (
    <div className="max-w-[1280px] mx-auto px-5 md:px-8 pt-10 pb-20">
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
          {/* Interactive stage */}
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
                if (revealed && isCorrect) {
                  cls = "bg-emerald-50 border-emerald-600 text-emerald-900 font-semibold";
                } else if (revealed && isPicked && !isCorrect) {
                  cls = "bg-rose-50 border-rose-600 text-rose-900";
                } else if (revealed) {
                  cls = "bg-subtle border-line text-muted";
                }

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

          {/* Stats and study advice */}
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
                  <p className="font-mono text-2xl font-medium text-accent tabular-nums">
                    {accuracy}%
                  </p>
                  <p className="text-xs text-muted mt-0.5">Precisión</p>
                </div>
                <div>
                  <p className="font-mono text-xl font-medium text-ink tabular-nums">
                    {earStats.streak}
                  </p>
                  <p className="text-xs text-muted mt-0.5">Racha actual</p>
                </div>
                <div>
                  <p className="font-mono text-xl font-medium text-ink tabular-nums">
                    {earStats.bestStreak}
                  </p>
                  <p className="text-xs text-muted mt-0.5">Mejor racha</p>
                </div>
              </div>
            </div>

            <div className="bg-surface border border-line rounded-xl p-6">
              <h2 className="text-xs font-semibold text-ink tracking-wide mb-2">Cómo usarlo</h2>
              <p className="text-sm text-muted leading-relaxed">
                Cinco minutos por día rinden más que media hora por semana. Antes de responder, cantá lo que oíste. Quedate en Básico hasta acertar nueve de cada diez; recién ahí pasá a Completo. La nota de partida cambia en cada pregunta para que reconozcas el color y no la altura fija.
              </p>
            </div>
          </aside>
        </div>
      ) : (
        <section className="mt-8 bg-surface border border-line rounded-xl p-6 md:p-8 space-y-8">
          {/* Controls */}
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
                  <option key={p.id} value={p.id}>
                    {p.label}
                  </option>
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

          {/* Formula readout */}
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

          {/* 2-octave playable keyboard */}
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

              {/* Black keys overlay */}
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
