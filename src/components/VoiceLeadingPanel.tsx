import { useEffect, useMemo, useRef, useState } from "react";
import { Play, Square, Sparkles, ArrowRight, Eye, Lock, Unlock, Radio, Grid3x3 } from "lucide-react";
import {
  playAcousticBassNote,
  playChord,
  playGuitarNote,
  playPianoNote,
  playWindNote,
  NOTE_NAMES,
  STOP_ALL_AUDIO_EVENT,
} from "../lib/audio";
import {
  parseChordSymbol,
  parseProgressionText,
  solveProgressionVoiceLeading,
  type GuitarSetKey,
  type VoiceLeadingMode,
  type FretNotePosition,
} from "../lib/voiceLeadingEngine";
import { TUNINGS, type InstrumentPreset } from "../lib/fretboardEngine";
import { analyzeGuideToneTransition, extractGuideTones } from "../lib/guideToneLens";
import { useWebMidi } from "../hooks/useWebMidi";
import { useInstrument } from "../context/InstrumentContext";
import { Piano88 } from "./Piano88";
import FretboardVisualizer from "./FretboardVisualizer";
import { AdaptiveInstrumentScore, type AdaptiveScoreEvent } from "./AdaptiveInstrumentScore";

const QUICK_PROGRESSIONS = [
  { id: "ii_v_i", label: "II–V–I Jazz", value: "Dm9 G13b9 Cmaj9 A7alt" },
  { id: "minor_ii_v", label: "iiø–V7♭9–i", value: "Dm7b5 G7b9 Cm9 F7" },
  { id: "tango", label: "Tango porteño", value: "Am Dm9 E7b9 Am" },
  { id: "andaluz", label: "Cadencia andaluza", value: "Am Gmaj7 Fmaj7 E7" },
  { id: "coltrane_snippet", label: "Giro modal", value: "Fmaj9 Bb13 Ebmaj9 Ab13" },
];

type InstrumentFamily = "keyboard" | "guitar" | "bass" | "melodic";

const PIANO_MODE_OPTIONS: Array<{ id: VoiceLeadingMode; label: string }> = [
  { id: "piano_rootless", label: "Rootless A/B" },
  { id: "piano_drop2", label: "Drop 2" },
  { id: "piano_shell", label: "Shell 3ª–7ª" },
  { id: "piano_two_hands", label: "Dos Manos 1–7 + 3–9" },
];

const STRING_MODE_OPTIONS: Array<{ id: VoiceLeadingMode; label: string }> = [
  { id: "guitar_drop2", label: "Drop 2" },
  { id: "string_drop3", label: "Drop 3" },
  { id: "string_shell", label: "Shell / Tonos Guía 3ª–7ª" },
  { id: "string_upper_triad", label: "Tríadas Superiores" },
];

const MELODIC_MODE_OPTIONS: Array<{ id: VoiceLeadingMode; label: string }> = [
  { id: "melodic_arpeggio", label: "Arpegio de Enlace (3ª → 7ª → 9ª → 5ª)" },
];

const STRING_SET_OPTIONS: GuitarSetKey[] = ["1-2-3-4", "2-3-4-5", "3-4-5-6"];

const GUITAR_TUNING_CHOICES: Array<{ id: "guitar_6" | "drop_d" | "guitar_7"; label: string }> = [
  { id: "guitar_6", label: "6 cdas" },
  { id: "drop_d", label: "Drop D" },
  { id: "guitar_7", label: "7 cdas" },
];

const BASS_TUNING_CHOICES: Array<{ id: "bass_4" | "bass_5"; label: string }> = [
  { id: "bass_4", label: "4 cdas" },
  { id: "bass_5", label: "5 cdas" },
];

