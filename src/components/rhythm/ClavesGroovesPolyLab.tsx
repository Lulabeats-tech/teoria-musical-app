import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Play, Square, RotateCw } from "lucide-react";
import rhythmArchive from "../../data/rhythmArchive.json";
import {
  computeEuclideanRhythm,
  getAudioCurrentTime,
  playPercClave,
  playPercCowbell,
  playPercKick,
  playPercRim,
  playShaker
} from "../../lib/audio";

type LabMode = "claves" | "grooves" | "polirritmia" | "polimetria";

interface Lane {
  id: "kick" | "rim" | "shaker" | "clave";
  label: string;
  subdiv: number;
  steps: boolean[];
}

const ARCHIVE_CLAVES = Object.entries(
  (rhythmArchive as unknown as { laboratorioRitmico: { claves: Record<string, [string, string, number]> } })
    .laboratorioRitmico.claves
).map(([id, [label, patternStr, pulses]]) => ({
  id,
  label,
  pulses,
  steps: patternStr.split("").map((ch) => ch === "x" || ch === "X" || ch === "1")
}));

export function ClavesGroovesPolyLab() {
  const [mode, setMode] = useState<LabMode>("claves");
  const [bpm, setBpm] = useState<number>(96);
  const [playing, setPlaying] = useState(false);

  // Claves + Euclidean
  const [claveIdx, setClaveIdx] = useState(0);
  const [claveSteps, setClaveSteps] = useState<boolean[]>(() => ARCHIVE_CLAVES[0]?.steps ?? []);
  const [euclidK, setEuclidK] = useState(5);
  const [euclidN, setEuclidN] = useState(16);
  const [euclidRot, setEuclidRot] = useState(0);
  const [activeClaveStep, setActiveClaveStep] = useState(0);

  // Multi-track groove creator (independent subdivisions per lane)
  const [lanes, setLanes] = useState<Lane[]>([
    { id: "kick", label: "Bombo", subdiv: 4, steps: [true, false, false, false] },
    { id: "rim", label: "Caja / Aro", subdiv: 4, steps: [false, true, false, true] },
    { id: "shaker", label: "Hi-Hat / Shaker", subdiv: 6, steps: [true, true, true, true, true, true] },
    { id: "clave", label: "Clave", subdiv: 5, steps: [true, false, true, false, true] }
  ]);
  const [groovePhase, setGroovePhase] = useState(0);

  // Polyrhythm (A vs B over same cycle)
  const [polyA, setPolyA] = useState(3);
  const [polyB, setPolyB] = useState(2);
  const [morph, setMorph] = useState(0);
  const [polyPhase, setPolyPhase] = useState(0);

  // Polymeter (two meters sharing same subdivision)
  const [meterA, setMeterA] = useState(3);
  const [meterB, setMeterB] = useState(4);
  const [polymeterStep, setPolymeterStep] = useState(0);

  const timerRef = useRef<number | null>(null);
  const rafRef = useRef<number | null>(null);
  const startAudioRef = useRef<number>(0);
  const nextClaveTimeRef = useRef<number>(0);
  const claveStepRef = useRef<number>(0);
  const lastFiredRef = useRef<Record<string, number>>({});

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
    setGroovePhase(0);
    setPolyPhase(0);
    setPolymeterStep(0);
    lastFiredRef.current = {};
  }, []);

  useEffect(() => () => stop(), [stop]);

  const lcm = useMemo(() => {
    const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b));
    return Math.abs(meterA * meterB) / gcd(meterA, meterB);
  }, [meterA, meterB]);

  const stateRef = useRef({ mode, bpm, claveSteps, lanes, polyA, polyB, morph, meterA, meterB, lcm });
  stateRef.current = { mode, bpm, claveSteps, lanes, polyA, polyB, morph, meterA, meterB, lcm };

  const runLoop = useCallback(() => {
    const now = getAudioCurrentTime() ?? performance.now() / 1000;
    const s = stateRef.current;

    if (s.mode === "claves") {
      if (nextClaveTimeRef.current < now - 0.1) nextClaveTimeRef.current = now + 0.04;
      while (nextClaveTimeRef.current < now + 0.1) {
        const idx = claveStepRef.current % Math.max(1, s.claveSteps.length);
        setActiveClaveStep(idx);
        if (s.claveSteps[idx]) playPercClave(idx === 0, 0.28, nextClaveTimeRef.current);
        if (idx % 4 === 0) playPercKick(idx === 0, 0.2, nextClaveTimeRef.current);
        nextClaveTimeRef.current += (60 / Math.max(30, s.bpm)) / 4;
        claveStepRef.current = (claveStepRef.current + 1) % Math.max(1, s.claveSteps.length);
      }
      timerRef.current = window.setTimeout(runLoop, 25);
    } else if (s.mode === "polimetria") {
      if (nextClaveTimeRef.current < now - 0.1) nextClaveTimeRef.current = now + 0.04;
      while (nextClaveTimeRef.current < now + 0.1) {
        const idx = claveStepRef.current % s.lcm;
        setPolymeterStep(idx);
        if (idx % s.meterA === 0) playPercKick(idx === 0, 0.3, nextClaveTimeRef.current);
        if (idx % s.meterB === 0) playPercClave(idx === 0, 0.24, nextClaveTimeRef.current);
        if (idx % s.meterA !== 0 && idx % s.meterB !== 0) playShaker(false, 0.08, nextClaveTimeRef.current);
        nextClaveTimeRef.current += (60 / Math.max(30, s.bpm)) / 2;
        claveStepRef.current = (claveStepRef.current + 1) % s.lcm;
      }
      timerRef.current = window.setTimeout(runLoop, 25);
    } else {
      // Continuous phase loop for grooves & polyrhythm
      const cycleDur = (60 / Math.max(30, s.bpm)) * (s.mode === "grooves" ? 2 : 2);
      const elapsed = Math.max(0, now - startAudioRef.current);
      const loopIdx = Math.floor(elapsed / cycleDur);
      const phase = (elapsed % cycleDur) / cycleDur;

      if (s.mode === "grooves") {
        setGroovePhase(phase);
        for (const lane of s.lanes) {
          const stepIdx = Math.floor(phase * lane.subdiv);
          const key = `${lane.id}`;
          const marker = loopIdx * 100 + stepIdx;
          if (lastFiredRef.current[key] !== marker) {
            lastFiredRef.current[key] = marker;
            if (lane.steps[stepIdx]) {
              if (lane.id === "kick") playPercKick(stepIdx === 0, 0.32);
              else if (lane.id === "rim") playPercRim(stepIdx === 0, 0.22);
              else if (lane.id === "shaker") playShaker(stepIdx === 0, 0.14);
              else playPercClave(stepIdx === 0, 0.24);
            }
          }
        }
      } else {
        setPolyPhase(phase);
        const stepA = Math.floor(phase * s.polyA);
        const mA = loopIdx * 100 + stepA;
        if (lastFiredRef.current.polyA !== mA) {
          lastFiredRef.current.polyA = mA;
          playPercKick(stepA === 0, 0.32);
        }
        // Morph blends polyB timing smoothly toward triplet feel
        const targetB = 3;
        const effectiveB = s.polyB + (targetB - s.polyB) * (s.morph / 100);
        const stepB = Math.floor(phase * Math.max(1, Math.round(effectiveB)));
        const mB = loopIdx * 100 + stepB;
        if (lastFiredRef.current.polyB !== mB) {
          lastFiredRef.current.polyB = mB;
          playPercCowbell(stepB === 0, 0.2);
        }
      }

      rafRef.current = window.requestAnimationFrame(runLoop);
    }
  }, []);

  const togglePlay = () => {
    if (playing) {
      stop();
      return;
    }
    const now = getAudioCurrentTime() ?? performance.now() / 1000;
    startAudioRef.current = now + 0.03;
    nextClaveTimeRef.current = now + 0.04;
    claveStepRef.current = 0;
    lastFiredRef.current = {};
    setPlaying(true);
    runLoop();
  };

  const applyEuclidean = () => {
    setClaveSteps(computeEuclideanRhythm(euclidK, euclidN, euclidRot));
    claveStepRef.current = 0;
  };

  const updateLaneSubdiv = (laneId: Lane["id"], nextSubdiv: number) => {
    setLanes((prev) =>
      prev.map((ln) =>
        ln.id === laneId
          ? {
              ...ln,
              subdiv: nextSubdiv,
              steps: Array.from({ length: nextSubdiv }, (_, i) => ln.steps[i] ?? (i === 0))
            }
          : ln
      )
    );
  };

  return (
    <div className="bg-surface border border-line rounded-xl p-5 md:p-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="font-display text-lg font-semibold text-ink">
            Constructor de Claves, Grooves y Polirritmia
          </h3>
          <p className="text-xs text-muted mt-0.5">
            Integra claves tradicionales y euclidianas, creador de grooves con subdivisiones por carril, polirritmia y polimetría.
          </p>
        </div>
        <button
          type="button"
          onClick={togglePlay}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-accent hover:bg-accent-hover rounded-lg cursor-pointer"
        >
          {playing ? <Square className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
          <span>{playing ? "Detener" : "Iniciar"}</span>
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-1.5 p-1 bg-subtle rounded-lg w-fit">
        {[
          { id: "claves" as const, label: "Claves & Euclídeo" },
          { id: "grooves" as const, label: "Armá tu Groove" },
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
          onChange={(e) => setBpm(Number(e.target.value))}
          className="flex-1 min-w-[160px] accent-accent"
        />
      </div>

      {mode === "claves" && (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-1.5">
            {ARCHIVE_CLAVES.map((cl, i) => (
              <button
                key={cl.id}
                type="button"
                onClick={() => {
                  setClaveIdx(i);
                  setClaveSteps([...cl.steps]);
                  claveStepRef.current = 0;
                }}
                className={`px-2.5 py-1.5 text-xs font-semibold rounded-md border cursor-pointer ${
                  claveIdx === i ? "bg-accent text-white border-accent" : "bg-surface border-line text-ink"
                }`}
              >
                {cl.label}
              </button>
            ))}
          </div>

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
            const activeIdx = playing ? Math.floor(groovePhase * lane.subdiv) : -1;
            return (
              <div key={lane.id} className="p-3.5 bg-canvas border border-line rounded-lg space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-ink">{lane.label}</span>
                  <div className="flex items-center gap-1">
                    <span className="text-[11px] text-muted mr-1">Subdivisión:</span>
                    {[2, 3, 4, 5, 6, 7, 8].map((n) => (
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
              <input type="range" min={2} max={7} value={polyA} onChange={(e) => setPolyA(Number(e.target.value))} className="ml-2 accent-accent align-middle" />
            </label>
            <label className="text-xs font-semibold text-ink">
              Voz B (Cencerro): <span className="font-mono text-accent">{polyB}</span>
              <input type="range" min={2} max={7} value={polyB} onChange={(e) => setPolyB(Number(e.target.value))} className="ml-2 accent-accent align-middle" />
            </label>
            <label className="text-xs font-semibold text-ink">
              Morph → 3: <span className="font-mono text-accent">{morph}%</span>
              <input type="range" min={0} max={100} value={morph} onChange={(e) => setMorph(Number(e.target.value))} className="ml-2 accent-accent align-middle" />
            </label>
          </div>

          <div className="space-y-2 p-4 bg-canvas border border-line rounded-lg">
            <div className="grid gap-1.5" style={{ gridTemplateColumns: `repeat(${polyA}, minmax(0, 1fr))` }}>
              {Array.from({ length: polyA }).map((_, i) => (
                <div
                  key={i}
                  className={`h-10 rounded-md border flex items-center justify-center font-mono text-xs font-bold ${
                    playing && Math.floor(polyPhase * polyA) === i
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
                    playing && Math.floor(polyPhase * polyB) === i
                      ? "bg-amber-600 text-white border-amber-700"
                      : "bg-surface border-line text-muted"
                  }`}
                >
                  B{i + 1}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {mode === "polimetria" && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-4 text-xs">
            <label className="font-semibold text-ink">
              Compás A: <span className="font-mono text-accent">{meterA}</span>
              <input type="range" min={2} max={7} value={meterA} onChange={(e) => setMeterA(Number(e.target.value))} className="ml-2 accent-accent align-middle" />
            </label>
            <label className="font-semibold text-ink">
              Compás B: <span className="font-mono text-accent">{meterB}</span>
              <input type="range" min={2} max={7} value={meterB} onChange={(e) => setMeterB(Number(e.target.value))} className="ml-2 accent-accent align-middle" />
            </label>
            <span className="font-mono font-semibold text-muted">
              Ciclo común: {lcm} pulsos ({lcm / meterA}A × {lcm / meterB}B)
            </span>
          </div>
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
        </div>
      )}
    </div>
  );
}
