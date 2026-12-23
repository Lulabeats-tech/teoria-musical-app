import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Guitar, Play, RotateCcw, Square } from "lucide-react";
import { AudioPrecisionScheduler, NOTE_NAMES, midiToFreq } from "../lib/audio";
import {
  STRUM_PATTERN_PRESETS,
  STRING_TUNING_PRESETS,
  type StrumAction
} from "../data/strumPresets";

const ACTION_CYCLE: StrumAction[] = ["rest", "down", "up", "down_accent", "up_accent", "ghost"];

const ACTION_META: Record<StrumAction, { glyph: string; label: string; cls: string }> = {
  rest: { glyph: "·", label: "Silencio", cls: "bg-canvas text-muted border-line" },
  down: { glyph: "↓", label: "Abajo", cls: "bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-500/40" },
  up: { glyph: "↑", label: "Arriba", cls: "bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 border-indigo-500/40" },
  down_accent: { glyph: "↓★", label: "Abajo acento", cls: "bg-accent text-white border-accent" },
  up_accent: { glyph: "↑★", label: "Arriba acento", cls: "bg-emerald-600 text-white border-emerald-600" },
  ghost: { glyph: "✕", label: "Ghost / Mute", cls: "bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/40" }
};

const CHORD_SHAPES: Array<{ id: string; label: string; offsets: number[] }> = [
  { id: "maj", label: "Mayor", offsets: [0, 0, 2, 2, 2, 0] },
  { id: "min", label: "Menor", offsets: [0, 2, 2, 0, 0, 0] },
  { id: "maj7", label: "Maj7", offsets: [0, 0, 2, 1, 2, 0] },
  { id: "dom7", label: "7", offsets: [0, 2, 0, 1, 0, 0] }
];

