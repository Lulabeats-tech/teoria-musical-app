import { useEffect, useMemo, useRef, useState } from "react";
import { Hand, Play, RotateCcw, Square } from "lucide-react";
import {
  AudioPrecisionScheduler,
  NOTE_NAMES,
  playPianoNote,
  STOP_ALL_AUDIO_EVENT
} from "../lib/audio";
import {
  type Finger,
  type FingerLock,
  type HandSide,
  type PianoFingeringSystem,
  PIANO_FINGERING_SYSTEMS,
  WORLD_SCALES,
  buildScalePassageMidis,
  solveOptimalFingering,
  solveTwoHandsFingering
} from "../lib/pianoFingeringHelper";
import { Piano88 } from "./Piano88";
import { AdaptiveInstrumentScore } from "./AdaptiveInstrumentScore";
import { useInstrument } from "../context/InstrumentContext";
import type { PianoStep } from "../lib/pianoEngine";

const BLACK_PCS = new Set([1, 3, 6, 8, 10]);

export function PianoFingeringPanel({ rootPc: propRootPc }: { rootPc?: number }) {
  const { activeKeyPc, setActiveKeyPc } = useInstrument();
  const rootPc = propRootPc ?? activeKeyPc;

  const [scaleId, setScaleId] = useState<string>("ionian");
  const [system, setSystem] = useState<PianoFingeringSystem>("jazz_biomech");
  const [hand, setHand] = useState<HandSide>("RH");
  const [octaves, setOctaves] = useState<1 | 2>(1);
  const [bpm, setBpm] = useState<number>(88);
  const [locks, setLocks] = useState<FingerLock[]>([]);
  const [playingIdx, setPlayingIdx] = useState<number | null>(null);
  const schedulerRef = useRef<AudioPrecisionScheduler | null>(null);

  const systemMeta = useMemo(
    () => PIANO_FINGERING_SYSTEMS.find((s) => s.id === system) ?? PIANO_FINGERING_SYSTEMS[0],
    [system]
  );
  const isDualHand = systemMeta.dualHand;

  const scale = useMemo(
    () => WORLD_SCALES.find((s) => s.id === scaleId) ?? WORLD_SCALES[0],
    [scaleId]
  );

  // Single-hand passage (15 notes for 1 oct, 29 notes for 2 oct, zero duplicates)
  const singleMidis = useMemo(
    () => buildScalePassageMidis(rootPc, scale.intervals, hand === "RH" ? 4 : 3, octaves),
    [rootPc, scale.intervals, hand, octaves]
  );

  const singleFingers = useMemo(
    () => solveOptimalFingering(singleMidis, hand, locks, system),
    [singleMidis, hand, locks, system]
  );

  // Dual-hand synchronized passage (Parallel octave or Contrary motion)
  const dualPassage = useMemo(
    () =>
      solveTwoHandsFingering(
        rootPc,
        scale.intervals,
        octaves,
        system === "two_hands_contrary" ? "contrary" : "parallel",
        system
      ),
    [rootPc, scale.intervals, octaves, system]
  );

  const lockMap = useMemo(() => new Map(locks.map((l) => [l.stepIndex, l.finger])), [locks]);

  const passageLength = isDualHand ? dualPassage.rhMidis.length : singleMidis.length;

  const pianoSteps: PianoStep[] = useMemo(() => {
    if (isDualHand) {
      return dualPassage.rhMidis.map((midi, i) => ({
        midi,
        noteName: `${NOTE_NAMES[midi % 12]}${Math.floor(midi / 12) - 1}`,
        isBlack: BLACK_PCS.has(midi % 12),
        duration: 0.45,
        fingerRH: dualPassage.rhFingers[i],
        fingerLH: dualPassage.lhFingers[i],
        degree: i % scale.intervals.length
      }));
    }
    return singleMidis.map((midi, i) => ({
      midi,
      noteName: `${NOTE_NAMES[midi % 12]}${Math.floor(midi / 12) - 1}`,
      isBlack: BLACK_PCS.has(midi % 12),
      duration: 0.45,
      fingerRH: hand === "RH" ? singleFingers[i] : 1,
      fingerLH: hand === "LH" ? singleFingers[i] : 1,
      degree: i % scale.intervals.length
    }));
  }, [isDualHand, dualPassage, singleMidis, singleFingers, hand, scale.intervals.length]);

  const rhFingerByMidi = useMemo(() => {
    const map: Record<number, number> = {};
    if (isDualHand) {
      dualPassage.rhMidis.forEach((m, i) => {
        if (map[m] === undefined) map[m] = dualPassage.rhFingers[i];
      });
    } else if (hand === "RH") {
      singleMidis.forEach((m, i) => {
        if (map[m] === undefined) map[m] = singleFingers[i];
      });
    }
    return map;
  }, [isDualHand, dualPassage, hand, singleMidis, singleFingers]);

  const lhFingerByMidi = useMemo(() => {
    const map: Record<number, number> = {};
    if (isDualHand) {
      dualPassage.lhMidis.forEach((m, i) => {
        if (map[m] === undefined) map[m] = dualPassage.lhFingers[i];
      });
    } else if (hand === "LH") {
      singleMidis.forEach((m, i) => {
        if (map[m] === undefined) map[m] = singleFingers[i];
      });
    }
    return map;
  }, [isDualHand, dualPassage, hand, singleMidis, singleFingers]);

  const stop = () => {
    if (schedulerRef.current) {
      schedulerRef.current.stop();
      schedulerRef.current = null;
    }
    setPlayingIdx(null);
  };

  useEffect(() => {
    const onStop = () => {
      if (schedulerRef.current) {
        schedulerRef.current.stop();
        schedulerRef.current = null;
      }
      setPlayingIdx(null);
    };
    window.addEventListener(STOP_ALL_AUDIO_EVENT, onStop);
    return () => {
      window.removeEventListener(STOP_ALL_AUDIO_EVENT, onStop);
      if (schedulerRef.current) schedulerRef.current.stop();
    };
  }, []);

  const cycleLockAt = (stepIdx: number) => {
    if (isDualHand) return;
    const currentFinger = singleFingers[stepIdx];
    const nextFinger = ((currentFinger % 5) + 1) as Finger;
    setLocks((prev) => {
      const without = prev.filter((l) => l.stepIndex !== stepIdx);
      return [...without, { stepIndex: stepIdx, finger: nextFinger }];
    });
  };

  const togglePlay = () => {
    if (playingIdx !== null) {
      stop();
      return;
    }
    const sched = new AudioPrecisionScheduler({
      bpm,
      swingFactor: 0.5,
      metroSound: "silent",
      bpmLadder: false,
      subdivisionsPerBeat: 2,
      onStep: ({ stepIndex, audioTime }) => {
        setPlayingIdx(stepIndex);
        if (isDualHand) {
          playPianoNote(dualPassage.rhMidis[stepIndex], 0.42, 0, 0.16, audioTime);
          playPianoNote(dualPassage.lhMidis[stepIndex], 0.42, 0, 0.16, audioTime);
        } else {
          playPianoNote(singleMidis[stepIndex], 0.45, 0, 0.2, audioTime);
        }
      }
    });
    schedulerRef.current = sched;
    sched.start(passageLength, 0);
  };

  const scoreEvents = useMemo(() => {
    if (isDualHand) {
      return dualPassage.rhMidis.map((rhM, i) => ({
        midis: [dualPassage.lhMidis[i], rhM],
        duration: "8" as const,
        label: `${dualPassage.rhFingers[i]} / ${dualPassage.lhFingers[i]}`
      }));
    }
    return singleMidis.map((midi, i) => ({
      midis: [midi],
      duration: "8" as const,
      label: `${singleFingers[i]}`
    }));
  }, [isDualHand, dualPassage, singleMidis, singleFingers]);

  return (
    <section className="rounded-2xl border border-line bg-surface p-5 shadow-xs space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="text-base font-semibold text-ink inline-flex items-center gap-2">
            <Hand className="h-4 w-4 text-accent" />
            Asistente Biomecánico de Digitación (Parncutt / Jazz · 5 Sistemas)
          </h3>
          <p className="text-xs text-muted mt-0.5">
            {systemMeta.desc} Pulsa cualquier dedo en modo 1 mano para fijarlo y recalcular el pasaje ({passageLength} notas sin pivotes duplicados).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <label className="inline-flex items-center gap-1.5 text-xs font-mono text-muted">
            <span>{bpm} BPM</span>
            <input
              type="range"
              min={50}
              max={180}
              value={bpm}
              onChange={(e) => {
                const next = Number(e.target.value);
                setBpm(next);
                schedulerRef.current?.setBpm(next);
              }}
              className="w-20 accent-accent"
            />
          </label>
          <button
            type="button"
            onClick={togglePlay}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold cursor-pointer transition ${
              playingIdx !== null ? "bg-rose-600 text-white hover:bg-rose-700" : "bg-accent text-white hover:opacity-90"
            }`}
          >
            {playingIdx !== null ? <Square className="h-3.5 w-3.5 fill-current" /> : <Play className="h-3.5 w-3.5 fill-current" />}
            {playingIdx !== null ? "Detener" : "Escuchar pasaje"}
          </button>
          {locks.length > 0 && !isDualHand && (
            <button
              type="button"
              onClick={() => setLocks([])}
              className="inline-flex items-center gap-1 rounded-lg border border-line bg-subtle px-2.5 py-2 text-xs text-ink hover:bg-canvas cursor-pointer"
              title="Liberar dedos fijados"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Soltar ({locks.length})
            </button>
          )}
        </div>
      </div>

      {/* System Selector (1–5) */}
      <div className="flex flex-wrap gap-1.5">
        {PIANO_FINGERING_SYSTEMS.map((sys) => (
          <button
            key={sys.id}
            type="button"
            onClick={() => {
              stop();
              setLocks([]);
              setSystem(sys.id);
            }}
            title={sys.desc}
            className={`rounded-lg border px-2.5 py-1.5 text-xs font-semibold cursor-pointer transition whitespace-nowrap ${
              system === sys.id
                ? "border-accent bg-accent text-white"
                : "border-line bg-canvas text-ink hover:bg-subtle"
            }`}
          >
            {sys.label}
          </button>
        ))}
      </div>

      {/* Key, Scale, Octaves & Hand Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-3 text-xs">
        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Tonalidad del pasaje"
            value={rootPc}
            onChange={(e) => {
              stop();
              setLocks([]);
              setActiveKeyPc(Number(e.target.value));
            }}
            className="rounded-lg border border-line bg-canvas px-2.5 py-1.5 font-mono text-xs font-semibold text-ink"
          >
            {NOTE_NAMES.map((n, i) => (
              <option key={n} value={i}>{n}</option>
            ))}
          </select>

          <select
            value={scaleId}
            onChange={(e) => {
              stop();
              setLocks([]);
              setScaleId(e.target.value);
            }}
            className="rounded-lg border border-line bg-canvas px-3 py-1.5 text-xs font-medium text-ink"
          >
            {WORLD_SCALES.map((s) => (
              <option key={s.id} value={s.id}>
                {NOTE_NAMES[rootPc]} {s.name} ({s.origin})
              </option>
            ))}
          </select>

          <div className="inline-flex rounded-lg border border-line bg-canvas p-0.5">
            {([1, 2] as const).map((oct) => (
              <button
                key={oct}
                type="button"
                onClick={() => {
                  stop();
                  setLocks([]);
                  setOctaves(oct);
                }}
                className={`rounded-md px-2.5 py-1 font-semibold cursor-pointer ${
                  octaves === oct ? "bg-accent text-white" : "text-muted hover:text-ink"
                }`}
              >
                {oct === 1 ? "1 Octava (15)" : "2 Octavas (29)"}
              </button>
            ))}
          </div>
        </div>

        {!isDualHand && (
          <div className="inline-flex rounded-lg border border-line bg-canvas p-0.5">
            {(["RH", "LH"] as HandSide[]).map((h) => (
              <button
                key={h}
                type="button"
                onClick={() => {
                  stop();
                  setLocks([]);
                  setHand(h);
                }}
                className={`rounded-md px-3 py-1 font-semibold cursor-pointer ${
                  hand === h ? "bg-accent text-white" : "text-muted hover:text-ink"
                }`}
              >
                {h === "RH" ? "Mano Derecha (MD)" : "Mano Izquierda (MI)"}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Interactive Note + Finger Strip */}
      <div className="overflow-x-auto pb-1">
        <div className="inline-flex gap-1.5 min-w-full">
          {pianoSteps.map((st, idx) => {
            const isLocked = !isDualHand && lockMap.has(idx);
            const isNow = playingIdx === idx;
            return (
              <button
                key={idx}
                type="button"
                onClick={() => {
                  if (isDualHand) {
                    playPianoNote(dualPassage.rhMidis[idx], 0.45);
                    playPianoNote(dualPassage.lhMidis[idx], 0.45);
                  } else {
                    playPianoNote(st.midi, 0.5);
                    cycleLockAt(idx);
                  }
                }}
                className={`flex flex-col items-center rounded-xl border px-2 py-2 min-w-[46px] transition cursor-pointer ${
                  isNow
                    ? "border-accent bg-accent text-white scale-105"
                    : isLocked
                    ? "border-amber-500 bg-amber-500/15 text-ink"
                    : "border-line bg-canvas text-ink hover:bg-subtle"
                }`}
                title={isDualHand ? "Clic para escuchar ambas manos" : "Clic para oír y rotar dedo fijado (1–5)"}
              >
                {isDualHand ? (
                  <>
                    <span className={`text-[11px] font-bold font-mono leading-tight ${isNow ? "text-white" : "text-blue-600 dark:text-blue-400"}`}>
                      MD {dualPassage.rhFingers[idx]}
                    </span>
                    <span className={`text-[11px] font-bold font-mono leading-tight ${isNow ? "text-white/90" : "text-violet-600 dark:text-violet-400"}`}>
                      MI {dualPassage.lhFingers[idx]}
                    </span>
                  </>
                ) : (
                  <span className={`text-sm font-bold font-mono ${isNow ? "text-white" : isLocked ? "text-amber-600 dark:text-amber-400" : "text-accent"}`}>
                    {hand === "RH" ? st.fingerRH : st.fingerLH}
                  </span>
                )}
                <span className={`text-[10px] font-mono mt-0.5 ${isNow ? "text-white/85" : "text-muted"}`}>
                  {st.noteName}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Single AdaptiveInstrumentScore (duplicate removed!) */}
      <AdaptiveInstrumentScore
        events={scoreEvents}
        concertRootPc={rootPc}
        activeIndex={playingIdx ?? -1}
        instrumentOverride="piano"
        singleHandOnly={isDualHand ? undefined : hand}
        allowVisualToggle={false}
        timeSignature="4/4"
        title={`${systemMeta.shortLabel} · ${NOTE_NAMES[rootPc]} ${scale.name} (${octaves === 1 ? "1 octava" : "2 octavas"})`}
        subtitle={
          isDualHand
            ? "Etiquetas MD / MI debajo de cada pulso · 2 compases por sistema"
            : "Números debajo = digitación 1–5 sugerida · Pentagrama único sin silencios vacíos"
        }
        onNoteClick={(idx, midis) => {
          setPlayingIdx(idx);
          midis.forEach((m) => playPianoNote(m, 0.55));
        }}
      />

      <div className="bg-slate-900 rounded-xl p-4 border border-slate-800">
        <Piano88
          steps={isDualHand ? [] : pianoSteps}
          rhMidis={isDualHand ? dualPassage.rhMidis : undefined}
          lhMidis={isDualHand ? dualPassage.lhMidis : undefined}
          rhFingerByMidi={rhFingerByMidi}
          lhFingerByMidi={lhFingerByMidi}
          hand={isDualHand ? "both" : hand}
          labelMode="finger"
          activeIndex={playingIdx}
          onKeyClick={(midi) => playPianoNote(midi, 0.7)}
          defaultFocused
          showFocusToggle
          autoScroll
          showMinimap
        />
      </div>
    </section>
  );
}
