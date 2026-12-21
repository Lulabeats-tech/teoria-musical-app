import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { CheckCircle2, Play, Sliders, Square, XCircle } from "lucide-react";
import { STORAGE_KEYS, STORAGE_SYNC_EVENTS } from "../lib/storage";

interface EqBand {
  id: string;
  freq: number;
  label: string;
  role: string;
  level: 1 | 2;
}

const EQ_BANDS: EqBand[] = [
  { id: "125", freq: 125, label: "125 Hz", role: "Graves / Cuerpo bajo", level: 1 },
  { id: "250", freq: 250, label: "250 Hz", role: "Calidez / Posible barro", level: 2 },
  { id: "500", freq: 500, label: "500 Hz", role: "Caja / Medios graves", level: 1 },
  { id: "1k", freq: 1000, label: "1 kHz", role: "Medios nasales / Ataque", level: 2 },
  { id: "2k", freq: 2000, label: "2 kHz", role: "Presencia / Definición", level: 1 },
  { id: "4k", freq: 4000, label: "4 kHz", role: "Claridad / Púa / Mordida", level: 2 },
  { id: "6k", freq: 6000, label: "6 kHz", role: "Brillo / Presencia alta", level: 1 },
  { id: "8k", freq: 8000, label: "8 kHz", role: "Aire / Platillos", level: 2 }
];

const STATS_KEY = STORAGE_KEYS.EQ_EAR;

interface EqStats {
  correct: number;
  total: number;
  streak: number;
}

function loadEqStats(): EqStats {
  try {
    const raw = localStorage.getItem(STATS_KEY);
    if (raw) {
      const p = JSON.parse(raw) as Partial<EqStats>;
      return {
        correct: Number(p.correct) || 0,
        total: Number(p.total) || 0,
        streak: Number(p.streak) || 0
      };
    }
  } catch {
    // ignore
  }
  return { correct: 0, total: 0, streak: 0 };
}