function StringChordBox({
  positions,
  symbol,
  numStrings,
  tuningLabels,
}: {
  positions: FretNotePosition[];
  symbol: string;
  numStrings: number;
  tuningLabels: string[];
}) {
  const fretted = positions.map((p) => p.fret).filter((f) => f > 0);
  const baseFret = fretted.length > 0 ? Math.max(1, Math.min(...fretted)) : 1;
  const maxFret = fretted.length > 0 ? Math.max(...fretted) : 4;
  const numFrets = Math.max(4, maxFret - baseFret + 1);

  const W = numStrings <= 4 ? 156 : numStrings === 5 ? 168 : numStrings === 6 ? 180 : 196;
  const H = 152;
  const padL = 32;
  const padR = 16;
  const padT = 26;
  const padB = 24;
  const stringSpacing = (W - padL - padR) / Math.max(1, numStrings - 1);
  const fretSpacing = (H - padT - padB) / numFrets;

  const byStringIdx = new Map<number, FretNotePosition>();
  positions.forEach((p) => byStringIdx.set(p.stringIdx, p));

  return (
    <div className="bg-surface border border-line rounded-xl p-3 flex flex-col items-center">
      <p className="text-xs font-bold text-ink mb-1">
        {symbol} · {baseFret > 0 ? `Traste ${baseFret}` : "Abierto"}
      </p>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="h-auto max-w-full"
        style={{ width: `${W}px` }}
        role="img"
        aria-label={`Diagrama de ${numStrings} cuerdas para ${symbol}`}
      >
        {baseFret > 1 && (
          <text x="5" y={padT + fretSpacing * 0.65} fontSize="10" fontWeight="700" fill="#475569">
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
        {/* Strings low -> high */}
        {Array.from({ length: numStrings }).map((_, sIdx) => {
          const x = padL + sIdx * stringSpacing;
          const pos = byStringIdx.get(sIdx);
          const strokeW = Math.max(0.9, 2.0 - sIdx * (1.0 / Math.max(1, numStrings - 1)));
          return (
            <g key={`s-${sIdx}`}>
              <line x1={x} y1={padT} x2={x} y2={H - padB} stroke="#64748B" strokeWidth={strokeW} />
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
                    {NOTE_NAMES[((pos.midi % 12) + 12) % 12]}
                  </text>
                </g>
              )}
            </g>
          );
        })}
        {/* String pitch labels */}
        {tuningLabels.map((lbl, idx) => (
          <text
            key={`${lbl}-${idx}`}
            x={padL + idx * stringSpacing}
            y={H - 7}
            textAnchor="middle"
            fontSize="9"
            fontWeight="600"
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
  const { instrumentProfile, transpositionMeta, clef } = useInstrument();

  const family: InstrumentFamily = useMemo(() => {
    if (instrumentProfile === "guitar") return "guitar";
    if (instrumentProfile === "bass") return "bass";
    if (instrumentProfile === "melodic") return "melodic";
    return "keyboard"; // piano, theory (and fallback)
  }, [instrumentProfile]);

  const modeOptions = useMemo(() => {
    if (family === "guitar" || family === "bass") return STRING_MODE_OPTIONS;
    if (family === "melodic") return MELODIC_MODE_OPTIONS;
    return PIANO_MODE_OPTIONS;
  }, [family]);

  const [input, setInput] = useState("Dm9 G13b9 Cmaj9 A7alt");
  const [mode, setMode] = useState<VoiceLeadingMode>("piano_rootless");
  const [stringSet, setStringSet] = useState<GuitarSetKey>("1-2-3-4");
  const [guitarPreset, setGuitarPreset] = useState<"guitar_6" | "drop_d" | "guitar_7">("guitar_6");
  const [bassPreset, setBassPreset] = useState<"bass_4" | "bass_5">("bass_4");
  const [showFretboard, setShowFretboard] = useState<boolean>(false);
  const [activeIdx, setActiveIdx] = useState<number>(0);
  const [activeMelodicSubIdx, setActiveMelodicSubIdx] = useState<number>(0);
  const [playing, setPlaying] = useState<boolean>(false);
  const [showGuideTones, setShowGuideTones] = useState<boolean>(true);
  const [frozenSlots, setFrozenSlots] = useState<Record<number, string>>({});
  const midi = useWebMidi({ enabled: true });
  const timerRef = useRef<number | null>(null);

  // Keep selected voicing mode valid when the user switches instrument in TopBar
  useEffect(() => {
    if (!modeOptions.some((o) => o.id === mode)) {
      setMode(modeOptions[0].id);
    }
    if (family === "keyboard" || family === "melodic") {
      setShowFretboard(false);
    }
    setActiveIdx(0);
    setActiveMelodicSubIdx(0);
    setPlaying(false);
  }, [family, modeOptions]);

  const effectiveMode: VoiceLeadingMode = modeOptions.some((o) => o.id === mode)
    ? mode
    : modeOptions[0].id;

  const activeFretPreset: InstrumentPreset = family === "bass" ? bassPreset : guitarPreset;
  const activeTuning = TUNINGS[activeFretPreset];
  const openMidis = activeTuning.openMidis;
  const numStrings = openMidis.length;
  const tuningLabels = useMemo(
    () => openMidis.map((m) => NOTE_NAMES[((m % 12) + 12) % 12]),
    [openMidis]
  );

  const parsedChords = useMemo(() => {
    const base = parseProgressionText(input);
    return base.map((ch, idx) => {
      const frozenSym = frozenSlots[idx];
      if (!frozenSym) return ch;
      return parseChordSymbol(frozenSym) ?? ch;
    });
  }, [input, frozenSlots]);

  const preferredCenterMidi =
    family === "bass"
      ? 48
      : family === "guitar"
      ? 55
      : family === "melodic"
      ? 65
      : effectiveMode === "piano_shell" || effectiveMode === "piano_two_hands"
      ? 55
      : 62;

  const solution = useMemo(
    () =>
      solveProgressionVoiceLeading(
        parsedChords,
        effectiveMode,
        stringSet,
        preferredCenterMidi,
        family === "guitar" || family === "bass" ? openMidis : undefined
      ),
    [parsedChords, effectiveMode, stringSet, preferredCenterMidi, family, openMidis]
  );

  const safeActiveIdx = solution.steps.length > 0 ? activeIdx % solution.steps.length : 0;
  const activeStep = solution.steps[safeActiveIdx] ?? null;

  const playStepAudio = (midis: number[], durationSec = 1.35) => {
    if (family === "bass") {
      midis.forEach((m, i) => {
        window.setTimeout(() => playAcousticBassNote(m, durationSec), i * 35);
      });
    } else if (family === "guitar") {
      midis.forEach((m, i) => {
        window.setTimeout(() => playGuitarNote(m, durationSec), i * 28);
      });
    } else if (family === "melodic") {
      midis.forEach((m, i) => {
        window.setTimeout(() => playWindNote(m, 0.38), i * 360);
      });
    } else {
      playChord(midis, durationSec, 0.015);
    }
    if (midi.midiOutEnabled && family !== "melodic") {
      midi.sendChord(midis, 82, Math.round(durationSec * 900));
    }
  };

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
    let subIdx = 0;

    const tick = () => {
      if (cancelled) return;
      const step = solution.steps[idx];
      if (family === "melodic") {
        setActiveIdx(idx);
        setActiveMelodicSubIdx(subIdx);
        const noteMidi = step.voicing.midis[subIdx] ?? step.voicing.midis[0];
        playWindNote(noteMidi, 0.38);
        if (midi.midiOutEnabled) midi.sendChord([noteMidi], 84, 340);
        subIdx += 1;
        if (subIdx >= Math.max(1, step.voicing.midis.length)) {
          subIdx = 0;
          idx = (idx + 1) % solution.steps.length;
        }
        timerRef.current = window.setTimeout(tick, 410);
      } else {
        setActiveIdx(idx);
        playStepAudio(step.voicing.midis, 1.35);
        idx = (idx + 1) % solution.steps.length;
        timerRef.current = window.setTimeout(tick, 1450);
      }
    };

    tick();
    return () => {
      cancelled = true;
      if (timerRef.current) window.clearTimeout(timerRef.current);
    };
  }, [playing, solution.steps, family]);

  const splitPianoHands = (step: NonNullable<typeof activeStep>) => {
    if (step.voicing.lhMidis !== undefined || step.voicing.rhMidis !== undefined) {
      return {
        lh: step.voicing.lhMidis ?? [],
        rh: step.voicing.rhMidis ?? [],
      };
    }
    const midis = step.voicing.midis;
    if (midis.length <= 2) return { lh: midis, rh: [] as number[] };
    if (effectiveMode === "piano_drop2" || effectiveMode === "piano_two_hands") {
      return { lh: midis.slice(0, 2), rh: midis.slice(2) };
    }
    const low = midis.filter((m) => m < 60);
    const high = midis.filter((m) => m >= 60);
    return { lh: low, rh: high };
  };

  // Piano / Teoría General Grand Staff split streams (one whole-note bar per chord)
  const { grandRhEvents, grandLhEvents } = useMemo(() => {
    const rh: AdaptiveScoreEvent[] = [];
    const lh: AdaptiveScoreEvent[] = [];
    solution.steps.forEach((st) => {
      const split = splitPianoHands(st);
      if (split.rh.length > 0) {
        rh.push({ midis: split.rh, duration: "w", label: st.chord.symbol });
      } else {
        rh.push({ midis: [], duration: "w", isRest: true, label: "" });
      }
      if (split.lh.length > 0) {
        lh.push({
          midis: split.lh,
          duration: "w",
          label: split.rh.length === 0 ? st.chord.symbol : "",
        });
      } else {
        lh.push({ midis: [], duration: "w", isRest: true, label: "" });
      }
    });
    return { grandRhEvents: rh, grandLhEvents: lh };
  }, [solution.steps, effectiveMode]);

  // Guitar / Bass / Melodic score events
  const scoreEvents = useMemo<AdaptiveScoreEvent[]>(() => {
    if (family === "melodic") {
      // 4 quarter notes per 4/4 bar: 3ª -> 7ª -> 9ª -> 5ª with chord symbol safely on beat 1
      const evs: AdaptiveScoreEvent[] = [];
      solution.steps.forEach((st) => {
        const arp = st.voicing.midis.slice(0, 4);
        while (arp.length < 4) arp.push(arp[arp.length - 1] ?? 60);
        arp.forEach((m, ni) => {
          evs.push({
            midis: [m],
            duration: "q",
            label: ni === 0 ? st.chord.symbol : "",
          });
        });
      });
      return evs;
    }

    return solution.steps.map((st) => ({
      midis: st.voicing.midis,
      duration: "w" as const,
      label: st.chord.symbol,
      tabPositions:
        st.voicing.fretPositions && st.voicing.fretPositions.length > 0
          ? st.voicing.fretPositions.map((p) => ({ str: p.stringNum, fret: p.fret }))
          : undefined,
    }));
  }, [solution.steps, family]);

  const activeChordIntervals = useMemo(() => {
    if (!activeStep) return [0, 4, 7, 11];
    const root = activeStep.chord.rootPc;
    return Array.from(
      new Set(activeStep.voicing.midis.map((m) => (((m % 12) - root) + 12) % 12))
    ).sort((a, b) => a - b);
  }, [activeStep]);

  const familyBadgeText =
    family === "guitar"
      ? `Guitarra · ${activeTuning.shortLabel}`
      : family === "bass"
      ? `Bajo · ${activeTuning.shortLabel}`
      : family === "melodic"
      ? `Melódico · ${transpositionMeta.shortLabel} · Clave de ${clef === "bass" ? "Fa" : "Sol"}`
      : instrumentProfile === "theory"
      ? "Teoría General · Gran Pentagrama + Piano"
      : "Piano · Gran Pentagrama + Teclado";

  const familyDescription =
    family === "guitar"
      ? "Optimiza voicings reales de guitarra sobre el set de cuerdas elegido (Drop 2, Drop 3, Shell o Tríadas Superiores) evitando saltos de posición en el mástil."
      : family === "bass"
      ? "Calcula conducciones limpias y sin barro armónico para bajo de 4 o 5 cuerdas en clave de Fa y tablatura real, priorizando tonos guía (3ª y 7ª)."
      : family === "melodic"
      ? "Despliega cada acorde como un arpegio lineal de tonos guía (3ª → 7ª → 9ª → 5ª) en la clave y transposición real del instrumento activo."
      : "Escribe cualquier progresión de acordes y el algoritmo calcula la conducción de voces de mínima distancia global en Gran Pentagrama y teclado de 88 teclas.";

  return (
    <div className="bg-surface border border-line rounded-xl p-5 md:p-6 space-y-5">
      <div className="flex flex-col md:flex-row md:items-start justify-between gap-3 pb-4 border-b border-line">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="font-display text-xl md:text-2xl font-semibold text-ink inline-flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-accent" aria-hidden="true" />
              <span>Motor de Voice Leading Óptimo (Viterbi)</span>
            </h3>
            <span className="px-2 py-0.5 text-[11px] font-semibold bg-accent-soft text-accent rounded border border-accent/25">
              {familyBadgeText}
            </span>
          </div>
          <p className="text-xs text-muted mt-1 max-w-2xl">{familyDescription}</p>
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
              <span>{family === "melodic" ? "Escuchar arpegios" : "Escuchar enlace"}</span>
            </>
          )}
        </button>
      </div>

      {/* Input + instrument-adapted voicing selector */}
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
          <div
            className="flex flex-wrap items-center gap-1 p-1 bg-subtle rounded-lg"
            role="group"
            aria-label="Disposición de voces"
          >
            {modeOptions.map((m) => (
              <button
                key={m.id}
                type="button"
                aria-pressed={effectiveMode === m.id}
                onClick={() => setMode(m.id)}
                className={`px-2.5 py-1.5 text-[11px] font-semibold rounded-md cursor-pointer transition-colors whitespace-nowrap ${
                  effectiveMode === m.id
                    ? "bg-surface text-accent shadow-xs"
                    : "text-muted hover:text-ink"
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
                  setActiveMelodicSubIdx(0);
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

            {(family === "guitar" || family === "bass") && (
              <button
                type="button"
                onClick={() => setShowFretboard((v) => !v)}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-semibold rounded-md border cursor-pointer transition-colors ${
                  showFretboard
                    ? "bg-accent text-white border-accent"
                    : "bg-canvas border-line text-ink hover:border-accent/50"
                }`}
              >
                <Grid3x3 className="w-3.5 h-3.5" />
                <span>{showFretboard ? "Ocultar Diapasón" : "Ver Diapasón"}</span>
              </button>
            )}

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

            {family === "guitar" && (
              <div className="flex items-center gap-1 text-[11px]">
                <span className="font-semibold text-muted mr-0.5">Afinación:</span>
                {GUITAR_TUNING_CHOICES.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setGuitarPreset(opt.id)}
                    className={`px-2 py-1 font-semibold rounded border cursor-pointer ${
                      guitarPreset === opt.id
                        ? "bg-accent text-white border-accent"
                        : "bg-canvas text-ink border-line"
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            )}

            {family === "bass" && (
              <div className="flex items-center gap-1 text-[11px]">
                <span className="font-semibold text-muted mr-0.5">Cuerdas:</span>
                {BASS_TUNING_CHOICES.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setBassPreset(opt.id)}
                    className={`px-2 py-1 font-semibold rounded border cursor-pointer ${
                      bassPreset === opt.id
                        ? "bg-accent text-white border-accent"
                        : "bg-canvas text-ink border-line"
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            )}

            {(family === "guitar" || family === "bass") && (
              <div className="flex items-center gap-1 text-[11px]">
                <span className="font-semibold text-muted mr-0.5">Set:</span>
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
                setActiveMelodicSubIdx(0);
                playStepAudio(step.voicing.midis, 1.35);
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  setActiveIdx(idx);
                  setActiveMelodicSubIdx(0);
                  playStepAudio(step.voicing.midis, 1.35);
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
                {family === "melodic"
                  ? step.noteNames.join(" → ")
                  : step.noteNames.join(" · ")}
              </p>

              {/* Guide tones (3rd and 7th) */}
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

      {/* Live 4/4 Vector Score strictly adapted to the active instrument */}
      {solution.steps.length > 0 && (
        <div className="pb-2">
          {family === "keyboard" ? (
            <AdaptiveInstrumentScore
              events={scoreEvents}
              rhEvents={grandRhEvents}
              lhEvents={grandLhEvents}
              activeRhIndex={safeActiveIdx}
              activeLhIndex={safeActiveIdx}
              instrumentOverride="piano"
              timeSignature="4/4"
              barsPerSystem={Math.min(4, Math.max(2, solution.steps.length))}
              activeIndex={safeActiveIdx}
              showInteractiveInstrument={false}
              allowVisualToggle={false}
              title="Partitura de Enlace de Voces · Gran Pentagrama (4/4)"
              subtitle="Un acorde por compás con barras reales · Hacé clic en cualquier acorde para escucharlo"
              onNoteClick={(idx, midis) => {
                setActiveIdx(idx);
                playStepAudio(midis, 1.35);
              }}
            />
          ) : family === "guitar" ? (
            <AdaptiveInstrumentScore
              events={scoreEvents}
              instrumentOverride="guitar"
              guitarPresetOverride={guitarPreset}
              guitarStringsOverride={guitarPreset === "guitar_7" ? 7 : 6}
              timeSignature="4/4"
              barsPerSystem={Math.min(4, Math.max(2, solution.steps.length))}
              activeIndex={safeActiveIdx}
              showInteractiveInstrument={false}
              allowVisualToggle={false}
              title={`Partitura + TAB de Guitarra (${numStrings} cdas · 4/4)`}
              subtitle="Un acorde por compás con posiciones reales de mástil · Hacé clic para escuchar"
              onNoteClick={(idx, midis) => {
                setActiveIdx(idx);
                playStepAudio(midis, 1.35);
              }}
            />
          ) : family === "bass" ? (
            <AdaptiveInstrumentScore
              events={scoreEvents}
              instrumentOverride="bass"
              bassStringsOverride={bassPreset === "bass_5" ? 5 : 4}
              timeSignature="4/4"
              barsPerSystem={Math.min(4, Math.max(2, solution.steps.length))}
              activeIndex={safeActiveIdx}
              showInteractiveInstrument={false}
              allowVisualToggle={false}
              title={`Partitura + TAB de Bajo (${numStrings} cdas · 4/4)`}
              subtitle="Clave de Fa + tablatura real del diapasón · Hacé clic para escuchar"
              onNoteClick={(idx, midis) => {
                setActiveIdx(idx);
                playStepAudio(midis, 1.35);
              }}
            />
          ) : (
            <AdaptiveInstrumentScore
              events={scoreEvents}
              instrumentOverride="melodic"
              timeSignature="4/4"
              barsPerSystem={Math.min(4, Math.max(2, solution.steps.length))}
              activeIndex={safeActiveIdx * 4 + (playing ? activeMelodicSubIdx : 0)}
              showInteractiveInstrument={false}
              allowVisualToggle={false}
              title={`Arpegio de Enlace · ${transpositionMeta.shortLabel} (4/4)`}
              subtitle="Línea melódica por tonos guía (3ª → 7ª → 9ª → 5ª) en la clave y transposición real del instrumento"
              onNoteClick={(idx, midis) => {
                const chordIdx = Math.floor(idx / 4);
                setActiveIdx(chordIdx);
                setActiveMelodicSubIdx(idx % 4);
                playWindNote(midis[0] ?? 60, 0.5);
              }}
            />
          )}
        </div>
      )}

      {/* Strictly matched instrument visualizer: NEVER mix Piano88 with TAB */}
      {family === "keyboard" && activeStep && (
        <div className="bg-surface rounded-xl p-4 border border-line">
          {(() => {
            const { lh, rh } = splitPianoHands(activeStep);
            return (
              <Piano88
                hand={rh.length > 0 && lh.length > 0 ? "both" : rh.length > 0 ? "RH" : "LH"}
                labelMode="note"
                lhMidis={lh}
                rhMidis={rh}
                onKeyClick={(midiNote) => playPianoNote(midiNote, 0.75)}
                defaultFocused
                showFocusToggle
                autoScroll
                showMinimap={false}
              />
            );
          })()}
        </div>
      )}

      {(family === "guitar" || family === "bass") && activeStep && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-center gap-4 pt-1">
            {solution.steps.map(
              (st, i) =>
                st.voicing.fretPositions && (
                  <div
                    key={`box-${i}`}
                    onClick={() => {
                      setActiveIdx(i);
                      playStepAudio(st.voicing.midis, 1.35);
                    }}
                    className={`cursor-pointer rounded-xl transition-all ${
                      i === safeActiveIdx ? "ring-2 ring-accent" : "opacity-80 hover:opacity-100"
                    }`}
                  >
                    <StringChordBox
                      positions={st.voicing.fretPositions}
                      symbol={st.chord.symbol}
                      numStrings={numStrings}
                      tuningLabels={tuningLabels}
                    />
                  </div>
                )
            )}
          </div>

          {showFretboard && (
            <div className="bg-canvas border border-line rounded-xl p-3">
              <FretboardVisualizer
                instrument={activeFretPreset}
                rootPitchClass={activeStep.chord.rootPc}
                scaleIntervals={activeChordIntervals}
                scaleName={`Acorde ${activeStep.chord.symbol}`}
                chordMode
                chordIntervals={activeChordIntervals}
                onPlayNote={(m) =>
                  family === "bass" ? playAcousticBassNote(m, 0.85) : playGuitarNote(m, 0.85)
                }
              />
            </div>
          )}
        </div>
      )}
    </div>
  );
}
