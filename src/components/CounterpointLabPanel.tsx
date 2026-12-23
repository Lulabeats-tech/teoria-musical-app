import { useEffect, useMemo, useRef, useState } from "react";
import { AlertTriangle, CheckCircle2, Minus, Play, Plus, ShieldCheck, Square, XCircle } from "lucide-react";
import { NOTE_NAMES, playChord, STOP_ALL_AUDIO_EVENT } from "../lib/audio";
import {
  COUNTERPOINT_PRESETS,
  type CounterpointMode,
  type MotionType,
  type VerticalSlice,
  judgeCounterpoint
} from "../lib/counterpointJudge";

const MOTION_BADGE: Record<MotionType, { short: string; label: string; cls: string }> = {
  contrary: { short: "C", label: "Contrario", cls: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30" },
  oblique: { short: "O", label: "Oblicuo", cls: "bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-500/30" },
  similar: { short: "D", label: "Directo", cls: "bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30" },
  parallel: { short: "P", label: "Paralelo", cls: "bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/30" },
  static: { short: "=", label: "Estático", cls: "bg-subtle text-muted border-line" }
};

function midiToLabel(midi: number): string {
  const pc = ((midi % 12) + 12) % 12;
  const oct = Math.floor(midi / 12) - 1;
  return `${NOTE_NAMES[pc]}${oct}`;
}

export function CounterpointLabPanel() {
  const [presetId, setPresetId] = useState<string>(COUNTERPOINT_PRESETS[0].id);
  const [mode, setMode] = useState<CounterpointMode>(COUNTERPOINT_PRESETS[0].mode);
  const [tonicPc, setTonicPc] = useState<number>(COUNTERPOINT_PRESETS[0].tonicPc);
  const [slices, setSlices] = useState<VerticalSlice[]>(() =>
    COUNTERPOINT_PRESETS[0].slices.map((s) => ({ voices: [...s.voices] }))
  );
  const [isPlaying, setIsPlaying] = useState(false);
  const [playingBar, setPlayingBar] = useState<number | null>(null);
  const [bpm, setBpm] = useState(92);

  const timerRef = useRef<number | null>(null);

  const stop = () => {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    setIsPlaying(false);
    setPlayingBar(null);
  };

  useEffect(() => {
    const onStop = () => {
      if (timerRef.current !== null) {
        window.clearInterval(timerRef.current);
        timerRef.current = null;
      }
      setIsPlaying(false);
      setPlayingBar(null);
    };
    window.addEventListener(STOP_ALL_AUDIO_EVENT, onStop);
    return () => {
      window.removeEventListener(STOP_ALL_AUDIO_EVENT, onStop);
      if (timerRef.current !== null) window.clearInterval(timerRef.current);
    };
  }, []);

  const judgment = useMemo(
    () => judgeCounterpoint(slices, { tonicPc, mode }),
    [slices, tonicPc, mode]
  );

  const loadPreset = (id: string) => {
    stop();
    const p = COUNTERPOINT_PRESETS.find((x) => x.id === id);
    if (!p) return;
    setPresetId(id);
    setMode(p.mode);
    setTonicPc(p.tonicPc);
    setSlices(p.slices.map((s) => ({ voices: [...s.voices] })));
  };

  const nudgeNote = (barIdx: number, voiceIdx: number, delta: number) => {
    setSlices((prev) =>
      prev.map((sl, i) => {
        if (i !== barIdx) return sl;
        const nextVoices = [...sl.voices];
        nextVoices[voiceIdx] = Math.max(36, Math.min(84, nextVoices[voiceIdx] + delta));
        playChord(nextVoices, 0.55, 0.01);
        return { voices: nextVoices };
      })
    );
  };

  const playSequence = () => {
    if (isPlaying) {
      stop();
      return;
    }
    setIsPlaying(true);
    let idx = 0;
    const ms = Math.max(400, Math.round((60 / bpm) * 1000));
    const step = () => {
      if (idx >= slices.length) {
        stop();
        return;
      }
      setPlayingBar(idx);
      playChord(slices[idx].voices, (ms / 1000) * 0.94, 0.01);
      idx += 1;
    };
    step();
    timerRef.current = window.setInterval(step, ms);
  };

  const voiceNames =
    mode === "satb"
      ? ["Bajo", "Tenor", "Alto", "Soprano"]
      : ["CF (Bajo)", "Contrapunto"];

  const issuesByBar = useMemo(() => {
    const map = new Map<number, typeof judgment.issues>();
    judgment.issues.forEach((it) => {
      const list = map.get(it.barIndex) ?? [];
      list.push(it);
      map.set(it.barIndex, list);
    });
    return map;
  }, [judgment.issues]);

  const scoreTone =
    judgment.score >= 88
      ? "text-emerald-600 dark:text-emerald-400"
      : judgment.score >= 60
      ? "text-amber-600 dark:text-amber-400"
      : "text-rose-600 dark:text-rose-400";

  return (
    <section className="rounded-2xl border border-line bg-surface p-5 shadow-xs space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="text-base font-semibold text-ink inline-flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-accent" />
            Validador de Contrapunto (Fux 1ª Especie & Coral SATB)
          </h3>
          <p className="text-xs text-muted mt-0.5">
            Analiza en tiempo real 5ª/8ª paralelas, ocultas/directas, disonancias, cruces de voces, saltos prohibidos y resolución de sensibles.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="rounded-xl border border-line bg-canvas px-3 py-1.5 text-center">
            <div className="text-[10px] uppercase tracking-wide text-muted">Puntuación</div>
            <div className={`text-lg font-bold font-mono leading-tight ${scoreTone}`}>
              {judgment.score}/100
            </div>
          </div>
          <button
            type="button"
            onClick={playSequence}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-medium cursor-pointer transition ${
              isPlaying ? "bg-rose-600 text-white hover:bg-rose-700" : "bg-accent text-white hover:opacity-90"
            }`}
          >
            {isPlaying ? <Square className="h-3.5 w-3.5 fill-current" /> : <Play className="h-3.5 w-3.5 fill-current" />}
            {isPlaying ? "Detener" : "Escuchar"}
          </button>
        </div>
      </div>

      {/* Presets & Tonic */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-4 text-xs">
        <div className="flex flex-wrap gap-1.5">
          {COUNTERPOINT_PRESETS.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => loadPreset(p.id)}
              className={`rounded-lg border px-2.5 py-1.5 font-medium cursor-pointer transition ${
                presetId === p.id
                  ? "border-accent bg-accent text-white"
                  : "border-line bg-canvas text-ink hover:bg-subtle"
              }`}
            >
              {p.title}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-3">
          <label className="inline-flex items-center gap-1.5 text-muted">
            Tónica:
            <select
              value={tonicPc}
              onChange={(e) => setTonicPc(Number(e.target.value))}
              className="rounded-md border border-line bg-canvas px-2 py-1 font-mono text-xs text-ink"
            >
              {NOTE_NAMES.map((n, i) => (
                <option key={n} value={i}>{n}</option>
              ))}
            </select>
          </label>
          <label className="inline-flex items-center gap-2 text-muted">
            <span className="font-mono text-ink w-[56px]">{bpm} BPM</span>
            <input
              type="range"
              min={56}
              max={150}
              value={bpm}
              onChange={(e) => setBpm(Number(e.target.value))}
              className="w-20 accent-indigo-500 cursor-pointer"
            />
          </label>
        </div>
      </div>

      {/* Interactive Vertical Slices Grid (top voice first visually) */}
      <div className="overflow-x-auto pb-1">
        <div className="inline-flex gap-2 min-w-full">
          {slices.map((slice, barIdx) => {
            const barIssues = issuesByBar.get(barIdx) ?? [];
            const hasErr = barIssues.some((it) => it.severity === "error");
            const hasWarn = barIssues.some((it) => it.severity === "warning");
            const motion = barIdx > 0 ? judgment.motions[barIdx - 1] : null;
            const isPlayingThis = playingBar === barIdx;

            return (
              <div
                key={barIdx}
                className={`flex flex-col gap-1.5 rounded-xl border p-2.5 min-w-[92px] flex-1 transition ${
                  isPlayingThis
                    ? "border-accent ring-2 ring-accent/40 bg-accent-soft/40"
                    : hasErr
                    ? "border-rose-500/60 bg-rose-500/5"
                    : hasWarn
                    ? "border-amber-500/60 bg-amber-500/5"
                    : "border-line bg-canvas"
                }`}
              >
                <div className="flex items-center justify-between text-[10px] font-mono text-muted">
                  <button
                    type="button"
                    onClick={() => playChord(slice.voices, 0.75, 0.01)}
                    className="font-semibold text-ink hover:text-accent cursor-pointer"
                    title="Escuchar acorde vertical"
                  >
                    C.{barIdx + 1}
                  </button>
                  {motion && (
                    <span
                      className={`rounded border px-1 font-bold ${MOTION_BADGE[motion].cls}`}
                      title={`Movimiento externo: ${MOTION_BADGE[motion].label}`}
                    >
                      {MOTION_BADGE[motion].short}
                    </span>
                  )}
                </div>

                {/* Voices displayed top -> bottom */}
                {[...slice.voices]
                  .map((midi, origIdx) => ({ midi, origIdx }))
                  .reverse()
                  .map(({ midi, origIdx }) => (
                    <div
                      key={origIdx}
                      className="flex items-center justify-between gap-1 rounded-md border border-line bg-surface px-1 py-1"
                    >
                      <button
                        type="button"
                        onClick={() => nudgeNote(barIdx, origIdx, -1)}
                        className="text-muted hover:text-ink cursor-pointer"
                        title={`Bajar ${voiceNames[origIdx]} 1 semitono`}
                      >
                        <Minus className="h-3 w-3" />
                      </button>
                      <div className="text-center leading-tight">
                        <div className="text-[11px] font-mono font-semibold text-ink">
                          {midiToLabel(midi)}
                        </div>
                        <div className="text-[9px] text-muted">{voiceNames[origIdx].split(" ")[0]}</div>
                      </div>
                      <button
                        type="button"
                        onClick={() => nudgeNote(barIdx, origIdx, 1)}
                        className="text-muted hover:text-ink cursor-pointer"
                        title={`Subir ${voiceNames[origIdx]} 1 semitono`}
                      >
                        <Plus className="h-3 w-3" />
                      </button>
                    </div>
                  ))}
              </div>
            );
          })}
        </div>
      </div>

      {/* Motion Summary */}
      <div className="flex flex-wrap items-center gap-2 text-[11px]">
        {(["contrary", "oblique", "similar", "parallel"] as const).map((m) => (
          <span key={m} className={`rounded-md border px-2 py-0.5 font-medium ${MOTION_BADGE[m].cls}`}>
            {MOTION_BADGE[m].short} · {MOTION_BADGE[m].label}: {judgment.stats[m]}
          </span>
        ))}
      </div>

      {/* Diagnostics List */}
      <div className="space-y-2 border-t border-line pt-4">
        <h4 className="text-xs font-semibold uppercase tracking-wide text-muted">
          Diagnóstico del juez ({judgment.issues.length} hallazgos)
        </h4>

        {judgment.issues.length === 0 ? (
          <div className="flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-2.5 text-xs text-emerald-700 dark:text-emerald-300">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            Sin infracciones detectadas. Conducción de voces limpia según reglas clásicas.
          </div>
        ) : (
          <div className="grid gap-2 md:grid-cols-2">
            {judgment.issues.map((it) => (
              <div
                key={it.id}
                className={`flex items-start gap-2 rounded-xl border px-3 py-2 text-xs ${
                  it.severity === "error"
                    ? "border-rose-500/40 bg-rose-500/10 text-rose-700 dark:text-rose-300"
                    : "border-amber-500/40 bg-amber-500/10 text-amber-800 dark:text-amber-300"
                }`}
              >
                {it.severity === "error" ? (
                  <XCircle className="h-4 w-4 shrink-0 mt-0.5" />
                ) : (
                  <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
                )}
                <span>{it.message}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
