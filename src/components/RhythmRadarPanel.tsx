import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Play,
  Square,
  Volume2,
  VolumeX,
  TrendingUp,
  RotateCcw,
  Sparkles,
  Target,
  Activity
} from "lucide-react";
import {
  AudioPrecisionScheduler,
  getAudioCurrentTime,
  playPercVoice,
  STOP_ALL_AUDIO_EVENT,
  type PercVoice
} from "../lib/audio";
import {
  GENRE_FILTER_OPTIONS,
  GENRE_PATTERNS,
  type GenreId,
  type GenrePattern,
  type StepState
} from "../data/genrePatterns";
import {
  computeTimingStats,
  evaluateHitOffset,
  type TimingFeedback
} from "../lib/rhythmAccuracy";

type MuteMode = "off" | "1_of_2" | "1_of_4" | "2_of_4";

const VOICE_OPTIONS: Array<{ id: PercVoice; label: string }> = [
  { id: "kick", label: "Bombo" },
  { id: "rim", label: "Aro" },
  { id: "clave", label: "Clave" },
  { id: "cowbell", label: "Cencerro" }
];

const MUTE_OPTIONS: Array<{ id: MuteMode; short: string }> = [
  { id: "off", short: "Off" },
  { id: "1_of_2", short: "1/2" },
  { id: "1_of_4", short: "1/4" },
  { id: "2_of_4", short: "2/4" }
];

function generateEuclidean(hits: number, steps: number): StepState[] {
  const n = Math.max(2, Math.min(16, Math.round(steps)));
  const k = Math.max(1, Math.min(n, Math.round(hits)));
  const out: StepState[] = [];
  for (let i = 0; i < n; i++) {
    const prev = i === 0 ? -1 : Math.floor(((i - 1) * k) / n);
    const curr = Math.floor((i * k) / n);
    out.push(curr !== prev ? (i === 0 ? 2 : 1) : 0);
  }
  return out;
}

function resizePattern(prev: StepState[], nextLen: number, fillAll = false): StepState[] {
  const n = Math.max(2, Math.min(16, nextLen));
  const next: StepState[] = [];
  for (let i = 0; i < n; i++) {
    if (i < prev.length) next.push(prev[i]);
    else next.push(fillAll ? 1 : 0);
  }
  if (next[0] === 0) next[0] = 2;
  return next;
}

function isBarMutedByMode(barIndex: number, mode: MuteMode): boolean {
  if (mode === "off") return false;
  if (mode === "1_of_2") return barIndex % 2 === 1;
  if (mode === "1_of_4") return barIndex % 4 === 3;
  if (mode === "2_of_4") return barIndex % 4 >= 2;
  return false;
}

function polarToCartesian(cx: number, cy: number, r: number, phase: number) {
  const angle = phase * Math.PI * 2 - Math.PI / 2;
  return {
    x: cx + r * Math.cos(angle),
    y: cy + r * Math.sin(angle)
  };
}

