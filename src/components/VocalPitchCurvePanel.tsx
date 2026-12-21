import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Mic, MicOff, Play, RotateCcw, Sparkles, Volume2 } from "lucide-react";
import { NOTE_NAMES, NOTE_NAMES_ES, midiToFreq, playPianoNote } from "../lib/audio";
import { detectPitchYIN } from "../lib/pitchDetector";

interface VocalPitchCurvePanelProps {
  rootPc: number;
}

interface PitchSample {
  time: number;      // ms performance.now()
  centsOff: number;  // relative to target midi (-250..+250 clamped for plotting)
  midiFloat: number;
  noteName: string;
  freq: number;
}

interface TargetDegree {
  id: string;
  label: string;
  short: string;
  semitones: number;
}

const TARGET_DEGREES: TargetDegree[] = [
  { id: "1", label: "Tónica (1)", short: "1", semitones: 0 },
  { id: "3m", label: "3ª menor (♭3)", short: "♭3", semitones: 3 },
  { id: "3M", label: "3ª Mayor (3)", short: "3", semitones: 4 },
  { id: "4", label: "4ª Justa (4)", short: "4", semitones: 5 },
  { id: "5", label: "5ª Justa (5)", short: "5", semitones: 7 },
  { id: "7m", label: "7ª menor (♭7)", short: "♭7", semitones: 10 },
  { id: "7M", label: "7ª Mayor (7)", short: "7", semitones: 11 },
  { id: "8", label: "Octava (8)", short: "8", semitones: 12 }
];

const REGISTER_OPTIONS = [
  { id: "alto", label: "Grave (C3–B3)", baseOctave: 3 },
  { id: "tenor", label: "Media (C4–B4)", baseOctave: 4 },
  { id: "soprano", label: "Aguda (C5–B5)", baseOctave: 5 }
] as const;

const WINDOW_MS = 4000;
const IN_TUNE_BAND_CENTS = 15;
const COLOR_WARN_CENTS = 12;
const PLOT_RANGE_CENTS = 150;

