import { useCallback, useEffect, useRef, useState } from "react";
import { Layers, Play, Square, Upload, Volume2, VolumeX } from "lucide-react";
import { midiToFreq } from "../lib/audio";
import { buildJazzTrioPlan } from "../lib/walkingBassGenerator";

type StemId = "drums" | "bass" | "piano" | "melody";

interface StemState {
  id: StemId;
  label: string;
  color: string;
  volume: number;
  muted: boolean;
  solo: boolean;
  fileName: string;
}

const INITIAL_STEMS: StemState[] = [
  { id: "drums", label: "Batería", color: "#38bdf8", volume: 0.85, muted: false, solo: false, fileName: "Demo Swing Ride + Kick" },
  { id: "bass", label: "Bajo", color: "#34d399", volume: 0.9, muted: false, solo: false, fileName: "Demo Walking Bass" },
  { id: "piano", label: "Piano", color: "#a78bfa", volume: 0.72, muted: false, solo: false, fileName: "Demo Rootless Comping" },
  { id: "melody", label: "Melodía", color: "#fbbf24", volume: 0.78, muted: false, solo: false, fileName: "Demo Guía Melódica" }
];

const DEMO_BPM = 116;

/** Renders 4 aligned synthetic AudioBuffers (4-bar jazz II–V–I–VI) via OfflineAudioContext */
async function synthesizeDemoStems(): Promise<{ buffers: Record<StemId, AudioBuffer>; duration: number }> {
  const sampleRate = 44100;
  const beatSec = 60 / DEMO_BPM;
  const bars = 4;
  const duration = bars * 4 * beatSec;
  const length = Math.ceil(sampleRate * duration);

  const plan = buildJazzTrioPlan("Dm9 | G13 | Cmaj9 | A7alt");

  const renderBuffer = async (fn: (ctx: OfflineAudioContext) => void) => {
    const off = new OfflineAudioContext(1, length, sampleRate);
    fn(off);
    return off.startRendering();
  };

  // 1. Drums stem (ride + soft kick + hi-hat on 2 & 4)
  const drums = await renderBuffer((ctx) => {
    for (let b = 0; b < bars * 4; b++) {
      const t = b * beatSec;
      // Soft kick on 1 & 3
      if (b % 2 === 0) {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.frequency.setValueAtTime(118, t);
        osc.frequency.exponentialRampToValueAtTime(42, t + 0.14);
        g.gain.setValueAtTime(0.32, t);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.18);
        osc.connect(g);
        g.connect(ctx.destination);
        osc.start(t);
        osc.stop(t + 0.2);
      }
      // Ride cymbal pulse + swing skip note on 2 & 4
      const hitNoise = (when: number, amp: number, dur: number, freq: number) => {
        const nLen = Math.floor(sampleRate * dur);
        const buf = ctx.createBuffer(1, nLen, sampleRate);
        const data = buf.getChannelData(0);
        for (let i = 0; i < nLen; i++) data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (nLen * 0.28));
        const src = ctx.createBufferSource();
        src.buffer = buf;
        const hp = ctx.createBiquadFilter();
        hp.type = "highpass";
        hp.frequency.setValueAtTime(freq, when);
        const g = ctx.createGain();
        g.gain.setValueAtTime(amp, when);
        src.connect(hp);
        hp.connect(g);
        g.connect(ctx.destination);
        src.start(when);
      };
      hitNoise(t, b % 2 === 1 ? 0.18 : 0.11, 0.16, 4800);
      if (b % 2 === 1) {
        hitNoise(t + beatSec * 0.66, 0.1, 0.11, 5600);
        hitNoise(t, 0.14, 0.06, 7200); // hi-hat chick
      }
    }
  });

  // 2. Walking Bass stem
  const bass = await renderBuffer((ctx) => {
    plan.forEach((bar, barIdx) => {
      bar.bassLine.forEach((midi, beatIdx) => {
        const t = (barIdx * 4 + beatIdx) * beatSec;
        const osc = ctx.createOscillator();
        osc.type = "triangle";
        osc.frequency.setValueAtTime(midiToFreq(midi), t);
        const lp = ctx.createBiquadFilter();
        lp.type = "lowpass";
        lp.frequency.setValueAtTime(620, t);
        lp.frequency.exponentialRampToValueAtTime(220, t + beatSec * 0.85);
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(0.45, t + 0.015);
        g.gain.exponentialRampToValueAtTime(0.0001, t + beatSec * 0.9);
        osc.connect(lp);
        lp.connect(g);
        g.connect(ctx.destination);
        osc.start(t);
        osc.stop(t + beatSec);
      });
    });
  });

  // 3. Piano Comping stem
  const piano = await renderBuffer((ctx) => {
    plan.forEach((bar, barIdx) => {
      const hits = [0, 1.66];
      hits.forEach((offsetBeats, hi) => {
        const t = (barIdx * 4 + offsetBeats) * beatSec;
        const dur = hi === 0 ? beatSec * 1.15 : beatSec * 0.85;
        bar.compingVoicing.forEach((midi) => {
          const osc = ctx.createOscillator();
          osc.type = "sine";
          osc.frequency.setValueAtTime(midiToFreq(midi), t);
          const g = ctx.createGain();
          g.gain.setValueAtTime(0.0001, t);
          g.gain.linearRampToValueAtTime(0.11, t + 0.018);
          g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
          osc.connect(g);
          g.connect(ctx.destination);
          osc.start(t);
          osc.stop(t + dur + 0.05);
        });
      });
    });
  });

  // 4. Melody guide stem
  const melodyNotes: Array<{ beat: number; midi: number; len: number }> = [
    { beat: 0, midi: 74, len: 1.5 },
    { beat: 1.66, midi: 72, len: 0.7 },
    { beat: 2.5, midi: 69, len: 1.2 },
    { beat: 4, midi: 71, len: 1.0 },
    { beat: 5, midi: 74, len: 0.8 },
    { beat: 6, midi: 77, len: 1.6 },
    { beat: 8, midi: 76, len: 2.2 },
    { beat: 10.66, midi: 74, len: 1.0 },
    { beat: 12, midi: 73, len: 1.4 },
    { beat: 14, midi: 70, len: 1.5 }
  ];
  const melody = await renderBuffer((ctx) => {
    melodyNotes.forEach((n) => {
      const t = n.beat * beatSec;
      const dur = n.len * beatSec;
      const osc = ctx.createOscillator();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(midiToFreq(n.midi), t);
      const lp = ctx.createBiquadFilter();
      lp.type = "lowpass";
      lp.frequency.setValueAtTime(2200, t);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.24, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      osc.connect(lp);
      lp.connect(g);
      g.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + dur + 0.04);
    });
  });

  return { buffers: { drums, bass, piano, melody }, duration };
}

