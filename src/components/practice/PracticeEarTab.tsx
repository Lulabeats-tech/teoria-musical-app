// src/components/practice/PracticeEarTab.tsx

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ArrowRight,
  CheckCircle2,
  RotateCcw,
  Volume2,
  XCircle,
} from "lucide-react";
import {
  EAR_CADENCES,
  EAR_CHORDS,
  EAR_INTERVALS,
  playChord,
  playPianoNote,
  playTimedSequence,
  stopAllAudio,
} from "../../lib/audio";
import type { EarStats } from "../../lib/storage";
import { FunctionalEarTrainer } from "../FunctionalEarTrainer";
import { TranscribeStation } from "../TranscribeStation";
import { LiveInputAnalyzerPanel } from "../LiveInputAnalyzerPanel";
import { AdvancedEarGym } from "../AdvancedEarGym";
import { VocalPitchCurvePanel } from "../VocalPitchCurvePanel";
import { FsrsReviewPanel } from "../FsrsReviewPanel";
import { StemMixerPanel } from "../StemMixerPanel";
import { FrequencyEarTrainer } from "../FrequencyEarTrainer";
import { PedagogicalHeader } from "../PedagogicalHeader";

export type OidoToolId =
  | "funcional"
  | "funciones"
  | "clasico"
  | "gimnasio"
  | "transcribir"
  | "solfeo"
  | "en_vivo"
  | "fsrs"
  | "eq"
  | "stems";

export type EarCategory = "intervalos" | "acordes" | "cadencias";
export type EarLevel = "basico" | "completo";

interface Question {
  answerId: string;
  answerLabel: string;
  rootMidi: number;
  intervals: number[];
  cadenceSteps?: number[][];
}

const OIDO_TOOLS: Array<{ id: OidoToolId; label: string }> = [
  { id: "funcional", label: "Oído Funcional (I–IV–V7–I)" },
  { id: "funciones", label: "Notas Guía (3ª → 7ª)" },
  { id: "clasico", label: "Oído Clásico" },
  { id: "gimnasio", label: "Gimnasio (Enclosures / Tensiones)" },
  { id: "transcribir", label: "Transcripción (Loops A–B)" },
  { id: "solfeo", label: "Solfeo Cantado" },
  { id: "en_vivo", label: "Mic / MIDI en Vivo" },
  { id: "fsrs", label: "Repaso Espaciado (FSRS)" },
  { id: "eq", label: "Oído Tímbrico (EQ)" },
  { id: "stems", label: "Mixer Stems" },
];

export interface PracticeEarTabProps {
  oidoTool: OidoToolId;
  onChangeOidoTool: (tool: OidoToolId) => void;
  rootPc: number;
  earStats: EarStats;
  onUpdateEarStats: (next: EarStats) => void;
  category: EarCategory;
  onChangeCategory: (category: EarCategory) => void;
  level: EarLevel;
  onChangeLevel: (level: EarLevel) => void;
}

export function PracticeEarTab({
  oidoTool,
  onChangeOidoTool,
  rootPc,
  earStats,
  onUpdateEarStats,
  category,
  onChangeCategory,
  level,
  onChangeLevel,
}: PracticeEarTabProps) {
  const [question, setQuestion] = useState<Question | null>(null);
  const [selectedAnswer, setSelectedAnswer] = useState<string | null>(null);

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

  const accuracy = earStats.total > 0 ? Math.round((earStats.correct / earStats.total) * 100) : 0;

  return (
    <div className="mt-4 space-y-6">
      <div className="flex flex-wrap gap-1.5">
        {OIDO_TOOLS.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => {
              if (t.id !== oidoTool) stopAllAudio();
              onChangeOidoTool(t.id);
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

      {oidoTool === "transcribir" ? (
        <section>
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
      ) : oidoTool === "en_vivo" ? (
        <section>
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
      ) : oidoTool === "fsrs" ? (
        <section>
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
      ) : oidoTool === "stems" ? (
        <section>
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
      ) : (
        <div className="space-y-6">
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
                        onClick={() => onChangeCategory(c)}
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
                        onClick={() => onChangeLevel(lv)}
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
      )}
    </div>
  );
}