export function VocalPitchCurvePanel({ rootPc }: VocalPitchCurvePanelProps) {
  const [degreeId, setDegreeId] = useState<string>("5");
  const [registerId, setRegisterId] = useState<"alto" | "tenor" | "soprano">("tenor");
  const [micActive, setMicActive] = useState(false);
  const [demoActive, setDemoActive] = useState(false);
  const [micError, setMicError] = useState<string | null>(null);
  const [liveNote, setLiveNote] = useState<{ note: string; freq: number; cents: number } | null>(null);
  const [inTunePct, setInTunePct] = useState<number | null>(null);
  const [toleranceCents, setToleranceCents] = useState<number>(IN_TUNE_BAND_CENTS);
  const [sampleCount, setSampleCount] = useState<number>(0);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);
  const bufferRef = useRef<Float32Array<ArrayBuffer> | null>(null);
  const historyRef = useRef<PitchSample[]>([]);
  const statsRef = useRef<{ total: number; inTune: number; lastUiUpdate: number }>({
    total: 0,
    inTune: 0,
    lastUiUpdate: 0
  });
  const demoStartRef = useRef<number>(0);

  const selectedDegree = useMemo(
    () => TARGET_DEGREES.find((d) => d.id === degreeId) ?? TARGET_DEGREES[0],
    [degreeId]
  );

  const registerOpt = useMemo(
    () => REGISTER_OPTIONS.find((r) => r.id === registerId) ?? REGISTER_OPTIONS[1],
    [registerId]
  );

  const targetMidi = useMemo(() => {
    const baseMidi = (registerOpt.baseOctave + 1) * 12 + rootPc;
    return baseMidi + selectedDegree.semitones;
  }, [registerOpt.baseOctave, rootPc, selectedDegree.semitones]);

  const targetFreq = useMemo(() => midiToFreq(targetMidi), [targetMidi]);
  const targetPc = ((targetMidi % 12) + 12) % 12;
  const targetOctave = Math.floor(targetMidi / 12) - 1;
  const targetLabel = `${NOTE_NAMES[targetPc]}${targetOctave} (${NOTE_NAMES_ES[targetPc]})`;

  const targetMidiRef = useRef(targetMidi);
  const toleranceRef = useRef(toleranceCents);
  useEffect(() => {
    targetMidiRef.current = targetMidi;
  }, [targetMidi]);
  useEffect(() => {
    toleranceRef.current = toleranceCents;
  }, [toleranceCents]);

  const stopAllCapture = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (audioCtxRef.current) {
      void audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }
    analyserRef.current = null;
    setMicActive(false);
    setDemoActive(false);
  }, []);

  useEffect(() => {
    return () => {
      stopAllCapture();
    };
  }, [stopAllCapture]);

  const resetHistory = useCallback(() => {
    historyRef.current = [];
    statsRef.current = { total: 0, inTune: 0, lastUiUpdate: 0 };
    setInTunePct(null);
    setSampleCount(0);
    setLiveNote(null);
  }, []);

  const drawCurve = useCallback((now: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const width = canvas.clientWidth || 640;
    const height = canvas.clientHeight || 220;
    if (canvas.width !== Math.round(width * dpr) || canvas.height !== Math.round(height * dpr)) {
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const padLeft = 46;
    const padRight = 14;
    const padTop = 16;
    const padBottom = 22;
    const plotW = Math.max(10, width - padLeft - padRight);
    const plotH = Math.max(10, height - padTop - padBottom);

    const yForCents = (c: number) => {
      const clamped = Math.max(-PLOT_RANGE_CENTS, Math.min(PLOT_RANGE_CENTS, c));
      return padTop + plotH * (0.5 - clamped / (2 * PLOT_RANGE_CENTS));
    };

    const xForTime = (t: number) => {
      const age = now - t;
      return padLeft + plotW * (1 - age / WINDOW_MS);
    };

    // Background
    ctx.fillStyle = "#0f172a";
    ctx.fillRect(0, 0, width, height);

    // Emerald in-tune band (±tolerance)
    const tol = toleranceRef.current;
    const yTopBand = yForCents(tol);
    const yBotBand = yForCents(-tol);
    ctx.fillStyle = "rgba(16, 185, 129, 0.16)";
    ctx.fillRect(padLeft, yTopBand, plotW, Math.max(2, yBotBand - yTopBand));
    ctx.strokeStyle = "rgba(16, 185, 129, 0.35)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(padLeft, yTopBand);
    ctx.lineTo(padLeft + plotW, yTopBand);
    ctx.moveTo(padLeft, yBotBand);
    ctx.lineTo(padLeft + plotW, yBotBand);
    ctx.stroke();

    // Grid lines
    const gridTicks = [-100, -50, 0, 50, 100];
    ctx.font = "11px ui-monospace, SFMono-Regular, Menlo, monospace";
    ctx.textAlign = "right";
    ctx.textBaseline = "middle";
    for (const c of gridTicks) {
      const y = yForCents(c);
      ctx.strokeStyle = c === 0 ? "rgba(52, 211, 153, 0.85)" : "rgba(148, 163, 184, 0.18)";
      ctx.lineWidth = c === 0 ? 1.5 : 1;
      ctx.setLineDash(c === 0 ? [] : [4, 4]);
      ctx.beginPath();
      ctx.moveTo(padLeft, y);
      ctx.lineTo(padLeft + plotW, y);
      ctx.stroke();
      ctx.fillStyle = c === 0 ? "#6ee7b7" : "rgba(148, 163, 184, 0.78)";
      ctx.fillText(c === 0 ? "0¢" : `${c > 0 ? "+" : ""}${c}¢`, padLeft - 6, y);
    }
    ctx.setLineDash([]);

    // Vertical time ticks (-4s..0s)
    ctx.textAlign = "center";
    ctx.textBaseline = "top";
    for (let s = 0; s <= 4; s++) {
      const x = padLeft + plotW * (1 - s / 4);
      ctx.strokeStyle = "rgba(148, 163, 184, 0.10)";
      ctx.beginPath();
      ctx.moveTo(x, padTop);
      ctx.lineTo(x, padTop + plotH);
      ctx.stroke();
      ctx.fillStyle = "rgba(148, 163, 184, 0.65)";
      ctx.fillText(s === 0 ? "ahora" : `-${s}s`, x, padTop + plotH + 5);
    }

    // Color-coded pitch curve
    const samples = historyRef.current;
    for (let i = 1; i < samples.length; i++) {
      const prev = samples[i - 1];
      const curr = samples[i];
      if (curr.time - prev.time > 180) continue; // gap during silence
      const x1 = xForTime(prev.time);
      const y1 = yForCents(prev.centsOff);
      const x2 = xForTime(curr.time);
      const y2 = yForCents(curr.centsOff);

      const c = curr.centsOff;
      ctx.strokeStyle =
        c < -COLOR_WARN_CENTS
          ? "#38bdf8" // blue = flat
          : c > COLOR_WARN_CENTS
          ? "#fbbf24" // amber = sharp
          : "#34d399"; // emerald = in tune
      ctx.lineWidth = 2.8;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
    }

    // Live cursor dot
    if (samples.length > 0) {
      const latest = samples[samples.length - 1];
      if (now - latest.time < 220) {
        const lx = xForTime(latest.time);
        const ly = yForCents(latest.centsOff);
        const color =
          latest.centsOff < -COLOR_WARN_CENTS
            ? "#38bdf8"
            : latest.centsOff > COLOR_WARN_CENTS
            ? "#fbbf24"
            : "#34d399";
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(lx, ly, 5.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 1.8;
        ctx.stroke();
      }
    }
  }, []);

  const pushSample = useCallback((midiFloat: number, freq: number, noteName: string, now: number) => {
    const rawCents = (midiFloat - targetMidiRef.current) * 100;
    const clampedForPlot = Math.max(-PLOT_RANGE_CENTS, Math.min(PLOT_RANGE_CENTS, rawCents));

    historyRef.current.push({
      time: now,
      centsOff: clampedForPlot,
      midiFloat,
      noteName,
      freq
    });
    const cutoff = now - WINDOW_MS - 300;
    while (historyRef.current.length > 0 && historyRef.current[0].time < cutoff) {
      historyRef.current.shift();
    }

    const st = statsRef.current;
    st.total += 1;
    if (Math.abs(rawCents) <= toleranceRef.current) {
      st.inTune += 1;
    }

    if (now - st.lastUiUpdate > 85) {
      st.lastUiUpdate = now;
      setLiveNote({ note: noteName, freq: Math.round(freq * 10) / 10, cents: Math.round(rawCents) });
      setInTunePct(st.total > 0 ? Math.round((st.inTune / st.total) * 100) : null);
      setSampleCount(st.total);
    }
  }, []);

  // Static canvas redraw when idle
  useEffect(() => {
    if (!micActive && !demoActive) {
      drawCurve(performance.now());
    }
  }, [drawCurve, micActive, demoActive, targetMidi, toleranceCents]);

  const startMic = useCallback(async () => {
    stopAllCapture();
    setMicError(null);
    resetHistory();

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: false,
          noiseSuppression: false,
          autoGainControl: false
        }
      });
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new AudioCtx();
      const source = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 2048;
      source.connect(analyser);

      streamRef.current = stream;
      audioCtxRef.current = ctx;
      analyserRef.current = analyser;
      bufferRef.current = new Float32Array(new ArrayBuffer(analyser.fftSize * 4));
      setMicActive(true);

      const tick = () => {
        const now = performance.now();
        const node = analyserRef.current;
        const buf = bufferRef.current;
        if (node && buf) {
          node.getFloatTimeDomainData(buf);
          const pitch = detectPitchYIN(buf, ctx.sampleRate, 65, 1100, 0.16);
          if (pitch) {
            const midiFloat = 69 + 12 * Math.log2(pitch.freq / 440);
            pushSample(midiFloat, pitch.freq, pitch.noteName, now);
          }
        }
        drawCurve(now);
        rafRef.current = requestAnimationFrame(tick);
      };
      rafRef.current = requestAnimationFrame(tick);
    } catch {
      setMicError("No se pudo acceder al micrófono. Puedes probar el modo Demo simulado.");
    }
  }, [drawCurve, pushSample, resetHistory, stopAllCapture]);

  const startDemo = useCallback(() => {
    stopAllCapture();
    setMicError(null);
    resetHistory();
    demoStartRef.current = performance.now();
    setDemoActive(true);

    const tick = () => {
      const now = performance.now();
      const elapsedSec = (now - demoStartRef.current) / 1000;
      const cycle = elapsedSec % 6.0;
      // Realistic vocal phrase: scoops from flat (-72¢), settles with gentle vibrato (±8¢),
      // briefly drifts sharp (+30¢) then locks onto 0¢
      let cents = 0;
      if (cycle < 1.1) {
        const p = cycle / 1.1;
        cents = -72 * Math.pow(1 - p, 2.2) + Math.sin(elapsedSec * 28) * 5;
      } else if (cycle < 3.4) {
        cents = Math.sin(elapsedSec * 32) * 8 + Math.sin(elapsedSec * 1.9) * 4;
      } else if (cycle < 4.4) {
        const p = (cycle - 3.4) / 1.0;
        cents = Math.sin(p * Math.PI) * 34 + Math.sin(elapsedSec * 26) * 5;
      } else {
        cents = Math.sin(elapsedSec * 30) * 6;
      }

      const midiFloat = targetMidiRef.current + cents / 100;
      const freq = 440 * Math.pow(2, (midiFloat - 69) / 12);
      const roundedMidi = Math.round(midiFloat);
      const pc = ((roundedMidi % 12) + 12) % 12;
      const oct = Math.floor(roundedMidi / 12) - 1;
      pushSample(midiFloat, freq, `${NOTE_NAMES[pc]}${oct}`, now);
      drawCurve(now);
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
  }, [drawCurve, pushSample, resetHistory, stopAllCapture]);

  const handlePlayReference = () => {
    playPianoNote(targetMidi, 1.35, 0, 0.24);
  };

  const handlePlayIntervalFromRoot = () => {
    const rootMidi = (registerOpt.baseOctave + 1) * 12 + rootPc;
    playPianoNote(rootMidi, 0.75, 0, 0.22);
    if (selectedDegree.semitones > 0) {
      playPianoNote(targetMidi, 1.25, 0.58, 0.24);
    }
  };

  const centsStatus = useMemo(() => {
    if (!liveNote) return { label: "En espera", cls: "text-muted" };
    if (liveNote.cents < -COLOR_WARN_CENTS) return { label: "Bajo (♭)", cls: "text-sky-600 dark:text-sky-400" };
    if (liveNote.cents > COLOR_WARN_CENTS) return { label: "Alto (♯)", cls: "text-amber-600 dark:text-amber-400" };
    return { label: "Afinado", cls: "text-emerald-600 dark:text-emerald-400" };
  }, [liveNote]);

  return (
    <section className="rounded-2xl border border-line bg-surface p-5 shadow-xs space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="text-base font-semibold text-ink">
            Solfeo Cantado y Curva de Afinación en Vivo
          </h3>
          <p className="text-xs text-muted mt-0.5">
            Detector YIN en navegador con ventana deslizante de 4s. La franja verde marca ±{toleranceCents} cents alrededor del objetivo.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => (micActive ? stopAllCapture() : void startMic())}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition cursor-pointer ${
              micActive
                ? "bg-rose-600 text-white hover:bg-rose-700"
                : "bg-accent text-white hover:opacity-90"
            }`}
          >
            {micActive ? <MicOff className="h-3.5 w-3.5" /> : <Mic className="h-3.5 w-3.5" />}
            {micActive ? "Detener Mic" : "Activar Micrófono"}
          </button>
          <button
            type="button"
            onClick={() => (demoActive ? stopAllCapture() : startDemo())}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition cursor-pointer ${
              demoActive
                ? "border-emerald-500 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                : "border-line bg-subtle text-ink hover:bg-canvas"
            }`}
          >
            <Sparkles className="h-3.5 w-3.5" />
            {demoActive ? "Detener Demo" : "Demo simulado"}
          </button>
          <button
            type="button"
            onClick={resetHistory}
            className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-canvas px-2.5 py-1.5 text-xs text-muted hover:text-ink cursor-pointer"
            title="Limpiar curva y estadísticas"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reiniciar
          </button>
        </div>
      </div>

      {micError && (
        <div className="rounded-lg border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-xs text-amber-800 dark:text-amber-300">
          {micError}
        </div>
      )}

      {/* Target selector + reference controls */}
      <div className="grid gap-4 md:grid-cols-[1fr_auto] items-end">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-[11px] font-medium uppercase tracking-wide text-muted">
              Grado objetivo desde {NOTE_NAMES[rootPc]} ({NOTE_NAMES_ES[rootPc]})
            </span>
            <div className="flex items-center gap-1.5">
              {REGISTER_OPTIONS.map((reg) => (
                <button
                  key={reg.id}
                  type="button"
                  onClick={() => setRegisterId(reg.id)}
                  className={`rounded-md border px-2 py-0.5 text-[11px] transition cursor-pointer ${
                    registerId === reg.id
                      ? "border-accent bg-accent-soft text-accent font-medium"
                      : "border-line bg-canvas text-muted hover:text-ink"
                  }`}
                >
                  {reg.label}
                </button>
              ))}
            </div>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {TARGET_DEGREES.map((deg) => (
              <button
                key={deg.id}
                type="button"
                onClick={() => setDegreeId(deg.id)}
                className={`rounded-lg border px-2.5 py-1.5 text-xs font-medium transition cursor-pointer ${
                  degreeId === deg.id
                    ? "border-accent bg-accent text-white"
                    : "border-line bg-canvas text-ink hover:bg-subtle"
                }`}
              >
                {deg.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handlePlayReference}
            className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-subtle px-3 py-2 text-xs font-medium text-ink hover:bg-canvas cursor-pointer"
          >
            <Volume2 className="h-3.5 w-3.5 text-accent" />
            Nota objetivo
          </button>
          <button
            type="button"
            onClick={handlePlayIntervalFromRoot}
            className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-subtle px-3 py-2 text-xs font-medium text-ink hover:bg-canvas cursor-pointer"
          >
            <Play className="h-3.5 w-3.5 text-accent" />
            Tónica → Objetivo
          </button>
        </div>
      </div>

      {/* Live scrolling pitch canvas */}
      <div className="overflow-hidden rounded-xl border border-line bg-slate-950">
        <canvas ref={canvasRef} className="block h-[220px] w-full" />
      </div>

      {/* Metrics footer */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="rounded-xl border border-line bg-canvas px-3 py-2.5">
          <div className="text-[11px] text-muted">Objetivo</div>
          <div className="text-sm font-semibold text-ink mt-0.5">{targetLabel}</div>
          <div className="text-[11px] font-mono text-muted">{targetFreq.toFixed(1)} Hz</div>
        </div>

        <div className="rounded-xl border border-line bg-canvas px-3 py-2.5">
          <div className="text-[11px] text-muted">Detectado</div>
          <div className="text-sm font-semibold text-ink mt-0.5">
            {liveNote ? liveNote.note : "—"}
          </div>
          <div className="text-[11px] font-mono text-muted">
            {liveNote ? `${liveNote.freq.toFixed(1)} Hz` : "Sin señal"}
          </div>
        </div>

        <div className="rounded-xl border border-line bg-canvas px-3 py-2.5">
          <div className="text-[11px] text-muted">Desviación</div>
          <div className={`text-sm font-semibold font-mono mt-0.5 ${centsStatus.cls}`}>
            {liveNote ? `${liveNote.cents > 0 ? "+" : ""}${liveNote.cents}¢` : "—"}
          </div>
          <div className={`text-[11px] ${centsStatus.cls}`}>{centsStatus.label}</div>
        </div>

        <div className="rounded-xl border border-line bg-canvas px-3 py-2.5">
          <div className="text-[11px] text-muted">Tiempo afinado</div>
          <div className="text-sm font-semibold text-emerald-600 dark:text-emerald-400 mt-0.5">
            {inTunePct !== null ? `${inTunePct}%` : "—"}
          </div>
          <div className="text-[11px] text-muted">
            {sampleCount > 0 ? `${sampleCount} muestras` : "Pulsa Mic o Demo"}
          </div>
        </div>
      </div>

      {/* Color legend & tolerance control */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-3 text-xs text-muted">
        <div className="flex flex-wrap items-center gap-4">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-sky-400" />
            Bajo (&lt; -12¢)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
            En centro (±{toleranceCents}¢)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
            Alto (&gt; +12¢)
          </span>
        </div>
        <label className="inline-flex items-center gap-2">
          <span>Banda verde: ±{toleranceCents}¢</span>
          <input
            type="range"
            min={8}
            max={30}
            step={1}
            value={toleranceCents}
            onChange={(e) => setToleranceCents(Number(e.target.value))}
            className="w-24 accent-emerald-500 cursor-pointer"
          />
        </label>
      </div>
    </section>
  );
}