function WaveformStrip({
  buffer,
  color,
  progress,
  loopStartRatio,
  loopEndRatio
}: {
  buffer: AudioBuffer | null;
  color: string;
  progress: number;
  loopStartRatio: number;
  loopEndRatio: number;
}) {
  const ref = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const w = 360;
    const h = 40;
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }

    ctx.fillStyle = "#0f172a";
    ctx.fillRect(0, 0, w, h);

    // Loop highlight
    const lx1 = loopStartRatio * w;
    const lx2 = loopEndRatio * w;
    ctx.fillStyle = "rgba(255,255,255,0.08)";
    ctx.fillRect(lx1, 0, Math.max(2, lx2 - lx1), h);

    if (buffer) {
      const data = buffer.getChannelData(0);
      const step = Math.max(1, Math.floor(data.length / w));
      ctx.fillStyle = color;
      for (let x = 0; x < w; x++) {
        let peak = 0;
        const start = x * step;
        for (let i = 0; i < step; i += 8) {
          const v = Math.abs(data[start + i] ?? 0);
          if (v > peak) peak = v;
        }
        const barH = Math.max(2, peak * (h - 6));
        ctx.fillRect(x, (h - barH) / 2, 1, barH);
      }
    }

    // Playhead
    const px = progress * w;
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(px - 0.8, 0, 1.6, h);
  }, [buffer, color, progress, loopStartRatio, loopEndRatio]);

  return <canvas ref={ref} className="w-full h-10 rounded-lg border border-slate-800 block" />;
}