/** Paul Kellet's 7-stage pink noise generator (-3dB/oct) into an AudioBuffer */
function createPinkNoiseBuffer(ctx: AudioContext, seconds = 4): AudioBuffer {
  const len = ctx.sampleRate * seconds;
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const out = buf.getChannelData(0);
  let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
  for (let i = 0; i < len; i++) {
    const white = Math.random() * 2 - 1;
    b0 = 0.99886 * b0 + white * 0.0555179;
    b1 = 0.99332 * b1 + white * 0.0750759;
    b2 = 0.96900 * b2 + white * 0.1538520;
    b3 = 0.86650 * b3 + white * 0.3104856;
    b4 = 0.55000 * b4 + white * 0.5329522;
    b5 = -0.7616 * b5 - white * 0.0168980;
    out[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.045;
    b6 = white * 0.115926;
  }
  return buf;
}

export function FrequencyEarTrainer() {
  const [level, setLevel] = useState<1 | 2>(1);
  const [sourceType, setSourceType] = useState<"pink" | "chord">("pink");
  const [gainMode, setGainMode] = useState<"boost" | "cut" | "mixed">("boost");
  const [eqEnabled, setEqEnabled] = useState<boolean>(true);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [stats, setStats] = useState<EqStats>(loadEqStats);

  const bands = useMemo(
    () => (level === 1 ? EQ_BANDS.filter((b) => b.level === 1) : EQ_BANDS),
    [level]
  );

  const [target, setTarget] = useState<{ band: EqBand; gainDb: number }>(() => ({
    band: EQ_BANDS[0],
    gainDb: 9
  }));
  const [pickedId, setPickedId] = useState<string | null>(null);

  const audioCtxRef = useRef<AudioContext | null>(null);
  const filterRef = useRef<BiquadFilterNode | null>(null);
  const stopSourceRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(STATS_KEY, JSON.stringify(stats));
    } catch {
      // ignore
    }
  }, [stats]);

  useEffect(() => {
    const onRestore = () => setStats(loadEqStats());
    window.addEventListener(STORAGE_SYNC_EVENTS.BACKUP_RESTORED, onRestore);
    return () => window.removeEventListener(STORAGE_SYNC_EVENTS.BACKUP_RESTORED, onRestore);
  }, []);

  const pickNextQuestion = useCallback(
    (nextBands = bands, nextGainMode = gainMode) => {
      const band = nextBands[Math.floor(Math.random() * nextBands.length)] ?? nextBands[0];
      const mag = level === 1 ? 9 : 7.5;
      const sign =
        nextGainMode === "boost"
          ? 1
          : nextGainMode === "cut"
          ? -1
          : Math.random() < 0.5
          ? 1
          : -1;
      setTarget({ band, gainDb: sign * mag });
      setPickedId(null);
    },
    [bands, gainMode, level]
  );

  const stopAudio = useCallback(() => {
    stopSourceRef.current?.();
    stopSourceRef.current = null;
    setIsPlaying(false);
  }, []);

  const startAudio = useCallback(() => {
    stopAudio();
    if (!audioCtxRef.current) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      audioCtxRef.current = new AudioCtx();
    }
    const ctx = audioCtxRef.current;
    if (ctx.state === "suspended") void ctx.resume().catch(() => {});

    const filter = ctx.createBiquadFilter();
    filter.type = "peaking";
    filter.frequency.setValueAtTime(target.band.freq, ctx.currentTime);
    filter.Q.setValueAtTime(level === 1 ? 1.7 : 2.3, ctx.currentTime);
    filter.gain.setValueAtTime(eqEnabled ? target.gainDb : 0, ctx.currentTime);

    const master = ctx.createGain();
    master.gain.setValueAtTime(0.45, ctx.currentTime);

    filter.connect(master);
    master.connect(ctx.destination);
    filterRef.current = filter;

    if (sourceType === "pink") {
      const src = ctx.createBufferSource();
      src.buffer = createPinkNoiseBuffer(ctx, 4);
      src.loop = true;
      src.connect(filter);
      src.start();
      stopSourceRef.current = () => {
        try {
          src.stop();
          src.disconnect();
        } catch {
          // ignore
        }
      };
    } else {
      // Rich harmonic Cmaj9 pad (sawtooth softened through gentle pre-filter)
      const preFilter = ctx.createBiquadFilter();
      preFilter.type = "lowpass";
      preFilter.frequency.setValueAtTime(7500, ctx.currentTime);
      preFilter.connect(filter);
      const freqs = [130.81, 196.0, 246.94, 293.66, 329.63];
      const oscs = freqs.map((f) => {
        const osc = ctx.createOscillator();
        osc.type = "sawtooth";
        osc.frequency.setValueAtTime(f, ctx.currentTime);
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.055, ctx.currentTime);
        osc.connect(g);
        g.connect(preFilter);
        osc.start();
        return osc;
      });
      stopSourceRef.current = () => {
        oscs.forEach((o) => {
          try {
            o.stop();
            o.disconnect();
          } catch {
            // ignore
          }
        });
      };
    }

    setIsPlaying(true);
  }, [eqEnabled, level, sourceType, stopAudio, target.band.freq, target.gainDb]);

  // Smoothly update BiquadFilterNode on A/B bypass or new question while playing
  useEffect(() => {
    const ctx = audioCtxRef.current;
    const f = filterRef.current;
    if (!ctx || !f) return;
    f.frequency.setTargetAtTime(target.band.freq, ctx.currentTime, 0.02);
    f.Q.setTargetAtTime(level === 1 ? 1.7 : 2.3, ctx.currentTime, 0.02);
    f.gain.setTargetAtTime(eqEnabled ? target.gainDb : 0, ctx.currentTime, 0.015);
  }, [eqEnabled, level, target]);

  // Restart source cleanly if sourceType changes while playing
  useEffect(() => {
    if (isPlaying) {
      startAudio();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sourceType]);

  useEffect(() => {
    return () => {
      stopAudio();
      if (audioCtxRef.current) {
        void audioCtxRef.current.close().catch(() => {});
        audioCtxRef.current = null;
      }
    };
  }, [stopAudio]);

  const handleAnswer = (band: EqBand) => {
    if (pickedId) return;
    setPickedId(band.id);
    const ok = band.id === target.band.id;
    setStats((prev) => ({
      correct: prev.correct + (ok ? 1 : 0),
      total: prev.total + 1,
      streak: ok ? prev.streak + 1 : 0
    }));
  };

  const accuracy = stats.total > 0 ? Math.round((stats.correct / stats.total) * 100) : 0;

  return (
    <section className="rounded-2xl border border-line bg-surface p-5 shadow-xs space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="text-base font-semibold text-ink inline-flex items-center gap-2">
            <Sliders className="h-4 w-4 text-accent" />
            Entrenador de Oído Tímbrico y Frecuencias (EQ)
          </h3>
          <p className="text-xs text-muted mt-0.5">
            Conmuta entre <strong>Original Plano (Bypass)</strong> y <strong>Con EQ ({target.gainDb > 0 ? `+${target.gainDb}` : target.gainDb} dB)</strong> mediante un filtro paramétrico Web Audio para entrenar percepción de bandas.
          </p>
        </div>

        <div className="flex items-center gap-2 text-xs font-mono">
          <span className="rounded-lg border border-line bg-canvas px-2.5 py-1 text-ink">
            Precisión: <strong>{accuracy}%</strong> ({stats.correct}/{stats.total})
          </span>
          <span className="rounded-lg border border-line bg-canvas px-2.5 py-1 text-emerald-600 dark:text-emerald-400">
            Racha: <strong>{stats.streak}</strong>
          </span>
        </div>
      </div>

      {/* Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-4 text-xs">
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-lg border border-line bg-canvas p-0.5">
            <button
              type="button"
              onClick={() => {
                setLevel(1);
                pickNextQuestion(EQ_BANDS.filter((b) => b.level === 1), gainMode);
              }}
              className={`rounded-md px-2.5 py-1 font-medium cursor-pointer ${
                level === 1 ? "bg-accent text-white" : "text-muted hover:text-ink"
              }`}
            >
              4 Bandas (Básico)
            </button>
            <button
              type="button"
              onClick={() => {
                setLevel(2);
                pickNextQuestion(EQ_BANDS, gainMode);
              }}
              className={`rounded-md px-2.5 py-1 font-medium cursor-pointer ${
                level === 2 ? "bg-accent text-white" : "text-muted hover:text-ink"
              }`}
            >
              8 Bandas (Mezcla)
            </button>
          </div>

          <div className="inline-flex rounded-lg border border-line bg-canvas p-0.5">
            <button
              type="button"
              onClick={() => setSourceType("pink")}
              className={`rounded-md px-2.5 py-1 font-medium cursor-pointer ${
                sourceType === "pink" ? "bg-accent text-white" : "text-muted hover:text-ink"
              }`}
            >
              Ruido Rosa
            </button>
            <button
              type="button"
              onClick={() => setSourceType("chord")}
              className={`rounded-md px-2.5 py-1 font-medium cursor-pointer ${
                sourceType === "chord" ? "bg-accent text-white" : "text-muted hover:text-ink"
              }`}
            >
              Acorde Rico
            </button>
          </div>

          <select
            value={gainMode}
            onChange={(e) => {
              const gm = e.target.value as "boost" | "cut" | "mixed";
              setGainMode(gm);
              pickNextQuestion(bands, gm);
            }}
            className="rounded-lg border border-line bg-canvas px-2.5 py-1.5 text-xs text-ink"
          >
            <option value="boost">Solo realces (+dB)</option>
            <option value="cut">Solo cortes (−dB)</option>
            <option value="mixed">Mixto (+ / −)</option>
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => (isPlaying ? stopAudio() : startAudio())}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 font-semibold cursor-pointer transition ${
              isPlaying ? "bg-rose-600 text-white hover:bg-rose-700" : "bg-accent text-white hover:opacity-90"
            }`}
          >
            {isPlaying ? <Square className="h-3.5 w-3.5 fill-current" /> : <Play className="h-3.5 w-3.5 fill-current" />}
            {isPlaying ? "Silenciar" : "Iniciar Audio"}
          </button>

          <button
            type="button"
            onClick={() => setEqEnabled((v) => !v)}
            className={`rounded-lg border px-3 py-2 font-semibold cursor-pointer transition ${
              eqEnabled
                ? "border-amber-500 bg-amber-500/15 text-amber-800 dark:text-amber-300"
                : "border-emerald-500 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
            }`}
          >
            {eqEnabled
              ? `EQ ACTIVA (${target.gainDb > 0 ? `+${target.gainDb}` : target.gainDb} dB)`
              : "BYPASS (Plano)"}
          </button>
        </div>
      </div>

      {/* Frequency Band Choices */}
      <div className="grid gap-2.5 grid-cols-2 sm:grid-cols-4">
        {bands.map((b) => {
          const isPicked = pickedId === b.id;
          const isRight = b.id === target.band.id;
          let cls = "border-line bg-canvas hover:border-accent/60 hover:bg-subtle";
          if (pickedId) {
            if (isRight) cls = "border-emerald-500 bg-emerald-500/15";
            else if (isPicked) cls = "border-rose-500 bg-rose-500/15";
            else cls = "border-line bg-canvas opacity-60";
          }
          return (
            <button
              key={b.id}
              type="button"
              onClick={() => handleAnswer(b)}
              className={`rounded-xl border-2 p-3 text-left transition cursor-pointer ${cls}`}
            >
              <div className="flex items-center justify-between">
                <span className="font-mono text-sm font-bold text-ink">{b.label}</span>
                {pickedId && isRight && <CheckCircle2 className="h-4 w-4 text-emerald-500" />}
                {pickedId && isPicked && !isRight && <XCircle className="h-4 w-4 text-rose-500" />}
              </div>
              <div className="text-[11px] text-muted mt-1">{b.role}</div>
            </button>
          );
        })}
      </div>

      {pickedId && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-subtle p-3.5 text-xs">
          <span>
            La banda filtrada era{" "}
            <strong className="font-mono text-ink">
              {target.band.label} ({target.gainDb > 0 ? `+${target.gainDb}` : target.gainDb} dB)
            </strong>{" "}
            — {target.band.role}.
          </span>
          <button
            type="button"
            onClick={() => pickNextQuestion(bands, gainMode)}
            className="rounded-lg bg-accent px-3.5 py-1.5 font-semibold text-white hover:opacity-90 cursor-pointer"
          >
            Siguiente banda
          </button>
        </div>
      )}
    </section>
  );
}
