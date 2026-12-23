import { useEffect, useMemo, useRef, useState } from "react";
import { GitCommitHorizontal, Play, Square, Volume2 } from "lucide-react";
import {
  generateGoodrickCycle,
  type GoodrickCycleNumber,
  type GoodrickGuitarSet,
  type GoodrickScaleId,
  type GoodrickStructureId,
} from "../lib/goodrickCyclesEngine";
import {
  BRAZILIAN_GROOVES,
  playBrazilianGrooveTick,
} from "../lib/brazilianGrooveEngine";
import {
  AudioPrecisionScheduler,
  NOTE_NAMES,
  playChord,
  playGuitarNote,
  STOP_ALL_AUDIO_EVENT,
} from "../lib/audio";
import { useInstrument } from "../context/InstrumentContext";
import { AdaptiveInstrumentScore } from "./AdaptiveInstrumentScore";

const SCALES: Array<{ id: GoodrickScaleId; label: string }> = [
  { id: "major", label: "Mayor" },
  { id: "melodic_minor", label: "Menor Melódica" },
  { id: "harmonic_minor", label: "Menor Armónica" },
  { id: "harmonic_major", label: "Mayor Armónica" },
];

const STRUCTURES: Array<{ id: GoodrickStructureId; label: string }> = [
  { id: "triad_closed", label: "Tríada Cerrada" },
  { id: "triad_spread", label: "Tríada Abierta (Spread)" },
  { id: "tetrad_drop2", label: "Tétrada Drop 2" },
  { id: "tetrad_drop3", label: "Tétrada Drop 3" },
];

const CYCLES: GoodrickCycleNumber[] = [2, 3, 4, 5, 6, 7];

const GUITAR_SETS: Array<{ id: GoodrickGuitarSet; label: string }> = [
  { id: "piano", label: "Piano / Rango General" },
  { id: "set_123", label: "Guitarra Tríada 1-2-3" },
  { id: "set_234", label: "Guitarra Tríada 2-3-4" },
  { id: "set_345", label: "Guitarra Tríada 3-4-5" },
  { id: "set_1234", label: "Guitarra Drop 2 (1-2-3-4)" },
  { id: "set_2345", label: "Guitarra Drop 2 (2-3-4-5)" },
  { id: "set_3456", label: "Guitarra Drop 2 (3-4-5-6)" },
  { id: "set_1235", label: "Guitarra Drop 3 (5-3-2-1)" },
  { id: "set_2346", label: "Guitarra Drop 3 (6-4-3-2)" },
];

