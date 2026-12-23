import { useCallback, useEffect, useRef, useState } from "react";
import { Play, Square, Volume2, Hand } from "lucide-react";
import {
  getAudioCurrentTime,
  playBomboAro,
  playBomboParche,
  playCaja,
  playMetronomeClick,
  playShaker,
  speakSpanish,
  cancelSpeech,
  STOP_ALL_AUDIO_EVENT
} from "../../lib/audio";
import { useRhythmArchive } from "../../lib/lazyDataLoader";

interface FolklorePattern {
  id: string;
  name: string;
  bpm: number;
  meterLabel: string;
  steps: number; // 6-step (6/8 + 3/4) or 8-step (4/4)
  parche: number[];
  aro: number[];
  caja: number[];
  shaker: number[];
  click34: number[];
  click68: number[];
  desc: string;
}

const FOLKLORE_PATTERNS: FolklorePattern[] = [
  {
    id: "chacarera",
    name: "Chacarera",
    bpm: 108,
    meterLabel: "6/8 · 3/4",
    steps: 6,
    parche: [0, 0, 1, 0, 2, 0],
    aro: [2, 0, 0, 1, 0, 1],
    caja: [0, 0, 1, 0, 1, 0],
    shaker: [1, 0, 0, 1, 0, 0],
    click34: [2, 0, 1, 0, 1, 0],
    click68: [2, 0, 0, 1, 0, 0],
    desc: "Célula clásica con grave en 2 y 3 del 3/4 y aro abriendo el compás."
  },
  {
    id: "zamba",
    name: "Zamba",
    bpm: 78,
    meterLabel: "6/8 · 3/4",
    steps: 6,
    parche: [2, 0, 0, 0, 1, 0],
    aro: [0, 0, 1, 1, 0, 0],
    caja: [0, 0, 0, 0, 1, 0],
    shaker: [1, 0, 0, 1, 0, 0],
    click34: [2, 0, 1, 0, 1, 0],
    click68: [2, 0, 0, 1, 0, 0],
    desc: "Cadencia reposada del NOA: tensión en aro y resolución en el grave."
  },
  {
    id: "gato",
    name: "Gato",
    bpm: 118,
    meterLabel: "6/8 · 3/4",
    steps: 6,
    parche: [0, 0, 1, 0, 2, 0],
    aro: [2, 0, 0, 1, 0, 1],
    caja: [0, 1, 0, 0, 1, 0],
    shaker: [1, 1, 0, 1, 1, 0],
    click34: [2, 0, 1, 0, 1, 0],
    click68: [2, 0, 0, 1, 0, 0],
    desc: "Pulso ágil de zapateo y mudanzas con acento ágil en el segundo tiempo."
  },
  {
    id: "escondido",
    name: "Escondido",
    bpm: 114,
    meterLabel: "6/8 · 3/4",
    steps: 6,
    parche: [0, 0, 1, 0, 2, 0],
    aro: [2, 0, 1, 0, 0, 1],
    caja: [0, 0, 1, 0, 0, 1],
    shaker: [1, 0, 0, 1, 0, 0],
    click34: [2, 0, 1, 0, 1, 0],
    click68: [2, 0, 0, 1, 0, 0],
    desc: "Variante festiva con juegos de síncopa sobre el aro en las vueltas."
  },
  {
    id: "malambo",
    name: "Malambo",
    bpm: 132,
    meterLabel: "6/8 · Repique",
    steps: 6,
    parche: [2, 0, 1, 0, 2, 0],
    aro: [1, 1, 0, 1, 0, 1],
    caja: [0, 1, 0, 1, 0, 1],
    shaker: [1, 0, 0, 1, 0, 0],
    click34: [2, 0, 1, 0, 1, 0],
    click68: [2, 0, 0, 1, 0, 0],
    desc: "Energía continua de cepillado y repique entre parche y aro."
  },
  {
    id: "vidala",
    name: "Vidala",
    bpm: 64,
    meterLabel: "3/4 · Caja",
    steps: 6,
    parche: [2, 0, 0, 1, 0, 0],
    aro: [0, 0, 0, 0, 0, 0],
    caja: [2, 0, 0, 1, 0, 0],
    shaker: [0, 0, 0, 0, 0, 0],
    click34: [2, 0, 1, 0, 1, 0],
    click68: [2, 0, 0, 1, 0, 0],
    desc: "Respiración ritual de caja chayera y pulso lento."
  },
  {
    id: "chaya",
    name: "Chaya",
    bpm: 105,
    meterLabel: "6/8 · 3/4",
    steps: 6,
    parche: [2, 0, 1, 0, 1, 0],
    aro: [0, 0, 0, 1, 0, 1],
    caja: [2, 0, 0, 1, 0, 0],
    shaker: [1, 0, 0, 1, 0, 0],
    click34: [2, 0, 1, 0, 1, 0],
    click68: [2, 0, 0, 1, 0, 0],
    desc: "Aire riojano donde la caja sostiene el pulso junto al bombo."
  },
  {
    id: "chamame",
    name: "Chamamé",
    bpm: 120,
    meterLabel: "6/8 · Litoral",
    steps: 6,
    parche: [2, 0, 0, 1, 0, 1],
    aro: [0, 0, 1, 0, 1, 0],
    caja: [0, 0, 0, 1, 0, 0],
    shaker: [1, 0, 1, 1, 0, 1],
    click34: [2, 0, 1, 0, 1, 0],
    click68: [2, 0, 0, 1, 0, 0],
    desc: "Birritmia litoraleña fluida entre bordoneo y rasguido."
  },
  {
    id: "candombe",
    name: "Candombe (3-3-2)",
    bpm: 104,
    meterLabel: "4/4 · Madera",
    steps: 8,
    parche: [2, 0, 0, 2, 0, 0, 1, 0],
    aro: [2, 0, 1, 0, 1, 0, 1, 0],
    caja: [0, 0, 1, 0, 0, 1, 0, 1],
    shaker: [1, 0, 1, 0, 1, 0, 1, 0],
    click34: [2, 0, 0, 1, 0, 0, 1, 0],
    click68: [2, 0, 1, 0, 1, 0, 1, 0],
    desc: "Clave 3-3-2 compartida con tango y milonga rioplatense."
  },
  {
    id: "huayno",
    name: "Huayno",
    bpm: 98,
    meterLabel: "2/4 · Andino",
    steps: 8,
    parche: [2, 0, 1, 1, 2, 0, 1, 1],
    aro: [0, 0, 0, 1, 0, 0, 0, 1],
    caja: [1, 0, 0, 1, 1, 0, 0, 1],
    shaker: [1, 0, 1, 1, 1, 0, 1, 1],
    click34: [2, 0, 1, 0, 2, 0, 1, 0],
    click68: [2, 0, 0, 0, 1, 0, 0, 0],
    desc: "Patrón andino corchea + dos semicorcheas (ta · ti-ki)."
  }
];

