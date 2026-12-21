import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeftRight, Compass, Layers, Play, RotateCcw, Square } from "lucide-react";
import {
  generateBarryHarrisScaleAndVoicings,
  type BarryHarrisScaleType,
  type BarryHarrisVoicingLayout,
} from "../lib/barryHarrisEngine";
import { solveNegativeHarmony } from "../lib/negativeHarmonySolver";
import {
  applyNeoRiemannOp,
  buildLydianGravityLadder,
  buildTonnetzTriad,
  type NeoRiemannOp,
  type TriadQuality,
} from "../lib/tonalGravityEngine";
import { NOTE_NAMES, playChord, playPianoNote } from "../lib/audio";

type ModernSubView = "harris" | "negative" | "gravity";

const HARRIS_SCALE_OPTIONS: Array<{ id: BarryHarrisScaleType; label: string }> = [
  { id: "major6", label: "Mayor 6ª Disminuida" },
  { id: "minor6", label: "Menor 6ª Disminuida" },
  { id: "dom7", label: "Dominante 7ª Disminuida" },
  { id: "dom7b5", label: "Dominante 7♭5 Disminuida" },
];

const NEGATIVE_PRESETS = [
  { label: "II – V – I (Jazz)", prog: "Dm7 | G7 | Cmaj7" },
  { label: "I – vi – IV – V", prog: "C | Am | F | G7" },
  { label: "I – IV – V7 – I", prog: "C6 | Fmaj7 | G7 | C6" },
];

