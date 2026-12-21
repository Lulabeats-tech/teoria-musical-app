import { useEffect, useMemo, useRef, useState } from "react";
import { Play, Square, Sparkles, ArrowRight, Eye, Lock, Unlock, Radio } from "lucide-react";
import { playChord, playPianoNote, NOTE_NAMES, STOP_ALL_AUDIO_EVENT } from "../lib/audio";
import {
  parseChordSymbol,
  parseProgressionText,
  solveProgressionVoiceLeading,
  type GuitarSetKey,
  type VoiceLeadingMode,
  type FretNotePosition
} from "../lib/voiceLeadingEngine";
import { analyzeGuideToneTransition, extractGuideTones } from "../lib/guideToneLens";
import { useWebMidi } from "../hooks/useWebMidi";
import { Piano88 } from "./Piano88";

const QUICK_PROGRESSIONS = [
  { id: "ii_v_i", label: "II–V–I Jazz", value: "Dm9 G13b9 Cmaj9 A7alt" },
  { id: "minor_ii_v", label: "iiø–V7♭9–i", value: "Dm7b5 G7b9 Cm9 F7" },
  { id: "tango", label: "Tango porteño", value: "Am Dm9 E7b9 Am" },
  { id: "andaluz", label: "Cadencia andaluza", value: "Am Gmaj7 Fmaj7 E7" },
  { id: "coltrane_snippet", label: "Giro modal", value: "Fmaj9 Bb13 Ebmaj9 Ab13" }
];

const MODE_OPTIONS: Array<{ id: VoiceLeadingMode; label: string }> = [
  { id: "piano_rootless", label: "Piano Rootless A/B" },
  { id: "piano_drop2", label: "Piano Drop 2" },
  { id: "piano_shell", label: "Piano Shell" },
  { id: "guitar_drop2", label: "Guitarra Drop 2" }
];

const STRING_SET_OPTIONS: GuitarSetKey[] = ["1-2-3-4", "2-3-4-5", "3-4-5-6"];

function GuitarChordBox({
  positions,
  symbol
}: {
  positions: FretNotePosition[];
  symbol: string;
}) {
  const fretted = positions.map((p) => p.fret).filter((f) => f > 0);
  const baseFret = fretted.length > 0 ? Math.max(1, Math.min(...fretted)) : 1;
  const maxFret = fretted.length > 0 ? Math.max(...fretted) : 4;
  const numFrets = Math.max(4, maxFret - baseFret + 1);

  const W = 176;
  const H = 148;
  const padL = 32;
  const padR = 16;
  const padT = 26;
  const padB = 22;
  const stringSpacing = (W - padL - padR) / 5;
  const fretSpacing = (H - padT - padB) / numFrets;

  const byStringIdx = new Map<number, FretNotePosition>();
  positions.forEach((p) => byStringIdx.set(p.stringIdx, p));

  return (
    <div className="bg-surface border border-line rounded-xl p-3 flex flex-col items-center">
      <p className="text-xs font-bold text-ink mb-1">
        {symbol} · Traste {baseFret}
      </p>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-[176px] h-auto" role="img" aria-label={`Diagrama de guitarra ${symbol}`}>
        {baseFret > 1 && (
          <text x="6" y={padT + fretSpacing * 0.65} fontSize="10" fontWeight="700" fill="#475569">
            {baseFret}fr
          </text>
        )}
        {/* Frets */}
        {Array.from({ length: numFrets + 1 }).map((_, f) => (
          <line
            key={`f-${f}`}
            x1={padL}
            y1={padT + f * fretSpacing}
            x2={W - padR}
            y2={padT + f * fretSpacing}
            stroke={f === 0 && baseFret === 1 ? "#0F172A" : "#CBD5E1"}
            strokeWidth={f === 0 && baseFret === 1 ? 3.5 : 1.2}
          />
        ))}
        {/* Strings 6 -> 1 */}
        {Array.from({ length: 6 }).map((_, sIdx) => {
          const x = padL + sIdx * stringSpacing;
          const pos = byStringIdx.get(sIdx);
          return (
            <g key={`s-${sIdx}`}>
              <line x1={x} y1={padT} x2={x} y2={H - padB} stroke="#64748B" strokeWidth={1.6 - sIdx * 0.14} />
              {!pos && (
                <text x={x} y={padT - 8} textAnchor="middle" fontSize="10" fill="#94A3B8" fontWeight="700">
                  ×
                </text>
              )}
              {pos && pos.fret === 0 && (
                <circle cx={x} cy={padT - 10} r="4" fill="none" stroke="#1E3A8A" strokeWidth="1.6" />
              )}
              {pos && pos.fret > 0 && (
                <g>
                  <circle
                    cx={x}
                    cy={padT + (pos.fret - baseFret + 0.5) * fretSpacing}
                    r="8"
                    fill="#1E3A8A"
                  />
                  <text
                    x={x}
                    y={padT + (pos.fret - baseFret + 0.5) * fretSpacing + 3}
                    textAnchor="middle"
                    fontSize="8.5"
                    fontWeight="700"
                    fill="#FFFFFF"
                  >
                    {NOTE_NAMES[pos.midi % 12]}
                  </text>
                </g>
              )}
            </g>
          );
        })}
        {/* String numbers */}
        {["6", "5", "4", "3", "2", "1"].map((lbl, idx) => (
          <text
            key={lbl}
            x={padL + idx * stringSpacing}
            y={H - 6}
            textAnchor="middle"
            fontSize="9"
            fill="#64748B"
          >
            {lbl}
          </text>
        ))}
      </svg>
    </div>
  );
}