export function GoodrickCyclesPanel() {
  const { activeKeyPc, setActiveKeyPc, instrumentProfile } = useInstrument();

  const [rootPc, setRootPcState] = useState<number>(activeKeyPc);
  const [scaleId, setScaleId] = useState<GoodrickScaleId>("melodic_minor");
  const [structureId, setStructureId] = useState<GoodrickStructureId>("tetrad_drop2");
  const [cycleNumber, setCycleNumber] = useState<GoodrickCycleNumber>(4);
  const [guitarSet, setGuitarSet] = useState<GoodrickGuitarSet>(() =>
    instrumentProfile === "guitar" ? "set_2345" : "piano"
  );
  const [grooveOverlay, setGrooveOverlay] = useState<"none" | "baiao" | "polymeter_6_8_3_4">("none");
  const [bpm, setBpm] = useState<number>(100);
  const [isPlaying, setIsPlaying] = useState(false);
  const [activeStepIdx, setActiveStepIdx] = useState<number | null>(null);

  const schedulerRef = useRef<AudioPrecisionScheduler | null>(null);

  useEffect(() => {
    setRootPcState(activeKeyPc);
  }, [activeKeyPc]);

  useEffect(() => {
    if (instrumentProfile === "guitar") {
      setGuitarSet((prev) => (prev === "piano" ? "set_2345" : prev));
    } else if (instrumentProfile === "piano" || instrumentProfile === "bass" || instrumentProfile === "theory") {
      setGuitarSet("piano");
    }
  }, [instrumentProfile]);

  const setRootPc = (pc: number) => {
    setRootPcState(pc);
    setActiveKeyPc(pc);
  };

  const result = useMemo(
    () =>
      generateGoodrickCycle(
        rootPc,
        scaleId,
        structureId,
        cycleNumber,
        guitarSet
      ),
    [rootPc, scaleId, structureId, cycleNumber, guitarSet]
  );

  const scoreEvents = useMemo(
    () =>
      result.steps.map((step) => ({
        midis: step.midis,
        duration: "h" as const,
        label: step.chordSymbol,
      })),
    [result.steps]
  );

  const stopPlayback = () => {
    if (schedulerRef.current) {
      schedulerRef.current.stop();
      schedulerRef.current = null;
    }
    setIsPlaying(false);
    setActiveStepIdx(null);
  };

  useEffect(() => {
    const onStop = () => stopPlayback();
    window.addEventListener(STOP_ALL_AUDIO_EVENT, onStop);
    return () => {
      window.removeEventListener(STOP_ALL_AUDIO_EVENT, onStop);
      stopPlayback();
    };
  }, []);

  const playVoicing = (midis: number[], dur = 1.0, audioTime?: number) => {
    if (guitarSet !== "piano") {
      midis.forEach((m, i) => playGuitarNote(m, dur, i * 0.018, 0.16, audioTime));
    } else {
      playChord(midis, dur, 0.014);
    }
  };

  const togglePlay = () => {
    if (isPlaying) {
      stopPlayback();
      return;
    }
    setIsPlaying(true);

    if (grooveOverlay === "none") {
      const sched = new AudioPrecisionScheduler({
        bpm: Math.max(30, Math.round(bpm / 2)), // half-note pulse (2 beats per chord)
        swingFactor: 0.5,
        metroSound: "silent",
        bpmLadder: false,
        subdivisionsPerBeat: 1,
        onStep: ({ stepIndex, audioTime }) => {
          const idx = stepIndex % result.steps.length;
          setActiveStepIdx(idx);
          playVoicing(result.steps[idx].midis, Math.max(0.7, (60 / bpm) * 1.9), audioTime);
        },
      });
      schedulerRef.current = sched;
      sched.start(result.steps.length, 0);
      return;
    }

    const groove =
      BRAZILIAN_GROOVES.find((g) => g.id === grooveOverlay) ??
      BRAZILIAN_GROOVES[0];
    const sched = new AudioPrecisionScheduler({
      bpm: Math.min(260, bpm * 2), // 16th-note grid approximation
      swingFactor: 0.5,
      metroSound: "silent",
      bpmLadder: false,
      subdivisionsPerBeat: 2,
      onStep: ({ stepIndex, audioTime }) => {
        const chordIdx = Math.floor(stepIndex / groove.totalSteps) % result.steps.length;
        const stepInBar = stepIndex % groove.totalSteps;
        setActiveStepIdx(chordIdx);
        playBrazilianGrooveTick(groove, stepInBar);
        if (stepInBar === 0) {
          playVoicing(result.steps[chordIdx].midis, 0.85, audioTime);
        }
      },
    });
    schedulerRef.current = sched;
    sched.start(result.steps.length * groove.totalSteps, 0);
  };

  return (
    <div className="bg-surface border border-border rounded-2xl p-5 sm:p-6 space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="text-xs font-semibold uppercase tracking-wider text-accent flex items-center gap-1.5">
            <GitCommitHorizontal className="w-4 h-4" />
            Almanac of Voice Leading · Mick Goodrick
          </div>
          <h3 className="font-display text-xl font-bold text-ink mt-1">
            Ciclos de Conducción de Voces (Cycles 2 a 7)
          </h3>
          <p className="text-xs text-muted mt-1 max-w-2xl">
            Mantiene las notas comunes inmóviles y conduce el resto al grado más
            cercano de la escala conservando el orden estricto de voces.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={grooveOverlay}
            onChange={(e) => {
              stopPlayback();
              setGrooveOverlay(e.target.value as "none" | "baiao" | "polymeter_6_8_3_4");
            }}
            aria-label="Acompañamiento rítmico"
            className="px-2.5 py-2 rounded-xl bg-subtle border border-border text-xs font-medium text-ink"
          >
            <option value="none">Solo Acordes (Blancas)</option>
            <option value="baiao">Practicar sobre Baião (3+3+2)</option>
            <option value="polymeter_6_8_3_4">Practicar sobre Polimetría 6/8 vs 3/4</option>
          </select>

          <button
            type="button"
            onClick={togglePlay}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold cursor-pointer ${
              isPlaying
                ? "bg-rose-500 text-white hover:bg-rose-600"
                : "bg-accent text-white hover:bg-accent/90"
            }`}
          >
            {isPlaying ? <Square className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            {isPlaying ? "Detener Ciclo" : "Escuchar Ciclo"}
          </button>
        </div>
      </div>

      {/* Parameter Matrix */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 border-y border-border py-4">
        <div className="lg:col-span-5 space-y-2.5">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-muted">
            Tónica y Escala
          </div>
          <div className="flex flex-wrap gap-1">
            {NOTE_NAMES.map((n, pc) => (
              <button
                key={pc}
                type="button"
                onClick={() => setRootPc(pc)}
                className={`px-2 py-1 rounded-lg text-xs font-semibold cursor-pointer ${
                  rootPc === pc
                    ? "bg-accent text-white"
                    : "bg-subtle text-muted hover:text-ink"
                }`}
              >
                {n}
              </button>
            ))}
          </div>
          <div className="flex flex-wrap gap-1.5">
            {SCALES.map((sc) => (
              <button
                key={sc.id}
                type="button"
                onClick={() => setScaleId(sc.id)}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${
                  scaleId === sc.id
                    ? "bg-accent/10 border-accent text-accent"
                    : "bg-subtle/40 border-border text-ink hover:border-accent/50"
                }`}
              >
                {sc.label}
              </button>
            ))}
          </div>
        </div>

        <div className="lg:col-span-4 space-y-2.5">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-muted">
            Estructura y Ciclo
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            {STRUCTURES.map((st) => (
              <button
                key={st.id}
                type="button"
                onClick={() => setStructureId(st.id)}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold border text-left cursor-pointer ${
                  structureId === st.id
                    ? "bg-accent/10 border-accent text-accent"
                    : "bg-subtle/40 border-border text-ink hover:border-accent/50"
                }`}
              >
                {st.label}
              </button>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-1">
            {CYCLES.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setCycleNumber(c)}
                className={`px-2.5 py-1 rounded-lg text-xs font-bold border cursor-pointer ${
                  cycleNumber === c
                    ? "bg-accent text-white border-accent"
                    : "bg-subtle border-border text-ink hover:border-accent"
                }`}
              >
                Cycle {c}
              </button>
            ))}
          </div>
        </div>

        <div className="lg:col-span-3 space-y-2.5">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-muted">
            Instrumento / Set y Tempo
          </div>
          <select
            value={guitarSet}
            onChange={(e) => setGuitarSet(e.target.value as GoodrickGuitarSet)}
            aria-label="Set de cuerdas o rango de piano"
            className="w-full px-3 py-2 rounded-xl bg-subtle border border-border text-xs font-medium text-ink"
          >
            {GUITAR_SETS.map((gs) => (
              <option key={gs.id} value={gs.id}>
                {gs.label}
              </option>
            ))}
          </select>
          <div className="flex items-center justify-between text-xs text-muted pt-1">
            <span>Tempo: {bpm} BPM</span>
            <input
              type="range"
              min={65}
              max={150}
              value={bpm}
              onChange={(e) => setBpm(Number(e.target.value))}
              className="w-28 accent-indigo-500"
            />
          </div>
        </div>
      </div>

      <div className="text-xs text-muted">
        <span className="font-semibold text-ink">{result.cycleDescription}</span>
        <span className="mx-2" aria-hidden="true">
          ·
        </span>
        <span>
          {result.scaleName} ({result.structureName})
        </span>
      </div>

      <AdaptiveInstrumentScore
        events={scoreEvents}
        concertRootPc={rootPc}
        activeIndex={activeStepIdx ?? -1}
        instrumentOverride={guitarSet === "piano" ? undefined : "guitar"}
        allowVisualToggle={false}
        title={`Ciclo ${cycleNumber} de Goodrick en ${NOTE_NAMES[rootPc]} · Partitura en vivo`}
        subtitle="Clic en cada acorde del pentagrama o tarjeta para oír las notas comunes"
        onNoteClick={(idx, midis) => {
          setActiveStepIdx(idx);
          playChord(midis, 0.95, 0.014);
        }}
      />

      {/* 8-Step Goodrick Cycle Progression */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2.5">
        {result.steps.map((step) => {
          const isActive = activeStepIdx === step.stepIndex;
          return (
            <button
              key={step.stepIndex}
              type="button"
              onClick={() => {
                setActiveStepIdx(step.stepIndex);
                playChord(step.midis, 0.95, 0.014);
              }}
              className={`text-left rounded-xl p-3 border transition-all cursor-pointer space-y-2 ${
                isActive
                  ? "bg-accent/10 border-accent ring-2 ring-accent/30"
                  : "bg-subtle/40 border-border hover:border-accent/60"
              }`}
            >
              <div className="flex items-center justify-between text-[10px] text-muted">
                <span>
                  #{step.stepIndex + 1} · Gr. {step.degree + 1}
                </span>
                <Volume2 className="w-3 h-3" />
              </div>

              <div className="font-display text-base font-bold text-ink">
                {step.chordSymbol}
              </div>

              {step.stepIndex > 0 && (
                <div className="text-[10px] font-medium text-emerald-700 dark:text-emerald-300">
                  {step.commonTonesCount} común(es)
                </div>
              )}

              <div className="space-y-1 border-t border-border/70 pt-2 font-mono text-[11px]">
                {[...step.noteNames].reverse().map((name, revIdx) => {
                  const origIdx = step.noteNames.length - 1 - revIdx;
                  const delta = step.voiceDeltas[origIdx];
                  const fretInfo = step.frets[origIdx];
                  return (
                    <div
                      key={revIdx}
                      className="flex items-center justify-between gap-1"
                    >
                      <span className="text-ink font-semibold">{name}</span>
                      <span className="text-[10px] text-muted">
                        {fretInfo
                          ? `c${fretInfo.stringNum}·t${fretInfo.fret}`
                          : step.stepIndex === 0
                          ? "base"
                          : delta === 0
                          ? "=0"
                          : delta > 0
                          ? `+${delta}`
                          : `${delta}`}
                      </span>
                    </div>
                  );
                })}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