export function ModernTheoryLab() {
  const [subView, setSubView] = useState<ModernSubView>("harris");

  // Barry Harris state
  const [bhRootPc, setBhRootPc] = useState<number>(0);
  const [bhScaleType, setBhScaleType] = useState<BarryHarrisScaleType>("major6");
  const [bhLayout, setBhLayout] = useState<BarryHarrisVoicingLayout>("drop2");
  const [bhDirection, setBhDirection] = useState<"ascending" | "descending">("ascending");
  const [bhActiveIdx, setBhActiveIdx] = useState<number | null>(null);
  const [bhPlaying, setBhPlaying] = useState(false);

  // Negative Harmony state
  const [negKeyPc, setNegKeyPc] = useState<number>(0);
  const [negProgText, setNegProgText] = useState<string>("Dm7 | G7 | Cmaj7");
  const [negPlayMode, setNegPlayMode] = useState<"original" | "negative" | null>(null);
  const [negActiveIdx, setNegActiveIdx] = useState<number | null>(null);

  // Tonnetz & LCC Gravity state
  const [tonnetzRoot, setTonnetzRoot] = useState<number>(0);
  const [tonnetzQuality, setTonnetzQuality] = useState<TriadQuality>("maj");
  const [tonnetzTrail, setTonnetzTrail] = useState<string[]>(["C"]);
  const [lccTonicPc, setLccTonicPc] = useState<number>(5); // F Lydian classic center
  const [activeLccRank, setActiveLccRank] = useState<number>(1);

  const timersRef = useRef<number[]>([]);

  const clearPlayback = () => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
    setBhPlaying(false);
    setBhActiveIdx(null);
    setNegPlayMode(null);
    setNegActiveIdx(null);
  };

  useEffect(() => () => clearPlayback(), []);

  const harrisResult = useMemo(
    () =>
      generateBarryHarrisScaleAndVoicings(
        bhRootPc,
        bhScaleType,
        bhLayout,
        bhDirection
      ),
    [bhRootPc, bhScaleType, bhLayout, bhDirection]
  );

  const negativeResult = useMemo(
    () => solveNegativeHarmony(negKeyPc, negProgText),
    [negKeyPc, negProgText]
  );

  const centerTriad = useMemo(
    () => buildTonnetzTriad(tonnetzRoot, tonnetzQuality),
    [tonnetzRoot, tonnetzQuality]
  );

  const plrSteps = useMemo(
    () => ({
      P: applyNeoRiemannOp(centerTriad, "P"),
      L: applyNeoRiemannOp(centerTriad, "L"),
      R: applyNeoRiemannOp(centerTriad, "R"),
    }),
    [centerTriad]
  );

  const lccLadder = useMemo(
    () => buildLydianGravityLadder(lccTonicPc),
    [lccTonicPc]
  );

  const playBarryHarrisScale = () => {
    if (bhPlaying) {
      clearPlayback();
      return;
    }
    clearPlayback();
    setBhPlaying(true);

    harrisResult.steps.forEach((st, idx) => {
      const t = window.setTimeout(() => {
        setBhActiveIdx(idx);
        playChord(st.activeMidis, 0.55, 0.012);
      }, idx * 520);
      timersRef.current.push(t);
    });
    const endT = window.setTimeout(
      () => clearPlayback(),
      harrisResult.steps.length * 520 + 150
    );
    timersRef.current.push(endT);
  };

  const playNegativeAB = (mode: "original" | "negative") => {
    if (negPlayMode === mode) {
      clearPlayback();
      return;
    }
    clearPlayback();
    setNegPlayMode(mode);

    negativeResult.chords.forEach((ch, idx) => {
      const midis = mode === "original" ? ch.originalMidis : ch.negativeMidis;
      const t = window.setTimeout(() => {
        setNegActiveIdx(idx);
        playChord(midis, 0.95, 0.018);
      }, idx * 950);
      timersRef.current.push(t);
    });
    const endT = window.setTimeout(
      () => clearPlayback(),
      negativeResult.chords.length * 950 + 180
    );
    timersRef.current.push(endT);
  };

  const handleTonnetzTransform = (op: NeoRiemannOp) => {
    const step = plrSteps[op];
    setTonnetzRoot(step.target.rootPc);
    setTonnetzQuality(step.target.quality);
    setTonnetzTrail((prev) => [...prev.slice(-7), `${step.target.label} (${op})`]);
    playChord(step.target.midis, 0.9, 0.015);
  };

  return (
    <div className="bg-surface border border-border rounded-2xl p-5 sm:p-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="text-xs font-semibold uppercase tracking-wider text-accent">
            Teorías Contemporáneas de Armonía
          </div>
          <h3 className="font-display text-xl font-bold text-ink mt-1">
            Barry Harris, Armonía Negativa y Gravedad Tonal (LCC / Tonnetz)
          </h3>
        </div>

        <div className="flex flex-wrap items-center gap-1 p-1 bg-subtle rounded-xl">
          {(
            [
              { id: "harris" as const, label: "Barry Harris (6ª Dism.)" },
              { id: "negative" as const, label: "Armonía Negativa" },
              { id: "gravity" as const, label: "Tonnetz + Lidio Cromático" },
            ]
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                clearPlayback();
                setSubView(item.id);
              }}
              className={`px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                subView === item.id
                  ? "bg-surface text-accent shadow-xs"
                  : "text-muted hover:text-ink"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {/* PANEL 1: BARRY HARRIS 6TH-DIMINISHED */}
      {subView === "harris" && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
            <div className="flex flex-wrap items-center gap-2">
              <div className="flex flex-wrap gap-1">
                {NOTE_NAMES.map((name, pc) => (
                  <button
                    key={pc}
                    type="button"
                    onClick={() => setBhRootPc(pc)}
                    className={`px-2 py-1 rounded-lg text-xs font-semibold cursor-pointer ${
                      bhRootPc === pc
                        ? "bg-accent text-white"
                        : "bg-subtle text-muted hover:text-ink"
                    }`}
                  >
                    {name}
                  </button>
                ))}
              </div>
            </div>

            <button
              type="button"
              onClick={playBarryHarrisScale}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold cursor-pointer ${
                bhPlaying
                  ? "bg-rose-500 text-white"
                  : "bg-accent text-white hover:bg-accent/90"
              }`}
            >
              {bhPlaying ? (
                <Square className="w-3.5 h-3.5" />
              ) : (
                <Play className="w-3.5 h-3.5" />
              )}
              {bhPlaying ? "Detener Escala" : "Escuchar Escala de Acordes"}
            </button>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-1.5">
              {HARRIS_SCALE_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setBhScaleType(opt.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${
                    bhScaleType === opt.id
                      ? "bg-accent/10 border-accent text-accent"
                      : "bg-subtle/40 border-border text-ink hover:border-accent/50"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2">
              <div className="flex p-0.5 bg-subtle rounded-lg">
                {(["drop2", "closed"] as const).map((lay) => (
                  <button
                    key={lay}
                    type="button"
                    onClick={() => setBhLayout(lay)}
                    className={`px-2.5 py-1 text-xs font-semibold rounded-md cursor-pointer ${
                      bhLayout === lay
                        ? "bg-surface text-accent shadow-xs"
                        : "text-muted"
                    }`}
                  >
                    {lay === "drop2" ? "Drop 2" : "Cerrado"}
                  </button>
                ))}
              </div>
              <div className="flex p-0.5 bg-subtle rounded-lg">
                {(["ascending", "descending"] as const).map((dir) => (
                  <button
                    key={dir}
                    type="button"
                    onClick={() => setBhDirection(dir)}
                    className={`px-2.5 py-1 text-xs font-semibold rounded-md cursor-pointer ${
                      bhDirection === dir
                        ? "bg-surface text-accent shadow-xs"
                        : "text-muted"
                    }`}
                  >
                    {dir === "ascending" ? "Asc." : "Desc."}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="text-xs text-muted">
            <span className="font-semibold text-ink">{harrisResult.scaleName}:</span>{" "}
            <span className="font-mono">{harrisResult.scaleNoteNames.join(" · ")}</span>
          </div>

          {/* 9 Alternating Voicings */}
          <div className="grid grid-cols-3 sm:grid-cols-5 lg:grid-cols-9 gap-2">
            {harrisResult.steps.map((step, idx) => {
              const isPrimary = step.role === "chord_6";
              const isActive = bhActiveIdx === idx;
              return (
                <button
                  key={`${step.degreeIndex}_${idx}`}
                  type="button"
                  onClick={() => {
                    setBhActiveIdx(idx);
                    playChord(step.activeMidis, 0.75, 0.014);
                  }}
                  className={`text-left rounded-xl p-2.5 border transition-all cursor-pointer ${
                    isActive
                      ? "bg-accent/15 border-accent ring-2 ring-accent/30"
                      : isPrimary
                      ? "bg-subtle/60 border-border hover:border-accent"
                      : "bg-amber-500/8 border-amber-500/30 hover:border-amber-500"
                  }`}
                >
                  <div className="text-[10px] text-muted">
                    {isPrimary ? "Tónica / Base" : "°7 de paso"}
                  </div>
                  <div className="text-xs font-bold text-ink mt-0.5">
                    {step.chordLabel}
                  </div>
                  <div className="mt-1.5 space-y-0.5 font-mono text-[11px] text-muted">
                    {[...step.activeNoteNames].reverse().map((n, i) => (
                      <div key={i} className={i === 0 ? "text-accent font-semibold" : ""}>
                        {n}
                      </div>
                    ))}
                  </div>
                </button>
              );
            })}
          </div>

          {/* 4 Dominants from 1 Diminished */}
          <div className="border-t border-border pt-4 space-y-2.5">
            <div className="text-xs font-semibold text-ink flex items-center gap-1.5">
              <Layers className="w-3.5 h-3.5 text-accent" />
              Regla de los 4 Dominantes desde 1 Acorde Disminuido (bajar 1 semitono cada voz)
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {harrisResult.borrowedDominants.map((dom, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => playChord(dom.midis, 0.85, 0.015)}
                  className="text-left p-3 rounded-xl bg-subtle/40 border border-border hover:border-accent cursor-pointer transition-colors"
                >
                  <div className="text-sm font-bold text-ink">{dom.symbol}</div>
                  <div className="text-[11px] text-muted mt-0.5">
                    {dom.dimSourceNote} → {dom.loweredNote} (−1 st)
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* PANEL 2: NEGATIVE HARMONY */}
      {subView === "negative" && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
            <div className="space-y-2">
              <div className="text-xs text-muted">
                <span className="font-semibold text-ink">Centro Tonal:</span>{" "}
                {negativeResult.keyName} Mayor
                <span className="mx-2" aria-hidden="true">
                  ·
                </span>
                <span className="font-semibold text-accent">
                  Eje de Reflexión: {negativeResult.axisLabel}
                </span>
              </div>
              <div className="flex flex-wrap gap-1">
                {NOTE_NAMES.map((name, pc) => (
                  <button
                    key={pc}
                    type="button"
                    onClick={() => setNegKeyPc(pc)}
                    className={`px-2 py-1 rounded-lg text-xs font-semibold cursor-pointer ${
                      negKeyPc === pc
                        ? "bg-accent text-white"
                        : "bg-subtle text-muted hover:text-ink"
                    }`}
                  >
                    {name}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => playNegativeAB("original")}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold cursor-pointer ${
                  negPlayMode === "original"
                    ? "bg-rose-500 text-white"
                    : "bg-surface border border-border text-ink hover:border-accent"
                }`}
              >
                {negPlayMode === "original" ? (
                  <Square className="w-3.5 h-3.5" />
                ) : (
                  <Play className="w-3.5 h-3.5" />
                )}
                Escuchar Original
              </button>

              <button
                type="button"
                onClick={() => playNegativeAB("negative")}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold cursor-pointer ${
                  negPlayMode === "negative"
                    ? "bg-rose-500 text-white"
                    : "bg-accent text-white hover:bg-accent/90"
                }`}
              >
                {negPlayMode === "negative" ? (
                  <Square className="w-3.5 h-3.5" />
                ) : (
                  <Play className="w-3.5 h-3.5" />
                )}
                Escuchar Negativa
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <input
              type="text"
              value={negProgText}
              onChange={(e) => setNegProgText(e.target.value)}
              placeholder="Ej: Dm7 | G7 | Cmaj7"
              aria-label="Progresión para invertir con armonía negativa"
              className="flex-1 min-w-[220px] px-3 py-2 rounded-xl bg-subtle/60 border border-border text-xs font-mono text-ink"
            />
            {NEGATIVE_PRESETS.map((p) => (
              <button
                key={p.label}
                type="button"
                onClick={() => setNegProgText(p.prog)}
                className="px-3 py-2 rounded-xl bg-subtle border border-border text-xs font-medium text-ink hover:border-accent cursor-pointer"
              >
                {p.label}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {negativeResult.chords.map((ch) => {
              const isActive = negActiveIdx === ch.index;
              return (
                <div
                  key={ch.index}
                  className={`rounded-xl p-4 border space-y-3 transition-all ${
                    isActive
                      ? "bg-accent/10 border-accent ring-2 ring-accent/30"
                      : "bg-subtle/40 border-border"
                  }`}
                >
                  <div className="text-[11px] text-muted">{ch.functionMirror}</div>

                  <div className="flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => playChord(ch.originalMidis, 0.9, 0.015)}
                      className="text-left hover:text-accent cursor-pointer"
                    >
                      <div className="text-[10px] text-muted">Original</div>
                      <div className="font-display text-lg font-bold text-ink">
                        {ch.originalSymbol}
                      </div>
                      <div className="font-mono text-[11px] text-muted">
                        {ch.originalNames.join(" ")}
                      </div>
                    </button>

                    <ArrowLeftRight className="w-4 h-4 text-accent shrink-0" />

                    <button
                      type="button"
                      onClick={() => playChord(ch.negativeMidis, 0.9, 0.015)}
                      className="text-right hover:opacity-80 cursor-pointer"
                    >
                      <div className="text-[10px] text-accent">Negativa</div>
                      <div className="font-display text-lg font-bold text-accent">
                        {ch.negativeSymbol}
                      </div>
                      <div className="font-mono text-[11px] text-muted">
                        {ch.negativeNames.join(" ")}
                      </div>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* PANEL 3: NEO-RIEMANNIAN TONNETZ + LYDIAN CHROMATIC CONCEPT */}
      {subView === "gravity" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Interactive Neo-Riemannian Tonnetz */}
          <div className="lg:col-span-6 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-xs font-semibold text-ink flex items-center gap-1.5">
                  <Compass className="w-4 h-4 text-accent" />
                  Red Neo-Riemanniana (Tonnetz P · L · R)
                </div>
                <div className="text-[11px] text-muted mt-0.5">
                  Haz clic en P, L o R para navegar por conducción mínima de voces.
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setTonnetzRoot(0);
                  setTonnetzQuality("maj");
                  setTonnetzTrail(["C"]);
                  playChord(buildTonnetzTriad(0, "maj").midis, 0.85, 0.015);
                }}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-border text-xs text-muted hover:text-ink cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Reiniciar Do
              </button>
            </div>

            {/* Interactive SVG Lattice */}
            <div className="bg-subtle/40 border border-border rounded-xl p-3">
              <svg viewBox="0 0 360 250" className="w-full h-60 select-none">
                {/* Connecting edges */}
                <line x1="180" y1="125" x2="180" y2="42" stroke="#6366f1" strokeOpacity="0.45" strokeWidth="2" />
                <line x1="180" y1="125" x2="72" y2="195" stroke="#10b981" strokeOpacity="0.45" strokeWidth="2" />
                <line x1="180" y1="125" x2="288" y2="195" stroke="#f59e0b" strokeOpacity="0.45" strokeWidth="2" />

                {/* P Node (Top) */}
                <g
                  className="cursor-pointer"
                  onClick={() => handleTonnetzTransform("P")}
                >
                  <circle cx="180" cy="42" r="28" fill="#6366f1" fillOpacity="0.14" stroke="#6366f1" strokeWidth="1.5" />
                  <text x="180" y="38" textAnchor="middle" fontSize="13" fontWeight="700" fill="currentColor">
                    {plrSteps.P.target.label}
                  </text>
                  <text x="180" y="53" textAnchor="middle" fontSize="10" fill="#6366f1" fontWeight="600">
                    P · {plrSteps.P.movedNoteSummary}
                  </text>
                </g>

                {/* L Node (Bottom Left) */}
                <g
                  className="cursor-pointer"
                  onClick={() => handleTonnetzTransform("L")}
                >
                  <circle cx="72" cy="195" r="30" fill="#10b981" fillOpacity="0.14" stroke="#10b981" strokeWidth="1.5" />
                  <text x="72" y="191" textAnchor="middle" fontSize="13" fontWeight="700" fill="currentColor">
                    {plrSteps.L.target.label}
                  </text>
                  <text x="72" y="206" textAnchor="middle" fontSize="10" fill="#10b981" fontWeight="600">
                    L · {plrSteps.L.movedNoteSummary}
                  </text>
                </g>

                {/* R Node (Bottom Right) */}
                <g
                  className="cursor-pointer"
                  onClick={() => handleTonnetzTransform("R")}
                >
                  <circle cx="288" cy="195" r="30" fill="#f59e0b" fillOpacity="0.14" stroke="#f59e0b" strokeWidth="1.5" />
                  <text x="288" y="191" textAnchor="middle" fontSize="13" fontWeight="700" fill="currentColor">
                    {plrSteps.R.target.label}
                  </text>
                  <text x="288" y="206" textAnchor="middle" fontSize="10" fill="#d97706" fontWeight="600">
                    R · {plrSteps.R.movedNoteSummary}
                  </text>
                </g>

                {/* Center Active Triad */}
                <g
                  className="cursor-pointer"
                  onClick={() => playChord(centerTriad.midis, 0.9, 0.015)}
                >
                  <circle cx="180" cy="125" r="38" fill="#6366f1" />
                  <text x="180" y="122" textAnchor="middle" fontSize="17" fontWeight="800" fill="#ffffff">
                    {centerTriad.label}
                  </text>
                  <text x="180" y="139" textAnchor="middle" fontSize="10" fill="#e0e7ff">
                    {centerTriad.noteNames.join(" ")}
                  </text>
                </g>
              </svg>
            </div>

            <div className="text-xs text-muted space-y-1">
              <div>
                <span className="font-semibold text-ink">Recorrido Tonnetz:</span>{" "}
                <span className="font-mono">{tonnetzTrail.join(" → ")}</span>
              </div>
              <div className="grid grid-cols-3 gap-2 pt-1">
                {(["P", "L", "R"] as NeoRiemannOp[]).map((op) => (
                  <button
                    key={op}
                    type="button"
                    onClick={() => handleTonnetzTransform(op)}
                    className="p-2 rounded-lg bg-subtle/60 border border-border text-left hover:border-accent cursor-pointer"
                  >
                    <div className="font-bold text-ink">{plrSteps[op].opTitle}</div>
                    <div className="text-[10px] text-muted mt-0.5">
                      → {plrSteps[op].target.label}
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* George Russell Lydian Chromatic Concept Ladder */}
          <div className="lg:col-span-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="text-xs font-semibold text-ink">
                  Concepto Lidio Cromático (George Russell)
                </div>
                <div className="text-[11px] text-muted mt-0.5">
                  De máxima consonancia vertical (Ingoing) a tensión cromática (Outgoing).
                </div>
              </div>
              <select
                value={lccTonicPc}
                onChange={(e) => setLccTonicPc(Number(e.target.value))}
                aria-label="Tónica Lidia"
                className="px-2.5 py-1.5 rounded-lg bg-subtle border border-border text-xs font-semibold text-ink"
              >
                {NOTE_NAMES.map((n, pc) => (
                  <option key={pc} value={pc}>
                    Tónica Lidia: {n}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              {lccLadder.map((lvl) => {
                const isSelected = activeLccRank === lvl.rank;
                const barWidth = Math.round((lvl.rank / 8) * 100);
                return (
                  <button
                    key={lvl.rank}
                    type="button"
                    onClick={() => {
                      setActiveLccRank(lvl.rank);
                      lvl.intervals.slice(0, 8).forEach((iv, i) => {
                        playPianoNote(60 + lccTonicPc + iv, 0.32, i * 0.12, 0.16);
                      });
                    }}
                    className={`w-full text-left rounded-xl p-2.5 border transition-colors cursor-pointer ${
                      isSelected
                        ? "bg-accent/10 border-accent"
                        : "bg-subtle/40 border-border hover:border-accent/50"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-ink">
                        {lvl.rank}. {lvl.name}
                      </span>
                      <span className="text-[11px] font-mono text-accent">
                        {lvl.chordHint}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-3 mt-1.5">
                      <span className="text-[11px] font-mono text-muted truncate">
                        {lvl.noteNames.join(" ")}
                      </span>
                      <div className="w-24 h-1.5 bg-subtle rounded-full overflow-hidden shrink-0">
                        <div
                          className="h-full bg-accent rounded-full"
                          style={{ width: `${barWidth}%` }}
                        />
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