export function BombometroFolkloreLab({
  initialBpm,
  onBpmChange,
}: {
  initialBpm?: number;
  onBpmChange?: (bpm: number) => void;
} = {}) {
  const { data: rhythmArchive } = useRhythmArchive();
  const senasList = rhythmArchive?.laboratorioRitmico.senas ?? [];
  const [patternId, setPatternId] = useState<string>("chacarera");
  const [bpm, setBpm] = useState<number>(() =>
    typeof initialBpm === "number" && Number.isFinite(initialBpm)
      ? Math.max(40, Math.min(160, Math.round(initialBpm)))
      : 108
  );

  useEffect(() => {
    if (typeof initialBpm === "number" && Number.isFinite(initialBpm)) {
      setBpm(Math.max(40, Math.min(160, Math.round(initialBpm))));
    }
  }, [initialBpm]);
  const [playing, setPlaying] = useState(false);
  const [activeStep, setActiveStep] = useState(0);
  const [voiceCue, setVoiceCue] = useState(true);
  const [activeSenaIdx, setActiveSenaIdx] = useState(0);

  // Independent layer mixers (0..100%)
  const [mix, setMix] = useState({
    bombo: 100,
    aro: 85,
    caja: 35,
    shaker: 45,
    click34: 0,
    click68: 0
  });

  const timerRef = useRef<number | null>(null);
  const nextTimeRef = useRef<number>(0);
  const stepRef = useRef<number>(0);

  const activePattern = FOLKLORE_PATTERNS.find((p) => p.id === patternId) ?? FOLKLORE_PATTERNS[0];

  const stop = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    cancelSpeech();
    setPlaying(false);
    setActiveStep(0);
  }, []);

  useEffect(() => {
    window.addEventListener(STOP_ALL_AUDIO_EVENT, stop);
    return () => {
      window.removeEventListener(STOP_ALL_AUDIO_EVENT, stop);
      stop();
    };
  }, [stop]);

  const stateRef = useRef({ activePattern, bpm, mix });
  stateRef.current = { activePattern, bpm, mix };

  const scheduleTick = useCallback(() => {
    const now = getAudioCurrentTime() ?? performance.now() / 1000;
    const s = stateRef.current;
    const pat = s.activePattern;

    if (nextTimeRef.current < now - 0.1) nextTimeRef.current = now + 0.04;

    while (nextTimeRef.current < now + 0.12) {
      const t = nextTimeRef.current;
      const idx = stepRef.current % pat.steps;
      setActiveStep(idx);

      if (pat.parche[idx] && s.mix.bombo > 0) {
        playBomboParche(pat.parche[idx] === 2, 0.45 * (s.mix.bombo / 100), t);
      }
      if (pat.aro[idx] && s.mix.aro > 0) {
        playBomboAro(pat.aro[idx] === 2, 0.3 * (s.mix.aro / 100), t);
      }
      if (pat.caja[idx] && s.mix.caja > 0) {
        playCaja(pat.caja[idx] === 2, 0.25 * (s.mix.caja / 100), t);
      }
      if (pat.shaker[idx] && s.mix.shaker > 0) {
        playShaker(pat.shaker[idx] === 2, 0.16 * (s.mix.shaker / 100), t);
      }
      if (pat.click34[idx] && s.mix.click34 > 0) {
        playMetronomeClick(pat.click34[idx] === 2, 0.2 * (s.mix.click34 / 100), t);
      }
      if (pat.click68[idx] && s.mix.click68 > 0) {
        playMetronomeClick(pat.click68[idx] === 2, 0.18 * (s.mix.click68 / 100), t);
      }

      const stepDur = (60 / Math.max(40, s.bpm)) / (pat.steps === 6 ? 2 : 2);
      nextTimeRef.current += stepDur;
      stepRef.current = (stepRef.current + 1) % pat.steps;
    }

    timerRef.current = window.setTimeout(scheduleTick, 25);
  }, []);

  const togglePlay = () => {
    if (playing) {
      stop();
      return;
    }
    if (voiceCue) speakSpanish(activePattern.name);
    stepRef.current = 0;
    nextTimeRef.current = (getAudioCurrentTime() ?? performance.now() / 1000) + 0.05;
    setPlaying(true);
    scheduleTick();
  };

  const selectPattern = (pat: FolklorePattern) => {
    setPatternId(pat.id);
    setBpm(pat.bpm);
    onBpmChange?.(pat.bpm);
    stepRef.current = 0;
    if (voiceCue && playing) speakSpanish(pat.name);
  };

  const activeSena = senasList[activeSenaIdx] ?? ["FORTE", "Un puño cerrado en el pecho", "f"];

  return (
    <div className="bg-surface border border-line rounded-xl p-5 md:p-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="font-display text-lg font-semibold text-ink">
            Bombómetro Nativo — Folklore Argentino
          </h3>
          <p className="text-xs text-muted mt-0.5">
            Loops bimétricos 6/8 y 3/4 con bombo legüero sintetizado (parche/aro), caja, shaker y señas visuales.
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

      {/* Rhythm Chips */}
      <div className="flex flex-wrap gap-1.5">
        {FOLKLORE_PATTERNS.map((pat) => (
          <button
            key={pat.id}
            type="button"
            onClick={() => selectPattern(pat)}
            className={`px-3 py-1.5 text-xs font-semibold rounded-md border cursor-pointer ${
              patternId === pat.id
                ? "bg-accent text-white border-accent"
                : "bg-canvas border-line text-ink hover:border-accent/40"
            }`}
          >
            {pat.name}
          </button>
        ))}
      </div>

      {/* Active Pattern Header & Tempo */}
      <div className="flex flex-wrap items-center justify-between gap-4 p-3.5 bg-canvas border border-line rounded-lg">
        <div>
          <p className="text-sm font-semibold text-ink">
            {activePattern.name}{" "}
            <span className="font-mono text-xs text-accent ml-1">{activePattern.meterLabel}</span>
          </p>
          <p className="text-xs text-muted">{activePattern.desc}</p>
        </div>
        <div className="flex items-center gap-3 min-w-[210px]">
          <span className="font-mono text-xs font-bold text-accent whitespace-nowrap">{bpm} BPM</span>
          <input
            type="range"
            min={50}
            max={160}
            value={bpm}
            onChange={(e) => {
              const next = Number(e.target.value);
              setBpm(next);
              onBpmChange?.(next);
            }}
            className="flex-1 accent-accent"
          />
        </div>
      </div>

      {/* Visual Step Strip */}
      <div className="space-y-2 p-4 bg-canvas border border-line rounded-lg">
        <div className="grid gap-1.5" style={{ gridTemplateColumns: `repeat(${activePattern.steps}, minmax(0, 1fr))` }}>
          {Array.from({ length: activePattern.steps }).map((_, i) => {
            const hasParche = activePattern.parche[i] > 0;
            const hasAro = activePattern.aro[i] > 0;
            const isNow = playing && activeStep === i;
            return (
              <div
                key={i}
                className={`h-14 rounded-lg border flex flex-col items-center justify-center gap-0.5 font-mono text-xs font-bold ${
                  isNow
                    ? "ring-2 ring-accent bg-accent text-white border-accent"
                    : hasParche
                    ? "bg-accent-soft border-accent/50 text-accent"
                    : hasAro
                    ? "bg-amber-50 border-amber-300 text-amber-800"
                    : "bg-surface border-line text-muted"
                }`}
              >
                <span>{i + 1}</span>
                <span className="text-[10px]">
                  {hasParche ? "Parche" : hasAro ? "Aro" : "·"}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Independent Mixer */}
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-3">
        {[
          { key: "bombo" as const, label: "Bombo Parche" },
          { key: "aro" as const, label: "Bombo Aro" },
          { key: "caja" as const, label: "Caja" },
          { key: "shaker" as const, label: "Shaker" },
          { key: "click34" as const, label: "Click 3/4" },
          { key: "click68" as const, label: "Click 6/8" }
        ].map((layer) => (
          <div key={layer.key} className="p-3 bg-canvas border border-line rounded-lg space-y-1.5">
            <div className="flex items-center justify-between text-[11px] font-semibold">
              <span className="text-ink truncate">{layer.label}</span>
              <span className="font-mono text-accent">{mix[layer.key]}%</span>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              value={mix[layer.key]}
              onChange={(e) => setMix((prev) => ({ ...prev, [layer.key]: Number(e.target.value) }))}
              className="w-full accent-accent"
            />
          </div>
        ))}
      </div>

      {/* Visual Hand Sign Cue (Señas) */}
      <div className="p-4 bg-canvas border border-line rounded-lg flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-full bg-accent-soft border border-accent/40 flex items-center justify-center text-accent font-mono font-bold text-sm shrink-0">
            {activeSena[2]}
          </div>
          <div>
            <p className="text-xs font-semibold text-ink flex items-center gap-1.5">
              <Hand className="w-3.5 h-3.5 text-accent" />
              <span>Seña activa: {activeSena[0]}</span>
            </p>
            <p className="text-xs text-muted">{activeSena[1]}</p>
          </div>
        </div>
        <div className="flex flex-wrap gap-1">
          {senasList.map((sena, idx) => (
            <button
              key={sena[0]}
              type="button"
              onClick={() => {
                setActiveSenaIdx(idx);
                if (voiceCue) speakSpanish(sena[0]);
              }}
              className={`px-2.5 py-1 text-[11px] font-mono font-semibold rounded border cursor-pointer ${
                activeSenaIdx === idx ? "bg-ink text-white border-ink" : "bg-surface border-line text-muted"
              }`}
            >
              {sena[2]}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