export function RhythmRadarPanel({
  initialBpm,
  onBpmChange,
}: {
  initialBpm?: number;
  onBpmChange?: (bpm: number) => void;
} = {}) {
  const initial = GENRE_PATTERNS.find((p) => p.id === "4_over_3") ?? GENRE_PATTERNS[0];

  const [genreFilter, setGenreFilter] = useState<GenreId | "todos">("todos");
  const [presetId, setPresetId] = useState<string>(initial.id);
  const [bpm, setBpm] = useState<number>(() =>
    typeof initialBpm === "number" && Number.isFinite(initialBpm)
      ? Math.max(40, Math.min(210, Math.round(initialBpm)))
      : initial.bpm
  );

  useEffect(() => {
    if (typeof initialBpm === "number" && Number.isFinite(initialBpm)) {
      setBpm(Math.max(40, Math.min(210, Math.round(initialBpm))));
    }
  }, [initialBpm]);
  const [cycleBeats, setCycleBeats] = useState<number>(initial.cycleBeats);
  const [stepsA, setStepsA] = useState<number>(initial.stepsA);
  const [patternA, setPatternA] = useState<StepState[]>(initial.patternA);
  const [displayNumbersA, setDisplayNumbersA] = useState<number[] | undefined>(
    initial.displayNumbersA
  );
  const [stepsB, setStepsB] = useState<number>(initial.stepsB);
  const [patternB, setPatternB] = useState<StepState[]>(initial.patternB);
  const [voiceA, setVoiceA] = useState<PercVoice>(initial.voiceA);
  const [voiceB, setVoiceB] = useState<PercVoice>(initial.voiceB);
  const [muteMode, setMuteMode] = useState<MuteMode>("off");
  const [speedTrainer, setSpeedTrainer] = useState<boolean>(false);
  const [speedStatusNote, setSpeedStatusNote] = useState<string | null>(null);
  const [euclidHits, setEuclidHits] = useState<number>(3);

  const [playing, setPlaying] = useState<boolean>(false);
  const [phase, setPhase] = useState<number>(0);
  const [currentBar, setCurrentBar] = useState<number>(0);
  const [isBarMuted, setIsBarMuted] = useState<boolean>(false);

  // Millisecond accuracy detector state
  const [tapHistory, setTapHistory] = useState<TimingFeedback[]>([]);
  const [latencyOffsetMs, setLatencyOffsetMs] = useState<number>(0);
  const [calibrating, setCalibrating] = useState<boolean>(false);
  const [calibDeltas, setCalibDeltas] = useState<number[]>([]);
  const [midiActive, setMidiActive] = useState<boolean>(false);

  const schedulerRef = useRef<AudioPrecisionScheduler | null>(null);
  const rafRef = useRef<number | null>(null);
  const barIndexRef = useRef<number>(0);
  const cycleStartAudioTimeRef = useRef<number>(0);
  const cycleDurationSecRef = useRef<number>(2);
  const scheduledBeatTimesRef = useRef<number[]>([]);
  const recentTapsRef = useRef<TimingFeedback[]>([]);

  const stateRef = useRef({
    stepsA,
    patternA,
    stepsB,
    patternB,
    voiceA,
    voiceB,
    muteMode,
    cycleBeats,
    bpm,
    speedTrainer,
    latencyOffsetMs,
    calibrating
  });
  stateRef.current = {
    stepsA,
    patternA,
    stepsB,
    patternB,
    voiceA,
    voiceB,
    muteMode,
    cycleBeats,
    bpm,
    speedTrainer,
    latencyOffsetMs,
    calibrating
  };

  const filteredPresets = useMemo(
    () =>
      genreFilter === "todos"
        ? GENRE_PATTERNS
        : GENRE_PATTERNS.filter((p) => p.genre === genreFilter),
    [genreFilter]
  );

  const activePreset = useMemo(
    () => GENRE_PATTERNS.find((p) => p.id === presetId) ?? null,
    [presetId]
  );

  const timingStats = useMemo(() => computeTimingStats(tapHistory), [tapHistory]);
  const lastTap = tapHistory[tapHistory.length - 1] ?? null;

  const coincidences = useMemo(() => {
    const matches: Array<{ idxA: number; idxB: number; phase: number }> = [];
    for (let i = 0; i < stepsA; i++) {
      const pA = i / stepsA;
      for (let j = 0; j < stepsB; j++) {
        const pB = j / stepsB;
        if (Math.abs(pA - pB) < 1e-6) {
          matches.push({ idxA: i, idxB: j, phase: pA });
        }
      }
    }
    return matches;
  }, [stepsA, stepsB]);

  const stopPlayback = useCallback(() => {
    schedulerRef.current?.stop();
    schedulerRef.current = null;
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    setPlaying(false);
    setPhase(0);
    setIsBarMuted(false);
    setCurrentBar(0);
    setSpeedStatusNote(null);
    barIndexRef.current = 0;
  }, []);

  useEffect(() => {
    window.addEventListener(STOP_ALL_AUDIO_EVENT, stopPlayback);
    return () => {
      window.removeEventListener(STOP_ALL_AUDIO_EVENT, stopPlayback);
      stopPlayback();
    };
  }, [stopPlayback]);

  useEffect(() => {
    if (schedulerRef.current) {
      const barDurSec = (60 / Math.max(20, bpm)) * cycleBeats;
      schedulerRef.current.updateConfig({ bpm: 60 / barDurSec });
    }
  }, [bpm, cycleBeats]);

  const registerTapHit = useCallback(() => {
    if (!playing) return;
    const now = getAudioCurrentTime();
    if (now === null || scheduledBeatTimesRef.current.length === 0) return;

    if (stateRef.current.calibrating) {
      const raw = evaluateHitOffset(now, scheduledBeatTimesRef.current, 0);
      if (!raw) return;
      setCalibDeltas((prev) => {
        const next = [...prev, raw.deltaMs];
        if (next.length >= 4) {
          const avg = Math.round(next.reduce((a, b) => a + b, 0) / next.length);
          setLatencyOffsetMs(avg);
          setCalibrating(false);
          return [];
        }
        return next;
      });
      return;
    }

    const res = evaluateHitOffset(
      now,
      scheduledBeatTimesRef.current,
      stateRef.current.latencyOffsetMs
    );
    if (!res) return;

    const updated = [...recentTapsRef.current, res].slice(-16);
    recentTapsRef.current = updated;
    setTapHistory(updated);
  }, [playing]);

  // Global Spacebar tap trigger while radar is playing
  useEffect(() => {
    if (!playing) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      if (e.code === "Space" && !e.repeat) {
        e.preventDefault();
        registerTapHit();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [playing, registerTapHit]);

  // Optional Web MIDI input listener for hardware drum pads/keyboards
  useEffect(() => {
    const nav = navigator as Navigator & {
      requestMIDIAccess?: () => Promise<{
        inputs: Map<string, { onmidimessage: ((e: { data: Uint8Array }) => void) | null }>;
      }>;
    };
    if (!playing || !nav.requestMIDIAccess) return;
    let active = true;
    try {
      Promise.resolve(nav.requestMIDIAccess())
        .then((access) => {
          if (!active) return;
          let found = false;
          access.inputs.forEach((input) => {
            found = true;
            input.onmidimessage = (msg) => {
              if (!msg.data || msg.data.length < 3) return;
              const status = msg.data[0];
              const velocity = msg.data[2];
              const isNoteOn = (status & 0xf0) === 0x90 && velocity > 0;
              if (isNoteOn) registerTapHit();
            };
          });
          setMidiActive(found);
        })
        .catch(() => {
          setMidiActive(false);
        });
    } catch {
      setMidiActive(false);
    }
    return () => {
      active = false;
    };
  }, [playing, registerTapHit]);

  const handleTogglePlay = () => {
    if (playing) {
      stopPlayback();
      return;
    }

    barIndexRef.current = 0;
    scheduledBeatTimesRef.current = [];
    recentTapsRef.current = [];
    setTapHistory([]);
    setSpeedStatusNote(null);

    const barDurationSec = (60 / Math.max(20, bpm)) * cycleBeats;
    const barRateBpm = 60 / barDurationSec;

    const sched = new AudioPrecisionScheduler({
      bpm: barRateBpm,
      swingFactor: 0.5,
      metroSound: "silent",
      bpmLadder: false,
      subdivisionsPerBeat: 1,
      beatsPerBar: 1,
      onStep: ({ audioTime }) => {
        const s = stateRef.current;
        const barIdx = barIndexRef.current;
        const muted = isBarMutedByMode(barIdx, s.muteMode);
        const durSec = (60 / Math.max(20, s.bpm)) * s.cycleBeats;

        cycleStartAudioTimeRef.current = audioTime;
        cycleDurationSecRef.current = durSec;
        setCurrentBar(barIdx + 1);
        setIsBarMuted(muted);

        // Store scheduled Ring A reference timestamps for millisecond tap evaluation
        const beatTimes: number[] = [];
        for (let i = 0; i < s.stepsA; i++) {
          const hitTime = audioTime + (i / s.stepsA) * durSec;
          beatTimes.push(hitTime);
          if (!muted) {
            const st = s.patternA[i] ?? 0;
            if (st > 0) playPercVoice(s.voiceA, st === 2, undefined, hitTime);
          }
        }
        scheduledBeatTimesRef.current = [
          ...scheduledBeatTimesRef.current.slice(-16),
          ...beatTimes
        ];

        if (!muted) {
          for (let j = 0; j < s.stepsB; j++) {
            const st = s.patternB[j] ?? 0;
            if (st === 0) continue;
            const hitTime = audioTime + (j / s.stepsB) * durSec;
            playPercVoice(s.voiceB, st === 2, undefined, hitTime);
          }
        }

        barIndexRef.current += 1;
      },
      onLoopComplete: (completedLoops) => {
        const s = stateRef.current;
        if (!s.speedTrainer || completedLoops % 2 !== 0) return;

        const stats = computeTimingStats(recentTapsRef.current.slice(-8));
        const hasEnoughTaps = stats.count >= 4;
        const isClean = !hasEnoughTaps || stats.meanAbsMs <= 30;

        if (isClean && s.bpm < 210) {
          const nextBpm = Math.min(210, s.bpm + 5);
          stateRef.current.bpm = nextBpm;
          const nextBarDur = (60 / nextBpm) * s.cycleBeats;
          schedulerRef.current?.updateConfig({ bpm: 60 / nextBarDur });
          setBpm(nextBpm);
          onBpmChange?.(nextBpm);
          setSpeedStatusNote(
            hasEnoughTaps
              ? `¡Estable (${stats.meanAbsMs} ms)! +5 BPM → ${nextBpm}`
              : `+5 BPM automático → ${nextBpm}`
          );
        } else if (!isClean) {
          setSpeedStatusNote(`Mantenemos ${s.bpm} BPM (desv. media ${stats.meanAbsMs} ms > 30 ms)`);
        }
      }
    });

    schedulerRef.current = sched;
    setPlaying(true);
    sched.start(1, 0);

    const animate = () => {
      const now = getAudioCurrentTime();
      if (now !== null && cycleDurationSecRef.current > 0) {
        const elapsed = now - cycleStartAudioTimeRef.current;
        const p = elapsed >= 0 ? (elapsed / cycleDurationSecRef.current) % 1 : 0;
        setPhase(p);
      }
      rafRef.current = window.requestAnimationFrame(animate);
    };
    rafRef.current = window.requestAnimationFrame(animate);
  };

  const applyPreset = (p: GenrePattern) => {
    setPresetId(p.id);
    setBpm(p.bpm);
    onBpmChange?.(p.bpm);
    setCycleBeats(p.cycleBeats);
    setStepsA(p.stepsA);
    setPatternA([...p.patternA]);
    setDisplayNumbersA(p.displayNumbersA ? [...p.displayNumbersA] : undefined);
    setStepsB(p.stepsB);
    setPatternB([...p.patternB]);
    setVoiceA(p.voiceA);
    setVoiceB(p.voiceB);
    setEuclidHits(Math.max(1, Math.min(p.stepsB, p.patternB.filter((x) => x > 0).length)));
  };

  const cycleStepA = (idx: number) => {
    setPresetId("custom");
    setPatternA((prev) => prev.map((v, i) => (i === idx ? (((v + 1) % 3) as StepState) : v)));
  };

  const cycleStepB = (idx: number) => {
    setPresetId("custom");
    setPatternB((prev) => prev.map((v, i) => (i === idx ? (((v + 1) % 3) as StepState) : v)));
  };

  const handleStepsAChange = (next: number) => {
    setPresetId("custom");
    setDisplayNumbersA(undefined);
    setStepsA(next);
    setPatternA((prev) => resizePattern(prev, next, true));
    setCycleBeats(next <= 6 ? next : Math.max(2, next / 2));
  };

  const handleStepsBChange = (next: number) => {
    setPresetId("custom");
    setStepsB(next);
    setPatternB((prev) => resizePattern(prev, next, next <= 8));
    setEuclidHits((h) => Math.max(1, Math.min(next, h)));
  };

  const handleApplyEuclidean = () => {
    setPresetId("custom");
    const clampedK = Math.max(1, Math.min(stepsB, euclidHits));
    setPatternB(generateEuclidean(clampedK, stepsB));
  };

  const activeIdxA = playing ? Math.floor(phase * stepsA) % stepsA : -1;
  const activeIdxB = playing ? Math.floor(phase * stepsB) % stepsB : -1;

  const size = 340;
  const cx = size / 2;
  const cy = size / 2;
  const rOuter = 132;
  const rInner = 86;
  const needleEnd = polarToCartesian(cx, cy, rOuter + 14, phase);

  const polygonPointsA = patternA
    .map((state, i) => (state > 0 ? polarToCartesian(cx, cy, rOuter, i / stepsA) : null))
    .filter((pt): pt is { x: number; y: number } => pt !== null)
    .map((pt) => `${pt.x.toFixed(1)},${pt.y.toFixed(1)}`)
    .join(" ");

  const polygonPointsB = patternB
    .map((state, i) => (state > 0 ? polarToCartesian(cx, cy, rInner, i / stepsB) : null))
    .filter((pt): pt is { x: number; y: number } => pt !== null)
    .map((pt) => `${pt.x.toFixed(1)},${pt.y.toFixed(1)}`)
    .join(" ");

  const getStepLabelA = (i: number) =>
    displayNumbersA && displayNumbersA[i] !== undefined ? String(displayNumbersA[i]) : String(i + 1);

  return (
    <div className="space-y-6">
      {/* Header, Genre Filter & Presets */}
      <div className="bg-surface border border-line rounded-xl p-5 md:p-6 space-y-4">
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-3 pb-4 border-b border-line">
          <div>
            <h2 className="font-display text-2xl font-semibold text-ink">
              Radar Rítmico, Géneros y Precisión en ms
            </h2>
            <p className="text-xs text-muted mt-1 max-w-2xl">
              {activePreset ? activePreset.description : "Configuración personalizada activa."}
            </p>
            {(activePreset?.feelNote || activePreset?.typicalProgression) && (
              <div className="flex flex-wrap gap-2 mt-2">
                {activePreset.feelNote && (
                  <span className="text-[11px] font-medium px-2 py-0.5 rounded bg-subtle text-ink">
                    {activePreset.feelNote}
                  </span>
                )}
                {activePreset.typicalProgression && (
                  <span className="text-[11px] font-mono font-semibold px-2 py-0.5 rounded bg-accent-soft text-accent">
                    {activePreset.typicalProgression}
                  </span>
                )}
              </div>
            )}
          </div>
          <button
            type="button"
            onClick={handleTogglePlay}
            className={`inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer shrink-0 ${
              playing
                ? "bg-red-600 hover:bg-red-700 text-white"
                : "bg-accent hover:bg-accent/90 text-white"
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
                <span>Reproducir Radar</span>
              </>
            )}
          </button>
        </div>

        {/* Genre filter strip */}
        <div className="flex flex-wrap items-center gap-1 p-1 bg-subtle rounded-lg self-start w-fit">
          {GENRE_FILTER_OPTIONS.map((g) => (
            <button
              key={g.id}
              type="button"
              onClick={() => setGenreFilter(g.id)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md cursor-pointer transition-colors whitespace-nowrap ${
                genreFilter === g.id ? "bg-surface text-accent shadow-xs" : "text-muted hover:text-ink"
              }`}
            >
              {g.label}
            </button>
          ))}
        </div>

        {/* Presets strip */}
        <div className="flex flex-wrap gap-2">
          {filteredPresets.map((p) => {
            const active = presetId === p.id;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => applyPreset(p)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? "bg-accent text-white border-accent"
                    : "bg-canvas text-ink border-line hover:border-accent/40"
                }`}
              >
                <span
                  className={`font-mono text-[10px] px-1.5 py-0.5 rounded ${
                    active ? "bg-white/20 text-white" : "bg-subtle text-muted"
                  }`}
                >
                  {p.badge}
                </span>
                <span>{p.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Radar + Controls Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Circular Concentric SVG Radar */}
        <div className="lg:col-span-6 bg-surface border border-line rounded-xl p-5 flex flex-col items-center">
          <div className="w-full flex items-center justify-between text-[11px] font-semibold mb-2">
            <span className="inline-flex items-center gap-1.5 text-accent">
              <span className="w-2.5 h-2.5 rounded-full bg-accent inline-block" />
              Anillo A: {stepsA} {displayNumbersA ? "(Flamenco 12)" : "pulsos"}
            </span>
            <span className="inline-flex items-center gap-1.5 text-amber-700">
              <span className="w-2.5 h-2.5 rounded-full bg-amber-600 inline-block" />
              Anillo B: {stepsB} pulsos
            </span>
          </div>

          <svg
            viewBox={`0 0 ${size} ${size}`}
            className="w-full max-w-[340px] h-auto select-none"
            role="img"
            aria-label={`Radar rítmico ${stepsA} contra ${stepsB}`}
          >
            <circle cx={cx} cy={cy} r={rOuter} fill="none" stroke="#CBD5E1" strokeWidth="1.5" strokeDasharray="3 3" />
            <circle cx={cx} cy={cy} r={rInner} fill="none" stroke="#CBD5E1" strokeWidth="1.5" strokeDasharray="3 3" />

            {coincidences.map((c, idx) => {
              const pOut = polarToCartesian(cx, cy, rOuter + 10, c.phase);
              const pIn = polarToCartesian(cx, cy, rInner - 14, c.phase);
              const isBeatOne = idx === 0;
              return (
                <line
                  key={`coinc-${c.idxA}-${c.idxB}`}
                  x1={pIn.x}
                  y1={pIn.y}
                  x2={pOut.x}
                  y2={pOut.y}
                  stroke={isBeatOne ? "#1E3A8A" : "#94A3B8"}
                  strokeWidth={isBeatOne ? 2.5 : 1.5}
                  strokeOpacity={isBeatOne ? 0.55 : 0.45}
                  strokeDasharray={isBeatOne ? undefined : "4 3"}
                />
              );
            })}

            {polygonPointsA.split(" ").length >= 3 && (
              <polygon
                points={polygonPointsA}
                fill="rgba(30, 58, 138, 0.06)"
                stroke="#1E3A8A"
                strokeWidth="1.5"
                strokeOpacity="0.45"
              />
            )}

            {polygonPointsB.split(" ").length >= 3 && (
              <polygon
                points={polygonPointsB}
                fill="rgba(217, 119, 6, 0.08)"
                stroke="#D97706"
                strokeWidth="1.5"
                strokeOpacity="0.55"
              />
            )}

            <line
              x1={cx}
              y1={cy}
              x2={needleEnd.x}
              y2={needleEnd.y}
              stroke={isBarMuted ? "#94A3B8" : "#0F172A"}
              strokeWidth="2.5"
              strokeLinecap="round"
            />
            {playing && (
              <circle
                cx={needleEnd.x}
                cy={needleEnd.y}
                r="4.5"
                fill={isBarMuted ? "#94A3B8" : "#1E3A8A"}
              />
            )}

            {patternA.map((st, i) => {
              const pt = polarToCartesian(cx, cy, rOuter, i / stepsA);
              const isActive = playing && activeIdxA === i;
              const isCoinc = coincidences.some((c) => c.idxA === i);
              const baseR = st === 2 ? 12.5 : st === 1 ? 9.5 : 7.5;
              const r = isActive && st > 0 ? baseR + 3 : baseR;
              return (
                <g key={`node-a-${i}`} onClick={() => cycleStepA(i)} style={{ cursor: "pointer" }}>
                  <circle
                    cx={pt.x}
                    cy={pt.y}
                    r={r + (isActive ? 4 : 0)}
                    fill={
                      isActive && st > 0
                        ? isBarMuted
                          ? "rgba(148,163,184,0.28)"
                          : "rgba(30,58,138,0.22)"
                        : "transparent"
                    }
                  />
                  <circle
                    cx={pt.x}
                    cy={pt.y}
                    r={r}
                    fill={st === 2 ? "#1E3A8A" : st === 1 ? "#3B82F6" : "#F8FAFC"}
                    stroke={isCoinc ? "#0F172A" : st > 0 ? "#1E3A8A" : "#CBD5E1"}
                    strokeWidth={st === 2 || isCoinc ? 2.2 : 1.5}
                  />
                  <text
                    x={pt.x}
                    y={pt.y + 3.5}
                    textAnchor="middle"
                    fontSize={getStepLabelA(i).length > 1 ? "8" : "9"}
                    fontWeight="700"
                    fill={st > 0 ? "#FFFFFF" : "#64748B"}
                  >
                    {getStepLabelA(i)}
                  </text>
                </g>
              );
            })}

            {patternB.map((st, j) => {
              const pt = polarToCartesian(cx, cy, rInner, j / stepsB);
              const isActive = playing && activeIdxB === j;
              const baseR = st === 2 ? 10.5 : st === 1 ? 8.5 : 6;
              const r = isActive && st > 0 ? baseR + 2.5 : baseR;
              return (
                <g key={`node-b-${j}`} onClick={() => cycleStepB(j)} style={{ cursor: "pointer" }}>
                  <circle
                    cx={pt.x}
                    cy={pt.y}
                    r={r + (isActive ? 4 : 0)}
                    fill={
                      isActive && st > 0
                        ? isBarMuted
                          ? "rgba(148,163,184,0.28)"
                          : "rgba(217,119,6,0.24)"
                        : "transparent"
                    }
                  />
                  <circle
                    cx={pt.x}
                    cy={pt.y}
                    r={r}
                    fill={st === 2 ? "#B45309" : st === 1 ? "#F59E0B" : "#F8FAFC"}
                    stroke={st > 0 ? "#B45309" : "#CBD5E1"}
                    strokeWidth={st === 2 ? 2 : 1.4}
                  />
                  {stepsB <= 12 && (
                    <text
                      x={pt.x}
                      y={pt.y + 3}
                      textAnchor="middle"
                      fontSize="8.5"
                      fontWeight="700"
                      fill={st > 0 ? "#FFFFFF" : "#64748B"}
                    >
                      {j + 1}
                    </text>
                  )}
                </g>
              );
            })}

            <circle cx={cx} cy={cy} r="36" fill="#FFFFFF" stroke={isBarMuted ? "#CBD5E1" : "#1E3A8A"} strokeWidth="2" />
            <text x={cx} y={cy - 4} textAnchor="middle" fontSize="14" fontWeight="700" fill="#0F172A">
              {bpm} BPM
            </text>
            <text
              x={cx}
              y={cy + 13}
              textAnchor="middle"
              fontSize="9"
              fontWeight="700"
              fill={isBarMuted ? "#B45309" : playing ? "#1E3A8A" : "#64748B"}
            >
              {playing ? (isBarMuted ? "SILENCIO" : `COMP. ${currentBar}`) : `${stepsB}:${stepsA}`}
            </text>
          </svg>

          <p className="mt-2 text-[11px] text-muted text-center">
            Clic en cualquier nodo para ciclar: <strong className="text-ink">Silencio → Golpe → Acento</strong>.
          </p>
        </div>

        {/* Right Column: Tempo, Speed Trainer, Millisecond Meter, Voices, Mute, Euclidean */}
        <div className="lg:col-span-6 space-y-4">
          {/* Millisecond Rhythm Accuracy Meter */}
          <div className="bg-surface border border-line rounded-xl p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-ink">
                <Activity className="w-4 h-4 text-accent" aria-hidden="true" />
                <span>Detector de Precisión Rítmica (ms)</span>
                {midiActive && (
                  <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800">
                    MIDI
                  </span>
                )}
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={!playing}
                  onClick={() => {
                    setCalibDeltas([]);
                    setCalibrating((c) => !c);
                  }}
                  className={`px-2 py-1 text-[11px] font-semibold rounded border cursor-pointer disabled:opacity-40 ${
                    calibrating
                      ? "bg-amber-600 text-white border-amber-600"
                      : "bg-canvas text-muted border-line hover:text-ink"
                  }`}
                >
                  {calibrating
                    ? `Calibrando (${calibDeltas.length}/4)`
                    : `Latencia: ${latencyOffsetMs} ms`}
                </button>
                <button
                  type="button"
                  disabled={!playing}
                  onClick={registerTapHit}
                  className="inline-flex items-center gap-1 px-3 py-1 text-[11px] font-semibold rounded-md bg-accent text-white hover:bg-accent/90 cursor-pointer disabled:opacity-40"
                >
                  <Target className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Tap (Espacio)</span>
                </button>
              </div>
            </div>

            {/* Deviation Bar: -60ms .. 0 .. +60ms */}
            <div className="relative h-8 rounded-lg bg-canvas border border-line overflow-hidden">
              {/* Perfect zone ±15ms */}
              <div
                className="absolute top-0 bottom-0 bg-emerald-100/80 border-x border-emerald-300"
                style={{ left: "37.5%", width: "25%" }}
              />
              {/* Center 0ms line */}
              <div className="absolute top-0 bottom-0 left-1/2 w-0.5 bg-emerald-700" />
              {/* Last 16 scatter dots */}
              {tapHistory.map((h, i) => {
                const clamped = Math.max(-60, Math.min(60, h.deltaMs));
                const pct = ((clamped + 60) / 120) * 100;
                const isLast = i === tapHistory.length - 1;
                return (
                  <div
                    key={h.timestamp + i}
                    title={`${h.deltaMs > 0 ? "+" : ""}${h.deltaMs} ms`}
                    className={`absolute top-1/2 -translate-y-1/2 -translate-x-1/2 rounded-full transition-all ${
                      isLast ? "w-3.5 h-3.5 ring-2 ring-white z-10" : "w-2 h-2 opacity-60"
                    } ${
                      h.verdict === "exacto"
                        ? "bg-emerald-600"
                        : h.verdict === "adelantado"
                        ? "bg-blue-600"
                        : "bg-amber-600"
                    }`}
                    style={{ left: `${pct}%` }}
                  />
                );
              })}
            </div>

            <div className="flex items-center justify-between text-[10px] font-mono text-muted">
              <span>← Adelantado (−60 ms)</span>
              <span>0 ms</span>
              <span>Atrasado (+60 ms) →</span>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] pt-1 border-t border-line/60">
              {lastTap ? (
                <span className="font-semibold text-ink">
                  Último:{" "}
                  <span
                    className={
                      lastTap.verdict === "exacto"
                        ? "text-emerald-700"
                        : lastTap.verdict === "adelantado"
                        ? "text-blue-700"
                        : "text-amber-700"
                    }
                  >
                    {lastTap.deltaMs > 0 ? `+${lastTap.deltaMs}` : lastTap.deltaMs} ms ({lastTap.verdict})
                  </span>
                </span>
              ) : (
                <span className="text-muted">Reproduce y pulsa Espacio o MIDI sobre el pulso A.</span>
              )}
              {timingStats.count > 0 && (
                <span className="font-mono text-muted">
                  Media: {timingStats.meanAbsMs} ms · Tend.: {timingStats.biasMs > 0 ? `+${timingStats.biasMs}` : timingStats.biasMs} ms · {timingStats.accuracyPct}%
                </span>
              )}
            </div>
          </div>

          {/* Tempo + Smart Speed Trainer */}
          <div className="bg-surface border border-line rounded-xl p-5 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-ink">Tempo y Speed Trainer inteligente</span>
              <span className="font-mono text-sm font-bold text-accent">{bpm} BPM</span>
            </div>
            <input
              type="range"
              aria-label="Tempo BPM del radar rítmico"
              min={40}
              max={210}
              value={bpm}
              onChange={(e) => {
                const next = Number(e.target.value);
                setBpm(next);
                onBpmChange?.(next);
              }}
              className="w-full accent-blue-800 cursor-pointer"
            />
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="inline-flex items-center gap-2 text-xs font-medium text-ink cursor-pointer">
                <input
                  type="checkbox"
                  checked={speedTrainer}
                  onChange={(e) => setSpeedTrainer(e.target.checked)}
                  className="accent-blue-800"
                />
                <TrendingUp className="w-3.5 h-3.5 text-accent" aria-hidden="true" />
                <span>Speed Trainer (+5 BPM si estab. ≤30 ms)</span>
              </label>
              <span className="text-[11px] font-mono text-muted">
                Coinc.: {coincidences.length}
              </span>
            </div>
            {speedStatusNote && (
              <p className="text-[11px] font-semibold text-accent bg-accent-soft px-2.5 py-1 rounded">
                {speedStatusNote}
              </p>
            )}
          </div>

          {/* Voices + Mute + Euclidean */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="bg-surface border border-line rounded-xl p-4 space-y-2.5">
              <p className="text-xs font-semibold text-ink">Timbres</p>
              <div className="space-y-1">
                <span className="text-[10px] font-semibold text-accent">Anillo A</span>
                <div className="flex flex-wrap gap-1 p-0.5 bg-subtle rounded-md">
                  {VOICE_OPTIONS.map((v) => (
                    <button
                      key={`va-${v.id}`}
                      type="button"
                      onClick={() => {
                        setVoiceA(v.id);
                        playPercVoice(v.id, true);
                      }}
                      className={`px-2 py-1 text-[10px] font-semibold rounded cursor-pointer ${
                        voiceA === v.id ? "bg-surface text-accent shadow-xs" : "text-muted"
                      }`}
                    >
                      {v.label}
                    </button>
                  ))}
                </div>
              </div>
              <div className="space-y-1">
                <span className="text-[10px] font-semibold text-amber-700">Anillo B</span>
                <div className="flex flex-wrap gap-1 p-0.5 bg-subtle rounded-md">
                  {VOICE_OPTIONS.map((v) => (
                    <button
                      key={`vb-${v.id}`}
                      type="button"
                      onClick={() => {
                        setVoiceB(v.id);
                        playPercVoice(v.id, true);
                      }}
                      className={`px-2 py-1 text-[10px] font-semibold rounded cursor-pointer ${
                        voiceB === v.id ? "bg-surface text-amber-700 shadow-xs" : "text-muted"
                      }`}
                    >
                      {v.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="bg-surface border border-line rounded-xl p-4 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-ink">
                  {muteMode === "off" ? (
                    <Volume2 className="w-3.5 h-3.5 text-accent" aria-hidden="true" />
                  ) : (
                    <VolumeX className="w-3.5 h-3.5 text-amber-700" aria-hidden="true" />
                  )}
                  <span>Silenciar Pulso</span>
                </span>
                {playing && muteMode !== "off" && (
                  <span
                    className={`text-[9px] font-bold px-1.5 py-0.5 rounded uppercase ${
                      isBarMuted ? "bg-amber-100 text-amber-800" : "bg-emerald-100 text-emerald-800"
                    }`}
                  >
                    {isBarMuted ? "Interno" : "Audible"}
                  </span>
                )}
              </div>
              <div className="grid grid-cols-4 gap-1">
                {MUTE_OPTIONS.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setMuteMode(m.id)}
                    className={`px-1.5 py-1.5 text-[10px] font-semibold rounded border cursor-pointer ${
                      muteMode === m.id
                        ? "bg-amber-700 text-white border-amber-700"
                        : "bg-canvas text-ink border-line"
                    }`}
                  >
                    {m.short}
                  </button>
                ))}
              </div>
              <div className="pt-1 border-t border-line/60 flex items-center gap-1.5 text-[10px]">
                <span className="font-semibold text-muted shrink-0">A/B:</span>
                <input
                  type="number"
                  min={2}
                  max={16}
                  value={stepsA}
                  onChange={(e) => handleStepsAChange(Number(e.target.value) || 2)}
                  aria-label="Pasos Anillo A"
                  className="w-11 px-1.5 py-1 rounded border border-line bg-canvas font-mono"
                />
                <input
                  type="number"
                  min={2}
                  max={16}
                  value={stepsB}
                  onChange={(e) => handleStepsBChange(Number(e.target.value) || 2)}
                  aria-label="Pasos Anillo B"
                  className="w-11 px-1.5 py-1 rounded border border-line bg-canvas font-mono"
                />
                <input
                  type="number"
                  min={1}
                  max={stepsB}
                  value={euclidHits}
                  onChange={(e) => setEuclidHits(Math.max(1, Math.min(stepsB, Number(e.target.value) || 1)))}
                  aria-label="Golpes euclidianos"
                  className="w-10 px-1.5 py-1 rounded border border-line bg-canvas font-mono"
                />
                <button
                  type="button"
                  onClick={handleApplyEuclidean}
                  title={`Generar Euclidiano E(${euclidHits}, ${stepsB})`}
                  className="inline-flex items-center gap-0.5 px-2 py-1 rounded bg-accent-soft text-accent hover:bg-accent hover:text-white font-semibold cursor-pointer"
                >
                  <Sparkles className="w-3 h-3" aria-hidden="true" />
                  <span>E</span>
                </button>
                {activePreset && (
                  <button
                    type="button"
                    onClick={() => applyPreset(activePreset)}
                    title="Restaurar preset"
                    className="p-1 text-muted hover:text-ink cursor-pointer"
                  >
                    <RotateCcw className="w-3 h-3" aria-hidden="true" />
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Parallel Editable Linear Grid */}
      <div className="bg-surface border border-line rounded-xl p-5 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold text-ink">Grilla lineal editable</h3>
            <p className="text-[11px] text-muted">
              Pulsa cada bloque para cambiar entre silencio, golpe y acento.
            </p>
          </div>
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs font-semibold text-accent">
            <span>Anillo A · Exterior ({stepsA} subdivisiones · {VOICE_OPTIONS.find((v) => v.id === voiceA)?.label})</span>
            <span className="font-mono text-[11px] text-muted">{patternA.filter((x) => x > 0).length} golpes</span>
          </div>
          <div className="grid gap-1.5" style={{ gridTemplateColumns: `repeat(${stepsA}, minmax(0, 1fr))` }}>
            {patternA.map((st, i) => {
              const isActive = playing && activeIdxA === i;
              return (
                <button
                  key={`grid-a-${i}`}
                  type="button"
                  onClick={() => cycleStepA(i)}
                  className={`h-11 rounded-lg border flex flex-col items-center justify-center gap-0.5 font-mono text-[11px] font-bold transition-all cursor-pointer ${
                    st === 2
                      ? "bg-accent text-white border-accent"
                      : st === 1
                      ? "bg-blue-500 text-white border-blue-600"
                      : "bg-canvas text-muted border-line hover:border-accent/40"
                  } ${isActive ? "ring-2 ring-offset-1 ring-accent scale-[1.03]" : ""}`}
                >
                  <span>{getStepLabelA(i)}</span>
                  <span className="text-[9px] opacity-85">{st === 2 ? "●" : st === 1 ? "○" : "·"}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs font-semibold text-amber-700">
            <span>Anillo B · Interior ({stepsB} subdivisiones · {VOICE_OPTIONS.find((v) => v.id === voiceB)?.label})</span>
            <span className="font-mono text-[11px] text-muted">{patternB.filter((x) => x > 0).length} golpes</span>
          </div>
          <div className="grid gap-1.5" style={{ gridTemplateColumns: `repeat(${stepsB}, minmax(0, 1fr))` }}>
            {patternB.map((st, j) => {
              const isActive = playing && activeIdxB === j;
              return (
                <button
                  key={`grid-b-${j}`}
                  type="button"
                  onClick={() => cycleStepB(j)}
                  className={`h-11 rounded-lg border flex flex-col items-center justify-center gap-0.5 font-mono text-[11px] font-bold transition-all cursor-pointer ${
                    st === 2
                      ? "bg-amber-700 text-white border-amber-800"
                      : st === 1
                      ? "bg-amber-500 text-white border-amber-600"
                      : "bg-canvas text-muted border-line hover:border-amber-600/40"
                  } ${isActive ? "ring-2 ring-offset-1 ring-amber-700 scale-[1.03]" : ""}`}
                >
                  <span>{j + 1}</span>
                  <span className="text-[9px] opacity-85">{st === 2 ? "●" : st === 1 ? "○" : "·"}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