export function StemMixerPanel() {
  const [stems, setStems] = useState<StemState[]>(INITIAL_STEMS);
  const [ready, setReady] = useState(false);
  const [loading, setLoading] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [duration, setDuration] = useState(8);
  const [playheadSec, setPlayheadSec] = useState(0);
  const [playbackRate, setPlaybackRate] = useState(1.0);
  const [loopA, setLoopA] = useState(0);
  const [loopB, setLoopB] = useState(1); // normalized 0..1

  const audioCtxRef = useRef<AudioContext | null>(null);
  const buffersRef = useRef<Record<StemId, AudioBuffer | null>>({
    drums: null,
    bass: null,
    piano: null,
    melody: null
  });
  const activeSourcesRef = useRef<AudioBufferSourceNode[]>([]);
  const gainNodesRef = useRef<Record<StemId, GainNode | null>>({
    drums: null,
    bass: null,
    piano: null,
    melody: null
  });
  const rafRef = useRef<number | null>(null);
  const transportRef = useRef({
    startAudioTime: 0,
    startOffsetSec: 0,
    rate: 1.0,
    duration: 8,
    loopStartSec: 0,
    loopEndSec: 8,
    playing: false
  });
  const stemsRef = useRef(stems);
  useEffect(() => {
    stemsRef.current = stems;
  }, [stems]);

  const computeEffectiveGain = (stem: StemState, all: StemState[]) => {
    const anySolo = all.some((s) => s.solo);
    if (anySolo) return stem.solo ? stem.volume : 0;
    return stem.muted ? 0 : stem.volume;
  };

  // Smoothly apply mute/solo/volume changes while playing
  useEffect(() => {
    const ctx = audioCtxRef.current;
    if (!ctx) return;
    stems.forEach((s) => {
      const node = gainNodesRef.current[s.id];
      if (node) {
        node.gain.setTargetAtTime(computeEffectiveGain(s, stems), ctx.currentTime, 0.015);
      }
    });
  }, [stems]);

  const stopSourcesOnly = useCallback(() => {
    activeSourcesRef.current.forEach((src) => {
      try {
        src.stop();
        src.disconnect();
      } catch {
        // ignore
      }
    });
    activeSourcesRef.current = [];
  }, []);

  const stop = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    stopSourcesOnly();
    transportRef.current.playing = false;
    setIsPlaying(false);
    setPlayheadSec(loopA * duration);
  }, [duration, loopA, stopSourcesOnly]);

  const launchFrom = useCallback(
    (offsetSec: number, rate: number) => {
      const ctx = audioCtxRef.current;
      if (!ctx) return;
      stopSourcesOnly();

      const when = ctx.currentTime + 0.04;
      const newSources: AudioBufferSourceNode[] = [];
      const allStems = stemsRef.current;

      allStems.forEach((s) => {
        const buf = buffersRef.current[s.id];
        if (!buf) return;
        const src = ctx.createBufferSource();
        src.buffer = buf;
        src.playbackRate.setValueAtTime(rate, when);

        const g = ctx.createGain();
        g.gain.setValueAtTime(computeEffectiveGain(s, allStems), when);
        gainNodesRef.current[s.id] = g;

        src.connect(g);
        g.connect(ctx.destination);
        const safeOffset = Math.max(0, Math.min(buf.duration - 0.05, offsetSec));
        src.start(when, safeOffset);
        newSources.push(src);
      });

      activeSourcesRef.current = newSources;
      transportRef.current.startAudioTime = when;
      transportRef.current.startOffsetSec = offsetSec;
      transportRef.current.rate = rate;
      transportRef.current.playing = true;
    },
    [stopSourcesOnly]
  );

  const ensureDemoLoaded = useCallback(async () => {
    if (!audioCtxRef.current) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      audioCtxRef.current = new AudioCtx();
    }
    if (audioCtxRef.current.state === "suspended") {
      await audioCtxRef.current.resume().catch(() => {});
    }
    if (ready) return true;
    setLoading(true);
    try {
      const { buffers, duration: dur } = await synthesizeDemoStems();
      buffersRef.current = buffers;
      setDuration(dur);
      transportRef.current.duration = dur;
      transportRef.current.loopStartSec = loopA * dur;
      transportRef.current.loopEndSec = loopB * dur;
      setReady(true);
      return true;
    } finally {
      setLoading(false);
    }
  }, [loopA, loopB, ready]);

  useEffect(() => {
    transportRef.current.loopStartSec = loopA * duration;
    transportRef.current.loopEndSec = Math.max(loopA * duration + 0.5, loopB * duration);
  }, [loopA, loopB, duration]);

  const start = useCallback(async () => {
    const ok = await ensureDemoLoaded();
    if (!ok || !audioCtxRef.current) return;

    const startOffset = loopA * transportRef.current.duration;
    launchFrom(startOffset, playbackRate);
    setIsPlaying(true);

    const tick = () => {
      const tr = transportRef.current;
      const ctx = audioCtxRef.current;
      if (!tr.playing || !ctx) return;

      const elapsed = Math.max(0, (ctx.currentTime - tr.startAudioTime) * tr.rate);
      const cur = tr.startOffsetSec + elapsed;
      if (cur >= tr.loopEndSec) {
        launchFrom(tr.loopStartSec, tr.rate);
        setPlayheadSec(tr.loopStartSec);
      } else {
        setPlayheadSec(cur);
      }
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
  }, [ensureDemoLoaded, launchFrom, loopA, playbackRate]);

  // Update speed live without breaking sync
  useEffect(() => {
    if (!isPlaying || !audioCtxRef.current) return;
    const tr = transportRef.current;
    const elapsed = Math.max(0, (audioCtxRef.current.currentTime - tr.startAudioTime) * tr.rate);
    const cur = Math.min(tr.loopEndSec - 0.1, tr.startOffsetSec + elapsed);
    launchFrom(cur, playbackRate);
  }, [playbackRate, isPlaying, launchFrom]);

  useEffect(() => {
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
      stopSourcesOnly();
      if (audioCtxRef.current) {
        void audioCtxRef.current.close().catch(() => {});
        audioCtxRef.current = null;
      }
    };
  }, [stopSourcesOnly]);

  const handleUploadStem = async (stemId: StemId, file: File | null) => {
    if (!file) return;
    await ensureDemoLoaded();
    const ctx = audioCtxRef.current;
    if (!ctx) return;
    const arr = await file.arrayBuffer();
    const decoded = await ctx.decodeAudioData(arr.slice(0));
    buffersRef.current[stemId] = decoded;
    if (decoded.duration > duration) {
      setDuration(decoded.duration);
      transportRef.current.duration = decoded.duration;
    }
    setStems((prev) =>
      prev.map((s) => (s.id === stemId ? { ...s, fileName: file.name } : s))
    );
  };

  const progress = duration > 0 ? Math.max(0, Math.min(1, playheadSec / duration)) : 0;

  return (
    <section className="rounded-2xl border border-line bg-surface p-5 shadow-xs space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="text-base font-semibold text-ink inline-flex items-center gap-2">
            <Layers className="h-4 w-4 text-accent" />
            Cabina Multipista (Mixer de Stems con Bucle A–B)
          </h3>
          <p className="text-xs text-muted mt-0.5">
            Mezcla sincronizada en Web Audio API con Mute/Solo sin clics, control de velocidad y loop A–B. Incluye demo II–V–I–VI generada al instante o carga tus propios stems locales.
          </p>
        </div>

        <button
          type="button"
          disabled={loading}
          onClick={() => (isPlaying ? stop() : void start())}
          className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold cursor-pointer transition ${
            isPlaying ? "bg-rose-600 text-white hover:bg-rose-700" : "bg-accent text-white hover:opacity-90"
          }`}
        >
          {isPlaying ? <Square className="h-3.5 w-3.5 fill-current" /> : <Play className="h-3.5 w-3.5 fill-current" />}
          {loading ? "Generando stems..." : isPlaying ? "Detener Mixer" : "Reproducir Stems"}
        </button>
      </div>

      {/* Global Speed & A–B Loop Controls */}
      <div className="grid gap-3 md:grid-cols-3 rounded-xl border border-line bg-canvas p-3.5 text-xs">
        <label className="space-y-1">
          <div className="flex justify-between text-muted">
            <span>Velocidad</span>
            <span className="font-mono text-ink font-semibold">{Math.round(playbackRate * 100)}%</span>
          </div>
          <input
            type="range"
            min={0.5}
            max={1.5}
            step={0.05}
            value={playbackRate}
            onChange={(e) => setPlaybackRate(Number(e.target.value))}
            className="w-full accent-indigo-500 cursor-pointer"
          />
        </label>

        <label className="space-y-1">
          <div className="flex justify-between text-muted">
            <span>Inicio Bucle A</span>
            <span className="font-mono text-ink">{(loopA * duration).toFixed(1)}s</span>
          </div>
          <input
            type="range"
            min={0}
            max={Math.max(0.05, loopB - 0.1)}
            step={0.02}
            value={loopA}
            onChange={(e) => setLoopA(Number(e.target.value))}
            className="w-full accent-emerald-500 cursor-pointer"
          />
        </label>

        <label className="space-y-1">
          <div className="flex justify-between text-muted">
            <span>Fin Bucle B</span>
            <span className="font-mono text-ink">{(loopB * duration).toFixed(1)}s</span>
          </div>
          <input
            type="range"
            min={Math.min(0.95, loopA + 0.1)}
            max={1}
            step={0.02}
            value={loopB}
            onChange={(e) => setLoopB(Number(e.target.value))}
            className="w-full accent-amber-500 cursor-pointer"
          />
        </label>
      </div>

      {/* Stem Tracks */}
      <div className="space-y-2.5">
        {stems.map((stem) => (
          <div
            key={stem.id}
            className="grid gap-3 md:grid-cols-[180px_1fr_auto] items-center rounded-xl border border-line bg-canvas p-3"
          >
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-full shrink-0" style={{ backgroundColor: stem.color }} />
                <span className="text-sm font-semibold text-ink">{stem.label}</span>
              </div>
              <div className="text-[11px] text-muted truncate">{stem.fileName}</div>
            </div>

            <WaveformStrip
              buffer={buffersRef.current[stem.id]}
              color={stem.color}
              progress={progress}
              loopStartRatio={loopA}
              loopEndRatio={loopB}
            />

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  setStems((prev) =>
                    prev.map((s) => (s.id === stem.id ? { ...s, muted: !s.muted } : s))
                  )
                }
                className={`rounded-md border px-2 py-1 text-xs font-bold cursor-pointer transition ${
                  stem.muted
                    ? "border-rose-500 bg-rose-500 text-white"
                    : "border-line bg-surface text-muted hover:text-ink"
                }`}
                title="Silenciar pista (Mute)"
              >
                M
              </button>
              <button
                type="button"
                onClick={() =>
                  setStems((prev) =>
                    prev.map((s) => (s.id === stem.id ? { ...s, solo: !s.solo } : s))
                  )
                }
                className={`rounded-md border px-2 py-1 text-xs font-bold cursor-pointer transition ${
                  stem.solo
                    ? "border-amber-500 bg-amber-400 text-slate-950"
                    : "border-line bg-surface text-muted hover:text-ink"
                }`}
                title="Escuchar solo esta pista (Solo)"
              >
                S
              </button>

              <div className="inline-flex items-center gap-1.5">
                {stem.muted ? (
                  <VolumeX className="h-3.5 w-3.5 text-rose-500" />
                ) : (
                  <Volume2 className="h-3.5 w-3.5 text-muted" />
                )}
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.02}
                  value={stem.volume}
                  onChange={(e) => {
                    const v = Number(e.target.value);
                    setStems((prev) =>
                      prev.map((s) => (s.id === stem.id ? { ...s, volume: v } : s))
                    );
                  }}
                  className="w-20 accent-indigo-500 cursor-pointer"
                  aria-label={`Volumen ${stem.label}`}
                />
              </div>

              <label
                className="inline-flex items-center gap-1 rounded-md border border-line bg-subtle px-2 py-1 text-[11px] text-ink hover:bg-surface cursor-pointer"
                title="Cargar audio local para esta pista"
              >
                <Upload className="h-3 w-3" />
                <span className="hidden sm:inline">Audio</span>
                <input
                  type="file"
                  accept="audio/*"
                  className="hidden"
                  onChange={(e) => void handleUploadStem(stem.id, e.target.files?.[0] ?? null)}
                />
              </label>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
