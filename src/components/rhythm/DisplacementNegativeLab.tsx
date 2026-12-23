import { useCallback, useEffect, useRef, useState } from "react";
import { Play, Square, Volume2, ArrowRight, RotateCcw, Hand } from "lucide-react";
import {
  getAudioCurrentTime,
  playMetronomeClick,
  playPercClave,
  playPercKick,
  playPercRim,
  speakSpanish,
  cancelSpeech,
  STOP_ALL_AUDIO_EVENT
} from "../../lib/audio";
import { useWebMidi } from "../../hooks/useWebMidi";
import {
  AUTO_UNLOCK_ACCURACY_PCT,
  getWeakItems,
  loadAdaptiveWeights,
  recordAdaptiveAttempt,
  type AdaptiveWeightsMap
} from "../../lib/adaptiveRhythmWeights";

type LabMode = "desplaza" | "negativo" | "modulacion" | "tap";

const RCS_TRANSFORMS = [
  { id: "neg", signal: "∅ neg", label: "Negativo", ratio: 1, desc: "Invierte ataques y silencios" },
  { id: "aum32", signal: "×3/2", label: "Aumentación 3/2", ratio: 2 / 3, desc: "Expande la frase 50%" },
  { id: "aum43", signal: "×4/3", label: "Aumentación 4/3", ratio: 3 / 4, desc: "Expande 4 a 3" },
  { id: "dis34", signal: "×3/4", label: "Disminución 3/4", ratio: 4 / 3, desc: "Comprime a 3/4" },
  { id: "dis23", signal: "×2/3", label: "Disminución 2/3", ratio: 3 / 2, desc: "Comprime 2 a 3" }
];

const MOD_RATIOS = [
  { id: "4_3", label: "Semicorchea = Tresillo (×3/4)", factor: 0.75 },
  { id: "3_4", label: "Tresillo = Semicorchea (×4/3)", factor: 4 / 3 },
  { id: "2_3", label: "Negra = Negra con puntillo (×2/3)", factor: 2 / 3 },
  { id: "3_2", label: "Negra con puntillo = Negra (×3/2)", factor: 1.5 }
];

