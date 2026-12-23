import { useCallback, useEffect, useRef, useState } from "react";
import { Play, Square, Volume2, RotateCcw, Sparkles } from "lucide-react";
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

type LabMode = "subdivisiones" | "adapt" | "amalgamas" | "elastic";

interface BraffPreset {
  id: string;
  label: string;
  pattern: number[];
  offsetsMs: number[];
  energy: string;
  balance: string;
}

const BRAFF_PRESETS: BraffPreset[] = [
  { id: "swing21", label: "Swing 21", pattern: [2, 1], offsetsMs: [0, 26], energy: "Media", balance: "Adelante / Swing" },
  { id: "gnawa212", label: "Gnawa 212", pattern: [2, 1, 2], offsetsMs: [0, -14, 10], energy: "Alta", balance: "Tironeo frontal" },
  { id: "cascara212", label: "Cáscara 212", pattern: [2, 1, 2], offsetsMs: [0, 12, -8], energy: "Alta", balance: "Equilibrada" },
  { id: "clave21121", label: "Clave 21121", pattern: [2, 1, 1, 2, 1], offsetsMs: [0, -10, 8, 0, 14], energy: "Muy alta", balance: "Hacia adelante" },
  { id: "brazil2112", label: "Brazil 2112", pattern: [2, 1, 1, 2], offsetsMs: [0, 16, -6, 12], energy: "Media-alta", balance: "Laid back elástico" },
  { id: "african2111", label: "African 2111", pattern: [2, 1, 1, 1], offsetsMs: [0, 8, 12, -8], energy: "Alta", balance: "Circular" }
];

const AMALGAMA_PRESETS: Array<{ label: string; groups: number[] }> = [
  { label: "4 + 3 (7/8)", groups: [4, 3] },
  { label: "3 + 2 + 2 (7/8)", groups: [3, 2, 2] },
  { label: "2 + 2 + 3 (7/8)", groups: [2, 2, 3] },
  { label: "3 + 3 + 2 (8/8)", groups: [3, 3, 2] },
  { label: "2 + 3 (5/8)", groups: [2, 3] },
  { label: "3 + 2 (5/8)", groups: [3, 2] },
  { label: "5 + 4 (9/8)", groups: [5, 4] }
];

