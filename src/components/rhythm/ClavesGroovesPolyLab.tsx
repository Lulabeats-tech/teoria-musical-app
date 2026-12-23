import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Play, Square, RotateCw, CircleDot, LayoutGrid, Radio } from "lucide-react";
import { useRhythmArchive } from "../../lib/lazyDataLoader";
import { ViewLoadingFallback } from "../ViewLoadingFallback";
import {
  computeEuclideanRhythm,
  getAudioCurrentTime,
  playPercClave,
  playPercCowbell,
  playPercKick,
  playPercRim,
  playShaker,
  STOP_ALL_AUDIO_EVENT
} from "../../lib/audio";
import { useWebMidi } from "../../hooks/useWebMidi";
import { PolyrhythmRingsSvg, type RingLayerConfig } from "./PolyrhythmRingsSvg";

type LabMode = "claves" | "grooves" | "polirritmia" | "polimetria";
type ViewMode = "grilla" | "anillos";

interface Lane {
  id: "kick" | "rim" | "shaker" | "clave";
  label: string;
  color: string;
  midiNote: number;
  subdiv: number;
  steps: boolean[];
}

const GROOVE_SUBDIV_OPTIONS = [2, 3, 4, 5, 6, 7, 8, 12];

export function ClavesGroovesPolyLab({
  initialBpm,
  onBpmChange,
}: {
  initialBpm?: number;
  onBpmChange?: (bpm: number) => void;
} = {}) {
  const { data: rhythmArchive, loading: archiveLoading } = useRhythmArchive();
  const archiveClaves = useMemo(
    () =>
      rhythmArchive
        ? Object.entries(rhythmArchive.laboratorioRitmico.claves).map(
            ([id, [label, patternStr, pulses]]) => ({
              id,
              label,
              pulses,
              steps: patternStr.split("").map((ch) => ch === "x" || ch === "X" || ch === "1")
            })
          )
        : [],
    [rhythmArchive]
  );

  const [mode, setMode] = useState<LabMode>("claves");
  const [viewMode, setViewMode] = useState<ViewMode>("anillos");
  const [bpm, setBpm] = useState<number>(() =>
    typeof initialBpm === "number" && Number.isFinite(initialBpm)
      ? Math.max(40, Math.min(200, Math.round(initialBpm)))
      : 96
  );

  useEffect(() => {
    if (typeof initialBpm === "number" && Number.isFinite(initialBpm)) {
      setBpm(Math.max(40, Math.min(200, Math.round(initialBpm))));
    }
  }, [initialBpm]);
  const [playing, setPlaying] = useState(false);

  // Claves + Euclidean
  const [claveIdx, setClaveIdx] = useState(0);
  const [claveSteps, setClaveSteps] = useState<boolean[]>(() => archiveClaves[0]?.steps ?? []);
  const [euclidK, setEuclidK] = useState(5);
  const [euclidN, setEuclidN] = useState(16);
  const [euclidRot, setEuclidRot] = useState(0);
  const [activeClaveStep, setActiveClaveStep] = useState(0);

  useEffect(() => {
    if (claveSteps.length === 0 && archiveClaves.length > 0) {
      setClaveSteps([...archiveClaves[0].steps]);
    }
  }, [archiveClaves, claveSteps.length]);

  // Multi-track groove creator (independent subdivisions per lane including ÷12 twelvelets)
  const [lanes, setLanes] = useState<Lane[]>([
    { id: "kick", label: "Bombo", color: "#2563eb", midiNote: 36, subdiv: 4, steps: [true, false, false, false] },
    { id: "rim", label: "Caja / Aro", color: "#d97706", midiNote: 38, subdiv: 4, steps: [false, true, false, true] },
    {
      id: "shaker",
      label: "Tresillos / Doceavos",
      color: "#059669",
      midiNote: 42,
      subdiv: 12,
      steps: [true, false, false, true, false, false, true, false, false, true, false, false]
    },
    { id: "clave", label: "Clave (Quintillo)", color: "#7c3aed", midiNote: 75, subdiv: 5, steps: [true, false, true, false, true] }
  ]);
  const [cyclePhase, setCyclePhase] = useState(0);

  // Polyrhythm (A vs B over same cycle)
  const [polyA, setPolyA] = useState(4);
  const [polyB, setPolyB] = useState(3);
  const [morph, setMorph] = useState(0);

  // Polymeter (two meters sharing same subdivision)
  const [meterA, setMeterA] = useState(3);
  const [meterB, setMeterB] = useState(4);
  const [polymeterStep, setPolymeterStep] = useState(0);

  // Optional plug & play Web MIDI Out
  const midi = useWebMidi({ enabled: true });

  const timerRef = useRef<number | null>(null);
  const rafRef = useRef<number | null>(null);
  const anchorAudioRef = useRef<number>(0);
  const scheduledUpToRef = useRef<Record<string, number>>({});
  const lastModeRef = useRef<LabMode>(mode);

  const lcm = useMemo(() => {
    const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b));
    return Math.abs(meterA * meterB) / gcd(meterA, meterB);
  }, [meterA, meterB]);

  const stop = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    setPlaying(false);
    setActiveClaveStep(0);
    setCyclePhase(0);
    setPolymeterStep(0);
    scheduledUpToRef.current = {};
  }, []);

  useEffect(() => {
    window.addEventListener(STOP_ALL_AUDIO_EVENT, stop);
    return () => {
      window.removeEventListener(STOP_ALL_AUDIO_EVENT, stop);
      stop();
    };
  }, [stop]);

  const stateRef = useRef({
    mode,
    bpm,
    claveSteps,
    lanes,
    polyA,
    polyB,
    morph,
    meterA,
    meterB,
    lcm,
    midiOutEnabled: midi.midiOutEnabled,
    sendNote: midi.sendNote
  });
  stateRef.current = {
    mode,
    bpm,
    claveSteps,
    lanes,
    polyA,
    polyB,
    morph,
    meterA,
    meterB,
    lcm,
    midiOutEnabled: midi.midiOutEnabled,
    sendNote: midi.sendNote
  };

  // Drift-free anchor-based lookahead scheduler (no cumulative floating-point drift across loops)
  const getCycleDurationSec = (s: typeof stateRef.current): number => {
    const beatSec = 60 / Math.max(30, s.bpm);
    if (s.mode === "claves") return (s.claveSteps.length || 16) * (beatSec / 4);
    if (s.mode === "polimetria") return s.lcm * (beatSec / 2);
    return beatSec * 4; // 1 full 4/4 cycle for grooves (÷3/÷4/÷5/÷6/÷12) & polyrhythms
  };

  const scheduleAhead = useCallback(() => {
    const now = getAudioCurrentTime() ?? performance.now() / 1000;
    const s = stateRef.current;
    const lookaheadSec = 0.12;
    const cycleDur = getCycleDurationSec(s);
    const horizon = now + lookaheadSec;

    // Reset anchor if mode switched while running
    if (lastModeRef.current !== s.mode) {
      lastModeRef.current = s.mode;
      anchorAudioRef.current = now + 0.03;
      scheduledUpToRef.current = {};
    }

    const scheduleVoiceTrack = (
      trackKey: string,
      totalSteps: number,
      onStep: (stepIdx: number, audioTime: number) => void
    ) => {
      if (totalSteps <= 0) return;
      const stepDur = cycleDur / totalSteps;
      let nextIdx = scheduledUpToRef.current[trackKey] ?? 0;

      // Exact absolute timestamp computed from anchor + integer step index => ZERO drift
      while (anchorAudioRef.current + nextIdx * stepDur < horizon) {
        const hitTime = anchorAudioRef.current + nextIdx * stepDur;
        if (hitTime >= now - 0.02) {
          onStep(nextIdx % totalSteps, Math.max(now, hitTime));
        }
        nextIdx += 1;
      }
      scheduledUpToRef.current[trackKey] = nextIdx;
    };

    if (s.mode === "claves") {
      const n = Math.max(1, s.claveSteps.length);
      scheduleVoiceTrack("clave", n, (idx, t) => {
        if (s.claveSteps[idx]) {
          playPercClave(idx === 0, 0.28, t);
          if (s.midiOutEnabled) s.sendNote(75, idx === 0 ? 110 : 88, 90, 10);
        }
        if (idx % 4 === 0) {
          playPercKick(idx === 0, 0.2, t);
          if (s.midiOutEnabled) s.sendNote(36, idx === 0 ? 102 : 76, 110, 10);
        }
      });
    } else if (s.mode === "grooves") {
      for (const lane of s.lanes) {
        scheduleVoiceTrack(`lane_${lane.id}_${lane.subdiv}`, lane.subdiv, (idx, t) => {
          if (!lane.steps[idx]) return;
          if (lane.id === "kick") playPercKick(idx === 0, 0.32, t);
          else if (lane.id === "rim") playPercRim(idx === 0, 0.22, t);
          else if (lane.id === "shaker") playShaker(idx === 0, 0.14, t);
          else playPercClave(idx === 0, 0.24, t);
          if (s.midiOutEnabled) {
            s.sendNote(lane.midiNote, idx === 0 ? 108 : 82, 85, 10);
          }
        });
      }
    } else if (s.mode === "polirritmia") {
      scheduleVoiceTrack(`polyA_${s.polyA}`, s.polyA, (idx, t) => {
        playPercKick(idx === 0, 0.32, t);
        if (s.midiOutEnabled) s.sendNote(36, idx === 0 ? 112 : 88, 120, 10);
      });
      const targetB = 3;
      const effectiveB = Math.max(1, Math.round(s.polyB + (targetB - s.polyB) * (s.morph / 100)));
      scheduleVoiceTrack(`polyB_${effectiveB}`, effectiveB, (idx, t) => {
        playPercCowbell(idx === 0, 0.22, t);
        if (s.midiOutEnabled) s.sendNote(56, idx === 0 ? 105 : 80, 100, 10);
      });
    } else {
      scheduleVoiceTrack(`polymeter_${s.lcm}`, s.lcm, (idx, t) => {
        const hitA = idx % s.meterA === 0;
        const hitB = idx % s.meterB === 0;
        if (hitA) {
          playPercKick(idx === 0, 0.3, t);
          if (s.midiOutEnabled) s.sendNote(36, idx === 0 ? 110 : 88, 110, 10);
        }
        if (hitB) {
          playPercClave(idx === 0, 0.24, t);
          if (s.midiOutEnabled) s.sendNote(75, idx === 0 ? 104 : 84, 90, 10);
        }
        if (!hitA && !hitB) playShaker(false, 0.08, t);
      });
    }

    timerRef.current = window.setTimeout(scheduleAhead, 20);
  }, []);

  const startVisualLoop = useCallback(() => {
    const animate = () => {
      const now = getAudioCurrentTime() ?? performance.now() / 1000;
      const s = stateRef.current;
      const cycleDur = Math.max(0.1, getCycleDurationSec(s));
      const elapsed = Math.max(0, now - anchorAudioRef.current);
      const phase = (elapsed % cycleDur) / cycleDur;
      setCyclePhase(phase);

      if (s.mode === "claves") {
        setActiveClaveStep(Math.floor(phase * Math.max(1, s.claveSteps.length)));
      } else if (s.mode === "polimetria") {
        setPolymeterStep(Math.floor(phase * s.lcm));
      }

      rafRef.current = window.requestAnimationFrame(animate);
    };
    rafRef.current = window.requestAnimationFrame(animate);
  }, []);

  const togglePlay = () => {
    if (playing) {
      stop();
      return;
    }
    const now = getAudioCurrentTime() ?? performance.now() / 1000;
    anchorAudioRef.current = now + 0.05;
    scheduledUpToRef.current = {};
    lastModeRef.current = mode;
    setPlaying(true);
    scheduleAhead();
    startVisualLoop();
  };

  // Re-anchor smoothly when BPM changes while playing
  const handleBpmChange = (nextBpm: number) => {
    setBpm(nextBpm);
    onBpmChange?.(nextBpm);
    if (playing) {
      const now = getAudioCurrentTime() ?? performance.now() / 1000;
      anchorAudioRef.current = now + 0.04;
      scheduledUpToRef.current = {};
    }
  };

  const applyEuclidean = () => {
    setClaveSteps(computeEuclideanRhythm(euclidK, euclidN, euclidRot));
    scheduledUpToRef.current = {};
  };

  const updateLaneSubdiv = (laneId: Lane["id"], nextSubdiv: number) => {
    setLanes((prev) =>
      prev.map((ln) =>
        ln.id === laneId
          ? {
              ...ln,
              subdiv: nextSubdiv,
              steps: Array.from({ length: nextSubdiv }, (_, i) => ln.steps[i] ?? i === 0)
            }
          : ln
      )
    );
    scheduledUpToRef.current = {};
  };

  // Build concentric ring configs for the active mode
  const ringLayers = useMemo((): RingLayerConfig[] => {
    if (mode === "claves") {
      const pulseSteps = Array.from({ length: 4 }, () => true);
      return [
        {
          id: "clave_outer",
          label: "Clave / Timeline",
          color: "#2563eb",
          steps: claveSteps,
          activeIndex: playing ? activeClaveStep : -1
        },
        {
          id: "pulse_inner",
          label: "Pulso base",
          color: "#d97706",
          steps: pulseSteps,
          activeIndex: playing ? Math.floor(cyclePhase * 4) : -1
        }
      ];
    }
    if (mode === "grooves") {
      return lanes.map((lane) => ({
        id: lane.id,
        label: lane.label,
        color: lane.color,
        steps: lane.steps,
        activeIndex: playing ? Math.floor(cyclePhase * lane.subdiv) : -1
      }));
    }
    if (mode === "polirritmia") {
      const targetB = 3;
      const effectiveB = Math.max(1, Math.round(polyB + (targetB - polyB) * (morph / 100)));
      return [
        {
          id: "poly_a",
          label: `Voz A (${polyA})`,
          color: "#2563eb",
          steps: Array.from({ length: polyA }, () => true),
          activeIndex: playing ? Math.floor(cyclePhase * polyA) : -1
        },
        {
          id: "poly_b",
          label: `Voz B (${effectiveB})`,
          color: "#d97706",
          steps: Array.from({ length: effectiveB }, () => true),
          activeIndex: playing ? Math.floor(cyclePhase * effectiveB) : -1
        }
      ];
    }
    // polimetria
    return [
      {
        id: "meter_a",
        label: `Compás A (${meterA})`,
        color: "#2563eb",
        steps: Array.from({ length: lcm }, (_, i) => i % meterA === 0),
        activeIndex: playing ? polymeterStep : -1
      },
      {
        id: "meter_b",
        label: `Compás B (${meterB})`,
        color: "#d97706",
        steps: Array.from({ length: lcm }, (_, i) => i % meterB === 0),
        activeIndex: playing ? polymeterStep : -1
      }
    ];
  }, [mode, claveSteps, playing, activeClaveStep, cyclePhase, lanes, polyA, polyB, morph, meterA, meterB, lcm, polymeterStep]);

  const centerTitle =
    mode === "polirritmia"
      ? `${polyA}:${Math.max(1, Math.round(polyB + (3 - polyB) * (morph / 100)))}`
      : mode === "polimetria"
      ? `${meterA}×${meterB}`
      : mode === "claves"
      ? `${claveSteps.filter(Boolean).length}/${claveSteps.length}`
      : "4 capas";

  return (
    <div className="bg-surface border border-line rounded-xl p-5 md:p-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="font-display text-lg font-semibold text-ink">
            Constructor de Claves, Grooves y Polirritmia
          </h3>
          <p className="text-xs text-muted mt-0.5">
            Scheduler sin deriva con soporte de tresillos, quintillos y doceavos (÷12), vista en Grilla o Anillos Circulares y salida MIDI opcional.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* View mode toggle: Grilla / Anillos Circulares */}
          <div className="inline-flex items-center p-0.5 bg-subtle rounded-lg text-xs">
            <button
              type="button"
              onClick={() => setViewMode("grilla")}
              className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md font-semibold cursor-pointer ${
                viewMode === "grilla" ? "bg-surface text-accent shadow-xs" : "text-muted hover:text-ink"
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              <span>Grilla</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode("anillos")}
              className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md font-semibold cursor-pointer ${
                viewMode === "anillos" ? "bg-surface text-accent shadow-xs" : "text-muted hover:text-ink"
              }`}
            >
              <CircleDot className="w-3.5 h-3.5" />
              <span>Anillos</span>
            </button>
          </div>

          {/* Optional MIDI Out toggle */}
          {midi.outputs.length > 0 && (
            <button
              type="button"
              onClick={() => midi.setMidiOutEnabled(!midi.midiOutEnabled)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border cursor-pointer ${
                midi.midiOutEnabled
                  ? "bg-emerald-500/15 border-emerald-500 text-emerald-700 dark:text-emerald-300"
                  : "bg-canvas border-line text-muted hover:text-ink"
              }`}
              title="Enviar pulsos al dispositivo MIDI de salida"
            >
              <Radio className="w-3.5 h-3.5" />
              <span>{midi.midiOutEnabled ? "MIDI Out ON" : "MIDI Out"}</span>
            </button>
          )}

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

      <div className="flex flex-wrap items-center gap-1.5 p-1 bg-subtle rounded-lg w-fit">
        {[
          { id: "claves" as const, label: "Claves & Euclídeo" },
          { id: "grooves" as const, label: "Armá tu Groove (÷12)" },
          { id: "polirritmia" as const, label: "Polirritmia" },
          { id: "polimetria" as const, label: "Polimetría" }
        ].map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => {
              stop();
              setMode(item.id);
            }}
            className={`px-3 py-1.5 text-xs font-semibold rounded-md cursor-pointer ${
              mode === item.id ? "bg-surface text-accent shadow-xs" : "text-muted hover:text-ink"
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-4 p-3.5 bg-canvas border border-line rounded-lg">
        <label className="text-xs font-semibold text-ink">
          Tempo: <span className="font-mono text-accent">{bpm} BPM</span>
        </label>
        <input
          type="range"
          min={40}
          max={190}
          value={bpm}
          onChange={(e) => handleBpmChange(Number(e.target.value))}
          className="flex-1 min-w-[160px] accent-accent"
        />
      </div>

      {/* Concentric circular rings view */}
      {viewMode === "anillos" && (
        <div className="p-5 bg-canvas border border-line rounded-xl">
          <PolyrhythmRingsSvg
            layers={ringLayers}
            phase={cyclePhase}
            playing={playing}
            centerTitle={centerTitle}
            centerSubtitle={`${bpm} BPM`}
          />
        </div>
      )}

      {mode === "claves" && (
        <div className="space-y-4">
          {archiveLoading && archiveClaves.length === 0 ? (
            <ViewLoadingFallback label="Cargando archivo de claves rítmicas..." compact />
          ) : (
            <div className="flex flex-wrap gap-1.5">
              {archiveClaves.map((cl, i) => (
                <button
                  key={cl.id}
                  type="button"
                  onClick={() => {
                    setClaveIdx(i);
                    setClaveSteps([...cl.steps]);
                    scheduledUpToRef.current = {};
                  }}
                  className={`px-2.5 py-1.5 text-xs font-semibold rounded-md border cursor-pointer ${
                    claveIdx === i ? "bg-accent text-white border-accent" : "bg-surface border-line text-ink"
                  }`}
                >
                  {cl.label}
                </button>
              ))}
            </div>
          )}

          <div className="flex flex-wrap items-center gap-3 p-3.5 bg-canvas border border-line rounded-lg text-xs">
            <span className="font-semibold text-ink">Generador Euclídeo E({euclidK},{euclidN})</span>
            <label>
              Golpes:{" "}
              <input
                type="number"
                min={1}
                max={euclidN}
                value={euclidK}
                onChange={(e) => setEuclidK(Math.max(1, Math.min(euclidN, Number(e.target.value) || 1)))}
                className="w-12 px-1.5 py-1 bg-surface border border-line rounded font-mono"
              />
            </label>
            <label>
              Pasos:{" "}
              <input
                type="number"
                min={4}
                max={24}
                value={euclidN}
                onChange={(e) => setEuclidN(Math.max(4, Math.min(24, Number(e.target.value) || 8)))}
                className="w-12 px-1.5 py-1 bg-surface border border-line rounded font-mono"
              />
            </label>
            <label>
              Rotación:{" "}
              <input
                type="number"
                min={0}
                max={euclidN - 1}
                value={euclidRot}
                onChange={(e) => setEuclidRot(Math.max(0, Number(e.target.value) || 0))}
                className="w-12 px-1.5 py-1 bg-surface border border-line rounded font-mono"
              />
            </label>
            <button
              type="button"
              onClick={applyEuclidean}
              className="inline-flex items-center gap-1 px-3 py-1.5 font-semibold bg-ink text-white rounded-md cursor-pointer"
            >
              <RotateCw className="w-3 h-3" />
              <span>Aplicar</span>
            </button>
          </div>

          <div className="flex flex-wrap gap-1.5 p-4 bg-canvas border border-line rounded-lg">
            {claveSteps.map((on, i) => (
              <button
                key={i}
                type="button"
                onClick={() => setClaveSteps((prev) => prev.map((x, idx) => (idx === i ? !x : x)))}
                className={`w-9 h-11 rounded-lg border font-mono text-xs font-bold cursor-pointer ${
                  playing && activeClaveStep === i
                    ? "ring-2 ring-accent bg-accent text-white border-accent"
                    : on
                    ? "bg-accent-soft border-accent/50 text-accent"
                    : "bg-surface border-line text-muted"
                }`}
              >
                {i + 1}
              </button>
            ))}
          </div>
        </div>
      )}

      {mode === "grooves" && (
        <div className="space-y-3">
          {lanes.map((lane) => {
            const activeIdx = playing ? Math.floor(cyclePhase * lane.subdiv) : -1;
            return (
              <div key={lane.id} className="p-3.5 bg-canvas border border-line rounded-lg space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-ink inline-flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: lane.color }} />
                    {lane.label}
                  </span>
                  <div className="flex flex-wrap items-center gap-1">
                    <span className="text-[11px] text-muted mr-1">Subdivisión:</span>
                    {GROOVE_SUBDIV_OPTIONS.map((n) => (
                      <button
                        key={n}
                        type="button"
                        onClick={() => updateLaneSubdiv(lane.id, n)}
                        className={`px-2 py-0.5 text-[11px] font-mono rounded border cursor-pointer ${
                          lane.subdiv === n ? "bg-accent text-white border-accent" : "bg-surface border-line text-muted"
                        }`}
                      >
                        ÷{n}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="grid gap-1.5" style={{ gridTemplateColumns: `repeat(${lane.subdiv}, minmax(0, 1fr))` }}>
                  {lane.steps.map((on, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() =>
                        setLanes((prev) =>
                          prev.map((ln) =>
                            ln.id === lane.id
                              ? { ...ln, steps: ln.steps.map((v, idx) => (idx === i ? !v : v)) }
                              : ln
                          )
                        )
                      }
                      className={`h-9 rounded-md border font-mono text-xs font-semibold cursor-pointer ${
                        activeIdx === i
                          ? "ring-2 ring-accent bg-accent text-white border-accent"
                          : on
                          ? "bg-accent-soft border-accent/40 text-accent"
                          : "bg-surface border-line text-muted"
                      }`}
                    >
                      {i + 1}
                    </button>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {mode === "polirritmia" && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-4">
            <label className="text-xs font-semibold text-ink">
              Voz A (Bombo): <span className="font-mono text-accent">{polyA}</span>
              <input
                type="range"
                min={2}
                max={12}
                value={polyA}
                onChange={(e) => {
                  setPolyA(Number(e.target.value));
                  scheduledUpToRef.current = {};
                }}
                className="ml-2 accent-accent align-middle"
              />
            </label>
            <label className="text-xs font-semibold text-ink">
              Voz B (Cencerro): <span className="font-mono text-accent">{polyB}</span>
              <input
                type="range"
                min={2}
                max={12}
                value={polyB}
                onChange={(e) => {
                  setPolyB(Number(e.target.value));
                  scheduledUpToRef.current = {};
                }}
                className="ml-2 accent-accent align-middle"
              />
            </label>
            <label className="text-xs font-semibold text-ink">
              Morph → 3: <span className="font-mono text-accent">{morph}%</span>
              <input
                type="range"
                min={0}
                max={100}
                value={morph}
                onChange={(e) => setMorph(Number(e.target.value))}
                className="ml-2 accent-accent align-middle"
              />
            </label>
          </div>

          {viewMode === "grilla" && (
            <div className="space-y-2 p-4 bg-canvas border border-line rounded-lg">
              <div className="grid gap-1.5" style={{ gridTemplateColumns: `repeat(${polyA}, minmax(0, 1fr))` }}>
                {Array.from({ length: polyA }).map((_, i) => (
                  <div
                    key={i}
                    className={`h-10 rounded-md border flex items-center justify-center font-mono text-xs font-bold ${
                      playing && Math.floor(cyclePhase * polyA) === i
                        ? "bg-accent text-white border-accent"
                        : "bg-surface border-line text-ink"
                    }`}
                  >
                    A{i + 1}
                  </div>
                ))}
              </div>
              <div className="grid gap-1.5" style={{ gridTemplateColumns: `repeat(${polyB}, minmax(0, 1fr))` }}>
                {Array.from({ length: polyB }).map((_, i) => (
                  <div
                    key={i}
                    className={`h-10 rounded-md border flex items-center justify-center font-mono text-xs font-bold ${
                      playing && Math.floor(cyclePhase * polyB) === i
                        ? "bg-amber-600 text-white border-amber-700"
                        : "bg-surface border-line text-muted"
                    }`}
                  >
                    B{i + 1}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {mode === "polimetria" && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-4 text-xs">
            <label className="font-semibold text-ink">
              Compás A: <span className="font-mono text-accent">{meterA}</span>
              <input
                type="range"
                min={2}
                max={7}
                value={meterA}
                onChange={(e) => {
                  setMeterA(Number(e.target.value));
                  scheduledUpToRef.current = {};
                }}
                className="ml-2 accent-accent align-middle"
              />
            </label>
            <label className="font-semibold text-ink">
              Compás B: <span className="font-mono text-accent">{meterB}</span>
              <input
                type="range"
                min={2}
                max={7}
                value={meterB}
                onChange={(e) => {
                  setMeterB(Number(e.target.value));
                  scheduledUpToRef.current = {};
                }}
                className="ml-2 accent-accent align-middle"
              />
            </label>
            <span className="font-mono font-semibold text-muted">
              Ciclo común: {lcm} pulsos ({lcm / meterA}A × {lcm / meterB}B)
            </span>
          </div>
          {viewMode === "grilla" && (
            <div className="flex flex-wrap gap-1.5 p-4 bg-canvas border border-line rounded-lg">
              {Array.from({ length: lcm }).map((_, i) => {
                const hitA = i % meterA === 0;
                const hitB = i % meterB === 0;
                const both = hitA && hitB;
                return (
                  <div
                    key={i}
                    className={`w-9 h-11 rounded-md border flex flex-col items-center justify-center font-mono text-[10px] font-bold ${
                      playing && polymeterStep === i
                        ? "ring-2 ring-accent bg-accent text-white border-accent"
                        : both
                        ? "bg-ink text-white border-ink"
                        : hitA
                        ? "bg-accent-soft text-accent border-accent/40"
                        : hitB
                        ? "bg-amber-100 text-amber-900 border-amber-300"
                        : "bg-surface text-muted border-line"
                    }`}
                  >
                    <span>{i + 1}</span>
                    <span>{both ? "AB" : hitA ? "A" : hitB ? "B" : "·"}</span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