export function DisplacementNegativeLab({
  initialBpm,
  onBpmChange,
}: {
  initialBpm?: number;
  onBpmChange?: (bpm: number) => void;
} = {}) {
  const [mode, setMode] = useState<LabMode>("desplaza");
  const [bpm, setBpm] = useState<number>(() =>
    typeof initialBpm === "number" && Number.isFinite(initialBpm)
      ? Math.max(40, Math.min(180, Math.round(initialBpm)))
      : 92
  );

  useEffect(() => {
    if (typeof initialBpm === "number" && Number.isFinite(initialBpm)) {
      setBpm(Math.max(40, Math.min(180, Math.round(initialBpm))));
    }
  }, [initialBpm]);
  const [playing, setPlaying] = useState(false);
  const [voiceCue, setVoiceCue] = useState(true);
  const [activeStep, setActiveStep] = useState<number>(0);

  // Desplaza & Ritmo Negativo shared pattern
  const [stepsCount, setStepsCount] = useState<number>(8);
  const [pattern, setPattern] = useState<boolean[]>([true, false, false, true, false, false, true, false]);
  const [displacement, setDisplacement] = useState<number>(0);
  const [negMode, setNegMode] = useState<"positivo" | "negativo" | "alternar">("alternar");
  const [activeNegPhase, setActiveNegPhase] = useState<"pos" | "neg">("pos");

  // Modulación Métrica
  const [modRatioIdx, setModRatioIdx] = useState<number>(3);
  const [modBlock, setModBlock] = useState<0 | 1>(0);

  // Tap Trainer
  const [hearBars, setHearBars] = useState<number>(2);
  const [muteBars, setMuteBars] = useState<number>(2);
  const [isBarMuted, setIsBarMuted] = useState(false);
  const [tapFeedback, setTapFeedback] = useState<{ deltaMs: number; label: string } | null>(null);
  const [tapDeltas, setTapDeltas] = useState<number[]>([]);
  const [adaptiveWeights, setAdaptiveWeights] = useState<AdaptiveWeightsMap>(loadAdaptiveWeights);
  const [tapHits, setTapHits] = useState<number>(0);
  const [tapAttempts, setTapAttempts] = useState<number>(0);
  const [tapUnlockNote, setTapUnlockNote] = useState<string | null>(null);

  const timerRef = useRef<number | null>(null);
  const nextTimeRef = useRef<number>(0);
  const stepRef = useRef<number>(0);
  const barRef = useRef<number>(0);
  const scheduledBeatsRef = useRef<number[]>([]);

  const stop = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    cancelSpeech();
    setPlaying(false);
    setActiveStep(0);
    setIsBarMuted(false);
    setModBlock(0);
  }, []);

  useEffect(() => {
    window.addEventListener(STOP_ALL_AUDIO_EVENT, stop);
    return () => {
      window.removeEventListener(STOP_ALL_AUDIO_EVENT, stop);
      stop();
    };
  }, [stop]);

  const activeMod = MOD_RATIOS[modRatioIdx];
  const targetBpm = Math.round(bpm * activeMod.factor);

  const stateRef = useRef({
    mode,
    bpm,
    targetBpm,
    stepsCount,
    pattern,
    displacement,
    negMode,
    hearBars,
    muteBars,
    voiceCue
  });
  stateRef.current = {
    mode,
    bpm,
    targetBpm,
    stepsCount,
    pattern,
    displacement,
    negMode,
    hearBars,
    muteBars,
    voiceCue
  };

  const scheduleTick = useCallback(() => {
    const now = getAudioCurrentTime() ?? performance.now() / 1000;
    const s = stateRef.current;

    if (nextTimeRef.current < now - 0.1) {
      nextTimeRef.current = now + 0.04;
    }

    while (nextTimeRef.current < now + 0.12) {
      const t = nextTimeRef.current;

      if (s.mode === "desplaza" || s.mode === "negativo") {
        const N = s.stepsCount;
        const idx = stepRef.current % N;
        const shiftedIdx = ((idx - s.displacement) % N + N) % N;
        const baseHit = s.pattern[shiftedIdx] ?? false;

        let isNeg = false;
        if (s.mode === "negativo") {
          if (s.negMode === "negativo") isNeg = true;
          else if (s.negMode === "alternar") isNeg = barRef.current % 2 === 1;
        }
        const shouldHit = isNeg ? !baseHit : baseHit;

        setActiveStep(idx);
        setActiveNegPhase(isNeg ? "neg" : "pos");

        if (idx === 0 && s.voiceCue && s.mode === "negativo" && s.negMode === "alternar") {
          speakSpanish(isNeg ? "Negativo" : "Positivo");
        }
        if (idx % Math.max(1, Math.floor(N / 4)) === 0) {
          playMetronomeClick(idx === 0, idx === 0 ? 0.18 : 0.1, t);
        }
        if (shouldHit) {
          playPercClave(idx === 0, 0.24, t);
        }

        const stepDur = (60 / Math.max(30, s.bpm)) / 2;
        nextTimeRef.current += stepDur;
        stepRef.current++;
        if (stepRef.current >= N) {
          stepRef.current = 0;
          barRef.current++;
        }
      } else if (s.mode === "modulacion") {
        const isSecond = barRef.current % 2 === 1;
        const curBpm = isSecond ? s.targetBpm : s.bpm;
        const beat = stepRef.current % 4;
        setModBlock(isSecond ? 1 : 0);
        setActiveStep(beat);
        if (beat === 0 && s.voiceCue) {
          speakSpanish(isSecond ? `${curBpm} BPM` : `${s.bpm} BPM`);
        }
        playMetronomeClick(beat === 0, beat === 0 ? 0.26 : 0.16, t);
        if (isSecond && beat === 0) playPercKick(true, 0.26, t);
        nextTimeRef.current += 60 / Math.max(30, curBpm);
        stepRef.current++;
        if (stepRef.current >= 4) {
          stepRef.current = 0;
          barRef.current++;
        }
      } else {
        // Tap Trainer
        const cycleLen = s.hearBars + s.muteBars;
        const posInCycle = barRef.current % cycleLen;
        const muted = posInCycle >= s.hearBars;
        const beat = stepRef.current % 4;

        setIsBarMuted(muted);
        setActiveStep(beat);
        scheduledBeatsRef.current = [...scheduledBeatsRef.current, t].slice(-32);

        if (beat === 0 && s.voiceCue) {
          if (posInCycle === 0) speakSpanish("Escuchá el pulso");
          else if (posInCycle === s.hearBars) speakSpanish("Silencio");
        }
        if (!muted) {
          playMetronomeClick(beat === 0, beat === 0 ? 0.28 : 0.16, t);
          if (beat === 0) playPercKick(true, 0.22, t);
        }

        nextTimeRef.current += 60 / Math.max(30, s.bpm);
        stepRef.current++;
        if (stepRef.current >= 4) {
          stepRef.current = 0;
          barRef.current++;
        }
      }
    }

    timerRef.current = window.setTimeout(scheduleTick, 25);
  }, []);

  const togglePlay = () => {
    if (playing) {
      stop();
      return;
    }
    stepRef.current = 0;
    barRef.current = 0;
    scheduledBeatsRef.current = [];
    setTapDeltas([]);
    setTapFeedback(null);
    nextTimeRef.current = (getAudioCurrentTime() ?? performance.now() / 1000) + 0.05;
    setPlaying(true);
    scheduleTick();
  };

  const registerTap = useCallback(() => {
    if (!playing || mode !== "tap") return;
    const now = getAudioCurrentTime();
    if (now === null || scheduledBeatsRef.current.length === 0) return;
    let closest = scheduledBeatsRef.current[0];
    let minAbs = Math.abs(now - closest);
    for (const bt of scheduledBeatsRef.current) {
      const d = Math.abs(now - bt);
      if (d < minAbs) {
        minAbs = d;
        closest = bt;
      }
    }
    const deltaMs = Math.round((now - closest) * 1000);
    const abs = Math.abs(deltaMs);
    const label = abs <= 20 ? "Clavado" : deltaMs > 0 ? "Atrás" : "Adelante";
    const isHit = abs <= 45;
    setTapFeedback({ deltaMs, label });
    setTapDeltas((prev) => [...prev, abs].slice(-12));
    playPercRim(true, 0.18);

    const cfgKey = `${hearBars}o_${muteBars}s_${bpm}bpm`;
    const cfgLabel = `${hearBars} oír / ${muteBars} sil. (${bpm} BPM)`;
    setAdaptiveWeights((prev) =>
      recordAdaptiveAttempt(prev, {
        id: cfgKey,
        label: cfgLabel,
        scope: "tap",
        isCorrect: isHit
      })
    );
    setTapHits((prevH) => {
      const nextH = prevH + (isHit ? 1 : 0);
      setTapAttempts((prevA) => {
        const nextA = prevA + 1;
        if (nextA >= 8 && Math.round((nextH / nextA) * 100) >= AUTO_UNLOCK_ACCURACY_PCT) {
          const nextBpm = Math.min(180, bpm + 5);
          setBpm(nextBpm);
          onBpmChange?.(nextBpm);
          setTapUnlockNote(`¡${Math.round((nextH / nextA) * 100)}% de precisión! Subimos a ${nextBpm} BPM.`);
          setTapHits(0);
          return 0;
        }
        return nextA;
      });
      return nextH;
    });
  }, [playing, mode, hearBars, muteBars, bpm]);

  // Plug & play Web MIDI input for Tap Trainer
  const midi = useWebMidi({
    enabled: true,
    onNoteOn: () => {
      if (playing && mode === "tap") registerTap();
    }
  });

  useEffect(() => {
    if (!playing || mode !== "tap") return;
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      if (e.code === "Space") {
        e.preventDefault();
        registerTap();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [playing, mode, registerTap]);

  const avgErrorMs =
    tapDeltas.length > 0 ? Math.round(tapDeltas.reduce((a, b) => a + b, 0) / tapDeltas.length) : null;

  return (
    <div className="bg-surface border border-line rounded-xl p-5 md:p-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="font-display text-lg font-semibold text-ink">
            Desplazamiento, Ritmo Negativo y Modulación Métrica
          </h3>
          <p className="text-xs text-muted mt-0.5">
            Integra Desplaza, Ritmo Negativo, transformaciones RCS, Modulación Métrica y Tap Trainer con barra espaciadora.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setVoiceCue((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border cursor-pointer ${
              voiceCue ? "bg-accent-soft border-accent/40 text-accent" : "bg-canvas border-line text-muted"
            }`}
          >
            <Volume2 className="w-3.5 h-3.5" />
            <span>Voz ES</span>
          </button>
          <button
            type="button"
            onClick={togglePlay}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-accent hover:bg-accent-hover rounded-lg cursor-pointer"
          >
            {playing ? <Square className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            <span>{playing ? "Detener" : "Iniciar"}</span>
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap items-center gap-1.5 p-1 bg-subtle rounded-lg w-fit">
        {[
          { id: "desplaza" as const, label: "Desplaza" },
          { id: "negativo" as const, label: "Ritmo Negativo / RCS" },
          { id: "modulacion" as const, label: "Modulación Métrica" },
          { id: "tap" as const, label: "Tap Trainer" }
        ].map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => {
              setMode(item.id);
              stepRef.current = 0;
              barRef.current = 0;
            }}
            className={`px-3 py-1.5 text-xs font-semibold rounded-md cursor-pointer transition-colors ${
              mode === item.id ? "bg-surface text-accent shadow-xs" : "text-muted hover:text-ink"
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {/* Tempo */}
      <div className="flex flex-wrap items-center gap-4 p-3.5 bg-canvas border border-line rounded-lg">
        <label className="text-xs font-semibold text-ink">
          Tempo base: <span className="font-mono text-accent">{bpm} BPM</span>
        </label>
        <input
          type="range"
          min={40}
          max={180}
          value={bpm}
          onChange={(e) => {
            const next = Number(e.target.value);
            setBpm(next);
            onBpmChange?.(next);
          }}
          className="flex-1 min-w-[160px] accent-accent"
        />
      </div>

      {(mode === "desplaza" || mode === "negativo") && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-semibold text-muted">Desplazamiento:</span>
              <button
                type="button"
                onClick={() => setDisplacement((d) => d - 1)}
                className="px-2.5 py-1 text-xs font-semibold bg-canvas border border-line rounded-md cursor-pointer"
              >
                −1
              </button>
              <span className="font-mono text-xs font-bold text-accent w-8 text-center">
                {displacement > 0 ? `+${displacement}` : displacement}
              </span>
              <button
                type="button"
                onClick={() => setDisplacement((d) => d + 1)}
                className="px-2.5 py-1 text-xs font-semibold bg-canvas border border-line rounded-md cursor-pointer"
              >
                +1
              </button>
              <button
                type="button"
                onClick={() => setDisplacement(0)}
                className="inline-flex items-center gap-1 px-2.5 py-1 text-xs text-muted hover:text-ink cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" />
                <span>0</span>
              </button>
            </div>

            {mode === "negativo" && (
              <div className="flex items-center gap-1.5">
                {(["positivo", "negativo", "alternar"] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setNegMode(m)}
                    className={`px-3 py-1 text-xs font-semibold rounded-md border capitalize cursor-pointer ${
                      negMode === m ? "bg-accent text-white border-accent" : "bg-surface border-line text-ink"
                    }`}
                  >
                    {m}
                  </button>
                ))}
              </div>
            )}

            <div className="flex items-center gap-1.5">
              {[6, 8, 12, 16].map((len) => (
                <button
                  key={len}
                  type="button"
                  onClick={() => {
                    setStepsCount(len);
                    setPattern((prev) =>
                      Array.from({ length: len }, (_, i) => (i < prev.length ? prev[i] : i % 3 === 0))
                    );
                  }}
                  className={`px-2 py-1 text-[11px] font-mono font-semibold rounded-md border cursor-pointer ${
                    stepsCount === len ? "bg-ink text-white border-ink" : "bg-canvas border-line text-muted"
                  }`}
                >
                  {len}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap gap-2 p-4 bg-canvas border border-line rounded-lg">
            {Array.from({ length: stepsCount }).map((_, idx) => {
              const shiftedIdx = ((idx - displacement) % stepsCount + stepsCount) % stepsCount;
              const origHit = pattern[shiftedIdx] ?? false;
              const isActiveNeg = mode === "negativo" && (negMode === "negativo" || (negMode === "alternar" && activeNegPhase === "neg"));
              const effectiveHit = isActiveNeg ? !origHit : origHit;
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() =>
                    setPattern((prev) => prev.map((val, i) => (i === shiftedIdx ? !val : val)))
                  }
                  className={`w-10 h-11 rounded-lg border font-mono text-xs font-bold cursor-pointer transition-colors ${
                    playing && activeStep === idx
                      ? "ring-2 ring-accent bg-accent text-white border-accent"
                      : effectiveHit
                      ? isActiveNeg
                        ? "bg-amber-600 text-white border-amber-700"
                        : "bg-accent-soft text-accent border-accent/40"
                      : "bg-surface text-muted border-line"
                  }`}
                >
                  {idx + 1}
                </button>
              );
            })}
          </div>

          {mode === "negativo" && (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2">
              {RCS_TRANSFORMS.map((tr) => (
                <div key={tr.id} className="p-2.5 bg-canvas border border-line rounded-lg">
                  <p className="font-mono text-xs font-bold text-accent">{tr.signal}</p>
                  <p className="text-[11px] font-semibold text-ink">{tr.label}</p>
                  <p className="text-[10px] text-muted">{tr.desc}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {mode === "modulacion" && (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            {MOD_RATIOS.map((mr, i) => (
              <button
                key={mr.id}
                type="button"
                onClick={() => setModRatioIdx(i)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md border cursor-pointer ${
                  modRatioIdx === i ? "bg-accent text-white border-accent" : "bg-surface border-line text-ink"
                }`}
              >
                {mr.label}
              </button>
            ))}
          </div>
          <div className="flex flex-wrap items-center justify-center gap-4 p-5 bg-canvas border border-line rounded-xl">
            <div
              className={`p-4 rounded-xl border min-w-[160px] text-center ${
                playing && modBlock === 0 ? "bg-accent-soft border-accent" : "bg-surface border-line"
              }`}
            >
              <p className="text-[11px] uppercase tracking-wider text-muted font-semibold">Bloque A</p>
              <p className="font-display text-3xl font-bold text-ink tabular-nums mt-1">{bpm}</p>
              <p className="text-xs text-muted">BPM</p>
            </div>
            <ArrowRight className="w-6 h-6 text-accent" />
            <div
              className={`p-4 rounded-xl border min-w-[160px] text-center ${
                playing && modBlock === 1 ? "bg-accent-soft border-accent" : "bg-surface border-line"
              }`}
            >
              <p className="text-[11px] uppercase tracking-wider text-muted font-semibold">Bloque B</p>
              <p className="font-display text-3xl font-bold text-accent tabular-nums mt-1">{targetBpm}</p>
              <p className="text-xs text-muted">BPM</p>
            </div>
          </div>
        </div>
      )}

      {mode === "tap" && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-4">
            <label className="text-xs font-semibold text-ink">
              Oír: <span className="font-mono text-accent">{hearBars}</span> comp.
              <input
                type="range"
                min={1}
                max={4}
                value={hearBars}
                onChange={(e) => setHearBars(Number(e.target.value))}
                className="ml-2 accent-accent align-middle"
              />
            </label>
            <label className="text-xs font-semibold text-ink">
              Silencio: <span className="font-mono text-accent">{muteBars}</span> comp.
              <input
                type="range"
                min={1}
                max={4}
                value={muteBars}
                onChange={(e) => setMuteBars(Number(e.target.value))}
                className="ml-2 accent-accent align-middle"
              />
            </label>
          </div>

          <div className="p-6 bg-canvas border border-line rounded-xl text-center space-y-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-muted">
              {playing ? (isBarMuted ? "SILENCIO — mantené el pulso interno" : "ESCUCHÁ EL CLIC") : "Pulsa Iniciar y luego Espacio / Tap"}
            </p>
            <div className="flex justify-center gap-3">
              {[0, 1, 2, 3].map((b) => (
                <span
                  key={b}
                  className={`w-10 h-10 rounded-full border flex items-center justify-center font-mono text-sm font-bold ${
                    playing && activeStep === b
                      ? isBarMuted
                        ? "bg-amber-600 text-white border-amber-700"
                        : "bg-accent text-white border-accent"
                      : "bg-surface border-line text-muted"
                  }`}
                >
                  {b + 1}
                </span>
              ))}
            </div>
            <button
              type="button"
              onClick={registerTap}
              className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-white bg-ink hover:bg-ink/90 rounded-xl cursor-pointer"
            >
              <Hand className="w-4 h-4" />
              <span>TAP (Espacio)</span>
            </button>
            <div className="flex flex-wrap items-center justify-center gap-4 text-xs">
              {midi.inputs.length > 0 && (
                <span className="px-2 py-0.5 rounded-md border border-emerald-500/40 bg-emerald-500/10 font-mono text-emerald-700 dark:text-emerald-300">
                  MIDI IN conectado
                </span>
              )}
              {tapFeedback && (
                <span className="font-mono font-semibold text-accent">
                  Último: {tapFeedback.deltaMs > 0 ? `+${tapFeedback.deltaMs}` : tapFeedback.deltaMs} ms ({tapFeedback.label})
                </span>
              )}
              {avgErrorMs !== null && (
                <span className="font-mono text-muted">Desvío promedio: {avgErrorMs} ms</span>
              )}
              {tapAttempts > 0 && (
                <span className="font-mono text-ink">
                  Precisión: <strong>{Math.round((tapHits / tapAttempts) * 100)}%</strong> ({tapHits}/{tapAttempts})
                </span>
              )}
            </div>
            {tapUnlockNote && (
              <p className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                {tapUnlockNote}
              </p>
            )}
            {(() => {
              const weakTaps = getWeakItems(adaptiveWeights, "tap", 3);
              if (weakTaps.length === 0) return null;
              return (
                <div className="flex flex-wrap items-center justify-center gap-1.5 pt-2 text-[11px]">
                  <span className="font-semibold text-amber-700 dark:text-amber-300">A reforzar:</span>
                  {weakTaps.map((w) => (
                    <span key={w.id} className="px-2 py-0.5 rounded bg-surface border border-amber-500/30 font-mono">
                      {w.label} ×{w.weight}
                    </span>
                  ))}
                </div>
              );
            })()}
          </div>
        </div>
      )}
    </div>
  );
}
