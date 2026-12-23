import { useCallback, useEffect, useRef, useState } from "react";
import { Play, Pause, Upload, Repeat, BookmarkPlus, Trash2, Music2, RotateCcw } from "lucide-react";
import { midiToFreq, STOP_ALL_AUDIO_EVENT } from "../lib/audio";

interface SectionMarker {
  id: string;
  label: string;
  timeSec: number;
}

function formatTime(sec: number): string {
  const s = Math.max(0, sec);
  const mins = Math.floor(s / 60);
  const rem = s % 60;
  return `${mins}:${rem < 10 ? "0" : ""}${rem.toFixed(1)}`;
}

/** Synthesize a clean built-in II-V-I electric piano AudioBuffer so users can test immediately */
function buildDemoAudioBuffer(ctx: AudioContext): AudioBuffer {
  const sampleRate = ctx.sampleRate;
  const duration = 6.0;
  const length = Math.floor(sampleRate * duration);
  const buf = ctx.createBuffer(1, length, sampleRate);
  const data = buf.getChannelData(0);

  const chords: Array<{ start: number; dur: number; midis: number[] }> = [
    { start: 0.0, dur: 1.95, midis: [50, 53, 57, 60, 64] }, // Dm9
    { start: 2.0, dur: 1.95, midis: [43, 53, 59, 62, 65] }, // G7
    { start: 4.0, dur: 1.95, midis: [48, 52, 55, 59, 62] }  // Cmaj9
  ];

  // Add subtle melody line on top
  const melody: Array<{ start: number; dur: number; midi: number }> = [
    { start: 0.0, dur: 0.45, midi: 69 },
    { start: 0.5, dur: 0.45, midi: 72 },
    { start: 1.0, dur: 0.45, midi: 76 },
    { start: 1.5, dur: 0.45, midi: 74 },
    { start: 2.0, dur: 0.45, midi: 71 },
    { start: 2.5, dur: 0.45, midi: 68 },
    { start: 3.0, dur: 0.45, midi: 65 },
    { start: 3.5, dur: 0.45, midi: 64 },
    { start: 4.0, dur: 1.85, midi: 67 }
  ];

  for (const ch of chords) {
    const startIdx = Math.floor(ch.start * sampleRate);
    const endIdx = Math.min(length, Math.floor((ch.start + ch.dur) * sampleRate));
    for (let i = startIdx; i < endIdx; i++) {
      const t = (i - startIdx) / sampleRate;
      const env = Math.min(1, t / 0.015) * Math.exp(-t * 1.45);
      let s = 0;
      for (const m of ch.midis) {
        const f = midiToFreq(m);
        s += Math.sin(2 * Math.PI * f * t) * 0.14 + Math.sin(2 * Math.PI * f * 2 * t) * 0.04;
      }
      data[i] += s * env * 0.45;
    }
  }

  for (const note of melody) {
    const startIdx = Math.floor(note.start * sampleRate);
    const endIdx = Math.min(length, Math.floor((note.start + note.dur) * sampleRate));
    const f = midiToFreq(note.midi);
    for (let i = startIdx; i < endIdx; i++) {
      const t = (i - startIdx) / sampleRate;
      const env = Math.min(1, t / 0.012) * Math.exp(-t * 2.8);
      data[i] += (Math.sin(2 * Math.PI * f * t) + 0.25 * Math.sin(2 * Math.PI * f * 2 * t)) * env * 0.22;
    }
  }

  // Soft clip safety
  for (let i = 0; i < length; i++) {
    data[i] = Math.max(-0.95, Math.min(0.95, data[i]));
  }
  return buf;
}

