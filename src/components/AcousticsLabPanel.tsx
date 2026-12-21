import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Square, Volume2, Waves } from "lucide-react";

const FUNDAMENTALS = [
  { id: "C2", label: "C2 (Do)", freq: 65.41 },
  { id: "D2", label: "D2 (Re)", freq: 73.42 },
  { id: "F2", label: "F2 (Fa)", freq: 87.31 },
  { id: "G2", label: "G2 (Sol)", freq: 98.0 },
  { id: "A2", label: "A2 (La)", freq: 110.0 }
] as const;

const HARMONIC_COUNT = 16;

const TIMBRE_PRESETS: Array<{ id: string; label: string; gains: number[] }> = [
  {
    id: "pura",
    label: "Pura",
    gains: Array.from({ length: HARMONIC_COUNT }, (_, i) => (i === 0 ? 1 : 0))
  },
  {
    id: "sierra",
    label: "Sierra",
    gains: Array.from({ length: HARMONIC_COUNT }, (_, i) => Number((1 / (i + 1)).toFixed(2)))
  },
  {
    id: "cuadrada",
    label: "Cuadrada",
    gains: Array.from({ length: HARMONIC_COUNT }, (_, i) =>
      i % 2 === 0 ? Number((1 / (i + 1)).toFixed(2)) : 0
    )
  },
  {
    id: "clarinete",
    label: "Clarinete",
    gains: [1, 0.08, 0.68, 0.06, 0.42, 0.05, 0.25, 0.04, 0.14, 0.02, 0.08, 0, 0.05, 0, 0.02, 0]
  },
  {
    id: "1_8",
    label: "Serie 1–8",
    gains: Array.from({ length: HARMONIC_COUNT }, (_, i) => (i < 8 ? 0.55 : 0))
  }
];

interface RatioRow {
  harmonic: number;
  ratio: string;
  interval: string;
  tetSemitones: number;
  centsDev: number; // Just vs 12-TET in cents
}

function centsDeviationFromTET(ratio: number, nearestSemitones: number): number {
  const justCents = 1200 * Math.log2(ratio);
  const tetCents = nearestSemitones * 100;
  return Math.round((justCents - tetCents) * 10) / 10;
}

const HARMONIC_RATIOS: RatioRow[] = [
  { harmonic: 1, ratio: "1:1", interval: "Fundamental", tetSemitones: 0, centsDev: centsDeviationFromTET(1, 0) },
  { harmonic: 2, ratio: "2:1", interval: "Octava (8ªJ)", tetSemitones: 12, centsDev: centsDeviationFromTET(2, 12) },
  { harmonic: 3, ratio: "3:2", interval: "5ª Justa", tetSemitones: 7, centsDev: centsDeviationFromTET(3 / 2, 7) },
  { harmonic: 4, ratio: "4:1", interval: "2ª Octava", tetSemitones: 24, centsDev: centsDeviationFromTET(4, 24) },
  { harmonic: 5, ratio: "5:4", interval: "3ª Mayor", tetSemitones: 4, centsDev: centsDeviationFromTET(5 / 4, 4) },
  { harmonic: 6, ratio: "3:2", interval: "5ª Justa (+8ª)", tetSemitones: 7, centsDev: centsDeviationFromTET(3 / 2, 7) },
  { harmonic: 7, ratio: "7:4", interval: "7ª armónica", tetSemitones: 10, centsDev: centsDeviationFromTET(7 / 4, 10) },
  { harmonic: 9, ratio: "9:8", interval: "2ª Mayor", tetSemitones: 2, centsDev: centsDeviationFromTET(9 / 8, 2) },
  { harmonic: 11, ratio: "11:8", interval: "4ª+# (Neutra)", tetSemitones: 6, centsDev: centsDeviationFromTET(11 / 8, 6) },
  { harmonic: 13, ratio: "13:8", interval: "6ª neutra", tetSemitones: 8, centsDev: centsDeviationFromTET(13 / 8, 8) }
];

const BEAT_INTERVALS = [
  { id: "maj3", label: "3ª Mayor (5:4)", ratioNum: 5, ratioDen: 4, semitones: 4 },
  { id: "fifth", label: "5ª Justa (3:2)", ratioNum: 3, ratioDen: 2, semitones: 7 },
  { id: "harm7", label: "7ª menor (7:4)", ratioNum: 7, ratioDen: 4, semitones: 10 },
  { id: "maj2", label: "2ª Mayor (9:8)", ratioNum: 9, ratioDen: 8, semitones: 2 }
] as const;

