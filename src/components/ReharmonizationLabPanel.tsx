import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeftRight,
  BookOpen,
  CheckCircle2,
  GraduationCap,
  Play,
  Square,
  Volume2,
  XCircle,
} from "lucide-react";
import {
  AudioPrecisionScheduler,
  NOTE_NAMES,
  playChord,
  playMetronomeClick,
  playPianoNote,
  playTimedSequence,
  stopAllAudio,
} from "../lib/audio";
import { REHARM_RULES, type ReharmCategory } from "../lib/reharmonizationRules";
import { parseProgressionText, solveProgressionVoiceLeading } from "../lib/voiceLeadingEngine";
import { transposeChordSymbol } from "../lib/chordProParser";
import { useInstrument } from "../context/InstrumentContext";
import { AdaptiveInstrumentScore, type AdaptiveScoreEvent } from "./AdaptiveInstrumentScore";
import {
  ARRIAZU_DENSITY_LEVELS,
  ARRIAZU_EXERCISES,
  ARRIAZU_FALSE_RELATION_DEMO,
  ARRIAZU_MODAL_INTERCHANGE_TABLE,
  ARRIAZU_PARALLEL_MODES,
  ARRIAZU_WORKS,
  buildArriazuScoreEvents,
  buildDensityScoreEvents,
  buildPivotNote12Chords,
  CONSTANT_TRAJECTORIES,
  formatArriazuChordLabel,
  formatRootName,
  MELODIC_MINOR_V7_SUBS,
  type ArriazuDisposition,
  type ArriazuWorkId,
  type ConstantStructureTrajectoryId,
  type DensityVoiceCount,
} from "../data/arriazuHarmonyCatalog";

const CATEGORY_LABELS: Record<ReharmCategory | "todas", string> = {
  todas: "Todas",
  sustitución: "Sustitución",
  dominante: "Dominante",
  intercambio_modal: "Interc. Modal",
  cromatismo: "Cromatismo",
  estructura: "Estructura",
};

export interface ReharmonizationLabPanelProps {
  initialTab?: "ab" | "arriazu";
  initialArriazuBook?: ArriazuWorkId;
  initialNonce?: number;
}