export function TranscribeStation() {
  const [fileName, setFileName] = useState<string>("");
  const [duration, setDuration] = useState<number>(0);
  const [currentTime, setCurrentTime] = useState<number>(0);
  const [playing, setPlaying] = useState<boolean>(false);
  const [speed, setSpeed] = useState<number>(1.0); // 0.40 .. 1.50
  const [pitchSemis, setPitchSemis] = useState<number>(0); // -12 .. +12
  const [loopEnabled, setLoopEnabled] = useState<boolean>(true);
  const [loopStart, setLoopStart] = useState<number>(0);
  const [loopEnd, setLoopEnd] = useState<number>(0);
  const [markers, setMarkers] = useState<SectionMarker[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const bufferRef = useRef<AudioBuffer | null>(null);
  const grainTimerRef = useRef<number | null>(null);
  const readPosRef = useRef<number>(0);
  const activeSourcesRef = useRef<AudioBufferSourceNode[]>([]);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const liveParamsRef = useRef({
    speed,
    pitchSemis,
    loopEnabled,
    loopStart,
    loopEnd,
    duration
  });
  liveParamsRef.current = {
    speed,
    pitchSemis,
    loopEnabled,
    loopStart,
    loopEnd,
    duration
  };

  const ensureContext = () => {
    if (!audioCtxRef.current) {
      const AC =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      audioCtxRef.current = new AC();
    }
    if (audioCtxRef.current.state === "suspended") {
      void audioCtxRef.current.resume().catch(() => {});
    }
    return audioCtxRef.current;
  };

  const stopPlayback = useCallback(() => {
    if (grainTimerRef.current !== null) {
      window.clearInterval(grainTimerRef.current);
      grainTimerRef.current = null;
    }
    activeSourcesRef.current.forEach((src) => {
      try {
        src.stop();
        src.disconnect();
      } catch {
        // ignore
      }
    });
    activeSourcesRef.current = [];
    setPlaying(false);
  }, []);

  useEffect(() => {
    const onStop = () => stopPlayback();
    window.addEventListener(STOP_ALL_AUDIO_EVENT, onStop);
    return () => {
      window.removeEventListener(STOP_ALL_AUDIO_EVENT, onStop);
      stopPlayback();
      if (audioCtxRef.current) {
        void audioCtxRef.current.close().catch(() => {});
        audioCtxRef.current = null;
      }
    };
  }, [stopPlayback]);

  // Draw crisp high-DPI waveform canvas
  const drawWaveform = useCallback(() => {
    const canvas = canvasRef.current;
    const buf = bufferRef.current;
    if (!canvas) return;
    const dpr = window.devicePixelRatio || 1;
    const cssW = canvas.clientWidth || 720;
    const cssH = 148;
    canvas.width = Math.floor(cssW * dpr);
    canvas.height = Math.floor(cssH * dpr);

    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, cssW, cssH);

    // Background
    ctx.fillStyle = "#F8FAFC";
    ctx.fillRect(0, 0, cssW, cssH);

    if (!buf) {
      ctx.fillStyle = "#64748B";
      ctx.font = "600 13px Inter, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("Sube un archivo MP3/WAV o carga el bucle demo II–V–I", cssW / 2, cssH / 2 + 4);
      return;
    }

    const dur = buf.duration;
    // Loop region highlight
    if (loopEnabled && loopEnd > loopStart) {
      const x1 = (loopStart / dur) * cssW;
      const x2 = (loopEnd / dur) * cssW;
      ctx.fillStyle = "rgba(30, 58, 138, 0.11)";
      ctx.fillRect(x1, 0, Math.max(2, x2 - x1), cssH);
      ctx.fillStyle = "#1E3A8A";
      ctx.fillRect(x1, 0, 2.5, cssH);
      ctx.fillRect(x2 - 2.5, 0, 2.5, cssH);
    }

    // Center axis
    ctx.strokeStyle = "#CBD5E1";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, cssH / 2);
    ctx.lineTo(cssW, cssH / 2);
    ctx.stroke();

    // Waveform bars
    const channelData = buf.getChannelData(0);
    const barW = 2;
    const gap = 1;
    const numBars = Math.floor(cssW / (barW + gap));
    const step = Math.max(1, Math.floor(channelData.length / numBars));
    const mid = cssH / 2;

    for (let i = 0; i < numBars; i++) {
      let min = 1;
      let max = -1;
      const start = i * step;
      for (let j = 0; j < step; j++) {
        const v = channelData[start + j] ?? 0;
        if (v < min) min = v;
        if (v > max) max = v;
      }
      const x = i * (barW + gap);
      const barTime = (x / cssW) * dur;
      const inLoop = loopEnabled && barTime >= loopStart && barTime <= loopEnd;
      ctx.fillStyle = inLoop ? "#1E3A8A" : "#94A3B8";
      const yTop = mid + min * (mid - 12);
      const yBot = mid + max * (mid - 12);
      ctx.fillRect(x, yTop, barW, Math.max(2, yBot - yTop));
    }

    // Section markers
    markers.forEach((m) => {
      const mx = (m.timeSec / dur) * cssW;
      ctx.strokeStyle = "#D97706";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(mx, 0);
      ctx.lineTo(mx, cssH);
      ctx.stroke();
      ctx.fillStyle = "#B45309";
      ctx.font = "700 10px Inter, sans-serif";
      ctx.fillText(m.label, Math.min(cssW - 36, mx + 3), 13);
    });

    // Playhead
    const px = Math.max(0, Math.min(cssW, (currentTime / dur) * cssW));
    ctx.strokeStyle = "#DC2626";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(px, 0);
    ctx.lineTo(px, cssH);
    ctx.stroke();
  }, [currentTime, loopEnabled, loopStart, loopEnd, markers]);

  useEffect(() => {
    drawWaveform();
  }, [drawWaveform]);

  useEffect(() => {
    const onResize = () => drawWaveform();
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, [drawWaveform]);

  const loadDecodedBuffer = (buf: AudioBuffer, name: string) => {
    stopPlayback();
    bufferRef.current = buf;
    setFileName(name);
    setDuration(buf.duration);
    setCurrentTime(0);
    readPosRef.current = 0;
    setLoopStart(0);
    setLoopEnd(buf.duration);
    setMarkers([]);
    setErrorMsg(null);
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setLoading(true);
    setErrorMsg(null);
    try {
      const ctx = ensureContext();
      const arr = await file.arrayBuffer();
      const buf = await ctx.decodeAudioData(arr);
      loadDecodedBuffer(buf, file.name);
    } catch {
      setErrorMsg("No se pudo decodificar el archivo. Prueba con MP3 o WAV estándar.");
    } finally {
      setLoading(false);
    }
  };

  const handleLoadDemo = () => {
    const ctx = ensureContext();
    const buf = buildDemoAudioBuffer(ctx);
    loadDecodedBuffer(buf, "Demo II–V–I (Dm9 – G7 – Cmaj9).wav");
  };

  /**
   * Overlap-add granular playback: allows independent tempo (speed 0.4–1.5x)
   * and pitch shifting (-12..+12 semitones) in pure Web Audio API.
   */
  const startPlayback = () => {
    const buf = bufferRef.current;
    if (!buf) return;
    stopPlayback();
    const ctx = ensureContext();

    const grainDurSec = 0.085; // 85ms smooth window
    const hopSec = 0.042;      // 50% overlap (42ms interval)

    // Precompute smooth Hann fade curve for click-free crossfading
    const fadeSamples = 64;
    const hann = new Float32Array(fadeSamples);
    for (let i = 0; i < fadeSamples; i++) {
      hann[i] = 0.5 * (1 - Math.cos((Math.PI * i) / (fadeSamples - 1)));
    }
    const hannRev = new Float32Array(fadeSamples);
    for (let i = 0; i < fadeSamples; i++) hannRev[i] = hann[fadeSamples - 1 - i];

    const triggerGrain = () => {
      const p = liveParamsRef.current;
      const b = bufferRef.current;
      if (!b) return;

      const playbackRate = Math.pow(2, p.pitchSemis / 12);
      const now = ctx.currentTime;

      const src = ctx.createBufferSource();
      src.buffer = b;
      src.playbackRate.value = playbackRate;

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.85, now + grainDurSec * 0.45);
      gain.gain.linearRampToValueAtTime(0.0001, now + grainDurSec);

      src.connect(gain);
      gain.connect(ctx.destination);

      const safeOffset = Math.max(0, Math.min(Math.max(0, b.duration - 0.05), readPosRef.current));
      src.start(now, safeOffset, grainDurSec * playbackRate + 0.01);

      activeSourcesRef.current.push(src);
      if (activeSourcesRef.current.length > 8) {
        activeSourcesRef.current.shift();
      }

      readPosRef.current += hopSec * p.speed;

      if (p.loopEnabled && p.loopEnd > p.loopStart + 0.15) {
        if (readPosRef.current >= p.loopEnd) readPosRef.current = p.loopStart;
      } else if (readPosRef.current >= b.duration) {
        readPosRef.current = 0;
      }
      setCurrentTime(readPosRef.current);
    };

    setPlaying(true);
    triggerGrain();
    grainTimerRef.current = window.setInterval(triggerGrain, hopSec * 1000);
  };

  const handleTogglePlay = () => {
    if (playing) stopPlayback();
    else startPlayback();
  };

  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!bufferRef.current || !canvasRef.current) return;
    const rect = canvasRef.current.getBoundingClientRect();
    const frac = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    const t = frac * bufferRef.current.duration;
    readPosRef.current = t;
    setCurrentTime(t);
  };

  const handleAddMarker = () => {
    if (!bufferRef.current) return;
    const id = `m_${Date.now()}`;
    setMarkers((prev) => [
      ...prev,
      { id, label: `S${prev.length + 1}`, timeSec: currentTime }
    ]);
  };

  return (
    <div className="bg-surface border border-line rounded-xl p-5 md:p-6 space-y-5">
      <div className="flex flex-col md:flex-row md:items-start justify-between gap-3 pb-4 border-b border-line">
        <div>
          <h2 className="font-display text-2xl font-semibold text-ink">
            Estación de Transcripción Asistida
          </h2>
          <p className="text-xs text-muted mt-1 max-w-2xl">
            Sube un MP3/WAV, marca un bucle A–B sobre la forma de onda, reduce la velocidad hasta 40% sin alterar la afinación y transporta ±12 semitonos en tiempo real.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <input
            ref={fileInputRef}
            type="file"
            accept="audio/*"
            onChange={handleFileChange}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg bg-canvas border border-line text-ink hover:border-accent/50 cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{loading ? "Cargando..." : "Subir audio"}</span>
          </button>
          <button
            type="button"
            onClick={handleLoadDemo}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg bg-accent-soft text-accent hover:bg-accent hover:text-white cursor-pointer transition-colors"
          >
            <Music2 className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Cargar demo II–V–I</span>
          </button>
        </div>
      </div>

      {errorMsg && (
        <p className="text-xs font-semibold text-red-700 bg-red-50 border border-red-200 px-3 py-2 rounded-lg">
          {errorMsg}
        </p>
      )}

      {/* Waveform Canvas */}
      <div className="space-y-2">
        <div className="flex flex-wrap items-center justify-between text-[11px] font-mono text-muted">
          <span className="font-semibold text-ink truncate max-w-xs">
            {fileName || "Sin audio cargado"}
          </span>
          <span>
            {formatTime(currentTime)} / {formatTime(duration)}
          </span>
        </div>
        <div className="border border-line rounded-xl overflow-hidden bg-canvas">
          <canvas
            ref={canvasRef}
            onClick={handleCanvasClick}
            className="w-full h-[148px] block cursor-crosshair"
            aria-label="Forma de onda interactiva para transcripción"
          />
        </div>
      </div>

      {/* Transport & Loop A-B Controls */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-5 bg-canvas border border-line rounded-xl p-4 flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={!bufferRef.current}
            onClick={handleTogglePlay}
            className={`inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold rounded-lg text-white cursor-pointer disabled:opacity-40 ${
              playing ? "bg-red-600 hover:bg-red-700" : "bg-accent hover:bg-accent/90"
            }`}
          >
            {playing ? (
              <>
                <Pause className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                <span>Pausar</span>
              </>
            ) : (
              <>
                <Play className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                <span>Reproducir</span>
              </>
            )}
          </button>

          <button
            type="button"
            disabled={!bufferRef.current}
            onClick={() => setLoopEnabled((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg border cursor-pointer disabled:opacity-40 ${
              loopEnabled
                ? "bg-accent text-white border-accent"
                : "bg-surface text-muted border-line"
            }`}
          >
            <Repeat className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Bucle A–B</span>
          </button>

          <button
            type="button"
            disabled={!bufferRef.current}
            onClick={() => setLoopStart(Math.min(currentTime, Math.max(0, loopEnd - 0.2)))}
            className="px-2.5 py-2 text-xs font-mono font-semibold rounded-lg bg-surface border border-line hover:border-accent/40 cursor-pointer disabled:opacity-40"
          >
            A: {formatTime(loopStart)}
          </button>

          <button
            type="button"
            disabled={!bufferRef.current}
            onClick={() => setLoopEnd(Math.max(currentTime, Math.min(duration, loopStart + 0.2)))}
            className="px-2.5 py-2 text-xs font-mono font-semibold rounded-lg bg-surface border border-line hover:border-accent/40 cursor-pointer disabled:opacity-40"
          >
            B: {formatTime(loopEnd)}
          </button>

          <button
            type="button"
            disabled={!bufferRef.current}
            onClick={handleAddMarker}
            title="Guardar marcador de sección en la posición actual"
            className="inline-flex items-center gap-1 px-2.5 py-2 text-xs font-semibold rounded-lg bg-surface border border-line hover:border-amber-500 text-amber-700 cursor-pointer disabled:opacity-40"
          >
            <BookmarkPlus className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Marcar</span>
          </button>
        </div>

        {/* Independent Speed & Pitch Shift */}
        <div className="lg:col-span-7 bg-canvas border border-line rounded-xl p-4 grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-ink">Velocidad (sin alterar tono)</span>
              <span className="font-mono font-bold text-accent">{Math.round(speed * 100)}%</span>
            </div>
            <input
              type="range"
              aria-label="Velocidad de reproducción"
              min={0.4}
              max={1.5}
              step={0.05}
              value={speed}
              onChange={(e) => setSpeed(Number(e.target.value))}
              className="w-full accent-blue-800 cursor-pointer"
            />
            <div className="flex items-center gap-1.5">
              {[0.5, 0.75, 1.0, 1.25].map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setSpeed(s)}
                  className={`px-2 py-0.5 text-[10px] font-mono font-semibold rounded border cursor-pointer ${
                    Math.abs(speed - s) < 0.01
                      ? "bg-accent text-white border-accent"
                      : "bg-surface text-muted border-line"
                  }`}
                >
                  {Math.round(s * 100)}%
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-ink">Transporte (Pitch Shift)</span>
              <span className="font-mono font-bold text-amber-700">
                {pitchSemis > 0 ? `+${pitchSemis}` : pitchSemis} st
              </span>
            </div>
            <input
              type="range"
              aria-label="Transporte en semitonos"
              min={-12}
              max={12}
              step={1}
              value={pitchSemis}
              onChange={(e) => setPitchSemis(Number(e.target.value))}
              className="w-full accent-amber-700 cursor-pointer"
            />
            <div className="flex items-center gap-1.5">
              {[-5, -2, 0, 2, 5].map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setPitchSemis(st)}
                  className={`px-2 py-0.5 text-[10px] font-mono font-semibold rounded border cursor-pointer ${
                    pitchSemis === st
                      ? "bg-amber-700 text-white border-amber-700"
                      : "bg-surface text-muted border-line"
                  }`}
                >
                  {st > 0 ? `+${st}` : st}
                </button>
              ))}
              <button
                type="button"
                onClick={() => {
                  setSpeed(1);
                  setPitchSemis(0);
                }}
                title="Resetear velocidad y tono"
                className="ml-auto p-1 text-muted hover:text-ink cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Saved section markers */}
      {markers.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 pt-1">
          <span className="text-[11px] font-semibold text-muted">Marcadores:</span>
          {markers.map((m) => (
            <div
              key={m.id}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-amber-50 border border-amber-200 text-xs font-mono text-amber-800"
            >
              <button
                type="button"
                onClick={() => {
                  readPosRef.current = m.timeSec;
                  setCurrentTime(m.timeSec);
                }}
                className="cursor-pointer font-semibold hover:underline"
              >
                {m.label} ({formatTime(m.timeSec)})
              </button>
              <button
                type="button"
                onClick={() => setMarkers((prev) => prev.filter((x) => x.id !== m.id))}
                aria-label={`Eliminar marcador ${m.label}`}
                className="text-amber-600 hover:text-red-600 cursor-pointer"
              >
                <Trash2 className="w-3 h-3" aria-hidden="true" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
