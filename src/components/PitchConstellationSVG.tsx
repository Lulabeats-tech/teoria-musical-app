import { useEffect, useMemo, useState } from "react";
import { Compass, RotateCcw, Sparkles, Volume2 } from "lucide-react";
import { NOTE_NAMES, playChord, playPianoNote } from "../lib/audio";
import { WORLD_SCALES } from "../lib/pianoFingeringHelper";
import { analyzeLiveMidis } from "../lib/liveChordAnalyzer";

interface PitchConstellationSVGProps {
  rootPc: number;
  initialIntervals?: number[];
  onRootChange?: (pc: number) => void;
}

function detectRotationalSymmetry(pcs: number[]): string | null {
  if (pcs.length < 3) return null;
  const set = new Set(pcs);
  const periods = [2, 3, 4, 6];
  for (const p of periods) {
    if (pcs.every((x) => set.has((x + p) % 12))) {
      const axes = 12 / p;
      const label =
        p === 2 ? "Tonos enteros (6 ejes)" :
        p === 3 ? "Simetría de 3ªm (4 ejes)" :
        p === 4 ? "Simetría de 3ªM (3 ejes)" :
        "Simetría de tritono (2 ejes)";
      return `${label} · ${axes} trans.`;
    }
  }
  return null;
}

export function PitchConstellationSVG({
  rootPc,
  initialIntervals = [0, 2, 4, 5, 7, 9, 11],
  onRootChange
}: PitchConstellationSVGProps) {
  const [selectedScaleId, setSelectedScaleId] = useState<string>("ionian");
  const [customIntervals, setCustomIntervals] = useState<number[]>(initialIntervals);

  useEffect(() => {
    const match = WORLD_SCALES.find(
      (s) => s.intervals.length === initialIntervals.length && s.intervals.every((v, i) => v === initialIntervals[i])
    );
    if (match) {
      setSelectedScaleId(match.id);
    } else {
      setSelectedScaleId("custom");
    }
    setCustomIntervals(initialIntervals);
  }, [initialIntervals]);

  const activeScaleDef = useMemo(
    () => WORLD_SCALES.find((s) => s.id === selectedScaleId) ?? null,
    [selectedScaleId]
  );

  const activePcs = useMemo(() => {
    const set = new Set<number>([rootPc]);
    customIntervals.forEach((iv) => set.add(((rootPc + iv) % 12 + 12) % 12));
    return Array.from(set).sort((a, b) => a - b);
  }, [rootPc, customIntervals]);

  const orderedClockwiseFromRoot = useMemo(() => {
    return [...customIntervals]
      .sort((a, b) => a - b)
      .map((iv) => ((rootPc + iv) % 12 + 12) % 12);
  }, [rootPc, customIntervals]);

  const symmetryInfo = useMemo(() => detectRotationalSymmetry(activePcs), [activePcs]);

  const chordDetection = useMemo(() => {
    const midis = orderedClockwiseFromRoot.map((pc) => 60 + pc);
    return analyzeLiveMidis(midis);
  }, [orderedClockwiseFromRoot]);

  const toggleNode = (pc: number) => {
    playPianoNote(60 + pc, 0.75);
    const interval = ((pc - rootPc) % 12 + 12) % 12;
    if (interval === 0) return; // keep root anchored
    setSelectedScaleId("custom");
    setCustomIntervals((prev) => {
      if (prev.includes(interval)) {
        return prev.filter((x) => x !== interval);
      }
      return [...prev, interval].sort((a, b) => a - b);
    });
  };

  const selectWorldScale = (id: string) => {
    const found = WORLD_SCALES.find((s) => s.id === id);
    if (!found) return;
    setSelectedScaleId(id);
    setCustomIntervals([...found.intervals]);
  };

  const playScaleArpeggio = () => {
    const midis = [...customIntervals].sort((a, b) => a - b).map((iv) => 60 + rootPc + iv);
    midis.push(60 + rootPc + 12);
    playChord(midis, 0.9, 0.14);
  };

  // Clock SVG geometry
  const size = 276;
  const cx = size / 2;
  const cy = size / 2;
  const radius = 98;

  const coordsForPc = (pc: number) => {
    const angle = ((pc * 30 - 90) * Math.PI) / 180;
    return {
      x: cx + Math.cos(angle) * radius,
      y: cy + Math.sin(angle) * radius
    };
  };

  const polygonPoints = orderedClockwiseFromRoot
    .map((pc) => {
      const { x, y } = coordsForPc(pc);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(" ");

  const rootCoords = coordsForPc(rootPc);

  return (
    <section className="rounded-2xl border border-line bg-surface p-5 shadow-xs space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="text-base font-semibold text-ink inline-flex items-center gap-2">
            <Compass className="h-4 w-4 text-accent" />
            Constelación Cromática y Escalas del Mundo
          </h3>
          <p className="text-xs text-muted mt-0.5">
            Visualiza la simetría geométrica de escalas occidentales, simétricas, japonesas, hindúes y acordes. Pulsa cualquier nodo del reloj para escuchar o editar.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={playScaleArpeggio}
            className="inline-flex items-center gap-1.5 rounded-lg bg-accent px-3 py-1.5 text-xs font-medium text-white hover:opacity-90 cursor-pointer"
          >
            <Volume2 className="h-3.5 w-3.5" />
            Escuchar escala
          </button>
          <button
            type="button"
            onClick={() => selectWorldScale("ionian")}
            className="rounded-lg border border-line bg-subtle p-1.5 text-muted hover:text-ink cursor-pointer"
            title="Restaurar escala mayor"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      <div className="grid gap-5 md:grid-cols-[290px_1fr] items-center">
        {/* SVG 12-Node Chromatic Clock */}
        <div className="flex flex-col items-center rounded-xl border border-line bg-slate-950 p-3">
          <svg viewBox={`0 0 ${size} ${size}`} className="w-[260px] h-[260px]">
            {/* Outer reference ring */}
            <circle
              cx={cx}
              cy={cy}
              r={radius}
              fill="none"
              stroke="rgba(148,163,184,0.22)"
              strokeWidth={1.2}
              strokeDasharray="3 4"
            />
            <circle cx={cx} cy={cy} r={3} fill="rgba(148,163,184,0.5)" />

            {/* Tonic axis */}
            <line
              x1={cx}
              y1={cy}
              x2={rootCoords.x}
              y2={rootCoords.y}
              stroke="#6366f1"
              strokeWidth={1.6}
              strokeDasharray="4 3"
              strokeOpacity={0.7}
            />

            {/* Pitch-class polygon */}
            {orderedClockwiseFromRoot.length >= 2 && (
              <polygon
                points={polygonPoints}
                fill="rgba(99, 102, 241, 0.2)"
                stroke="#818cf8"
                strokeWidth={2.2}
                strokeLinejoin="round"
              />
            )}

            {/* 12 chromatic nodes */}
            {Array.from({ length: 12 }, (_, pc) => {
              const { x, y } = coordsForPc(pc);
              const isRoot = pc === rootPc;
              const isActive = activePcs.includes(pc);
              return (
                <g
                  key={pc}
                  className="cursor-pointer"
                  onClick={() => toggleNode(pc)}
                  onDoubleClick={() => onRootChange?.(pc)}
                >
                  <circle
                    cx={x}
                    cy={y}
                    r={isRoot ? 16 : isActive ? 14 : 11}
                    fill={isRoot ? "#6366f1" : isActive ? "#10b981" : "#1e293b"}
                    stroke={isRoot ? "#ffffff" : isActive ? "#6ee7b7" : "#475569"}
                    strokeWidth={isRoot ? 2 : 1.3}
                  />
                  <text
                    x={x}
                    y={y + 3.5}
                    textAnchor="middle"
                    fontSize={isActive ? 10.5 : 9.5}
                    fontWeight="bold"
                    fontFamily="ui-monospace, monospace"
                    fill={isActive ? "#ffffff" : "#94a3b8"}
                  >
                    {NOTE_NAMES[pc]}
                  </text>
                </g>
              );
            })}
          </svg>
          <span className="text-[10px] text-slate-400 mt-1">
            Clic: alternar nota · Doble clic: cambiar tónica
          </span>
        </div>

        {/* Scale Catalog + Symmetry + Chord Analysis */}
        <div className="space-y-4">
          <div className="flex flex-wrap gap-1.5">
            {WORLD_SCALES.map((sc) => (
              <button
                key={sc.id}
                type="button"
                onClick={() => selectWorldScale(sc.id)}
                className={`rounded-lg border px-2.5 py-1 text-xs font-medium cursor-pointer transition ${
                  selectedScaleId === sc.id
                    ? "border-accent bg-accent text-white"
                    : "border-line bg-canvas text-ink hover:bg-subtle"
                }`}
              >
                {sc.name}
              </button>
            ))}
          </div>

          <div className="rounded-xl border border-line bg-canvas p-3.5 space-y-2 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-semibold text-ink">
                {activeScaleDef
                  ? `${NOTE_NAMES[rootPc]} ${activeScaleDef.name} (${activeScaleDef.origin})`
                  : `${NOTE_NAMES[rootPc]} Conjunto personalizado (${activePcs.length} notas)`}
              </span>
              {symmetryInfo && (
                <span className="inline-flex items-center gap-1 rounded-md bg-accent-soft px-2 py-0.5 font-mono text-[11px] font-semibold text-accent">
                  <Sparkles className="h-3 w-3" />
                  {symmetryInfo}
                </span>
              )}
            </div>

            {activeScaleDef && <p className="text-muted">{activeScaleDef.description}</p>}

            <div className="flex flex-wrap gap-1.5 pt-1">
              {orderedClockwiseFromRoot.map((pc, i) => (
                <span
                  key={pc}
                  className="rounded-md border border-line bg-surface px-2 py-0.5 font-mono text-[11px] text-ink"
                >
                  {NOTE_NAMES[pc]}
                  <span className="text-muted ml-1">({customIntervals[i] ?? 0}st)</span>
                </span>
              ))}
            </div>

            {chordDetection.primary && (
              <div className="border-t border-line pt-2 text-[11px] text-muted">
                Acorde / estructura detectada:{" "}
                <strong className="text-ink font-mono">
                  {[chordDetection.primary, ...chordDetection.alternatives]
                    .slice(0, 3)
                    .map((m) => m.symbol)
                    .join(" · ")}
                </strong>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