export function StrumPatternBuilder({
  initialBpm,
  onBpmChange,
}: {
  initialBpm?: number;
  onBpmChange?: (bpm: number) => void;
} = {}) {
  const [tuningId, setTuningId] = useState<string>(STRING_TUNING_PRESETS[0].id);
  const [presetId, setPresetId] = useState<string>(STRUM_PATTERN_PRESETS[1].id);
  const [resolution, setResolution] = useState<8 | 16>(16);
  const [steps, setSteps] = useState<StrumAction[]>([...STRUM_PATTERN_PRESETS[1].steps]);
  const [bpm, setBpm] = useState<number>(() =>
    typeof initialBpm === "number" && Number.isFinite(initialBpm)
      ? Math.max(40, Math.min(128, Math.round(initialBpm)))
      : STRUM_PATTERN_PRESETS[1].bpm
  );

  useEffect(() => {
    if (typeof initialBpm === "number" && Number.isFinite(initialBpm)) {
      setBpm(Math.max(40, Math.min(128, Math.round(initialBpm))));
    }
  }, [initialBpm]);
  const [swing, setSwing] = useState<number>(STRUM_PATTERN_PRESETS[1].swingFactor);
  const [rootPc, setRootPc] = useState<number>(4); // E
  const [chordShapeId, setChordShapeId] = useState<string>("maj");

  const [isPlaying, setIsPlaying] = useState(false);
  const [activeStep, setActiveStep] = useState<number | null>(null);

  const audioCtxRef = useRef<AudioContext | null>(null);
  const schedulerRef = useRef<AudioPrecisionScheduler | null>(null);

  const tuning = useMemo(
    () => STRING_TUNING_PRESETS.find((t) => t.id === tuningId) ?? STRING_TUNING_PRESETS[0],
    [tuningId]
  );

  const chordMidis = useMemo(() => {
    const shape = CHORD_SHAPES.find((c) => c.id === chordShapeId) ?? CHORD_SHAPES[0];
    const semiShift = ((rootPc - 4 + 12) % 12) - (rootPc > 9 ? 12 : 0);
    return tuning.openMidis.map((openMidi, idx) => {
      const shapeOffset = shape.offsets[idx % shape.offsets.length] ?? 0;
      return openMidi + shapeOffset + (tuning.stringCount === 4 ? 0 : semiShift);
    });
  }, [tuning, chordShapeId, rootPc]);

  const stateRef = useRef({ steps, chordMidis, resolution });
  useEffect(() => {
    stateRef.current = { steps, chordMidis, resolution };
  }, [steps, chordMidis, resolution]);

  const ensureCtx = useCallback(() => {
    if (!audioCtxRef.current) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      audioCtxRef.current = new AudioCtx();
    }
    if (audioCtxRef.current.state === "suspended") {
      void audioCtxRef.current.resume().catch(() => {});
    }
    return audioCtxRef.current;
  }, []);

  const triggerStrum = useCallback(
    (action: StrumAction, scheduledTime: number) => {
      if (action === "rest") return;
      const ctx = ensureCtx();
      const midis = stateRef.current.chordMidis;
      const now = Math.max(ctx.currentTime, scheduledTime);

      if (action === "ghost") {
        const len = Math.floor(ctx.sampleRate * 0.04);
        const buf = ctx.createBuffer(1, len, ctx.sampleRate);
        const data = buf.getChannelData(0);
        for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
        const noise = ctx.createBufferSource();
        noise.buffer = buf;
        const bp = ctx.createBiquadFilter();
        bp.type = "bandpass";
        bp.frequency.setValueAtTime(1650, now);
        bp.Q.setValueAtTime(1.4, now);
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.22, now);
        g.gain.exponentialRampToValueAtTime(0.0001, now + 0.045);
        noise.connect(bp);
        bp.connect(g);
        g.connect(ctx.destination);
        noise.start(now);
        noise.stop(now + 0.05);
        return;
      }

      const isDown = action === "down" || action === "down_accent";
      const isAccent = action === "down_accent" || action === "up_accent";
      const subset = isDown ? midis : midis.slice(Math.max(0, midis.length - 4));
      const order = isDown ? subset : [...subset].reverse();
      const spread = isDown ? 0.013 : 0.009;
      const perStringGain = (isAccent ? 0.14 : 0.09) * Math.min(1, 5 / Math.max(1, order.length));

      order.forEach((m, i) => {
        const t = now + i * spread;
        const osc = ctx.createOscillator();
        osc.type = "triangle";
        osc.frequency.setValueAtTime(midiToFreq(m), t);

        const filt = ctx.createBiquadFilter();
        filt.type = "lowpass";
        filt.frequency.setValueAtTime(isAccent ? 4200 : 2500, t);
        filt.frequency.exponentialRampToValueAtTime(620, t + 0.28);

        const g = ctx.createGain();
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(perStringGain, t + 0.006);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.34);

        osc.connect(filt);
        filt.connect(g);
        g.connect(ctx.destination);
        osc.start(t);
        osc.stop(t + 0.38);
      });
    },
    [ensureCtx]
  );

  const stop = useCallback(() => {
    schedulerRef.current?.stop();
    schedulerRef.current = null;
    setIsPlaying(false);
    setActiveStep(null);
  }, []);

  useEffect(() => {
    return () => {
      schedulerRef.current?.stop();
      if (audioCtxRef.current) {
        void audioCtxRef.current.close().catch(() => {});
        audioCtxRef.current = null;
      }
    };
  }, []);

  const start = useCallback(() => {
    stop();
    ensureCtx();
    setIsPlaying(true);

    // For 16th-note resolution using AudioPrecisionScheduler (subdivisionsPerBeat=2),
    // double the scheduler BPM so each 8th-step acts as one 16th slot!
    const effectiveBpm = stateRef.current.resolution === 16 ? Math.min(260, bpm * 2) : bpm;

    const scheduler = new AudioPrecisionScheduler({
      bpm: effectiveBpm,
      swingFactor: swing,
      metroSound: "silent",
      bpmLadder: false,
      subdivisionsPerBeat: 2,
      beatsPerBar: 4,
      onStep: (e) => {
        const idx = e.stepIndex % stateRef.current.steps.length;
        const action = stateRef.current.steps[idx] ?? "rest";
        triggerStrum(action, e.audioTime);
        setActiveStep(idx);
      }
    });

    schedulerRef.current = scheduler;
    scheduler.start(stateRef.current.steps.length, 0);
  }, [bpm, ensureCtx, stop, swing, triggerStrum]);

  useEffect(() => {
    if (!schedulerRef.current) return;
    const eff = resolution === 16 ? Math.min(260, bpm * 2) : bpm;
    schedulerRef.current.updateConfig({ bpm: eff, swingFactor: swing });
  }, [bpm, resolution, swing]);

  const applyPreset = (id: string) => {
    stop();
    const p = STRUM_PATTERN_PRESETS.find((x) => x.id === id);
    if (!p) return;
    setPresetId(id);
    setResolution(p.resolution);
    setSteps([...p.steps]);
    setBpm(p.bpm);
    onBpmChange?.(p.bpm);
    setSwing(p.swingFactor);
  };

  const toggleResolution = (nextRes: 8 | 16) => {
    if (nextRes === resolution) return;
    stop();
    if (nextRes === 16) {
      const expanded: StrumAction[] = [];
      steps.forEach((s) => expanded.push(s, "rest"));
      setSteps(expanded);
    } else {
      setSteps(steps.filter((_, i) => i % 2 === 0));
    }
    setResolution(nextRes);
  };

  const cycleStep = (idx: number) => {
    setSteps((prev) => {
      const next = [...prev];
      const curPos = ACTION_CYCLE.indexOf(next[idx]);
      next[idx] = ACTION_CYCLE[(curPos + 1) % ACTION_CYCLE.length];
      return next;
    });
  };

  const beatLabels =
    resolution === 16
      ? ["1", "e", "&", "a", "2", "e", "&", "a", "3", "e", "&", "a", "4", "e", "&", "a"]
      : ["1", "&", "2", "&", "3", "&", "4", "&"];

  return (
    <section className="rounded-2xl border border-line bg-surface p-5 shadow-xs space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="text-base font-semibold text-ink inline-flex items-center gap-2">
            <Guitar className="h-4 w-4 text-accent" />
            Constructor Visual de Patrones de Rasgueo (4 a 12 cuerdas)
          </h3>
          <p className="text-xs text-muted mt-0.5">
            Pulsa cada subdivisión para ciclar entre silencio, ↓, ↑, acento (★) y nota fantasma (✕) con síntesis realista de retardo entre cuerdas.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => (isPlaying ? stop() : start())}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-medium cursor-pointer transition ${
              isPlaying ? "bg-rose-600 text-white hover:bg-rose-700" : "bg-accent text-white hover:opacity-90"
            }`}
          >
            {isPlaying ? <Square className="h-3.5 w-3.5 fill-current" /> : <Play className="h-3.5 w-3.5 fill-current" />}
            {isPlaying ? "Detener" : "Reproducir"}
          </button>
          <button
            type="button"
            onClick={() => setSteps(Array.from({ length: resolution }, () => "rest"))}
            className="inline-flex items-center gap-1 rounded-lg border border-line bg-subtle px-2.5 py-2 text-xs text-muted hover:text-ink cursor-pointer"
            title="Vaciar grilla"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Presets + Tuning */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-4">
        <div className="flex flex-wrap gap-1.5">
          {STRUM_PATTERN_PRESETS.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => applyPreset(p.id)}
              className={`rounded-lg border px-2.5 py-1 text-xs font-medium cursor-pointer transition ${
                presetId === p.id
                  ? "border-accent bg-accent text-white"
                  : "border-line bg-canvas text-ink hover:bg-subtle"
              }`}
            >
              {p.genre}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <select
            value={tuningId}
            onChange={(e) => setTuningId(e.target.value)}
            className="rounded-lg border border-line bg-canvas px-2.5 py-1.5 text-xs text-ink"
          >
            {STRING_TUNING_PRESETS.map((t) => (
              <option key={t.id} value={t.id}>
                {t.label} · {t.noteSummary}
              </option>
            ))}
          </select>

          <select
            value={rootPc}
            onChange={(e) => setRootPc(Number(e.target.value))}
            className="rounded-lg border border-line bg-canvas px-2 py-1.5 text-xs font-mono text-ink"
          >
            {NOTE_NAMES.map((n, i) => (
              <option key={n} value={i}>
                {n}
              </option>
            ))}
          </select>

          <select
            value={chordShapeId}
            onChange={(e) => setChordShapeId(e.target.value)}
            className="rounded-lg border border-line bg-canvas px-2 py-1.5 text-xs text-ink"
          >
            {CHORD_SHAPES.map((c) => (
              <option key={c.id} value={c.id}>
                {c.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Resolution / BPM / Swing */}
      <div className="flex flex-wrap items-center gap-4 text-xs">
        <div className="inline-flex rounded-lg border border-line bg-canvas p-0.5">
          {([8, 16] as const).map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => toggleResolution(r)}
              className={`rounded-md px-2.5 py-1 font-medium cursor-pointer ${
                resolution === r ? "bg-accent text-white" : "text-muted hover:text-ink"
              }`}
            >
              {r === 8 ? "Corcheas (8)" : "Semicorcheas (16)"}
            </button>
          ))}
        </div>

        <label className="inline-flex items-center gap-2 text-muted">
          <span className="font-mono text-ink w-[58px]">{bpm} BPM</span>
          <input
            type="range"
            min={55}
            max={128}
            value={bpm}
            onChange={(e) => {
              const next = Number(e.target.value);
              setBpm(next);
              onBpmChange?.(next);
            }}
            className="w-24 accent-indigo-500 cursor-pointer"
          />
        </label>

        <label className="inline-flex items-center gap-2 text-muted">
          <span className="font-mono text-ink w-[78px]">Swing {Math.round(swing * 100)}%</span>
          <input
            type="range"
            min={0.5}
            max={0.68}
            step={0.01}
            value={swing}
            onChange={(e) => setSwing(Number(e.target.value))}
            className="w-24 accent-emerald-500 cursor-pointer"
          />
        </label>
      </div>

      {/* Interactive Strum Matrix */}
      <div
        className={`grid gap-1.5 ${
          resolution === 16 ? "grid-cols-4 sm:grid-cols-8 lg:grid-cols-16" : "grid-cols-4 sm:grid-cols-8"
        }`}
      >
        {steps.map((action, idx) => {
          const meta = ACTION_META[action];
          const isCurrent = activeStep === idx;
          const isBeatStart = resolution === 16 ? idx % 4 === 0 : idx % 2 === 0;
          return (
            <button
              key={idx}
              type="button"
              onClick={() => cycleStep(idx)}
              className={`rounded-xl border px-1 py-3 flex flex-col items-center justify-center gap-1.5 transition cursor-pointer ${
                meta.cls
              } ${isCurrent ? "ring-2 ring-emerald-400 scale-[1.05]" : ""} ${
                isBeatStart ? "border-b-2" : ""
              }`}
              title={`${beatLabels[idx]} · ${meta.label} (pulsa para cambiar)`}
            >
              <span className="text-base font-bold leading-none">{meta.glyph}</span>
              <span
                className={`text-[10px] font-mono ${
                  action === "down_accent" || action === "up_accent" ? "text-white/85" : "text-muted"
                }`}
              >
                {beatLabels[idx]}
              </span>
            </button>
          );
        })}
      </div>

      {/* Legend */}
      <div className="flex flex-wrap gap-3 text-[11px] text-muted border-t border-line pt-3">
        {ACTION_CYCLE.map((a) => (
          <span key={a} className="inline-flex items-center gap-1">
            <strong className="text-ink font-mono">{ACTION_META[a].glyph}</strong> {ACTION_META[a].label}
          </span>
        ))}
      </div>
    </section>
  );
}