export function ReharmonizationLabPanel({
  initialTab,
  initialArriazuBook,
  initialNonce,
}: ReharmonizationLabPanelProps = {}) {
  const { transpositionKey, transpositionMeta, activeKeyPc, setActiveKeyPc } = useInstrument();

  const [panelTab, setPanelTab] = useState<"ab" | "arriazu">(initialTab ?? "ab");
  const [arriazuBook, setArriazuBook] = useState<ArriazuWorkId>(initialArriazuBook ?? "armonia-1");
  const [arriazuExerciseId, setArriazuExerciseId] = useState<string>(
    ARRIAZU_EXERCISES.find((e) => e.book === (initialArriazuBook ?? "armonia-1"))?.id ??
      ARRIAZU_EXERCISES[0].id
  );
  const [arriazuRootPc, setArriazuRootPc] = useState<number>(activeKeyPc);
  const [arriazuBpm, setArriazuBpm] = useState<number>(86);
  const [arriazuPlaying, setArriazuPlaying] = useState<boolean>(false);

  // Cap. 1 interactive controls
  const [densityVoices, setDensityVoices] = useState<DensityVoiceCount>(5);
  const [parallelModeId, setParallelModeId] = useState<string>("dorico");
  const [disposition, setDisposition] = useState<ArriazuDisposition>("disp1_13");
  const [asArpeggio68, setAsArpeggio68] = useState<boolean>(true);

  // Cap. 2 & Clase 2 interactive controls: 12 chromatic chords for 1 pivot note
  const [pivotNotePc, setPivotNotePc] = useState<number>(0); // Default Do (0)
  const [selectedPivotIdx, setSelectedPivotIdx] = useState<number | null>(null);

  // Cap. 3 & Clase 3 interactive controls: constant structure trajectory
  const [trajectoryId, setTrajectoryId] = useState<ConstantStructureTrajectoryId>("cuartas");

  // Cap. 5 interactive controls: Regla de Falsa Relación A/B
  const [falseRelMode, setFalseRelMode] = useState<"valid" | "invalid">("valid");

  // Clase 1 interactive controls: selected melodic minor V7 substitute degree
  const [selectedV7SubIdx, setSelectedV7SubIdx] = useState<number>(2); // Default III Lidio Aumentado (La Pomeña)

  // Standard A/B reharmonization state
  const [category, setCategory] = useState<ReharmCategory | "todas">("todas");
  const [ruleId, setRuleId] = useState<string>(REHARM_RULES[0].id);
  const [mode, setMode] = useState<"before" | "after">("after");
  const [bpm, setBpm] = useState<number>(98);
  const [isPlaying, setIsPlaying] = useState(false);
  const [activeBeat, setActiveBeat] = useState<number>(-1);

  const schedulerRef = useRef<AudioPrecisionScheduler | null>(null);
  const modeRef = useRef<"before" | "after">(mode);
  useEffect(() => {
    modeRef.current = mode;
  }, [mode]);

  useEffect(() => {
    setArriazuRootPc(activeKeyPc);
  }, [activeKeyPc]);

  useEffect(() => {
    if (initialTab) setPanelTab(initialTab);
    if (initialArriazuBook) {
      setArriazuBook(initialArriazuBook);
      const first = ARRIAZU_EXERCISES.find((e) => e.book === initialArriazuBook);
      if (first) {
        setArriazuExerciseId(first.id);
        setArriazuBpm(first.bpmDefault);
      }
    }
  }, [initialTab, initialArriazuBook, initialNonce]);

  const bookExercises = useMemo(
    () => ARRIAZU_EXERCISES.filter((e) => e.book === arriazuBook),
    [arriazuBook]
  );

  const activeArriazuExercise = useMemo(
    () => bookExercises.find((e) => e.id === arriazuExerciseId) ?? bookExercises[0],
    [bookExercises, arriazuExerciseId]
  );

  const pivot12Chords = useMemo(() => buildPivotNote12Chords(pivotNotePc), [pivotNotePc]);

  const activeConstantTrajectory = useMemo(
    () => CONSTANT_TRAJECTORIES.find((t) => t.id === trajectoryId) ?? CONSTANT_TRAJECTORIES[0],
    [trajectoryId]
  );

  const arriazuScoreBundle = useMemo<{
    events: AdaptiveScoreEvent[];
    timeSignature: string;
    subtitle: string;
  }>(() => {
    const ex = activeArriazuExercise;
    if (ex.interactiveKind === "density_modes") {
      const modeObj = ARRIAZU_PARALLEL_MODES.find((m) => m.id === parallelModeId) ?? ARRIAZU_PARALLEL_MODES[0];
      const densityObj = ARRIAZU_DENSITY_LEVELS.find((d) => d.voices === densityVoices) ?? ARRIAZU_DENSITY_LEVELS[2];
      return {
        events: buildDensityScoreEvents(arriazuRootPc, parallelModeId, densityVoices, disposition, asArpeggio68),
        timeSignature: asArpeggio68 ? "6/8" : "4/4",
        subtitle: `${formatRootName(arriazuRootPc)} ${modeObj.name} · ${densityObj.formula} · ${
          asArpeggio68
            ? disposition === "disp1_13"
              ? "Disposición 1 (13ª) en 6/8"
              : "Disposición 2 (9ª) en 6/8"
            : "Bloque + Arpegio en 4/4"
        }`,
      };
    }

    if (ex.interactiveKind === "pivot_12_chords" && selectedPivotIdx !== null) {
      const start = Math.floor(selectedPivotIdx / 4) * 4;
      const slice = pivot12Chords.slice(start, start + 4);
      return {
        events: slice.map((item) => ({
          midis: item.midis,
          duration: "h" as const,
          label: `${item.chordSymbol} (${item.pivotRole})`,
        })),
        timeSignature: "4/4",
        subtitle: `Nota pivote ${formatRootName(pivotNotePc)} fija en la voz superior · Acordes #${start + 1}–#${start + slice.length}`,
      };
    }

    if (ex.interactiveKind === "constant_structures") {
      const base = 54 + arriazuRootPc;
      const traj = activeConstantTrajectory;
      const evs: AdaptiveScoreEvent[] = traj.offsets.map((off) => {
        const rootMidi = base + off;
        const clampedRoot = rootMidi > 64 ? rootMidi - 12 : rootMidi;
        const midis = traj.voicingIntervals.map((iv) => clampedRoot + iv).sort((a, b) => a - b);
        return {
          midis,
          duration: traj.offsets.length > 4 ? ("q" as const) : ("h" as const),
          label: `${formatRootName(arriazuRootPc + off)}${traj.suffix}`,
        };
      });
      return {
        events: evs,
        timeSignature: "4/4",
        subtitle: `${traj.label} · ${traj.formula} (Tónica: ${formatRootName(arriazuRootPc)})`,
      };
    }

    if (ex.interactiveKind === "false_relation_and_modal_table") {
      const steps =
        falseRelMode === "valid"
          ? ARRIAZU_FALSE_RELATION_DEMO.validSteps
          : ARRIAZU_FALSE_RELATION_DEMO.invalidSteps;
      const base = 60 + arriazuRootPc;
      return {
        events: steps.map((s) => ({
          midis: s.intervals.map((iv) => base + iv).sort((a, b) => a - b),
          duration: s.duration,
          label: `${formatArriazuChordLabel(s, arriazuRootPc)} · ${s.tag ?? ""}`,
        })),
        timeSignature: "4/4",
        subtitle:
          falseRelMode === "valid"
            ? ARRIAZU_FALSE_RELATION_DEMO.validLabel
            : ARRIAZU_FALSE_RELATION_DEMO.invalidLabel,
      };
    }

    if (ex.interactiveKind === "melodic_minor_v7_subs") {
      const sub = MELODIC_MINOR_V7_SUBS[selectedV7SubIdx] ?? MELODIC_MINOR_V7_SUBS[2];
      const base = 60 + arriazuRootPc;
      const domRootOffset = 7; // V7
      const subRootPc = (arriazuRootPc + domRootOffset + sub.offsetFromDominant) % 12;
      const subBase = 55 + ((domRootOffset + sub.offsetFromDominant) % 12) + arriazuRootPc;
      const subNormBase = subBase > 66 ? subBase - 12 : subBase;
      return {
        events: [
          {
            midis: [base + 2 - 12, base + 5, base + 9, base + 12, base + 16].sort((a, b) => a - b),
            duration: "h",
            label: `${formatRootName(arriazuRootPc + 2)}m9 (II)`,
          },
          {
            midis: sub.voicingIntervals.map((iv) => subNormBase + iv).sort((a, b) => a - b),
            duration: "h",
            label: `${formatRootName(subRootPc)}${sub.chordSuffix} (${sub.degree} mel.)`,
          },
          {
            midis: [base - 12, base + 4, base + 7, base + 11, base + 14].sort((a, b) => a - b),
            duration: "w",
            label: `${formatRootName(arriazuRootPc)}maj9 (I)`,
          },
        ],
        timeSignature: "4/4",
        subtitle: `Sustituto de ${formatRootName(arriazuRootPc + 7)}7 → Grado ${sub.degree} (${sub.modeName})`,
      };
    }

    return {
      events: buildArriazuScoreEvents(ex, arriazuRootPc),
      timeSignature: ex.timeSignature,
      subtitle: `${ex.unitTitle} · Tónica: ${formatRootName(arriazuRootPc)}`,
    };
  }, [
    activeArriazuExercise,
    arriazuRootPc,
    parallelModeId,
    densityVoices,
    disposition,
    asArpeggio68,
    selectedPivotIdx,
    pivot12Chords,
    pivotNotePc,
    activeConstantTrajectory,
    falseRelMode,
    selectedV7SubIdx,
  ]);

  const stopArriazuAudio = useCallback(() => {
    stopAllAudio();
    setArriazuPlaying(false);
  }, []);

  const playArriazuSequence = useCallback(() => {
    stopAllAudio();
    setArriazuPlaying(true);
    const beatSec = 60 / Math.max(40, arriazuBpm);
    let cursor = 0;
    const timed = arriazuScoreBundle.events.map((ev) => {
      const durBeats =
        ev.duration === "w" ? 4 : ev.duration === "h" ? 2 : ev.duration === "8" ? 0.5 : 1;
      const sec = durBeats * beatSec;
      const item = {
        midis: ev.midis,
        offset: cursor,
        duration: Math.max(0.28, sec * 0.92),
      };
      cursor += sec;
      return item;
    });
    playTimedSequence(timed);
    window.setTimeout(() => setArriazuPlaying(false), Math.ceil((cursor + 0.3) * 1000));
  }, [arriazuBpm, arriazuScoreBundle.events]);

  // --- Standard A/B logic ---
  const filteredRules = useMemo(
    () => (category === "todas" ? REHARM_RULES : REHARM_RULES.filter((r) => r.category === category)),
    [category]
  );

  const rule = useMemo(
    () => REHARM_RULES.find((r) => r.id === ruleId) ?? REHARM_RULES[0],
    [ruleId]
  );

  const expandedTimeline = useMemo(() => {
    const buildMap = (bars: typeof rule.originalBars) => {
      const seq = parseProgressionText(bars.map((b) => b.symbol).join(" | "));
      const solved = solveProgressionVoiceLeading(seq, "piano_rootless", "1-2-3-4", 60);
      const events: Array<{ beatStart: number; beats: number; symbol: string; midis: number[]; barIdx: number }> = [];
      let cursor = 0;
      bars.forEach((b, idx) => {
        events.push({
          beatStart: cursor,
          beats: b.beats,
          symbol: b.symbol,
          midis: solved.steps[idx]?.voicing.midis ?? [60, 64, 67, 71],
          barIdx: idx,
        });
        cursor += b.beats;
      });
      return { events, totalBeats: cursor };
    };
    const before = buildMap(rule.originalBars);
    const after = buildMap(rule.reharmBars);
    return { before, after, totalBeats: Math.max(before.totalBeats, after.totalBeats) };
  }, [rule]);

  const timelineRef = useRef(expandedTimeline);
  useEffect(() => {
    timelineRef.current = expandedTimeline;
  }, [expandedTimeline]);

  const stop = useCallback(() => {
    schedulerRef.current?.stop();
    schedulerRef.current = null;
    setIsPlaying(false);
    setActiveBeat(-1);
  }, []);

  useEffect(() => {
    return () => {
      schedulerRef.current?.stop();
      stopAllAudio();
    };
  }, []);

  useEffect(() => {
    schedulerRef.current?.setBpm(bpm);
  }, [bpm]);

  const start = useCallback(() => {
    stop();
    setIsPlaying(true);

    const scheduler = new AudioPrecisionScheduler({
      bpm,
      swingFactor: 0.5,
      metroSound: "silent",
      bpmLadder: false,
      subdivisionsPerBeat: 1,
      beatsPerBar: 4,
      onStep: (e) => {
        const tl = timelineRef.current;
        const beat = e.stepIndex % tl.totalBeats;
        const activeSide = modeRef.current === "before" ? tl.before : tl.after;
        const hit = activeSide.events.find((ev) => ev.beatStart === beat);
        playMetronomeClick(beat % 4 === 0, beat % 4 === 0 ? 0.14 : 0.07, e.audioTime);
        if (hit) {
          playChord(hit.midis, Math.max(0.5, (60 / e.bpm) * hit.beats * 0.94), 0.015);
        }
        setActiveBeat(beat);
      },
    });

    schedulerRef.current = scheduler;
    scheduler.start(expandedTimeline.totalBeats, 0);
  }, [bpm, expandedTimeline.totalBeats, stop]);

  const displaySym = (sym: string) =>
    transpositionKey === "C" ? sym : transposeChordSymbol(sym, transpositionMeta.semitonesUp % 12);

  const renderRow = (side: "before" | "after") => {
    const bars = side === "before" ? rule.originalBars : rule.reharmBars;
    const events = side === "before" ? expandedTimeline.before.events : expandedTimeline.after.events;
    const isSelectedSide = mode === side;

    return (
      <div
        className={`rounded-xl border p-4 space-y-2.5 transition ${
          isSelectedSide
            ? side === "after"
              ? "border-accent bg-accent-soft/30"
              : "border-emerald-500 bg-emerald-500/10"
            : "border-line bg-canvas opacity-75"
        }`}
      >
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold uppercase tracking-wide text-ink">
            {side === "before" ? "Antes · Armonía Original" : "Después · Rearmonizado"}
          </span>
          <button
            type="button"
            onClick={() => setMode(side)}
            className={`rounded-md px-2.5 py-0.5 text-[11px] font-semibold cursor-pointer ${
              isSelectedSide
                ? "bg-accent text-white"
                : "border border-line bg-surface text-muted hover:text-ink"
            }`}
          >
            {isSelectedSide ? "Escuchando" : "Activar en vivo"}
          </button>
        </div>

        <div className="flex flex-wrap gap-2">
          {bars.map((bar, idx) => {
            const ev = events[idx];
            const isNow =
              isPlaying &&
              isSelectedSide &&
              activeBeat >= ev.beatStart &&
              activeBeat < ev.beatStart + ev.beats;
            return (
              <button
                key={idx}
                type="button"
                onClick={() => playChord(ev.midis, 1.15, 0.014)}
                style={{ flexGrow: bar.beats }}
                className={`min-w-[88px] rounded-xl border p-3 text-left transition cursor-pointer ${
                  isNow
                    ? "border-accent bg-accent text-white scale-[1.03]"
                    : bar.changed
                    ? "border-amber-500/60 bg-amber-500/10 text-ink hover:bg-amber-500/20"
                    : "border-line bg-surface text-ink hover:border-accent/50"
                }`}
              >
                <div className="flex items-center justify-between gap-1 text-[10px] font-mono">
                  <span
                    className={
                      isNow
                        ? "text-white/85"
                        : bar.changed
                        ? "text-amber-700 dark:text-amber-300 font-semibold"
                        : "text-muted"
                    }
                  >
                    {bar.tag ?? `${bar.beats}t`}
                  </span>
                  <span className={isNow ? "text-white/75" : "text-muted"}>{bar.beats}t</span>
                </div>
                <div className="text-base font-bold font-mono mt-1">{displaySym(bar.symbol)}</div>
              </button>
            );
          })}
        </div>
      </div>
    );
  };

  const activeWorkMeta = ARRIAZU_WORKS[arriazuBook];

  return (
    <section className="rounded-2xl border border-line bg-surface p-5 shadow-xs space-y-5">
      {/* Top Panel Mode Switcher: Antes/Después vs 🎸 Matías Arriazu */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-4">
        <div className="inline-flex p-1 bg-subtle rounded-xl border border-line/60" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={panelTab === "ab"}
            onClick={() => {
              stopArriazuAudio();
              setPanelTab("ab");
            }}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
              panelTab === "ab" ? "bg-surface text-accent shadow-xs" : "text-muted hover:text-ink"
            }`}
          >
            Antes / Después en Vivo
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={panelTab === "arriazu"}
            onClick={() => {
              stop();
              setPanelTab("arriazu");
            }}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
              panelTab === "arriazu" ? "bg-surface text-accent shadow-xs" : "text-muted hover:text-ink"
            }`}
          >
            🎸 Matías Arriazu
          </button>
        </div>

        {panelTab === "arriazu" && (
          <div className="flex flex-wrap items-center gap-2">
            <label className="inline-flex items-center gap-2 text-xs text-muted">
              <span className="font-mono text-ink w-[58px]">{arriazuBpm} BPM</span>
              <input
                type="range"
                min={52}
                max={160}
                value={arriazuBpm}
                onChange={(e) => setArriazuBpm(Number(e.target.value))}
                className="w-24 accent-accent cursor-pointer"
              />
            </label>
            <button
              type="button"
              onClick={() => (arriazuPlaying ? stopArriazuAudio() : playArriazuSequence())}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold cursor-pointer transition ${
                arriazuPlaying
                  ? "bg-rose-600 text-white hover:bg-rose-700"
                  : "bg-accent text-white hover:opacity-90"
              }`}
            >
              {arriazuPlaying ? (
                <Square className="h-3.5 w-3.5 fill-current" />
              ) : (
                <Play className="h-3.5 w-3.5 fill-current" />
              )}
              {arriazuPlaying ? "Detener" : "Escuchar ejemplo"}
            </button>
          </div>
        )}
      </div>

      {/* =================================================================== */}
      {/* TAB 2: 🎸 MATÍAS ARRIAZU (OBRA 1: LIBRO ARMONÍA I | OBRA 2: CURSO) */}
      {/* =================================================================== */}
      {panelTab === "arriazu" && (
        <div className="space-y-5">
          {/* Selector claro entre Obra 1 y Obra 2 */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {(["armonia-1", "curso-rearmonizacion-2026"] as ArriazuWorkId[]).map((workId) => {
              const work = ARRIAZU_WORKS[workId];
              const isSelected = arriazuBook === workId;
              const Icon = workId === "armonia-1" ? BookOpen : GraduationCap;
              return (
                <button
                  key={workId}
                  type="button"
                  onClick={() => {
                    stopArriazuAudio();
                    setArriazuBook(workId);
                    const first = ARRIAZU_EXERCISES.find((e) => e.book === workId);
                    if (first) {
                      setArriazuExerciseId(first.id);
                      setArriazuBpm(first.bpmDefault);
                    }
                    setSelectedPivotIdx(null);
                  }}
                  className={`rounded-xl border p-4 text-left transition cursor-pointer space-y-1.5 ${
                    isSelected
                      ? "border-accent bg-accent-soft/35 shadow-xs"
                      : "border-line bg-canvas hover:border-accent/50"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-accent">
                      <Icon className="w-4 h-4 shrink-0" />
                      {workId === "armonia-1" ? "Obra 1 · Libro" : "Obra 2 · Curso 2026"}
                    </span>
                    <span className="text-[11px] font-mono text-muted">
                      {work.unitCount} {work.unitKind === "Capítulo" ? "Capítulos" : "Clases"}
                    </span>
                  </div>
                  <div className="font-display text-base font-semibold text-ink">{work.title}</div>
                  <p className="text-xs text-muted leading-relaxed">{work.subtitle}</p>
                </button>
              );
            })}
          </div>

          {/* 12-Key Transposition Strip */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-canvas px-4 py-3">
            <div className="text-xs font-semibold text-ink">
              Tonalidad (12 centros):{" "}
              <span className="font-mono text-accent">{formatRootName(arriazuRootPc)}</span>
            </div>
            <div className="flex flex-wrap gap-1">
              {NOTE_NAMES.map((name, pc) => (
                <button
                  key={name}
                  type="button"
                  onClick={() => {
                    setArriazuRootPc(pc);
                    setActiveKeyPc(pc);
                    playPianoNote(60 + pc, 0.35);
                  }}
                  className={`px-2 py-1 rounded-md text-xs font-mono font-semibold cursor-pointer transition-colors ${
                    arriazuRootPc === pc
                      ? "bg-accent text-white"
                      : "bg-subtle text-ink hover:bg-line"
                  }`}
                >
                  {name}
                </button>
              ))}
            </div>
          </div>

          {/* Chapter / Class Exercise Picker */}
          <div className="space-y-2">
            <div className="text-[11px] font-mono uppercase tracking-wide text-muted">
              {activeWorkMeta.shortLabel} — Seleccioná {activeWorkMeta.unitKind.toLowerCase()} y estudio:
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
              {bookExercises.map((ex) => {
                const active = ex.id === activeArriazuExercise.id;
                return (
                  <button
                    key={ex.id}
                    type="button"
                    onClick={() => {
                      stopArriazuAudio();
                      setArriazuExerciseId(ex.id);
                      setArriazuBpm(ex.bpmDefault);
                      setSelectedPivotIdx(null);
                    }}
                    className={`rounded-xl border p-3 text-left transition cursor-pointer space-y-1 ${
                      active
                        ? "border-accent bg-accent-soft/45"
                        : "border-line bg-canvas hover:bg-subtle"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 text-[10px] font-mono">
                      <span className="font-bold text-accent uppercase">
                        {activeWorkMeta.unitKind} {ex.unitNumber}
                      </span>
                      <span className="text-muted">{ex.timeSignature}</span>
                    </div>
                    <div className="text-xs font-semibold text-ink leading-snug">{ex.title}</div>
                    {ex.referenceWork && (
                      <div className="text-[11px] text-muted italic">{ex.referenceWork}</div>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Pedagogical Explanation Card */}
          <div className="rounded-xl border border-line bg-subtle p-4 space-y-2.5">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h4 className="font-display text-base font-semibold text-ink">
                {activeArriazuExercise.unitTitle} — {activeArriazuExercise.title}
              </h4>
              {activeArriazuExercise.referenceWork && (
                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-surface border border-line text-accent">
                  {activeArriazuExercise.referenceWork}
                </span>
              )}
            </div>
            <p className="text-xs text-ink/90 leading-relaxed">{activeArriazuExercise.explanation}</p>
            <ul className="grid grid-cols-1 md:grid-cols-3 gap-2 pt-1">
              {activeArriazuExercise.keyTakeaways.map((tip, i) => (
                <li
                  key={i}
                  className="text-[11px] text-muted bg-canvas border border-line rounded-lg px-3 py-2 leading-relaxed"
                >
                  • {tip}
                </li>
              ))}
            </ul>
          </div>

          {/* Interactive Lab A: Cap. 1 Densidad Armónica (3 a 7 voces) & Modos Paralelos */}
          {activeArriazuExercise.interactiveKind === "density_modes" && (
            <div className="rounded-xl border border-line bg-canvas p-4 space-y-4">
              <div className="space-y-2">
                <div className="text-xs font-semibold text-ink">
                  1. Densidad Armónica (3 a 7 voces):
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                  {ARRIAZU_DENSITY_LEVELS.map((lvl) => (
                    <button
                      key={lvl.voices}
                      type="button"
                      onClick={() => {
                        setDensityVoices(lvl.voices);
                        const mObj =
                          ARRIAZU_PARALLEL_MODES.find((m) => m.id === parallelModeId) ??
                          ARRIAZU_PARALLEL_MODES[0];
                        const midis = mObj.stack7
                          .slice(0, lvl.voices)
                          .map((s) => 48 + arriazuRootPc + s)
                          .sort((a, b) => a - b);
                        playChord(midis, 1.2, 0.04);
                      }}
                      className={`rounded-lg border px-2.5 py-2 text-left cursor-pointer transition ${
                        densityVoices === lvl.voices
                          ? "border-accent bg-accent text-white"
                          : "border-line bg-surface text-ink hover:border-accent/50"
                      }`}
                    >
                      <div className="text-[11px] font-bold">{lvl.voices} voces</div>
                      <div
                        className={`text-[10px] font-mono mt-0.5 ${
                          densityVoices === lvl.voices ? "text-white/90" : "text-muted"
                        }`}
                      >
                        {lvl.formula}
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-1 border-t border-line">
                <div className="flex flex-wrap gap-1.5">
                  {ARRIAZU_PARALLEL_MODES.map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setParallelModeId(m.id)}
                      className={`px-2.5 py-1 rounded-md text-xs font-semibold border cursor-pointer ${
                        parallelModeId === m.id
                          ? "bg-accent text-white border-accent"
                          : "bg-surface border-line text-ink hover:border-accent/50"
                      }`}
                    >
                      {m.name} ({m.symbol})
                    </button>
                  ))}
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setAsArpeggio68(true);
                      setDisposition("disp1_13");
                    }}
                    className={`px-2.5 py-1 rounded-md text-xs font-semibold border cursor-pointer ${
                      asArpeggio68 && disposition === "disp1_13"
                        ? "bg-accent-soft text-accent border-accent/50"
                        : "bg-surface border-line text-muted hover:text-ink"
                    }`}
                  >
                    Disp. 1 (13ª · 6/8)
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setAsArpeggio68(true);
                      setDisposition("disp2_9");
                    }}
                    className={`px-2.5 py-1 rounded-md text-xs font-semibold border cursor-pointer ${
                      asArpeggio68 && disposition === "disp2_9"
                        ? "bg-accent-soft text-accent border-accent/50"
                        : "bg-surface border-line text-muted hover:text-ink"
                    }`}
                  >
                    Disp. 2 (9ª · 6/8)
                  </button>
                  <button
                    type="button"
                    onClick={() => setAsArpeggio68(false)}
                    className={`px-2.5 py-1 rounded-md text-xs font-semibold border cursor-pointer ${
                      !asArpeggio68
                        ? "bg-accent-soft text-accent border-accent/50"
                        : "bg-surface border-line text-muted hover:text-ink"
                    }`}
                  >
                    Acorde + Arpegio (4/4)
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Interactive Lab B: Cap. 2 & Clase 2 — 1 Nota Pivote -> 12 Acordes Cromáticos */}
          {activeArriazuExercise.interactiveKind === "pivot_12_chords" && (
            <div className="rounded-xl border border-line bg-canvas p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-xs font-semibold text-ink">
                  Una Nota, Múltiples Posibilidades — Nota melódica pivote fija:{" "}
                  <span className="font-mono text-accent">{formatRootName(pivotNotePc)}</span>
                </div>
                <div className="flex flex-wrap gap-1">
                  {NOTE_NAMES.map((n, pc) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => {
                        setPivotNotePc(pc);
                        setSelectedPivotIdx(0);
                        playPianoNote(72 + pc, 0.5);
                      }}
                      className={`px-2 py-0.5 rounded text-[11px] font-mono font-semibold cursor-pointer ${
                        pivotNotePc === pc ? "bg-accent text-white" : "bg-subtle text-ink hover:bg-line"
                      }`}
                    >
                      {n}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2">
                {pivot12Chords.map((item, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => {
                      setSelectedPivotIdx(idx);
                      playChord(item.midis, 1.35, 0.03);
                    }}
                    className={`rounded-lg border p-2.5 text-left transition cursor-pointer ${
                      selectedPivotIdx === idx
                        ? "border-accent bg-accent-soft/45"
                        : "border-line bg-surface hover:border-accent/50"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1 text-[10px] font-mono text-muted">
                      <span>#{idx + 1}</span>
                      <span className="text-accent font-semibold">{item.pivotRole}</span>
                    </div>
                    <div className="text-sm font-bold font-mono text-ink mt-0.5">{item.chordSymbol}</div>
                    <div className="text-[10px] text-muted">{item.colorTag}</div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Interactive Lab C: Cap. 3 & Clase 3 — Estructuras Constantes */}
          {activeArriazuExercise.interactiveKind === "constant_structures" && (
            <div className="rounded-xl border border-line bg-canvas p-4 space-y-2.5">
              <div className="text-xs font-semibold text-ink">
                Trayectoria de Estructura Constante (Parallel Harmony):
              </div>
              <div className="flex flex-wrap gap-1.5">
                {CONSTANT_TRAJECTORIES.map((tr) => (
                  <button
                    key={tr.id}
                    type="button"
                    onClick={() => setTrajectoryId(tr.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer transition ${
                      trajectoryId === tr.id
                        ? "bg-accent text-white border-accent"
                        : "bg-surface border-line text-ink hover:border-accent/50"
                    }`}
                  >
                    {tr.label}
                  </button>
                ))}
              </div>
              <p className="text-xs font-mono text-muted">{activeConstantTrajectory.formula}</p>
            </div>
          )}

          {/* Interactive Lab D: Cap. 5 — Regla de Falsa Relación + Tabla Completa I° a VII° */}
          {activeArriazuExercise.interactiveKind === "false_relation_and_modal_table" && (
            <div className="space-y-4">
              <div className="rounded-xl border border-line bg-canvas p-4 space-y-3">
                <div className="text-xs font-semibold text-ink">
                  Demostrador Visual y Sonoro — Regla de Falsa Relación:
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      setFalseRelMode("valid");
                      const base = 60 + arriazuRootPc;
                      playTimedSequence(
                        ARRIAZU_FALSE_RELATION_DEMO.validSteps.map((s, i) => ({
                          midis: s.intervals.map((iv) => base + iv),
                          offset: i * 0.95,
                          duration: 0.88,
                        }))
                      );
                    }}
                    className={`rounded-xl border p-3.5 text-left transition cursor-pointer space-y-1 ${
                      falseRelMode === "valid"
                        ? "border-emerald-600 bg-emerald-500/10"
                        : "border-line bg-surface hover:border-emerald-500/50"
                    }`}
                  >
                    <div className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-800">
                      <CheckCircle2 className="w-4 h-4 shrink-0" />
                      {ARRIAZU_FALSE_RELATION_DEMO.validLabel}
                    </div>
                    <p className="text-[11px] text-muted leading-relaxed">
                      {ARRIAZU_FALSE_RELATION_DEMO.validSummary}
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setFalseRelMode("invalid");
                      const base = 60 + arriazuRootPc;
                      playTimedSequence(
                        ARRIAZU_FALSE_RELATION_DEMO.invalidSteps.map((s, i) => ({
                          midis: s.intervals.map((iv) => base + iv),
                          offset: i * 0.95,
                          duration: 0.88,
                        }))
                      );
                    }}
                    className={`rounded-xl border p-3.5 text-left transition cursor-pointer space-y-1 ${
                      falseRelMode === "invalid"
                        ? "border-rose-600 bg-rose-500/10"
                        : "border-line bg-surface hover:border-rose-500/50"
                    }`}
                  >
                    <div className="inline-flex items-center gap-1.5 text-xs font-bold text-rose-800">
                      <XCircle className="w-4 h-4 shrink-0" />
                      {ARRIAZU_FALSE_RELATION_DEMO.invalidLabel}
                    </div>
                    <p className="text-[11px] text-muted leading-relaxed">
                      {ARRIAZU_FALSE_RELATION_DEMO.invalidSummary}
                    </p>
                  </button>
                </div>
              </div>

              {/* Tabla Completa de Acordes Utilizables por Grado (I° a VII°) */}
              <div className="rounded-xl border border-line bg-canvas overflow-hidden">
                <div className="px-4 py-2.5 border-b border-line bg-subtle text-xs font-semibold text-ink">
                  Tabla Completa de Intercambio Modal — Acordes Utilizables por Grado (I° a VII°) en{" "}
                  <span className="font-mono text-accent">{formatRootName(arriazuRootPc)}</span>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-surface border-b border-line text-[11px] font-mono text-muted">
                      <tr>
                        <th className="px-3 py-2">Grado</th>
                        <th className="px-3 py-2">Acorde ({formatRootName(arriazuRootPc)})</th>
                        <th className="px-3 py-2">Función</th>
                        <th className="px-3 py-2">Origen Modal</th>
                        <th className="px-3 py-2">Escala Correspondiente</th>
                        <th className="px-3 py-2 text-right">Oír</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-line">
                      {ARRIAZU_MODAL_INTERCHANGE_TABLE.map((row) => {
                        const chordName = `${formatRootName(arriazuRootPc + row.rootOffset)}${row.chordSuffix}`;
                        const fnColor =
                          row.functionType === "T"
                            ? "bg-emerald-500/12 text-emerald-800 border-emerald-500/30"
                            : row.functionType === "SD"
                            ? "bg-amber-500/12 text-amber-800 border-amber-500/30"
                            : "bg-rose-500/12 text-rose-800 border-rose-500/30";
                        return (
                          <tr key={row.degree} className="hover:bg-subtle/60">
                            <td className="px-3 py-2 font-mono font-bold text-ink">{row.degree}</td>
                            <td className="px-3 py-2 font-mono font-semibold text-accent">{chordName}</td>
                            <td className="px-3 py-2">
                              <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${fnColor}`}>
                                {row.functionType}
                              </span>
                            </td>
                            <td className="px-3 py-2 text-muted">{row.modalOrigin}</td>
                            <td className="px-3 py-2 text-ink/90">{row.recommendedScale}</td>
                            <td className="px-3 py-2 text-right">
                              <button
                                type="button"
                                onClick={() => {
                                  const base = 60 + arriazuRootPc;
                                  playChord(
                                    row.intervals.map((iv) => base + iv),
                                    1.2,
                                    0.025
                                  );
                                }}
                                className="px-2 py-1 rounded-md border border-line bg-surface hover:border-accent text-[11px] font-semibold text-ink cursor-pointer"
                              >
                                ▶
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* Interactive Lab E: Clase 1 — 6 Grados de la Menor Melódica como Sustitutos de V7 */}
          {activeArriazuExercise.interactiveKind === "melodic_minor_v7_subs" && (
            <div className="rounded-xl border border-line bg-canvas p-4 space-y-3">
              <div className="text-xs font-semibold text-ink">
                Los 6 Grados de la Menor Melódica como Sustitutos de{" "}
                <span className="font-mono text-accent">{formatRootName(arriazuRootPc + 7)}7</span>{" "}
                (excluye el VI grado Locrio #2):
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
                {MELODIC_MINOR_V7_SUBS.map((sub, idx) => {
                  const subRootName = formatRootName(arriazuRootPc + 7 + sub.offsetFromDominant);
                  const isSel = selectedV7SubIdx === idx;
                  return (
                    <button
                      key={sub.degree}
                      type="button"
                      disabled={!sub.allowed}
                      onClick={() => {
                        setSelectedV7SubIdx(idx);
                        const base = 55 + arriazuRootPc + ((7 + sub.offsetFromDominant) % 12);
                        const normBase = base > 66 ? base - 12 : base;
                        playChord(
                          sub.voicingIntervals.map((iv) => normBase + iv),
                          1.25,
                          0.03
                        );
                      }}
                      className={`rounded-lg border p-2.5 text-left transition space-y-1 ${
                        !sub.allowed
                          ? "border-rose-500/30 bg-rose-500/5 opacity-65 cursor-not-allowed"
                          : isSel
                          ? "border-accent bg-accent-soft/45 cursor-pointer"
                          : "border-line bg-surface hover:border-accent/50 cursor-pointer"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1 text-[10px] font-mono">
                        <span className="font-bold text-ink">Grado {sub.degree}</span>
                        <span
                          className={
                            sub.allowed ? "text-emerald-700 font-semibold" : "text-rose-700 font-bold"
                          }
                        >
                          {sub.allowed ? "✓ Válido" : "✗ Excluido"}
                        </span>
                      </div>
                      <div className="text-sm font-bold font-mono text-accent">
                        {subRootName}
                        {sub.chordSuffix}
                      </div>
                      <div className="text-[10px] text-muted leading-snug">{sub.exampleNote}</div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* AdaptiveInstrumentScore: Partitura + TAB Guitarra 6/7 cuerdas + Piano */}
          <AdaptiveInstrumentScore
            events={arriazuScoreBundle.events}
            title={activeArriazuExercise.title}
            subtitle={arriazuScoreBundle.subtitle}
            concertRootPc={arriazuRootPc}
            timeSignature={arriazuScoreBundle.timeSignature}
            barsPerSystem={2}
            onNoteClick={(_, midis) => {
              if (midis.length > 1) playChord(midis, 1.1, 0.025);
              else if (midis.length === 1) playPianoNote(midis[0], 0.7);
            }}
          />
        </div>
      )}

      {/* =================================================================== */}
      {/* TAB 1: LABORATORIO ANTES / DESPUÉS EN VIVO (ORIGINAL INTACTO)       */}
      {/* =================================================================== */}
      {panelTab === "ab" && (
        <>
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h3 className="text-base font-semibold text-ink inline-flex items-center gap-2">
                <ArrowLeftRight className="h-4 w-4 text-accent" />
                Laboratorio de Rearmonización “Antes / Después” en Vivo
              </h3>
              <p className="text-xs text-muted mt-0.5">
                Conmuta al vuelo entre la progresión original y la rearmonizada sin perder el pulso del compás para comparar el efecto armónico real.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setMode((m) => (m === "before" ? "after" : "before"))}
                className="inline-flex items-center gap-1.5 rounded-lg border border-accent/40 bg-accent-soft px-3 py-2 text-xs font-semibold text-accent hover:opacity-90 cursor-pointer"
              >
                <ArrowLeftRight className="h-3.5 w-3.5" />
                Cambiar a {mode === "before" ? "DESPUÉS" : "ANTES"}
              </button>
              <button
                type="button"
                onClick={() => (isPlaying ? stop() : start())}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold cursor-pointer transition ${
                  isPlaying
                    ? "bg-rose-600 text-white hover:bg-rose-700"
                    : "bg-accent text-white hover:opacity-90"
                }`}
              >
                {isPlaying ? (
                  <Square className="h-3.5 w-3.5 fill-current" />
                ) : (
                  <Play className="h-3.5 w-3.5 fill-current" />
                )}
                {isPlaying ? "Detener" : "Reproducir A/B"}
              </button>
            </div>
          </div>

          {/* Category filters & BPM */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-3 text-xs">
            <div className="flex flex-wrap gap-1.5">
              {(["todas", "sustitución", "dominante", "intercambio_modal", "cromatismo", "estructura"] as const).map(
                (cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategory(cat)}
                    className={`rounded-md border px-2.5 py-1 font-medium cursor-pointer ${
                      category === cat
                        ? "border-accent bg-accent text-white"
                        : "border-line bg-canvas text-muted hover:text-ink"
                    }`}
                  >
                    {CATEGORY_LABELS[cat]}
                  </button>
                )
              )}
            </div>

            <label className="inline-flex items-center gap-2 text-muted">
              <span className="font-mono text-ink w-[58px]">{bpm} BPM</span>
              <input
                type="range"
                min={60}
                max={160}
                value={bpm}
                onChange={(e) => setBpm(Number(e.target.value))}
                className="w-24 accent-indigo-500 cursor-pointer"
              />
            </label>
          </div>

          {/* Rule picker */}
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
            {filteredRules.map((r) => (
              <button
                key={r.id}
                type="button"
                onClick={() => {
                  stop();
                  setRuleId(r.id);
                }}
                className={`rounded-xl border p-2.5 text-left transition cursor-pointer ${
                  rule.id === r.id
                    ? "border-accent bg-accent-soft/50"
                    : "border-line bg-canvas hover:bg-subtle"
                }`}
              >
                <div className="text-xs font-semibold text-ink">{r.name}</div>
                <div className="text-[10px] text-muted mt-0.5 line-clamp-2">{r.summary}</div>
              </button>
            ))}
          </div>

          {/* Selected rule explanation */}
          <div className="rounded-xl border border-line bg-subtle px-4 py-3 text-xs space-y-1">
            <div className="font-semibold text-ink inline-flex items-center gap-1.5">
              <Volume2 className="h-3.5 w-3.5 text-accent" />
              {rule.name}
            </div>
            <p className="text-muted">{rule.summary}</p>
            <p className="text-ink/80">
              <strong>Cuándo usarla:</strong> {rule.whenToUse}
            </p>
          </div>

          {/* Parallel Before / After comparison tracks */}
          <div className="space-y-3">
            {renderRow("before")}
            {renderRow("after")}
          </div>
        </>
      )}
    </section>
  );
}