export function VoiceLeadingPanel() {
  const [input, setInput] = useState("Dm9 G13b9 Cmaj9 A7alt");
  const [mode, setMode] = useState<VoiceLeadingMode>("piano_rootless");
  const [stringSet, setStringSet] = useState<GuitarSetKey>("1-2-3-4");
  const [activeIdx, setActiveIdx] = useState<number>(0);
  const [playing, setPlaying] = useState<boolean>(false);
  const [showGuideTones, setShowGuideTones] = useState<boolean>(true);
  const [frozenSlots, setFrozenSlots] = useState<Record<number, string>>({});
  const midi = useWebMidi({ enabled: true });
  const timerRef = useRef<number | null>(null);

  const parsedChords = useMemo(() => {
    const base = parseProgressionText(input);
    return base.map((ch, idx) => {
      const frozenSym = frozenSlots[idx];
      if (!frozenSym) return ch;
      return parseChordSymbol(frozenSym) ?? ch;
    });
  }, [input, frozenSlots]);
  const solution = useMemo(
    () => solveProgressionVoiceLeading(parsedChords, mode, stringSet, mode === "piano_shell" ? 55 : 62),
    [parsedChords, mode, stringSet]
  );

  const safeActiveIdx = solution.steps.length > 0 ? activeIdx % solution.steps.length : 0;
  const activeStep = solution.steps[safeActiveIdx] ?? null;

  const toggleFreezeSlot = (idx: number, symbol: string) => {
    setFrozenSlots((prev) => {
      if (prev[idx]) {
        const next = { ...prev };
        delete next[idx];
        return next;
      }
      return { ...prev, [idx]: symbol };
    });
  };

  useEffect(() => {
    const onStopAll = () => {
      if (timerRef.current) {
        window.clearTimeout(timerRef.current);
        timerRef.current = null;
      }
      setPlaying(false);
    };
    window.addEventListener(STOP_ALL_AUDIO_EVENT, onStopAll);
    return () => {
      window.removeEventListener(STOP_ALL_AUDIO_EVENT, onStopAll);
      if (timerRef.current) window.clearTimeout(timerRef.current);
    };
  }, []);

  useEffect(() => {
    if (!playing || solution.steps.length === 0) {
      if (timerRef.current) {
        window.clearTimeout(timerRef.current);
        timerRef.current = null;
      }
      return;
    }

    let cancelled = false;
    let idx = 0;

    const tick = () => {
      if (cancelled) return;
      const step = solution.steps[idx];
      setActiveIdx(idx);
      playChord(step.voicing.midis, 1.35, 0.015);
      if (midi.midiOutEnabled) midi.sendChord(step.voicing.midis, 82, 1200);
      idx = (idx + 1) % solution.steps.length;
      timerRef.current = window.setTimeout(tick, 1450);
    };

    tick();
    return () => {
      cancelled = true;
      if (timerRef.current) window.clearTimeout(timerRef.current);
    };
  }, [playing, solution.steps]);

  const splitPianoHands = (midis: number[]) => {
    if (midis.length <= 2) return { lh: midis, rh: [] as number[] };
    if (mode === "piano_drop2") return { lh: midis.slice(0, 2), rh: midis.slice(2) };
    return { lh: midis, rh: [] as number[] };
  };

  return (
    <div className="bg-surface border border-line rounded-xl p-5 md:p-6 space-y-5">
      <div className="flex flex-col md:flex-row md:items-start justify-between gap-3 pb-4 border-b border-line">
        <div>
          <h3 className="font-display text-xl md:text-2xl font-semibold text-ink inline-flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-accent" aria-hidden="true" />
            <span>Motor de Voice Leading Óptimo (Viterbi)</span>
          </h3>
          <p className="text-xs text-muted mt-1 max-w-2xl">
            Escribe cualquier progresión de acordes y el algoritmo calcula la conducción de voces de mínima distancia global en piano o en un set de cuerdas de guitarra, evitando saltos bruscos y barro armónico.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setPlaying((v) => !v)}
          className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer shrink-0 ${
            playing ? "bg-red-600 hover:bg-red-700 text-white" : "bg-accent hover:bg-accent/90 text-white"
          }`}
        >
          {playing ? (
            <>
              <Square className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
              <span>Detener</span>
            </>
          ) : (
            <>
              <Play className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
              <span>Escuchar enlace</span>
            </>
          )}
        </button>
      </div>

      {/* Input + quick presets */}
      <div className="space-y-2.5">
        <div className="flex flex-col sm:flex-row gap-2.5">
          <input
            type="text"
            value={input}
            onChange={(e) => {
              setPlaying(false);
              setInput(e.target.value);
            }}
            aria-label="Progresión de acordes para voice leading"
            placeholder="Ej: Dm9 G13b9 Cmaj9 A7alt"
            className="flex-1 px-3.5 py-2 text-sm font-mono bg-canvas border border-line rounded-lg text-ink"
          />
          <div className="flex flex-wrap items-center gap-1 p-1 bg-subtle rounded-lg">
            {MODE_OPTIONS.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setMode(m.id)}
                className={`px-2.5 py-1.5 text-[11px] font-semibold rounded-md cursor-pointer transition-colors whitespace-nowrap ${
                  mode === m.id ? "bg-surface text-accent shadow-xs" : "text-muted hover:text-ink"
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap gap-1.5">
            {QUICK_PROGRESSIONS.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => {
                  setPlaying(false);
                  setInput(p.value);
                  setActiveIdx(0);
                }}
                className="px-2.5 py-1 text-[11px] font-semibold bg-canvas border border-line rounded-md text-muted hover:text-ink hover:border-accent/40 cursor-pointer transition-colors"
              >
                {p.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setShowGuideTones((v) => !v)}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-semibold rounded-md border cursor-pointer transition-colors ${
                showGuideTones
                  ? "bg-accent-soft border-accent/50 text-accent"
                  : "bg-canvas border-line text-muted hover:text-ink"
              }`}
            >
              <Eye className="w-3.5 h-3.5" />
              <span>Lente de Tonos Guía (3ª y 7ª)</span>
            </button>
            {Object.keys(frozenSlots).length > 0 && (
              <button
                type="button"
                onClick={() => setFrozenSlots({})}
                className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold rounded-md border border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-300 cursor-pointer"
              >
                <Unlock className="w-3 h-3" />
                <span>Soltar fijados ({Object.keys(frozenSlots).length})</span>
              </button>
            )}
            {midi.outputs.length > 0 && (
              <button
                type="button"
                onClick={() => midi.setMidiOutEnabled(!midi.midiOutEnabled)}
                className={`inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold rounded-md border cursor-pointer ${
                  midi.midiOutEnabled
                    ? "bg-emerald-500/15 border-emerald-500 text-emerald-700 dark:text-emerald-300"
                    : "bg-canvas border-line text-muted hover:text-ink"
                }`}
              >
                <Radio className="w-3 h-3" />
                <span>{midi.midiOutEnabled ? "MIDI Out ON" : "MIDI Out"}</span>
              </button>
            )}
            {mode === "guitar_drop2" && (
              <div className="flex items-center gap-1.5 text-[11px]">
                <span className="font-semibold text-muted">Set de cuerdas:</span>
                {STRING_SET_OPTIONS.map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setStringSet(s)}
                    className={`px-2 py-1 font-mono font-semibold rounded border cursor-pointer ${
                      stringSet === s
                        ? "bg-accent text-white border-accent"
                        : "bg-canvas text-ink border-line"
                    }`}
                  >
                    {s}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Metrics summary */}
      {solution.steps.length > 0 && (
        <div className="flex flex-wrap items-center gap-3 px-3.5 py-2.5 rounded-lg bg-accent-soft text-accent text-xs font-semibold">
          <span>Movimiento total óptimo: {solution.totalSemitoneMovement} semitonos</span>
          <span aria-hidden="true">·</span>
          <span className="text-ink/80">En fundamental sin optimizar: {solution.naiveRootMovement} st</span>
          {solution.savedSemitones > 0 && (
            <>
              <span aria-hidden="true">·</span>
              <span className="text-emerald-700 font-bold">
                Ahorro: −{solution.savedSemitones} semitonos de salto
              </span>
            </>
          )}
        </div>
      )}

      {/* Solved Voicing Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {solution.steps.map((step, idx) => {
          const active = idx === safeActiveIdx;
          const isFrozen = Boolean(frozenSlots[idx]);
          const guideInfo = showGuideTones ? extractGuideTones(step.chord.symbol) : null;
          const prevStep = idx > 0 ? solution.steps[idx - 1] : null;
          const transition =
            showGuideTones && prevStep
              ? analyzeGuideToneTransition(prevStep.chord.symbol, step.chord.symbol)
              : null;

          return (
            <div
              key={`${step.chord.symbol}-${idx}`}
              role="button"
              tabIndex={0}
              onClick={() => {
                setActiveIdx(idx);
                playChord(step.voicing.midis, 1.35, 0.015);
                if (midi.midiOutEnabled) midi.sendChord(step.voicing.midis, 82, 1100);
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  setActiveIdx(idx);
                  playChord(step.voicing.midis, 1.35, 0.015);
                }
              }}
              className={`text-left p-3.5 rounded-xl border transition-all cursor-pointer space-y-2 ${
                active
                  ? "bg-accent-soft border-accent shadow-xs"
                  : isFrozen
                  ? "bg-amber-500/5 border-amber-500/50"
                  : "bg-canvas border-line hover:border-accent/40"
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-base font-bold text-ink">{step.chord.symbol}</span>
                <div className="flex items-center gap-1.5">
                  {idx > 0 && (
                    <span className="text-[10px] font-mono font-semibold text-muted">
                      {step.stepCost} st
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      toggleFreezeSlot(idx, step.chord.symbol);
                    }}
                    title={isFrozen ? "Desbloquear acorde" : "Fijar acorde mientras probás sustituciones"}
                    aria-label={isFrozen ? `Desbloquear ${step.chord.symbol}` : `Fijar ${step.chord.symbol}`}
                    className={`p-1 rounded border cursor-pointer transition ${
                      isFrozen
                        ? "bg-amber-500 border-amber-500 text-slate-950"
                        : "bg-surface border-line text-muted hover:text-ink"
                    }`}
                  >
                    {isFrozen ? <Lock className="w-3 h-3" /> : <Unlock className="w-3 h-3" />}
                  </button>
                </div>
              </div>
              <p className="text-[11px] font-semibold text-accent">{step.voicing.label}</p>
              <p className="font-mono text-xs text-ink">
                {step.noteNames.join(" · ")}
              </p>

              {/* Guide tones pills (3rd and 7th) */}
              {showGuideTones && guideInfo && (
                <div className="flex flex-wrap items-center gap-1">
                  <span className="text-[10px] font-mono font-semibold px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30">
                    {guideInfo.thirdLabel}: {guideInfo.thirdName}
                  </span>
                  <span className="text-[10px] font-mono font-semibold px-1.5 py-0.5 rounded bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 border border-indigo-500/30">
                    {guideInfo.seventhLabel}: {guideInfo.seventhName}
                  </span>
                </div>
              )}

              {showGuideTones && transition && (
                <p className="text-[10px] text-ink/85 leading-snug bg-surface border border-line/70 rounded-md px-2 py-1">
                  {transition.summary}
                </p>
              )}

              {step.movements.length > 0 && (
                <div className="flex flex-wrap gap-1 pt-1 border-t border-line/60">
                  {step.movements.map((mv, mIdx) => (
                    <span
                      key={mIdx}
                      className={`text-[10px] font-mono px-1.5 py-0.5 rounded inline-flex items-center gap-0.5 ${
                        mv.delta === 0
                          ? "bg-emerald-100 text-emerald-800"
                          : Math.abs(mv.delta) <= 2
                          ? "bg-blue-100 text-blue-800"
                          : "bg-amber-100 text-amber-800"
                      }`}
                    >
                      {mv.delta === 0 ? "= común" : mv.delta > 0 ? `↑+${mv.delta}` : `↓${mv.delta}`}
                    </span>
                  ))}
                </div>
              )}
              {idx < solution.steps.length - 1 && (
                <div className="hidden lg:flex justify-end text-muted/40">
                  <ArrowRight className="w-3 h-3" aria-hidden="true" />
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Live Visual Preview: Guitar Diagram or Piano88 */}
      {activeStep && mode === "guitar_drop2" && activeStep.voicing.fretPositions ? (
        <div className="flex flex-wrap items-center justify-center gap-4 pt-2">
          {solution.steps.map(
            (st, i) =>
              st.voicing.fretPositions && (
                <div
                  key={`box-${i}`}
                  onClick={() => {
                    setActiveIdx(i);
                    playChord(st.voicing.midis, 1.35, 0.015);
                  }}
                  className={`cursor-pointer rounded-xl transition-all ${
                    i === safeActiveIdx ? "ring-2 ring-accent" : "opacity-80 hover:opacity-100"
                  }`}
                >
                  <GuitarChordBox
                    positions={st.voicing.fretPositions}
                    symbol={st.chord.symbol}
                  />
                </div>
              )
          )}
        </div>
      ) : activeStep ? (
        <div className="bg-slate-900 rounded-xl p-4 border border-slate-800">
          {(() => {
            const { lh, rh } = splitPianoHands(activeStep.voicing.midis);
            return (
              <Piano88
                hand={rh.length > 0 ? "both" : "LH"}
                labelMode="note"
                lhMidis={lh}
                rhMidis={rh}
                onKeyClick={(midi) => playPianoNote(midi, 0.75)}
                autoScroll
                showMinimap
              />
            );
          })()}
        </div>
      ) : null}
    </div>
  );
}