type ComparatorMode = "just" | "tet" | null;

export function AcousticsLabPanel() {
  const [fundamentalId, setFundamentalId] = useState<string>("A2");
  const [gains, setGains] = useState<number[]>(TIMBRE_PRESETS[1].gains);
  const [synthPlaying, setSynthPlaying] = useState(false);
  const [beatIntervalId, setBeatIntervalId] = useState<string>("maj3");
  const [beatBaseOctaveMult, setBeatBaseOctaveMult] = useState<number>(2); // A2*2=220Hz -> very clear beats
  const [compMode, setCompMode] = useState<ComparatorMode>(null);

  const audioCtxRef = useRef<AudioContext | null>(null);
  const masterGainRef = useRef<GainNode | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const harmonicOscsRef = useRef<OscillatorNode[]>([]);
  const harmonicGainsRef = useRef<GainNode[]>([]);
  const compNodesRef = useRef<{ oscs: OscillatorNode[]; gain: GainNode } | null>(null);
  const waveCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const fftCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const rafRef = useRef<number | null>(null);

  const fundamental = useMemo(
    () => FUNDAMENTALS.find((f) => f.id === fundamentalId) ?? FUNDAMENTALS[4],
    [fundamentalId]
  );

  const beatInterval = useMemo(
    () => BEAT_INTERVALS.find((b) => b.id === beatIntervalId) ?? BEAT_INTERVALS[0],
    [beatIntervalId]
  );

  const beatStats = useMemo(() => {
    const baseFreq = fundamental.freq * beatBaseOctaveMult;
    const justUpper = (baseFreq * beatInterval.ratioNum) / beatInterval.ratioDen;
    const tetUpper = baseFreq * Math.pow(2, beatInterval.semitones / 12);
    const beatHz = Math.abs(justUpper - tetUpper);
    const centsDiff = centsDeviationFromTET(
      beatInterval.ratioNum / beatInterval.ratioDen,
      beatInterval.semitones
    );
    return {
      baseFreq: Math.round(baseFreq * 100) / 100,
      justUpper: Math.round(justUpper * 100) / 100,
      tetUpper: Math.round(tetUpper * 100) / 100,
      beatHz: Math.round(beatHz * 100) / 100,
      centsDiff
    };
  }, [fundamental.freq, beatBaseOctaveMult, beatInterval]);

  const ensureAudioContext = useCallback(() => {
    if (!audioCtxRef.current) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new AudioCtx();
      const master = ctx.createGain();
      master.gain.value = 0.35;
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 2048;
      analyser.smoothingTimeConstant = 0.78;
      master.connect(analyser);
      analyser.connect(ctx.destination);
      audioCtxRef.current = ctx;
      masterGainRef.current = master;
      analyserRef.current = analyser;
    }
    if (audioCtxRef.current.state === "suspended") {
      void audioCtxRef.current.resume().catch(() => {});
    }
    return {
      ctx: audioCtxRef.current,
      master: masterGainRef.current!,
      analyser: analyserRef.current!
    };
  }, []);

  const stopHarmonicSynth = useCallback(() => {
    harmonicOscsRef.current.forEach((osc) => {
      try {
        osc.stop();
        osc.disconnect();
      } catch {
        // already stopped
      }
    });
    harmonicGainsRef.current.forEach((g) => {
      try {
        g.disconnect();
      } catch {
        // ignore
      }
    });
    harmonicOscsRef.current = [];
    harmonicGainsRef.current = [];
    setSynthPlaying(false);
  }, []);

  const stopComparator = useCallback(() => {
    if (compNodesRef.current) {
      compNodesRef.current.oscs.forEach((o) => {
        try {
          o.stop();
          o.disconnect();
        } catch {
          // ignore
        }
      });
      try {
        compNodesRef.current.gain.disconnect();
      } catch {
        // ignore
      }
      compNodesRef.current = null;
    }
    setCompMode(null);
  }, []);

  const drawVisuals = useCallback(() => {
    const analyser = analyserRef.current;
    const waveCanvas = waveCanvasRef.current;
    const fftCanvas = fftCanvasRef.current;
    if (!waveCanvas || !fftCanvas) return;

    const dpr = Math.min(2, window.devicePixelRatio || 1);

    // 1. Waveform canvas
    {
      const w = waveCanvas.clientWidth || 380;
      const h = waveCanvas.clientHeight || 135;
      if (waveCanvas.width !== Math.round(w * dpr) || waveCanvas.height !== Math.round(h * dpr)) {
        waveCanvas.width = Math.round(w * dpr);
        waveCanvas.height = Math.round(h * dpr);
      }
      const ctx = waveCanvas.getContext("2d");
      if (ctx) {
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.fillStyle = "#0f172a";
        ctx.fillRect(0, 0, w, h);

        ctx.strokeStyle = "rgba(148,163,184,0.2)";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(0, h / 2);
        ctx.lineTo(w, h / 2);
        ctx.stroke();

        ctx.strokeStyle = "#38bdf8";
        ctx.lineWidth = 2;
        ctx.beginPath();
        if (analyser) {
          const data = new Float32Array(analyser.fftSize);
          analyser.getFloatTimeDomainData(data);
          // Simple rising zero-crossing trigger for stable wave display
          let startIdx = 0;
          for (let i = 1; i < data.length / 2; i++) {
            if (data[i - 1] < 0 && data[i] >= 0) {
              startIdx = i;
              break;
            }
          }
          const span = Math.min(900, data.length - startIdx);
          for (let i = 0; i < span; i++) {
            const x = (i / (span - 1)) * w;
            const y = h / 2 - data[startIdx + i] * (h * 0.42);
            if (i === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          }
        } else {
          // Preview sum of harmonics when idle
          const samples = 240;
          const totalGain = Math.max(0.5, gains.reduce((a, b) => a + b, 0));
          for (let i = 0; i < samples; i++) {
            const t = (i / (samples - 1)) * Math.PI * 4;
            let val = 0;
            for (let k = 0; k < HARMONIC_COUNT; k++) {
              if (gains[k] > 0) val += gains[k] * Math.sin(t * (k + 1));
            }
            const x = (i / (samples - 1)) * w;
            const y = h / 2 - (val / totalGain) * (h * 0.4);
            if (i === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          }
        }
        ctx.stroke();
      }
    }

    // 2. FFT Spectrum canvas
    {
      const w = fftCanvas.clientWidth || 380;
      const h = fftCanvas.clientHeight || 135;
      if (fftCanvas.width !== Math.round(w * dpr) || fftCanvas.height !== Math.round(h * dpr)) {
        fftCanvas.width = Math.round(w * dpr);
        fftCanvas.height = Math.round(h * dpr);
      }
      const ctx = fftCanvas.getContext("2d");
      if (ctx) {
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.fillStyle = "#0f172a";
        ctx.fillRect(0, 0, w, h);

        if (analyser) {
          const bins = new Uint8Array(analyser.frequencyBinCount);
          analyser.getByteFrequencyData(bins);
          const visibleBins = 110;
          const barW = w / visibleBins;
          for (let i = 0; i < visibleBins; i++) {
            const v = bins[i] / 255;
            const bh = v * (h - 14);
            ctx.fillStyle = `rgba(52, 211, 153, ${0.35 + v * 0.65})`;
            ctx.fillRect(i * barW + 1, h - bh - 4, Math.max(1.5, barW - 2), bh);
          }
        } else {
          // Harmonic bar preview when idle
          const barW = w / HARMONIC_COUNT;
          for (let i = 0; i < HARMONIC_COUNT; i++) {
            const v = gains[i];
            const bh = v * (h - 22);
            ctx.fillStyle = v > 0 ? "rgba(52, 211, 153, 0.72)" : "rgba(148, 163, 184, 0.14)";
            ctx.fillRect(i * barW + 3, h - bh - 16, Math.max(4, barW - 6), Math.max(2, bh));
            ctx.fillStyle = "rgba(148, 163, 184, 0.72)";
            ctx.font = "9px ui-monospace, monospace";
            ctx.textAlign = "center";
            ctx.fillText(String(i + 1), i * barW + barW / 2, h - 5);
          }
        }
      }
    }
  }, [gains]);

  // Animation loop when audio is active
  useEffect(() => {
    if (!synthPlaying && compMode === null) {
      drawVisuals();
      return;
    }
    const tick = () => {
      drawVisuals();
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, [synthPlaying, compMode, drawVisuals]);

  // Live update oscillator gains & fundamental while playing
  useEffect(() => {
    if (!synthPlaying || !audioCtxRef.current) return;
    const now = audioCtxRef.current.currentTime;
    const norm = Math.max(1, gains.reduce((a, b) => a + b, 0) * 0.55);
    harmonicOscsRef.current.forEach((osc, i) => {
      osc.frequency.setTargetAtTime(fundamental.freq * (i + 1), now, 0.025);
    });
    harmonicGainsRef.current.forEach((g, i) => {
      g.gain.setTargetAtTime((gains[i] / norm) * 0.55, now, 0.025);
    });
  }, [gains, fundamental.freq, synthPlaying]);

  const startHarmonicSynth = useCallback(() => {
    stopComparator();
    stopHarmonicSynth();
    const { ctx, master } = ensureAudioContext();
    const norm = Math.max(1, gains.reduce((a, b) => a + b, 0) * 0.55);
    const oscs: OscillatorNode[] = [];
    const gs: GainNode[] = [];

    for (let i = 0; i < HARMONIC_COUNT; i++) {
      const osc = ctx.createOscillator();
      osc.type = "sine";
      osc.frequency.setValueAtTime(fundamental.freq * (i + 1), ctx.currentTime);
      const g = ctx.createGain();
      g.gain.setValueAtTime((gains[i] / norm) * 0.55, ctx.currentTime);
      osc.connect(g);
      g.connect(master);
      osc.start();
      oscs.push(osc);
      gs.push(g);
    }

    harmonicOscsRef.current = oscs;
    harmonicGainsRef.current = gs;
    setSynthPlaying(true);
  }, [ensureAudioContext, fundamental.freq, gains, stopComparator, stopHarmonicSynth]);

  const playComparatorMode = useCallback(
    (mode: "just" | "tet") => {
      if (compMode === mode) {
        stopComparator();
        return;
      }
      stopHarmonicSynth();
      stopComparator();
      const { ctx, master } = ensureAudioContext();
      const upperFreq = mode === "just" ? beatStats.justUpper : beatStats.tetUpper;

      const mixGain = ctx.createGain();
      mixGain.gain.setValueAtTime(0.001, ctx.currentTime);
      mixGain.gain.linearRampToValueAtTime(0.45, ctx.currentTime + 0.04);
      mixGain.connect(master);

      const osc1 = ctx.createOscillator();
      osc1.type = "sine";
      osc1.frequency.setValueAtTime(beatStats.baseFreq, ctx.currentTime);
      const osc2 = ctx.createOscillator();
      osc2.type = "sine";
      osc2.frequency.setValueAtTime(upperFreq, ctx.currentTime);

      osc1.connect(mixGain);
      osc2.connect(mixGain);
      osc1.start();
      osc2.start();

      compNodesRef.current = { oscs: [osc1, osc2], gain: mixGain };
      setCompMode(mode);
    },
    [beatStats, compMode, ensureAudioContext, stopComparator, stopHarmonicSynth]
  );

  // Switch frequencies live if user changes interval/root while comparing
  useEffect(() => {
    if (!compMode || !compNodesRef.current || !audioCtxRef.current) return;
    const now = audioCtxRef.current.currentTime;
    const [o1, o2] = compNodesRef.current.oscs;
    o1.frequency.setTargetAtTime(beatStats.baseFreq, now, 0.02);
    o2.frequency.setTargetAtTime(
      compMode === "just" ? beatStats.justUpper : beatStats.tetUpper,
      now,
      0.02
    );
  }, [beatStats, compMode]);

  useEffect(() => {
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
      stopHarmonicSynth();
      stopComparator();
      if (audioCtxRef.current) {
        void audioCtxRef.current.close().catch(() => {});
        audioCtxRef.current = null;
      }
    };
  }, [stopComparator, stopHarmonicSynth]);

  return (
    <div className="space-y-5">
      {/* Header + Additive Synth */}
      <section className="rounded-2xl border border-line bg-surface p-5 shadow-xs space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-ink inline-flex items-center gap-2">
              <Waves className="h-5 w-5 text-accent" />
              Laboratorio de Acústica, Armónicos y Temperamentos
            </h2>
            <p className="text-xs text-muted mt-0.5">
              Sintetizador aditivo (armónicos 1–16), osciloscopio + espectro FFT en vivo y comparador audible de batidos (Afinación Justa vs. 12-TET).
            </p>
          </div>
          <button
            type="button"
            onClick={() => (synthPlaying ? stopHarmonicSynth() : startHarmonicSynth())}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-medium transition cursor-pointer ${
              synthPlaying
                ? "bg-rose-600 text-white hover:bg-rose-700"
                : "bg-accent text-white hover:opacity-90"
            }`}
          >
            {synthPlaying ? <Square className="h-3.5 w-3.5 fill-current" /> : <Volume2 className="h-3.5 w-3.5" />}
            {synthPlaying ? "Detener Síntesis" : "Escuchar Serie"}
          </button>
        </div>

        {/* Fundamental + Presets */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] font-medium uppercase tracking-wide text-muted mr-1">Fundamental:</span>
            {FUNDAMENTALS.map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setFundamentalId(f.id)}
                className={`rounded-lg border px-2.5 py-1 text-xs font-medium cursor-pointer transition ${
                  fundamentalId === f.id
                    ? "border-accent bg-accent text-white"
                    : "border-line bg-canvas text-ink hover:bg-subtle"
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] font-medium uppercase tracking-wide text-muted mr-1">Preset:</span>
            {TIMBRE_PRESETS.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => setGains([...p.gains])}
                className="rounded-lg border border-line bg-subtle px-2.5 py-1 text-xs text-ink hover:bg-canvas cursor-pointer transition"
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>

        {/* Dual Live Canvases: Waveform & FFT */}
        <div className="grid gap-3 md:grid-cols-2">
          <div className="overflow-hidden rounded-xl border border-line bg-slate-950">
            <div className="flex items-center justify-between px-3 py-1.5 border-b border-slate-800 text-[11px] text-slate-300">
              <span>Forma de onda (Osciloscopio)</span>
              <span className="font-mono text-sky-400">{fundamental.freq.toFixed(2)} Hz</span>
            </div>
            <canvas ref={waveCanvasRef} className="block h-[135px] w-full" />
          </div>

          <div className="overflow-hidden rounded-xl border border-line bg-slate-950">
            <div className="flex items-center justify-between px-3 py-1.5 border-b border-slate-800 text-[11px] text-slate-300">
              <span>Espectro armónico (FFT en vivo)</span>
              <span className="font-mono text-emerald-400">
                {synthPlaying || compMode ? "AnalyserNode activo" : "Vista previa 1–16"}
              </span>
            </div>
            <canvas ref={fftCanvasRef} className="block h-[135px] w-full" />
          </div>
        </div>

        {/* 16 Harmonic Faders */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-medium uppercase tracking-wide text-muted">
              Mezclador aditivo (Parciales 1–16)
            </span>
            <button
              type="button"
              onClick={() => setGains(Array.from({ length: HARMONIC_COUNT }, (_, i) => (i === 0 ? 1 : 0)))}
              className="text-[11px] text-accent hover:underline cursor-pointer"
            >
              Solo fundamental
            </button>
          </div>
          <div className="grid grid-cols-4 sm:grid-cols-8 lg:grid-cols-16 gap-2">
            {gains.map((val, idx) => (
              <div
                key={idx}
                className="flex flex-col items-center rounded-lg border border-line bg-canvas px-1 py-2 gap-1.5"
              >
                <span className="text-[10px] font-mono text-muted">{Math.round(val * 100)}%</span>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.02}
                  value={val}
                  aria-label={`Armónico ${idx + 1}`}
                  onChange={(e) => {
                    const next = [...gains];
                    next[idx] = Number(e.target.value);
                    setGains(next);
                  }}
                  className="h-20 w-4 cursor-pointer accent-emerald-500"
                  style={{ writingMode: "vertical-lr", direction: "rtl" }}
                />
                <span className="text-[11px] font-semibold text-ink">H{idx + 1}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* A/B Beats Comparator + Ratios Table */}
      <div className="grid gap-5 lg:grid-cols-[1.05fr_1fr]">
        <section className="rounded-2xl border border-line bg-surface p-5 shadow-xs space-y-4">
          <div>
            <h3 className="text-base font-semibold text-ink">
              Comparador A/B de Batidos: Justa vs. 12-TET
            </h3>
            <p className="text-xs text-muted mt-0.5">
              Escucha por qué una 3ª mayor o 7ª armónica en temperamento igual produce batidos periódicos frente a la razón pura.
            </p>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {BEAT_INTERVALS.map((iv) => (
              <button
                key={iv.id}
                type="button"
                onClick={() => setBeatIntervalId(iv.id)}
                className={`rounded-lg border px-2.5 py-1.5 text-xs font-medium cursor-pointer transition ${
                  beatIntervalId === iv.id
                    ? "border-accent bg-accent text-white"
                    : "border-line bg-canvas text-ink hover:bg-subtle"
                }`}
              >
                {iv.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2 text-xs text-muted">
            <span>Registro del par:</span>
            {[2, 3, 4].map((mult) => (
              <button
                key={mult}
                type="button"
                onClick={() => setBeatBaseOctaveMult(mult)}
                className={`rounded border px-2 py-0.5 font-mono cursor-pointer ${
                  beatBaseOctaveMult === mult
                    ? "border-accent bg-accent-soft text-accent font-medium"
                    : "border-line bg-canvas text-muted hover:text-ink"
                }`}
              >
                {(fundamental.freq * mult).toFixed(0)} Hz
              </button>
            ))}
          </div>

          <div className="grid sm:grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => playComparatorMode("just")}
              className={`rounded-xl border p-3.5 text-left transition cursor-pointer ${
                compMode === "just"
                  ? "border-emerald-500 bg-emerald-500/15"
                  : "border-line bg-canvas hover:bg-subtle"
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-ink">A · Afinación Justa</span>
                <Volume2 className="h-4 w-4 text-emerald-500" />
              </div>
              <div className="text-[11px] font-mono text-muted mt-1">
                {beatStats.baseFreq} Hz + {beatStats.justUpper} Hz
              </div>
              <div className="text-[11px] text-emerald-600 dark:text-emerald-400 mt-1">
                Razón {beatInterval.ratioNum}:{beatInterval.ratioDen} · Sin batido disonante
              </div>
            </button>

            <button
              type="button"
              onClick={() => playComparatorMode("tet")}
              className={`rounded-xl border p-3.5 text-left transition cursor-pointer ${
                compMode === "tet"
                  ? "border-amber-500 bg-amber-500/15"
                  : "border-line bg-canvas hover:bg-subtle"
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-ink">B · Temperamento 12-TET</span>
                <Volume2 className="h-4 w-4 text-amber-500" />
              </div>
              <div className="text-[11px] font-mono text-muted mt-1">
                {beatStats.baseFreq} Hz + {beatStats.tetUpper} Hz
              </div>
              <div className="text-[11px] text-amber-600 dark:text-amber-400 mt-1">
                Desvío: {beatStats.centsDiff > 0 ? `+${beatStats.centsDiff}` : beatStats.centsDiff}¢
              </div>
            </button>
          </div>

          <div className="rounded-xl border border-line bg-subtle px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="text-muted">Diferencia de frecuencia (f_beat = |f₁ − f₂|):</span>
            <span className="font-mono font-semibold text-ink">{beatStats.beatHz.toFixed(2)} Hz</span>
          </div>
        </section>

        <section className="rounded-2xl border border-line bg-surface p-5 shadow-xs space-y-3">
          <h3 className="text-base font-semibold text-ink">
            Razones Justas vs. Temperamento Igual (12-TET)
          </h3>
          <div className="overflow-x-auto rounded-xl border border-line">
            <table className="w-full text-xs text-left">
              <thead className="bg-subtle text-muted">
                <tr>
                  <th className="px-3 py-2 font-medium">Arm.</th>
                  <th className="px-3 py-2 font-medium">Razón</th>
                  <th className="px-3 py-2 font-medium">Intervalo</th>
                  <th className="px-3 py-2 font-medium text-right">Hz ({fundamental.id})</th>
                  <th className="px-3 py-2 font-medium text-right">Desvío vs TET</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {HARMONIC_RATIOS.map((row) => (
                  <tr key={row.harmonic} className="hover:bg-subtle/50">
                    <td className="px-3 py-1.5 font-mono font-semibold text-ink">H{row.harmonic}</td>
                    <td className="px-3 py-1.5 font-mono text-ink">{row.ratio}</td>
                    <td className="px-3 py-1.5 text-muted">{row.interval}</td>
                    <td className="px-3 py-1.5 font-mono text-right text-ink">
                      {(fundamental.freq * row.harmonic).toFixed(1)}
                    </td>
                    <td
                      className={`px-3 py-1.5 font-mono text-right font-medium ${
                        Math.abs(row.centsDev) < 3
                          ? "text-emerald-600 dark:text-emerald-400"
                          : Math.abs(row.centsDev) >= 15
                          ? "text-amber-600 dark:text-amber-400"
                          : "text-sky-600 dark:text-sky-400"
                      }`}
                    >
                      {row.centsDev > 0 ? "+" : ""}
                      {row.centsDev.toFixed(1)}¢
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  );
}
