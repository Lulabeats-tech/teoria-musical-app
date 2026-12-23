import { useEffect, useMemo, useRef, useState } from "react";
import { Hand, Play, RotateCcw, Square } from "lucide-react";
import { NOTE_NAMES, playPianoNote, STOP_ALL_AUDIO_EVENT } from "../lib/audio";
import {
  type Finger,
  type FingerLock,
  type HandSide,
  WORLD_SCALES,
  buildScalePassageMidis,
  solveOptimalFingering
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
  const [hand, setHand] = useState<HandSide>("RH");
  const [locks, setLocks] = useState<FingerLock[]>([]);
  const [playingIdx, setPlayingIdx] = useState<number | null>(null);
  const timerRef = useRef<number | null>(null);

  const scale = useMemo(
    () => WORLD_SCALES.find((s) => s.id === scaleId) ?? WORLD_SCALES[0],
    [scaleId]
  );

  const passageMidis = useMemo(
    () => buildScalePassageMidis(rootPc, scale.intervals, hand === "RH" ? 4 : 3),
    [rootPc, scale.intervals, hand]
  );

  const fingers = useMemo(
    () => solveOptimalFingering(passageMidis, hand, locks),
    [passageMidis, hand, locks]
  );

  const lockMap = useMemo(() => new Map(locks.map((l) => [l.stepIndex, l.finger])), [locks]);

  const pianoSteps: PianoStep[] = useMemo(
    () =>
      passageMidis.map((midi, i) => ({
        midi,
        noteName: `${NOTE_NAMES[midi % 12]}${Math.floor(midi / 12) - 1}`,
        isBlack: BLACK_PCS.has(midi % 12),
        duration: 0.45,
        fingerRH: hand === "RH" ? fingers[i] : 1,
        fingerLH: hand === "LH" ? fingers[i] : 1,
        degree: i % scale.intervals.length
      })),
    [passageMidis, fingers, hand, scale.intervals.length]
  );

  const stop = () => {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    setPlayingIdx(null);
  };

  useEffect(() => {
    const onStop = () => {
      if (timerRef.current !== null) {
        window.clearInterval(timerRef.current);
        timerRef.current = null;
      }
      setPlayingIdx(null);
    };
    window.addEventListener(STOP_ALL_AUDIO_EVENT, onStop);
    return () => {
      window.removeEventListener(STOP_ALL_AUDIO_EVENT, onStop);
      if (timerRef.current !== null) window.clearInterval(timerRef.current);
    };
  }, []);

  const cycleLockAt = (stepIdx: number) => {
    const currentFinger = fingers[stepIdx];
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
    let idx = 0;
    const tick = () => {
      if (idx >= passageMidis.length) {
        stop();
        return;
      }
      setPlayingIdx(idx);
      playPianoNote(passageMidis[idx], 0.55);
      idx += 1;
    };
    tick();
    timerRef.current = window.setInterval(tick, 340);
  };

  return (
    <section className="rounded-2xl border border-line bg-surface p-5 shadow-xs space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="text-base font-semibold text-ink inline-flex items-center gap-2">
            <Hand className="h-4 w-4 text-accent" />
            Asistente Biomecánico de Digitación (1–5 con Anclajes Manuales)
          </h3>
          <p className="text-xs text-muted mt-0.5">
            Calcula pasos de pulgar y aperturas óptimas en 12 tonalidades. Pulsa cualquier dedo para fijarlo manualmente y recalcular el resto del pasaje.
          </p>
        </div>

        <div className="flex items-center gap-2">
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
          {locks.length > 0 && (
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

      {/* Controls */}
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
        </div>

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
      </div>

      {/* Interactive Note + Finger Strip */}
      <div className="overflow-x-auto pb-1">
        <div className="inline-flex gap-1.5 min-w-full">
          {pianoSteps.map((st, idx) => {
            const isLocked = lockMap.has(idx);
            const isNow = playingIdx === idx;
            return (
              <button
                key={idx}
                type="button"
                onClick={() => {
                  playPianoNote(st.midi, 0.5);
                  cycleLockAt(idx);
                }}
                className={`flex flex-col items-center rounded-xl border px-2 py-2 min-w-[44px] transition cursor-pointer ${
                  isNow
                    ? "border-accent bg-accent text-white scale-105"
                    : isLocked
                    ? "border-amber-500 bg-amber-500/15 text-ink"
                    : "border-line bg-canvas text-ink hover:bg-subtle"
                }`}
                title="Clic para oír y rotar dedo fijado (1–5)"
              >
                <span className={`text-sm font-bold font-mono ${isNow ? "text-white" : isLocked ? "text-amber-600 dark:text-amber-400" : "text-accent"}`}>
                  {hand === "RH" ? st.fingerRH : st.fingerLH}
                </span>
                <span className={`text-[10px] font-mono mt-0.5 ${isNow ? "text-white/85" : "text-muted"}`}>
                  {st.noteName}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <AdaptiveInstrumentScore
        events={pianoSteps.map((st) => ({
          midis: [st.midi],
          duration: "8" as const,
          label: `${hand === "RH" ? st.fingerRH : st.fingerLH}`
        }))}
        concertRootPc={rootPc}
        activeIndex={playingIdx ?? -1}
        instrumentOverride="piano"
        allowVisualToggle={false}
        title={`Digitación ${hand === "RH" ? "Mano Derecha" : "Mano Izquierda"} · ${NOTE_NAMES[rootPc]} ${scale.name}`}
        subtitle="Números debajo = digitación 1–5 sugerida · Clic en nota para oír"
        onNoteClick={(idx, midis) => {
          setPlayingIdx(idx);
          playPianoNote(midis[0], 0.6);
        }}
      />

      <AdaptiveInstrumentScore
        events={pianoSteps.map((st) => ({
          midis: [st.midi],
          duration: "8" as const,
          label: `${hand === "RH" ? st.fingerRH : st.fingerLH}`
        }))}
        concertRootPc={rootPc}
        activeIndex={playingIdx ?? -1}
        instrumentOverride="piano"
        allowVisualToggle={false}
        title={`Digitación ${hand === "RH" ? "Mano Derecha" : "Mano Izquierda"} · ${NOTE_NAMES[rootPc]} ${scale.name}`}
        subtitle="Números debajo = digitación 1–5 sugerida · Clic en nota para oír"
        onNoteClick={(idx, midis) => {
          setPlayingIdx(idx);
          playPianoNote(midis[0], 0.6);
        }}
      />

      <div className="bg-slate-900 rounded-xl p-4 border border-slate-800">
        <Piano88
          steps={pianoSteps}
          hand={hand}
          labelMode="finger"
          activeIndex={playingIdx}
          onKeyClick={(midi) => playPianoNote(midi, 0.7)}
          autoScroll
          showMinimap
        />
      </div>
    </section>
  );
}