export function SubdivisionsElasticLab({
  initialBpm,
  onBpmChange,
}: {
  initialBpm?: number;
  onBpmChange?: (bpm: number) => void;
} = {}) {
  const [mode, setMode] = useState<LabMode>("subdivisiones");
  const [bpm, setBpm] = useState<number>(() =>
    typeof initialBpm === "number" && Number.isFinite(initialBpm)
      ? Math.max(40, Math.min(180, Math.round(initialBpm)))
      : 88
  );

  useEffect(() => {
    if (typeof initialBpm === "number" && Number.isFinite(initialBpm)) {
      setBpm(Math.max(40, Math.min(180, Math.round(initialBpm))));
    }
  }, [initialBpm]);
  const [playing, setPlaying] = useState(false);
  const [voiceCue, setVoiceCue] = useState(true);

  // Subdivisiones irregulares (4 -> 5, 6, 7)
  const [subBase, setSubBase] = useState<number>(4);
  const [subTarget, setSubTarget] = useState<number>(5);
  const [subPhase, setSubPhase] = useState<"base" | "target">("base");

  // Adaptación binaria <-> ternaria
  const [adaptEvery, setAdaptEvery] = useState<number>(2);
  const [adaptCurrent, setAdaptCurrent] = useState<"bin" | "ter">("bin");

  // Amalgamas
  const [amalgamaGroups, setAmalgamaGroups] = useState<number[]>([4, 3]);
  const [invertAccents, setInvertAccents] = useState(false);
  const [activeStep, setActiveStep] = useState<number>(0);

  // Elastic Phrase / Braff
  const [braffId, setBraffId] = useState<string>("swing21");
  const [elasticOffsets, setElasticOffsets] = useState<number[]>([0, 26]);
  const [elasticActiveIdx, setElasticActiveIdx] = useState<number>(0);

  const timerRef = useRef<number | null>(null);
  const nextTimeRef = useRef<number>(0);
  const stepRef = useRef<number>(0);
  const barRef = useRef<number>(0);

  const stop = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    cancelSpeech();
    setPlaying(false);
    setActiveStep(0);
    setElasticActiveIdx(0);
  }, []);

  useEffect(() => {
    window.addEventListener(STOP_ALL_AUDIO_EVENT, stop);
    return () => {
      window.removeEventListener(STOP_ALL_AUDIO_EVENT, stop);
      stop();
    };
  }, [stop]);

  const activeBraff = BRAFF_PRESETS.find((p) => p.id === braffId) ?? BRAFF_PRESETS[0];

  const stateRef = useRef({
    mode,
    bpm,
    subBase,
    subTarget,
    adaptEvery,
    amalgamaGroups,
    invertAccents,
    elasticOffsets,
    braffPattern: activeBraff.pattern,
    voiceCue
  });
  stateRef.current = {
    mode,
    bpm,
    subBase,
    subTarget,
    adaptEvery,
    amalgamaGroups,
    invertAccents,
    elasticOffsets,
    braffPattern: activeBraff.pattern,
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
      const beatDur = 60 / Math.max(30, s.bpm);

      if (s.mode === "subdivisiones") {
        const useTarget = barRef.current % 2 === 1;
        const subdiv = useTarget ? s.subTarget : s.subBase;
        const local = stepRef.current % subdiv;
        if (local === 0 && stepRef.current === 0 && s.voiceCue) {
          speakSpanish(useTarget ? `${subdiv} por pulso` : `${s.subBase} por pulso`);
        }
        setSubPhase(useTarget ? "target" : "base");
        setActiveStep(local);
        if (local === 0) playPercKick(true, 0.28, t);
        else playPercRim(false, 0.16, t);

        nextTimeRef.current += beatDur / subdiv;
        stepRef.current++;
        if (stepRef.current >= subdiv * 4) {
          stepRef.current = 0;
          barRef.current++;
        }
      } else if (s.mode === "adapt") {
        const isTer = Math.floor(barRef.current / s.adaptEvery) % 2 === 1;
        const subdiv = isTer ? 3 : 4;
        const local = stepRef.current % subdiv;
        setAdaptCurrent(isTer ? "ter" : "bin");
        setActiveStep(local);
        if (local === 0) {
          playMetronomeClick(true, 0.22, t);
          if (stepRef.current === 0 && barRef.current % s.adaptEvery === 0 && s.voiceCue) {
            speakSpanish(isTer ? "Ternario" : "Binario");
          }
        } else {
          playPercClave(false, 0.12, t);
        }
        nextTimeRef.current += beatDur / subdiv;
        stepRef.current++;
        if (stepRef.current >= subdiv * 4) {
          stepRef.current = 0;
          barRef.current++;
        }
      } else if (s.mode === "amalgamas") {
        const total = s.amalgamaGroups.reduce((a, b) => a + b, 0);
        const idx = stepRef.current % total;
        const starts: number[] = [];
        let acc = 0;
        for (const g of s.amalgamaGroups) {
          starts.push(acc);
          acc += g;
        }
        const isGroupStart = starts.includes(idx);
        const accentHit = s.invertAccents ? !isGroupStart : isGroupStart;
        setActiveStep(idx);
        if (idx === 0) playPercKick(true, 0.34, t);
        else if (accentHit) playPercClave(true, 0.22, t);
        else playPercRim(false, 0.12, t);

        nextTimeRef.current += beatDur / 2;
        stepRef.current = (stepRef.current + 1) % total;
      } else {
        const pat = s.braffPattern;
        const n = pat.length;
        const idx = stepRef.current % n;
        const totalUnits = pat.reduce((a, b) => a + b, 0);
        const unitDur = (beatDur * 2) / totalUnits;
        const offsetSec = (s.elasticOffsets[idx] ?? 0) / 1000;
        const actualTime = Math.max(now + 0.005, t + offsetSec);

        setElasticActiveIdx(idx);
        if (idx === 0) playPercKick(true, 0.34, actualTime);
        else playPercClave(true, 0.22, actualTime);

        nextTimeRef.current += pat[idx] * unitDur;
        stepRef.current = (stepRef.current + 1) % n;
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
    nextTimeRef.current = (getAudioCurrentTime() ?? performance.now() / 1000) + 0.05;
    setPlaying(true);
    scheduleTick();
  };

  const applyBraffPreset = (preset: BraffPreset) => {
    setBraffId(preset.id);
    setElasticOffsets([...preset.offsetsMs]);
    stepRef.current = 0;
  };

  const totalAmalgama = amalgamaGroups.reduce((a, b) => a + b, 0);
  const amalgamaStarts = amalgamaGroups.reduce<number[]>((acc, g, i) => {
    if (i === 0) return [0];
    return [...acc, acc[i - 1] + amalgamaGroups[i - 1]];
  }, []);

  return (
    <div className="bg-surface border border-line rounded-xl p-5 md:p-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="font-display text-lg font-semibold text-ink">
            Subdivisiones, Amalgamas y Frase Elástica
          </h3>
          <p className="text-xs text-muted mt-0.5">
            Integra quintillos/seisillos/septillos, adaptación binaria↔ternaria, amalgamas aditivas y microritmo estilo Braff.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setVoiceCue((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border cursor-pointer ${
              voiceCue ? "bg-accent-soft border-accent/40 text-accent" : "bg-canvas border-line text-muted"
            }`}
            title="Activar guía por voz en español"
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

      {/* Mode Selector */}
      <div className="flex flex-wrap items-center gap-1.5 p-1 bg-subtle rounded-lg w-fit">
        {[
          { id: "subdivisiones" as const, label: "4→5 / 6 / 7" },
          { id: "adapt" as const, label: "Binario ↔ Ternario" },
          { id: "amalgamas" as const, label: "Amalgamas" },
          { id: "elastic" as const, label: "Elastic Phrase (Braff)" }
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

      {/* Global Tempo */}
      <div className="flex flex-wrap items-center gap-4 p-3.5 bg-canvas border border-line rounded-lg">
        <label className="text-xs font-semibold text-ink">
          Tempo: <span className="font-mono text-accent">{bpm} BPM</span>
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

      {/* Sub-mode Body */}
      {mode === "subdivisiones" && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="p-3.5 bg-canvas border border-line rounded-lg space-y-2">
              <p className="text-xs font-semibold text-muted">Subdivisión base</p>
              <div className="flex flex-wrap gap-1.5">
                {[2, 3, 4].map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setSubBase(n)}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-md border cursor-pointer ${
                      subBase === n ? "bg-accent text-white border-accent" : "bg-surface border-line text-ink"
                    }`}
                  >
                    ÷{n} ({n === 2 ? "Corcheas" : n === 3 ? "Tresillos" : "Semicorcheas"})
                  </button>
                ))}
              </div>
            </div>
            <div className="p-3.5 bg-canvas border border-line rounded-lg space-y-2">
              <p className="text-xs font-semibold text-muted">Subdivisión objetivo (irregular)</p>
              <div className="flex flex-wrap gap-1.5">
                {[5, 6, 7, 9].map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setSubTarget(n)}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-md border cursor-pointer ${
                      subTarget === n ? "bg-accent text-white border-accent" : "bg-surface border-line text-ink"
                    }`}
                  >
                    ÷{n} ({n === 5 ? "Quintillo" : n === 6 ? "Seisillo" : n === 7 ? "Septillo" : "Nonillo"})
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="p-4 bg-canvas border border-line rounded-lg space-y-3">
            <p className="text-xs font-semibold text-ink">
              Compás actual:{" "}
              <span className="text-accent">
                {subPhase === "base" ? `Base ÷${subBase}` : `Objetivo ÷${subTarget}`}
              </span>
            </p>
            <div className="flex flex-wrap gap-2">
              {Array.from({ length: subPhase === "base" ? subBase : subTarget }).map((_, i) => (
                <div
                  key={i}
                  className={`w-10 h-10 rounded-lg border flex items-center justify-center font-mono text-sm font-bold transition-transform ${
                    playing && activeStep === i
                      ? "bg-accent text-white border-accent scale-105"
                      : i === 0
                      ? "bg-accent-soft border-accent/40 text-accent"
                      : "bg-surface border-line text-muted"
                  }`}
                >
                  {i + 1}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {mode === "adapt" && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold text-muted">Alternar cada:</span>
            {[1, 2, 4].map((v) => (
              <button
                key={v}
                type="button"
                onClick={() => setAdaptEvery(v)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md border cursor-pointer ${
                  adaptEvery === v ? "bg-accent text-white border-accent" : "bg-surface border-line text-ink"
                }`}
              >
                {v} {v === 1 ? "compás" : "compases"}
              </button>
            ))}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div
              className={`p-4 rounded-xl border ${
                adaptCurrent === "bin" && playing
                  ? "bg-accent-soft border-accent"
                  : "bg-canvas border-line"
              }`}
            >
              <p className="text-xs font-semibold text-ink">Binario · Semicorcheas (÷4)</p>
              <div className="flex gap-2 mt-2">
                {[1, 2, 3, 4].map((n) => (
                  <span
                    key={n}
                    className={`w-8 h-8 rounded-md flex items-center justify-center font-mono text-xs font-semibold ${
                      playing && adaptCurrent === "bin" && activeStep === n - 1
                        ? "bg-accent text-white"
                        : "bg-surface border border-line text-muted"
                    }`}
                  >
                    {n}
                  </span>
                ))}
              </div>
            </div>
            <div
              className={`p-4 rounded-xl border ${
                adaptCurrent === "ter" && playing
                  ? "bg-accent-soft border-accent"
                  : "bg-canvas border-line"
              }`}
            >
              <p className="text-xs font-semibold text-ink">Ternario · Tresillos (÷3)</p>
              <div className="flex gap-2 mt-2">
                {[1, 2, 3].map((n) => (
                  <span
                    key={n}
                    className={`w-8 h-8 rounded-md flex items-center justify-center font-mono text-xs font-semibold ${
                      playing && adaptCurrent === "ter" && activeStep === n - 1
                        ? "bg-accent text-white"
                        : "bg-surface border border-line text-muted"
                    }`}
                  >
                    {n}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {mode === "amalgamas" && (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-1.5">
            {AMALGAMA_PRESETS.map((p) => (
              <button
                key={p.label}
                type="button"
                onClick={() => {
                  setAmalgamaGroups(p.groups);
                  stepRef.current = 0;
                }}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md border cursor-pointer ${
                  amalgamaGroups.join("+") === p.groups.join("+")
                    ? "bg-accent text-white border-accent"
                    : "bg-surface border-line text-ink hover:border-accent/40"
                }`}
              >
                {p.label}
              </button>
            ))}
            <button
              type="button"
              onClick={() => setInvertAccents((v) => !v)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md border cursor-pointer ${
                invertAccents ? "bg-amber-600 text-white border-amber-600" : "bg-canvas border-line text-muted"
              }`}
            >
              {invertAccents ? "Acentos invertidos" : "Invertir acentos"}
            </button>
          </div>
          <div className="flex flex-wrap gap-2 p-4 bg-canvas border border-line rounded-lg">
            {Array.from({ length: totalAmalgama }).map((_, i) => {
              const isStart = amalgamaStarts.includes(i);
              const accented = invertAccents ? !isStart : isStart;
              return (
                <div
                  key={i}
                  className={`w-10 h-11 rounded-lg border flex flex-col items-center justify-center font-mono text-xs font-bold ${
                    playing && activeStep === i
                      ? "bg-accent text-white border-accent"
                      : accented
                      ? "bg-accent-soft border-accent/50 text-accent"
                      : "bg-surface border-line text-muted"
                  }`}
                >
                  <span>{i + 1}</span>
                  <span className="text-[9px]">{accented ? "G" : "a"}</span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {mode === "elastic" && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-1.5">
            {BRAFF_PRESETS.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => applyBraffPreset(p)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md border cursor-pointer ${
                  braffId === p.id
                    ? "bg-accent text-white border-accent"
                    : "bg-surface border-line text-ink hover:border-accent/40"
                }`}
              >
                {p.label}
              </button>
            ))}
            <button
              type="button"
              onClick={() => setElasticOffsets(activeBraff.pattern.map(() => 0))}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium bg-canvas border border-line rounded-md text-muted hover:text-ink cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Grilla recta</span>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-xs bg-canvas border border-line rounded-lg px-3.5 py-2.5">
            <Sparkles className="w-4 h-4 text-accent shrink-0" />
            <span>
              <strong>Energía:</strong> {activeBraff.energy} · <strong>Balance:</strong> {activeBraff.balance}
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
            {activeBraff.pattern.map((dur, idx) => (
              <div
                key={idx}
                className={`p-3 rounded-lg border space-y-2 ${
                  playing && elasticActiveIdx === idx
                    ? "bg-accent-soft border-accent"
                    : "bg-canvas border-line"
                }`}
              >
                <div className="flex items-center justify-between text-xs font-semibold">
                  <span>Pulso {idx + 1}</span>
                  <span className="font-mono text-muted">×{dur}</span>
                </div>
                <input
                  type="range"
                  min={-45}
                  max={45}
                  value={elasticOffsets[idx] ?? 0}
                  onChange={(e) => {
                    const v = Number(e.target.value);
                    setElasticOffsets((prev) => prev.map((x, i) => (i === idx ? v : x)));
                  }}
                  className="w-full accent-accent"
                />
                <p className="text-center font-mono text-[11px] font-semibold text-accent">
                  {(elasticOffsets[idx] ?? 0) > 0 ? `+${elasticOffsets[idx]}` : elasticOffsets[idx] ?? 0} ms
                </p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
