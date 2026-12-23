import { useEffect, useMemo, useRef, useState } from "react";
import { GitBranch, Play, Square } from "lucide-react";
import { playChord, STOP_ALL_AUDIO_EVENT } from "../lib/audio";
import { solveUpperStructurePaths } from "../lib/upperStructureGraph";

const PRESET_PROGRESSIONS = [
  { id: "ii_v_i_vi", label: "II–V–I–VI", text: "Dm9 | G13 | Cmaj9 | A7alt" },
  { id: "autumn", label: "Círculo menor", text: "Cm7 | F7alt | Bbmaj9 | Ebmaj9 | Am7b5 | D7alt | Gm9" },
  { id: "tritone", label: "Con subV7", text: "Dm9 | Db7#11 | Cmaj9 | B7alt | Em9 | A13" }
];

export function UpperStructureGraphPanel() {
  const [inputText, setInputText] = useState(PRESET_PROGRESSIONS[0].text);
  const [pathIdx, setPathIdx] = useState(1); // default: Óptimo Central
  const [isPlaying, setIsPlaying] = useState(false);
  const [playingIdx, setPlayingIdx] = useState<number | null>(null);
  const timerRef = useRef<number | null>(null);

  const paths = useMemo(() => solveUpperStructurePaths(inputText), [inputText]);
  const activePath = paths[pathIdx] ?? paths[0] ?? null;

  const stop = () => {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    setIsPlaying(false);
    setPlayingIdx(null);
  };

  useEffect(() => {
    const onStop = () => {
      if (timerRef.current !== null) {
        window.clearInterval(timerRef.current);
        timerRef.current = null;
      }
      setIsPlaying(false);
      setPlayingIdx(null);
    };
    window.addEventListener(STOP_ALL_AUDIO_EVENT, onStop);
    return () => {
      window.removeEventListener(STOP_ALL_AUDIO_EVENT, onStop);
      if (timerRef.current !== null) window.clearInterval(timerRef.current);
    };
  }, []);

  const playPath = () => {
    if (isPlaying || !activePath) {
      stop();
      return;
    }
    setIsPlaying(true);
    let idx = 0;
    const step = () => {
      if (idx >= activePath.steps.length) {
        stop();
        return;
      }
      const st = activePath.steps[idx];
      // Add subtle bass root (octave 2/3) underneath the upper structure triad
      const bassMidi = 36 + st.chord.rootPc;
      playChord([bassMidi, ...st.chosen.midis], 1.15, 0.015);
      setPlayingIdx(idx);
      idx += 1;
    };
    step();
    timerRef.current = window.setInterval(step, 1200);
  };

  // SVG Voice-leading Graph geometry
  const svgMetrics = useMemo(() => {
    if (!activePath || activePath.steps.length === 0) return null;
    const steps = activePath.steps;
    const allMidis = steps.flatMap((s) => s.chosen.midis);
    const minM = Math.min(...allMidis) - 1;
    const maxM = Math.max(...allMidis) + 1;
    const span = Math.max(8, maxM - minM);
    const colGap = Math.max(105, Math.min(160, 680 / Math.max(1, steps.length)));
    const width = Math.max(520, (steps.length - 1) * colGap + 120);
    const height = 210;
    const padTop = 34;
    const padBottom = 42;
    const plotH = height - padTop - padBottom;

    const xForCol = (c: number) => 60 + c * colGap;
    const yForMidi = (m: number) => padTop + plotH * (1 - (m - minM) / span);
    return { width, height, xForCol, yForMidi, padTop, plotH };
  }, [activePath]);

  return (
    <section className="rounded-2xl border border-line bg-surface p-5 shadow-xs space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="text-base font-semibold text-ink inline-flex items-center gap-2">
            <GitBranch className="h-4 w-4 text-accent" />
            Estudios de Conducción de Voces por Grafos (Upper Structures)
          </h3>
          <p className="text-xs text-muted mt-0.5">
            Conecta tríadas superiores mediante programación dinámica (Viterbi), premiando notas comunes y penalizando quintas paralelas.
          </p>
        </div>

        <button
          type="button"
          onClick={playPath}
          disabled={!activePath}
          className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold cursor-pointer transition ${
            isPlaying ? "bg-rose-600 text-white hover:bg-rose-700" : "bg-accent text-white hover:opacity-90"
          }`}
        >
          {isPlaying ? <Square className="h-3.5 w-3.5 fill-current" /> : <Play className="h-3.5 w-3.5 fill-current" />}
          {isPlaying ? "Detener" : "Escuchar estudio"}
        </button>
      </div>

      {/* Progression input + presets */}
      <div className="flex flex-wrap items-center gap-2">
        <input
          type="text"
          value={inputText}
          onChange={(e) => {
            stop();
            setInputText(e.target.value);
          }}
          className="flex-1 min-w-[240px] rounded-lg border border-line bg-canvas px-3 py-2 font-mono text-xs text-ink focus:outline-none focus:ring-2 focus:ring-accent/40"
          placeholder="Ej. Dm9 | G13 | Cmaj9 | A7alt"
        />
        {PRESET_PROGRESSIONS.map((p) => (
          <button
            key={p.id}
            type="button"
            onClick={() => {
              stop();
              setInputText(p.text);
            }}
            className="rounded-lg border border-line bg-subtle px-2.5 py-2 text-xs text-ink hover:bg-canvas cursor-pointer"
          >
            {p.label}
          </button>
        ))}
      </div>

      {/* Top-3 Register Path Selector */}
      {paths.length > 0 && (
        <div className="grid sm:grid-cols-3 gap-2.5">
          {paths.map((p, idx) => (
            <button
              key={p.label}
              type="button"
              onClick={() => {
                stop();
                setPathIdx(idx);
              }}
              className={`rounded-xl border p-3 text-left transition cursor-pointer ${
                pathIdx === idx ? "border-accent bg-accent-soft/50" : "border-line bg-canvas hover:bg-subtle"
              }`}
            >
              <div className="text-xs font-semibold text-ink">{p.label}</div>
              <div className="text-[11px] font-mono text-muted mt-0.5">
                Desplaz. total: <strong className="text-ink">{p.totalDistance} st</strong> · 5ª∥:{" "}
                <strong className={p.parallelFifthCount > 0 ? "text-rose-500" : "text-emerald-500"}>
                  {p.parallelFifthCount}
                </strong>
              </div>
            </button>
          ))}
        </div>
      )}

      {/* SVG Voice-Leading Graph */}
      {activePath && svgMetrics && (
        <div className="overflow-x-auto rounded-xl border border-line bg-slate-950 p-3">
          <svg
            viewBox={`0 0 ${svgMetrics.width} ${svgMetrics.height}`}
            className="w-full min-w-[520px] h-[215px]"
          >
            {/* Connecting lines per voice */}
            {activePath.steps.map((st, c) => {
              if (c === 0) return null;
              const prev = activePath.steps[c - 1];
              const x1 = svgMetrics.xForCol(c - 1);
              const x2 = svgMetrics.xForCol(c);
              return st.chosen.midis.map((m, v) => {
                const pm = prev.chosen.midis[v];
                const y1 = svgMetrics.yForMidi(pm);
                const y2 = svgMetrics.yForMidi(m);
                const absDelta = Math.abs(m - pm);
                const color =
                  absDelta === 0 ? "#34d399" : absDelta <= 2 ? "#38bdf8" : "#fbbf24";
                return (
                  <g key={`${c}_${v}`}>
                    <line
                      x1={x1}
                      y1={y1}
                      x2={x2}
                      y2={y2}
                      stroke={color}
                      strokeWidth={absDelta === 0 ? 2.6 : 2}
                      strokeOpacity={0.85}
                    />
                    <text
                      x={(x1 + x2) / 2}
                      y={(y1 + y2) / 2 - 4}
                      textAnchor="middle"
                      fontSize={9}
                      fontFamily="monospace"
                      fill={color}
                    >
                      {absDelta === 0 ? "=" : `${m - pm > 0 ? "+" : ""}${m - pm}`}
                    </text>
                  </g>
                );
              });
            })}

            {/* Columns & nodes */}
            {activePath.steps.map((st, c) => {
              const x = svgMetrics.xForCol(c);
              const isNow = playingIdx === c;
              return (
                <g key={c}>
                  <line
                    x1={x}
                    y1={svgMetrics.padTop - 8}
                    x2={x}
                    y2={svgMetrics.padTop + svgMetrics.plotH + 8}
                    stroke={isNow ? "#818cf8" : "rgba(148,163,184,0.22)"}
                    strokeDasharray="3 3"
                    strokeWidth={isNow ? 2 : 1}
                  />
                  <text
                    x={x}
                    y={16}
                    textAnchor="middle"
                    fontSize={12}
                    fontWeight="bold"
                    fill={isNow ? "#a5b4fc" : "#e2e8f0"}
                  >
                    {st.chord.symbol}
                  </text>
                  <text x={x} y={svgMetrics.height - 20} textAnchor="middle" fontSize={10} fill="#34d399" fontFamily="monospace">
                    {st.chosen.role}
                  </text>
                  <text x={x} y={svgMetrics.height - 7} textAnchor="middle" fontSize={9.5} fill="#94a3b8">
                    {st.chosen.triadLabel.split(" ")[0]}
                  </text>
                  {st.chosen.midis.map((m, v) => {
                    const y = svgMetrics.yForMidi(m);
                    return (
                      <g
                        key={v}
                        className="cursor-pointer"
                        onClick={() => playChord([36 + st.chord.rootPc, ...st.chosen.midis], 1.1, 0.015)}
                      >
                        <circle
                          cx={x}
                          cy={y}
                          r={isNow ? 7 : 5.5}
                          fill={isNow ? "#818cf8" : "#1e293b"}
                          stroke={isNow ? "#ffffff" : "#94a3b8"}
                          strokeWidth={1.6}
                        />
                        <text
                          x={x}
                          y={y - 9}
                          textAnchor="middle"
                          fontSize={9}
                          fontFamily="monospace"
                          fill="#f8fafc"
                        >
                          {st.chosen.noteNames[v]}
                        </text>
                      </g>
                    );
                  })}
                </g>
              );
            })}
          </svg>
        </div>
      )}

      {/* Legend */}
      <div className="flex flex-wrap gap-4 text-[11px] text-muted">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
          Nota común (0 st)
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-sky-400" />
          Grado conjunto (±1–2 st)
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
          Salto (≥3 st)
        </span>
      </div>
    </section>
  );
}
