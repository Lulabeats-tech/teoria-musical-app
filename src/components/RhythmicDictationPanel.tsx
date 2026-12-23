import { useCallback, useEffect, useRef, useState } from "react";
import { BookmarkPlus, CheckCircle2, Play, RefreshCw, Square, Volume2, XCircle } from "lucide-react";
import {
  AudioPrecisionScheduler,
  cancelSpeech,
  playPercClave,
  playPercKick,
  playPercRim,
  speakSpanish,
  STOP_ALL_AUDIO_EVENT
} from "../lib/audio";
import { useRhythmArchive } from "../lib/lazyDataLoader";
import { ViewLoadingFallback } from "./ViewLoadingFallback";
import {
  type DictationRound,
  type RhythmBeatToken,
  type RhythmCell,
  buildDictationRound
} from "../data/rhythmDictationCells";
import { todayISO, type FsrsCard } from "../lib/fsrsScheduler";
import { STORAGE_KEYS, STORAGE_SYNC_EVENTS } from "../lib/storage";
import {
  AUTO_UNLOCK_ACCURACY_PCT,
  getWeakItems,
  loadAdaptiveWeights,
  pickWeightedItem,
  recordAdaptiveAttempt,
  type AdaptiveWeightsMap
} from "../lib/adaptiveRhythmWeights";
import { useWebMidi } from "../hooks/useWebMidi";

const STATS_KEY = STORAGE_KEYS.RHYTHM_DICTATION;
const FSRS_STORAGE_KEY = STORAGE_KEYS.FSRS_DECK;

const RCS_SIGNAL_OPTIONS = [
  { signal: "orig", name: "Original" },
  { signal: "∅ neg", name: "Ritmo negativo" },
  { signal: "×3/2", name: "Aument. 3/2" },
  { signal: "×4/3", name: "Aument. 4/3" },
  { signal: "×3/4", name: "Dismin. 3/4" },
  { signal: "×2/3", name: "Dismin. 2/3" },
  { signal: "+1", name: "Desplaza +1" },
  { signal: "−1", name: "Desplaza −1" }
];

interface DictationStats {
  correct: number;
  total: number;
  streak: number;
}

function loadStats(): DictationStats {
  try {
    const raw = localStorage.getItem(STATS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<DictationStats>;
      return {
        correct: Number(parsed.correct) || 0,
        total: Number(parsed.total) || 0,
        streak: Number(parsed.streak) || 0
      };
    }
  } catch {
    // ignore
  }
  return { correct: 0, total: 0, streak: 0 };
}

/** Crisp inline SVG notation for a single 4/4 beat token */
function BeatGlyphSvg({ token, x }: { token: RhythmBeatToken; x: number }) {
  const headY = 38;
  const stemTop = 14;
  const stroke = "currentColor";

  if (token === "q") {
    return (
      <g>
        <ellipse cx={x + 22} cy={headY} rx={5.2} ry={3.8} transform={`rotate(-18 ${x + 22} ${headY})`} fill={stroke} />
        <line x1={x + 26.5} y1={headY - 1} x2={x + 26.5} y2={stemTop} stroke={stroke} strokeWidth={1.8} />
      </g>
    );
  }
  if (token === "qr") {
    return (
      <path
        d={`M${x + 21} ${17} L${x + 26} ${23} L${x + 20} ${30} L${x + 26} ${36} C${x + 22} ${35} ${x + 19} ${38} ${x + 21} ${42}`}
        fill="none"
        stroke={stroke}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    );
  }
  if (token === "8_8") {
    return (
      <g>
        <ellipse cx={x + 11} cy={headY} rx={4.6} ry={3.4} transform={`rotate(-18 ${x + 11} ${headY})`} fill={stroke} />
        <ellipse cx={x + 31} cy={headY} rx={4.6} ry={3.4} transform={`rotate(-18 ${x + 31} ${headY})`} fill={stroke} />
        <line x1={x + 15} y1={headY - 1} x2={x + 15} y2={stemTop} stroke={stroke} strokeWidth={1.7} />
        <line x1={x + 35} y1={headY - 1} x2={x + 35} y2={stemTop} stroke={stroke} strokeWidth={1.7} />
        <line x1={x + 14.5} y1={stemTop} x2={x + 35.5} y2={stemTop} stroke={stroke} strokeWidth={3.2} />
      </g>
    );
  }
  if (token === "8r_8") {
    return (
      <g>
        <path
          d={`M${x + 12} ${26} C${x + 15} ${26} ${x + 15} ${22} ${x + 13} ${22} C${x + 11} ${22} ${x + 11} ${25} ${x + 13} ${25} L${x + 17} ${24} L${x + 12} ${38}`}
          fill="none"
          stroke={stroke}
          strokeWidth={1.8}
          strokeLinecap="round"
        />
        <ellipse cx={x + 31} cy={headY} rx={4.6} ry={3.4} transform={`rotate(-18 ${x + 31} ${headY})`} fill={stroke} />
        <line x1={x + 35} y1={headY - 1} x2={x + 35} y2={stemTop} stroke={stroke} strokeWidth={1.7} />
        <path d={`M${x + 35} ${stemTop} Q${x + 42} ${stemTop + 6} ${x + 39} ${stemTop + 13}`} fill="none" stroke={stroke} strokeWidth={2} />
      </g>
    );
  }
  if (token === "tie_in") {
    return (
      <g>
        <path d={`M${x - 8} ${headY + 5} Q${x + 3} ${headY + 12} ${x + 12} ${headY + 5}`} fill="none" stroke={stroke} strokeWidth={1.5} />
        <ellipse cx={x + 12} cy={headY} rx={4.6} ry={3.4} transform={`rotate(-18 ${x + 12} ${headY})`} fill="none" stroke={stroke} strokeWidth={1.5} />
        <ellipse cx={x + 31} cy={headY} rx={4.6} ry={3.4} transform={`rotate(-18 ${x + 31} ${headY})`} fill={stroke} />
        <line x1={x + 35} y1={headY - 1} x2={x + 35} y2={stemTop} stroke={stroke} strokeWidth={1.7} />
        <path d={`M${x + 35} ${stemTop} Q${x + 42} ${stemTop + 6} ${x + 39} ${stemTop + 13}`} fill="none" stroke={stroke} strokeWidth={2} />
      </g>
    );
  }
  if (token === "16x4") {
    const xs = [7, 17, 27, 37];
    return (
      <g>
        {xs.map((ox, i) => (
          <g key={i}>
            <ellipse cx={x + ox} cy={headY} rx={3.8} ry={2.9} transform={`rotate(-18 ${x + ox} ${headY})`} fill={stroke} />
            <line x1={x + ox + 3.2} y1={headY - 1} x2={x + ox + 3.2} y2={stemTop} stroke={stroke} strokeWidth={1.5} />
          </g>
        ))}
        <line x1={x + 9.8} y1={stemTop} x2={x + 40.8} y2={stemTop} stroke={stroke} strokeWidth={3} />
        <line x1={x + 9.8} y1={stemTop + 5.5} x2={x + 40.8} y2={stemTop + 5.5} stroke={stroke} strokeWidth={2.5} />
      </g>
    );
  }
  if (token === "8_16_16") {
    const xs = [8, 25, 36];
    return (
      <g>
        {xs.map((ox, i) => (
          <g key={i}>
            <ellipse cx={x + ox} cy={headY} rx={3.8} ry={2.9} transform={`rotate(-18 ${x + ox} ${headY})`} fill={stroke} />
            <line x1={x + ox + 3.2} y1={headY - 1} x2={x + ox + 3.2} y2={stemTop} stroke={stroke} strokeWidth={1.5} />
          </g>
        ))}
        <line x1={x + 10.8} y1={stemTop} x2={x + 39.8} y2={stemTop} stroke={stroke} strokeWidth={3} />
        <line x1={x + 28} y1={stemTop + 5.5} x2={x + 39.8} y2={stemTop + 5.5} stroke={stroke} strokeWidth={2.4} />
      </g>
    );
  }
  if (token === "16_16_8") {
    const xs = [8, 19, 34];
    return (
      <g>
        {xs.map((ox, i) => (
          <g key={i}>
            <ellipse cx={x + ox} cy={headY} rx={3.8} ry={2.9} transform={`rotate(-18 ${x + ox} ${headY})`} fill={stroke} />
            <line x1={x + ox + 3.2} y1={headY - 1} x2={x + ox + 3.2} y2={stemTop} stroke={stroke} strokeWidth={1.5} />
          </g>
        ))}
        <line x1={x + 10.8} y1={stemTop} x2={x + 37.8} y2={stemTop} stroke={stroke} strokeWidth={3} />
        <line x1={x + 10.8} y1={stemTop + 5.5} x2={x + 22.5} y2={stemTop + 5.5} stroke={stroke} strokeWidth={2.4} />
      </g>
    );
  }
  if (token === "16r_16_8") {
    return (
      <g>
        <text x={x + 4} y={33} fontSize={10} fill={stroke} fontFamily="monospace">
          𝄿
        </text>
        <ellipse cx={x + 21} cy={headY} rx={3.8} ry={2.9} transform={`rotate(-18 ${x + 21} ${headY})`} fill={stroke} />
        <ellipse cx={x + 35} cy={headY} rx={3.8} ry={2.9} transform={`rotate(-18 ${x + 35} ${headY})`} fill={stroke} />
        <line x1={x + 24.2} y1={headY - 1} x2={x + 24.2} y2={stemTop} stroke={stroke} strokeWidth={1.5} />
        <line x1={x + 38.2} y1={headY - 1} x2={x + 38.2} y2={stemTop} stroke={stroke} strokeWidth={1.5} />
        <line x1={x + 23.8} y1={stemTop} x2={x + 38.8} y2={stemTop} stroke={stroke} strokeWidth={3} />
        <line x1={x + 23.8} y1={stemTop + 5.5} x2={x + 29} y2={stemTop + 5.5} stroke={stroke} strokeWidth={2.4} />
      </g>
    );
  }
  if (token === "trip3") {
    const xs = [9, 22, 35];
    return (
      <g>
        {xs.map((ox, i) => (
          <g key={i}>
            <ellipse cx={x + ox} cy={headY} rx={4} ry={3} transform={`rotate(-18 ${x + ox} ${headY})`} fill={stroke} />
            <line x1={x + ox + 3.4} y1={headY - 1} x2={x + ox + 3.4} y2={stemTop + 3} stroke={stroke} strokeWidth={1.6} />
          </g>
        ))}
        <line x1={x + 12} y1={stemTop + 3} x2={x + 39} y2={stemTop + 3} stroke={stroke} strokeWidth={3} />
        <text x={x + 25} y={stemTop - 1} textAnchor="middle" fontSize={10} fontWeight="bold" fill={stroke}>
          3
        </text>
      </g>
    );
  }
  return null;
}

function RhythmCellSvg({ cell }: { cell: RhythmCell }) {
  return (
    <svg viewBox="0 0 210 54" className="w-full h-14 text-ink">
      <line x1={4} y1={38} x2={204} y2={38} stroke="currentColor" strokeOpacity={0.22} strokeWidth={1.2} />
      <text x={4} y={32} fontSize={11} fontWeight="bold" fill="currentColor" opacity={0.55}>
        4
      </text>
      <text x={4} y={44} fontSize={11} fontWeight="bold" fill="currentColor" opacity={0.55}>
        4
      </text>
      {cell.beats.map((tok, i) => (
        <BeatGlyphSvg key={i} token={tok} x={20 + i * 46} />
      ))}
    </svg>
  );
}

export function RhythmicDictationPanel({
  initialBpm,
  onBpmChange,
}: {
  initialBpm?: number;
  onBpmChange?: (bpm: number) => void;
} = {}) {
  const { data: rhythmArchive, loading: archiveLoading } = useRhythmArchive();
  const rcsTransforms = rhythmArchive?.entrenadorRcs.transforms ?? [];
  const [panelMode, setPanelMode] = useState<"dictado" | "rcs">("dictado");
  const [level, setLevel] = useState<1 | 2 | 3 | 4>(1);
  const [bpm, setBpm] = useState<number>(() =>
    typeof initialBpm === "number" && Number.isFinite(initialBpm)
      ? Math.max(40, Math.min(136, Math.round(initialBpm)))
      : 84
  );

  useEffect(() => {
    if (typeof initialBpm === "number" && Number.isFinite(initialBpm)) {
      setBpm(Math.max(40, Math.min(136, Math.round(initialBpm))));
    }
  }, [initialBpm]);
  const [withPulseBed, setWithPulseBed] = useState<boolean>(true);
  const [round, setRound] = useState<DictationRound>(() => buildDictationRound(1));
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [stats, setStats] = useState<DictationStats>(loadStats);
  const [isPlaying, setIsPlaying] = useState(false);
  const [countInBeat, setCountInBeat] = useState<number | null>(null);
  const [sentToFsrs, setSentToFsrs] = useState(false);
  const [activeRcsSignal, setActiveRcsSignal] = useState<string>("orig");
  const [rcsVoiceCues, setRcsVoiceCues] = useState<boolean>(true);
  const [adaptiveWeights, setAdaptiveWeights] = useState<AdaptiveWeightsMap>(loadAdaptiveWeights);
  const [sessionHits, setSessionHits] = useState<number>(0);
  const [sessionAttempts, setSessionAttempts] = useState<number>(0);
  const [unlockNotice, setUnlockNotice] = useState<string | null>(null);

  // Plug & play MIDI input: pressing a key plays a crisp rim click for rhythmic pulse checks
  const midi = useWebMidi({
    enabled: true,
    onNoteOn: () => {
      playPercRim(true, 0.2);
    }
  });

  const schedulerRef = useRef<AudioPrecisionScheduler | null>(null);
  const timersRef = useRef<number[]>([]);

  useEffect(() => {
    try {
      localStorage.setItem(STATS_KEY, JSON.stringify(stats));
    } catch {
      // ignore
    }
  }, [stats]);

  useEffect(() => {
    const onRestore = () => setStats(loadStats());
    window.addEventListener(STORAGE_SYNC_EVENTS.BACKUP_RESTORED, onRestore);
    return () => window.removeEventListener(STORAGE_SYNC_EVENTS.BACKUP_RESTORED, onRestore);
  }, []);

  const stopPlayback = useCallback(() => {
    schedulerRef.current?.stop();
    schedulerRef.current = null;
    timersRef.current.forEach((t) => window.clearTimeout(t));
    timersRef.current = [];
    setIsPlaying(false);
    setCountInBeat(null);
    cancelSpeech();
  }, []);

  useEffect(() => {
    window.addEventListener(STOP_ALL_AUDIO_EVENT, stopPlayback);
    return () => {
      window.removeEventListener(STOP_ALL_AUDIO_EVENT, stopPlayback);
      stopPlayback();
    };
  }, [stopPlayback]);

  const playCell = useCallback(
    (cell: RhythmCell, includeCountIn: boolean) => {
      stopPlayback();
      setIsPlaying(true);

      const beatSec = 60 / bpm;
      const step16Sec = beatSec / 4;
      const totalBeats = includeCountIn ? 8 : 4;

      const scheduler = new AudioPrecisionScheduler({
        bpm,
        swingFactor: 0.5,
        metroSound: "silent",
        bpmLadder: false,
        subdivisionsPerBeat: 1,
        beatsPerBar: 4,
        onStep: (e) => {
          const idx = e.stepIndex;
          if (idx >= totalBeats) {
            stopPlayback();
            return;
          }

          if (includeCountIn && idx < 4) {
            playPercClave(idx === 0, idx === 0 ? 0.28 : 0.18, e.audioTime);
            setCountInBeat(idx + 1);
            return;
          }

          const patternBeat = includeCountIn ? idx - 4 : idx;
          if (patternBeat === 0) setCountInBeat(null);

          if (withPulseBed) {
            playPercKick(patternBeat === 0, patternBeat === 0 ? 0.16 : 0.09, e.audioTime);
          }

          if (cell.tripletBeats) {
            // Schedule triplet or standard beat onsets within this beat window
            cell.tripletBeats
              .filter((tb) => tb >= patternBeat - 0.01 && tb < patternBeat + 1 - 0.01)
              .forEach((tb) => {
                const offset = (tb - patternBeat) * beatSec;
                playPercRim(Math.abs(tb - Math.round(tb)) < 0.02, 0.24, e.audioTime + offset);
              });
          } else {
            const subStart = patternBeat * 4;
            cell.onsets16
              .filter((s) => s >= subStart && s < subStart + 4)
              .forEach((s) => {
                const offset = (s - subStart) * step16Sec;
                const accented = cell.accents16.includes(s);
                playPercRim(accented, accented ? 0.28 : 0.19, e.audioTime + offset);
              });
          }

          if (patternBeat === 3) {
            const t = window.setTimeout(() => stopPlayback(), Math.round(beatSec * 1000) + 120);
            timersRef.current.push(t);
          }
        }
      });

      schedulerRef.current = scheduler;
      scheduler.start(totalBeats + 1, 0);
    },
    [bpm, stopPlayback, withPulseBed]
  );

  const playRcsExercise = useCallback(
    (cell: RhythmCell, signal: string) => {
      stopPlayback();
      setIsPlaying(true);

      // Compute transformed 16-step onsets (negative / shift / ratio tempo feel)
      const baseSet = new Set<number>(cell.onsets16);
      let effectiveOnsets: number[] = [...cell.onsets16];
      let effectiveBpm = bpm;
      let cueLabel = "Original";

      if (signal === "∅ neg") {
        effectiveOnsets = Array.from({ length: 16 }, (_, i) => i).filter((i) => !baseSet.has(i));
        cueLabel = "Ritmo negativo";
      } else if (signal === "×3/2") {
        effectiveBpm = Math.max(40, Math.round(bpm * (2 / 3)));
        cueLabel = "Aumentación tres medios";
      } else if (signal === "×4/3") {
        effectiveBpm = Math.max(40, Math.round(bpm * (3 / 4)));
        cueLabel = "Aumentación cuatro tercios";
      } else if (signal === "×3/4") {
        effectiveBpm = Math.min(200, Math.round(bpm * (4 / 3)));
        cueLabel = "Disminución tres cuartos";
      } else if (signal === "×2/3") {
        effectiveBpm = Math.min(200, Math.round(bpm * (3 / 2)));
        cueLabel = "Disminución dos tercios";
      } else if (signal === "+1") {
        effectiveOnsets = cell.onsets16.map((s) => (s + 1) % 16);
        cueLabel = "Desplazamiento más uno";
      } else if (signal === "−1") {
        effectiveOnsets = cell.onsets16.map((s) => (s + 15) % 16);
        cueLabel = "Desplazamiento menos uno";
      }

      if (rcsVoiceCues) {
        speakSpanish(cueLabel, 1.05);
      }

      const beatSec = 60 / effectiveBpm;
      const step16Sec = beatSec / 4;
      const totalBeats = 8; // 4 count-in + 4 reading bar

      const scheduler = new AudioPrecisionScheduler({
        bpm: effectiveBpm,
        swingFactor: 0.5,
        metroSound: "silent",
        bpmLadder: false,
        subdivisionsPerBeat: 1,
        beatsPerBar: 4,
        onStep: (e) => {
          const idx = e.stepIndex;
          if (idx >= totalBeats) {
            stopPlayback();
            return;
          }
          if (idx < 4) {
            playPercClave(idx === 0, idx === 0 ? 0.28 : 0.18, e.audioTime);
            setCountInBeat(idx + 1);
            return;
          }
          const patternBeat = idx - 4;
          if (patternBeat === 0) setCountInBeat(null);
          if (withPulseBed) {
            playPercKick(patternBeat === 0, patternBeat === 0 ? 0.16 : 0.09, e.audioTime);
          }
          const subStart = patternBeat * 4;
          effectiveOnsets
            .filter((s) => s >= subStart && s < subStart + 4)
            .forEach((s) => {
              const offset = (s - subStart) * step16Sec;
              playPercRim(s % 4 === 0, s % 4 === 0 ? 0.28 : 0.19, e.audioTime + offset);
            });
          if (patternBeat === 3) {
            const t = window.setTimeout(() => stopPlayback(), Math.round(beatSec * 1000) + 120);
            timersRef.current.push(t);
          }
        }
      });

      schedulerRef.current = scheduler;
      scheduler.start(totalBeats + 1, 0);
    },
    [bpm, rcsVoiceCues, stopPlayback, withPulseBed]
  );

  const checkAutoUnlock = (nextHits: number, nextAttempts: number) => {
    if (nextAttempts < 4) return;
    const pct = Math.round((nextHits / nextAttempts) * 100);
    if (pct >= AUTO_UNLOCK_ACCURACY_PCT) {
      if (level < 4) {
        const nextLvl = (level + 1) as 1 | 2 | 3 | 4;
        setLevel(nextLvl);
        setUnlockNotice(`¡${pct}% de precisión! Nivel ${nextLvl} desbloqueado automáticamente.`);
      } else {
        const nextBpm = Math.min(136, bpm + 5);
        setBpm(nextBpm);
        onBpmChange?.(nextBpm);
        setUnlockNotice(`¡${pct}% de precisión! Tempo subido a ${nextBpm} BPM.`);
      }
      setSessionHits(0);
      setSessionAttempts(0);
    }
  };

  const handleChoose = (cell: RhythmCell) => {
    if (selectedId) return;
    setSelectedId(cell.id);
    const isCorrect = cell.id === round.target.id;
    setStats((prev) => ({
      correct: prev.correct + (isCorrect ? 1 : 0),
      total: prev.total + 1,
      streak: isCorrect ? prev.streak + 1 : 0
    }));
    setAdaptiveWeights((prev) =>
      recordAdaptiveAttempt(prev, {
        id: round.target.id,
        label: round.target.label,
        scope: "dictado",
        isCorrect
      })
    );
    const nextHits = sessionHits + (isCorrect ? 1 : 0);
    const nextAtt = sessionAttempts + 1;
    setSessionHits(nextHits);
    setSessionAttempts(nextAtt);
    checkAutoUnlock(nextHits, nextAtt);
  };

  const handleRcsSelfScore = (isClean: boolean) => {
    const label = `${round.target.label} (${activeRcsSignal === "orig" ? "Original" : activeRcsSignal})`;
    const itemId = `${round.target.id}__${activeRcsSignal}`;
    setAdaptiveWeights((prev) =>
      recordAdaptiveAttempt(prev, {
        id: itemId,
        label,
        scope: "rcs",
        isCorrect: isClean
      })
    );
    const nextHits = sessionHits + (isClean ? 1 : 0);
    const nextAtt = sessionAttempts + 1;
    setSessionHits(nextHits);
    setSessionAttempts(nextAtt);
    checkAutoUnlock(nextHits, nextAtt);

    // Pick next RCS transformation weighted by weak items (2x-3x)
    const nextSig = pickWeightedItem(
      RCS_SIGNAL_OPTIONS,
      adaptiveWeights,
      "rcs",
      (o) => `${round.target.id}__${o.signal}`,
      activeRcsSignal
    );
    setActiveRcsSignal(nextSig.signal);
    handleNextRound(level);
  };

  const handleNextRound = (nextLevel = level) => {
    stopPlayback();
    setSelectedId(null);
    setSentToFsrs(false);
    // Try up to 4 candidate rounds to surface weak cells 2x-3x more often
    let candidate = buildDictationRound(nextLevel, round.target.id);
    const weakPool = getWeakItems(adaptiveWeights, panelMode === "rcs" ? "rcs" : "dictado", 6);
    if (weakPool.length > 0 && Math.random() < 0.65) {
      for (let i = 0; i < 4; i++) {
        if (weakPool.some((w) => w.id.startsWith(candidate.target.id))) break;
        candidate = buildDictationRound(nextLevel, round.target.id);
      }
    }
    setRound(candidate);
  };

  const handleSendToFsrs = () => {
    try {
      const raw = localStorage.getItem(FSRS_STORAGE_KEY);
      const existing: FsrsCard[] = raw ? (JSON.parse(raw) as FsrsCard[]) : [];
      const card: FsrsCard = {
        id: `rhythm_${round.target.id}_${Date.now()}`,
        topic: `Dictado rítmico N${round.target.level}: ${round.target.label}`,
        keyName: "4/4",
        category: "ritmo",
        stability: 1.0,
        difficulty: 6.0,
        reps: 0,
        lapses: 1,
        lastReviewISO: todayISO(),
        dueISO: todayISO()
      };
      localStorage.setItem(FSRS_STORAGE_KEY, JSON.stringify([card, ...existing]));
      setSentToFsrs(true);
    } catch {
      // ignore
    }
  };

  const accuracy = stats.total > 0 ? Math.round((stats.correct / stats.total) * 100) : 0;
  const chosenCell = selectedId ? round.options.find((o) => o.id === selectedId) : null;
  const isAnsweredCorrect = selectedId === round.target.id;

  return (
    <section className="rounded-2xl border border-line bg-surface p-5 shadow-xs space-y-5">
      {/* Mode switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-4">
        <div className="inline-flex items-center gap-1 p-1 bg-subtle rounded-lg text-xs">
          <button
            type="button"
            onClick={() => {
              stopPlayback();
              setPanelMode("dictado");
            }}
            className={`px-3 py-1.5 rounded-md font-semibold cursor-pointer transition ${
              panelMode === "dictado" ? "bg-surface text-accent shadow-xs" : "text-muted hover:text-ink"
            }`}
          >
            Dictado Rítmico
          </button>
          <button
            type="button"
            onClick={() => {
              stopPlayback();
              setPanelMode("rcs");
            }}
            className={`px-3 py-1.5 rounded-md font-semibold cursor-pointer transition ${
              panelMode === "rcs" ? "bg-surface text-accent shadow-xs" : "text-muted hover:text-ink"
            }`}
          >
            Lectura RCS / Rhythm Reader
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs font-mono">
          {midi.inputs.length > 0 && (
            <span className="rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-2.5 py-1 text-emerald-700 dark:text-emerald-300">
              MIDI IN ({midi.inputs.length})
            </span>
          )}
          {sessionAttempts > 0 && (
            <span className="rounded-lg border border-line bg-canvas px-2.5 py-1 text-muted">
              Sesión: <strong className="text-ink">{Math.round((sessionHits / sessionAttempts) * 100)}%</strong> ({sessionHits}/{sessionAttempts})
            </span>
          )}
          {panelMode === "dictado" && (
            <>
              <span className="rounded-lg border border-line bg-canvas px-2.5 py-1 text-ink">
                Precisión: <strong>{accuracy}%</strong> ({stats.correct}/{stats.total})
              </span>
              <span className="rounded-lg border border-line bg-canvas px-2.5 py-1 text-emerald-600 dark:text-emerald-400">
                Racha: <strong>{stats.streak}</strong>
              </span>
            </>
          )}
        </div>
      </div>

      {/* Auto-unlock banner (>= 85% accuracy) */}
      {unlockNotice && (
        <div className="flex items-center justify-between gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-3.5 py-2 text-xs text-emerald-800 dark:text-emerald-200">
          <span className="font-semibold">{unlockNotice}</span>
          <button
            type="button"
            onClick={() => setUnlockNotice(null)}
            className="text-[11px] underline cursor-pointer"
          >
            Ocultar
          </button>
        </div>
      )}

      {/* Discreet 'Celdas a reforzar' indicator */}
      {(() => {
        const weakList = getWeakItems(adaptiveWeights, panelMode === "rcs" ? "rcs" : "dictado", 4);
        if (weakList.length === 0) return null;
        return (
          <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-amber-500/35 bg-amber-500/5 px-3 py-2 text-[11px]">
            <span className="font-semibold text-amber-700 dark:text-amber-300 mr-1">
              Celdas a reforzar:
            </span>
            {weakList.map((w) => (
              <span
                key={w.id}
                className="px-2 py-0.5 rounded-md bg-surface border border-amber-500/30 font-mono text-ink"
              >
                {w.label} <strong className="text-amber-600">×{w.weight}</strong>
              </span>
            ))}
          </div>
        );
      })()}

      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="text-base font-semibold text-ink">
            {panelMode === "dictado"
              ? "Dictado Rítmico Progresivo (Chunking de 1 compás)"
              : "Entrenador RCS / Rhythm Reader (Lectura a primera vista + transformaciones)"}
          </h3>
          <p className="text-xs text-muted mt-0.5">
            {panelMode === "dictado"
              ? "Escucha 1 compás de cuenta previa + 1 compás de patrón y distingue la escritura correcta entre distractores cercanos."
              : "Lee la célula escrita en 4/4 y aplicá en vivo transformaciones de ritmo negativo, aumentación/disminución o desplazamiento."}
          </p>
        </div>
      </div>

      {/* Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-4 text-xs">
        <div className="flex flex-wrap items-center gap-1.5">
          {([1, 2, 3, 4] as const).map((lv) => (
            <button
              key={lv}
              type="button"
              onClick={() => {
                setLevel(lv);
                handleNextRound(lv);
              }}
              className={`rounded-lg border px-2.5 py-1 font-medium cursor-pointer transition ${
                level === lv ? "border-accent bg-accent text-white" : "border-line bg-canvas text-ink hover:bg-subtle"
              }`}
            >
              Nivel {lv}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <label className="inline-flex items-center gap-2 text-muted">
            <span className="font-mono text-ink w-[58px]">{bpm} BPM</span>
            <input
              type="range"
              min={56}
              max={136}
              value={bpm}
              onChange={(e) => {
                const next = Number(e.target.value);
                setBpm(next);
                onBpmChange?.(next);
              }}
              className="w-24 accent-indigo-500 cursor-pointer"
            />
          </label>
          <label className="inline-flex items-center gap-1.5 text-muted cursor-pointer">
            <input
              type="checkbox"
              checked={withPulseBed}
              onChange={(e) => setWithPulseBed(e.target.checked)}
              className="accent-indigo-500"
            />
            Bombo guía
          </label>
        </div>
      </div>

      {/* Playback trigger bar */}
      {panelMode === "dictado" ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-canvas p-4">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => (isPlaying ? stopPlayback() : playCell(round.target, true))}
              className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold cursor-pointer transition ${
                isPlaying ? "bg-rose-600 text-white hover:bg-rose-700" : "bg-accent text-white hover:opacity-90"
              }`}
            >
              {isPlaying ? <Square className="h-3.5 w-3.5 fill-current" /> : <Play className="h-3.5 w-3.5 fill-current" />}
              {isPlaying ? "Detener" : "Reproducir dictado (con cuenta)"}
            </button>
            <button
              type="button"
              onClick={() => playCell(round.target, false)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-subtle px-3 py-2 text-xs text-ink hover:bg-surface cursor-pointer"
            >
              Repetir sin cuenta
            </button>
            <button
              type="button"
              onClick={() => handleNextRound(level)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-subtle px-3 py-2 text-xs text-ink hover:bg-surface cursor-pointer"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Siguiente celda
            </button>
          </div>

          <div className="flex items-center gap-1.5">
            {[1, 2, 3, 4].map((n) => (
              <span
                key={n}
                className={`h-7 w-7 rounded-full flex items-center justify-center text-xs font-mono font-bold transition ${
                  countInBeat === n
                    ? "bg-amber-400 text-slate-950 scale-110"
                    : "bg-subtle text-muted"
                }`}
              >
                {n}
              </span>
            ))}
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="rounded-xl border border-line bg-canvas p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-mono text-muted">
                Célula de lectura N{round.target.level}: <strong className="text-ink">{round.target.label}</strong>
              </span>
              <span className="px-2 py-0.5 rounded-md bg-subtle font-mono text-[11px] text-accent font-semibold">
                Señal activa: {activeRcsSignal === "orig" ? "Original" : activeRcsSignal}
              </span>
            </div>
            <div className="py-2">
              <RhythmCellSvg cell={round.target} />
            </div>
            <div className="grid grid-cols-16 gap-1">
              {Array.from({ length: 16 }).map((_, step) => {
                const origOn = round.target.onsets16.includes(step);
                const isNeg = activeRcsSignal === "∅ neg";
                const shifted =
                  activeRcsSignal === "+1"
                    ? round.target.onsets16.map((s) => (s + 1) % 16)
                    : activeRcsSignal === "−1"
                    ? round.target.onsets16.map((s) => (s + 15) % 16)
                    : round.target.onsets16;
                const activeOn = isNeg ? !origOn : shifted.includes(step);
                return (
                  <div
                    key={step}
                    className={`h-5 rounded-sm border text-[9px] font-mono flex items-center justify-center ${
                      activeOn
                        ? "bg-accent border-accent text-white"
                        : step % 4 === 0
                        ? "bg-surface border-line text-muted"
                        : "bg-subtle/60 border-line/60 text-muted/60"
                    }`}
                  >
                    {step % 4 === 0 ? Math.floor(step / 4) + 1 : "·"}
                  </div>
                );
              })}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setActiveRcsSignal("orig")}
              className={`px-3 py-1.5 rounded-lg border text-xs font-semibold cursor-pointer transition ${
                activeRcsSignal === "orig"
                  ? "border-accent bg-accent text-white"
                  : "border-line bg-canvas text-ink hover:border-accent"
              }`}
            >
              Original
            </button>
            {[
              { signal: "∅ neg", name: "Ritmo negativo" },
              { signal: "×3/2", name: "Aument. 3/2" },
              { signal: "×4/3", name: "Aument. 4/3" },
              { signal: "×3/4", name: "Dismin. 3/4" },
              { signal: "×2/3", name: "Dismin. 2/3" },
              { signal: "+1", name: "Desplaza +1" },
              { signal: "−1", name: "Desplaza −1" }
            ].map((sig) => (
              <button
                key={sig.signal}
                type="button"
                onClick={() => setActiveRcsSignal(sig.signal)}
                className={`px-3 py-1.5 rounded-lg border text-xs font-mono font-semibold cursor-pointer transition ${
                  activeRcsSignal === sig.signal
                    ? "border-accent bg-accent text-white"
                    : "border-line bg-canvas text-ink hover:border-accent"
                }`}
              >
                {sig.signal} <span className="font-sans font-normal opacity-80">· {sig.name}</span>
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-canvas p-4">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => (isPlaying ? stopPlayback() : playRcsExercise(round.target, activeRcsSignal))}
                className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold cursor-pointer transition ${
                  isPlaying ? "bg-rose-600 text-white hover:bg-rose-700" : "bg-accent text-white hover:opacity-90"
                }`}
              >
                {isPlaying ? <Square className="h-3.5 w-3.5 fill-current" /> : <Play className="h-3.5 w-3.5 fill-current" />}
                {isPlaying ? "Detener" : "Reproducir lectura (con cuenta)"}
              </button>
              <button
                type="button"
                onClick={() => handleNextRound(level)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-subtle px-3 py-2 text-xs text-ink hover:bg-surface cursor-pointer"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Siguiente ejercicio
              </button>
              <button
                type="button"
                onClick={() => handleRcsSelfScore(false)}
                className="inline-flex items-center gap-1 rounded-lg border border-amber-500/50 bg-amber-500/10 px-3 py-2 text-xs font-semibold text-amber-700 dark:text-amber-300 hover:bg-amber-500/20 cursor-pointer"
              >
                Reforzar (×2–3)
              </button>
              <button
                type="button"
                onClick={() => handleRcsSelfScore(true)}
                className="inline-flex items-center gap-1 rounded-lg border border-emerald-500/50 bg-emerald-500/10 px-3 py-2 text-xs font-semibold text-emerald-700 dark:text-emerald-300 hover:bg-emerald-500/20 cursor-pointer"
              >
                Salió limpia
              </button>
              <label className="inline-flex items-center gap-1.5 text-xs text-muted cursor-pointer ml-1">
                <input
                  type="checkbox"
                  checked={rcsVoiceCues}
                  onChange={(e) => setRcsVoiceCues(e.target.checked)}
                  className="accent-indigo-500"
                />
                <Volume2 className="h-3.5 w-3.5" />
                Voz de señal
              </label>
            </div>

            <div className="flex items-center gap-1.5">
              {[1, 2, 3, 4].map((n) => (
                <span
                  key={n}
                  className={`h-7 w-7 rounded-full flex items-center justify-center text-xs font-mono font-bold transition ${
                    countInBeat === n
                      ? "bg-amber-400 text-slate-950 scale-110"
                      : "bg-subtle text-muted"
                  }`}
                >
                  {n}
                </span>
              ))}
            </div>
          </div>

          {archiveLoading && rcsTransforms.length === 0 ? (
            <ViewLoadingFallback label="Cargando catálogo RCS..." compact />
          ) : (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-2">
              {rcsTransforms.map((tr) => (
                <div key={tr.signal} className="rounded-lg border border-line bg-subtle/40 p-2.5 text-xs">
                  <div className="font-mono font-bold text-accent">{tr.signal} — <span className="font-sans text-ink">{tr.name}</span></div>
                  <p className="text-[11px] text-muted mt-0.5 leading-snug">{tr.desc}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* 4 notation cards (dictation mode only) */}
      {panelMode === "dictado" && (
        <div className="grid gap-3 sm:grid-cols-2">
          {round.options.map((opt, idx) => {
            const isPicked = selectedId === opt.id;
            const isRight = opt.id === round.target.id;
            let cls = "border-line bg-canvas hover:border-accent/60 hover:bg-subtle/60";
            if (selectedId) {
              if (isRight) cls = "border-emerald-500 bg-emerald-500/10";
              else if (isPicked && !isRight) cls = "border-rose-500 bg-rose-500/10";
              else cls = "border-line bg-canvas opacity-60";
            }
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => handleChoose(opt)}
                className={`rounded-xl border-2 p-3 text-left transition cursor-pointer ${cls}`}
              >
                <div className="flex items-center justify-between text-[11px] font-mono text-muted mb-1">
                  <span>Opción {String.fromCharCode(65 + idx)}</span>
                  {selectedId && isRight && <CheckCircle2 className="h-4 w-4 text-emerald-500" />}
                  {selectedId && isPicked && !isRight && <XCircle className="h-4 w-4 text-rose-500" />}
                </div>
                <RhythmCellSvg cell={opt} />
                {selectedId && (
                  <div className="text-[11px] text-muted mt-1">{opt.label}</div>
                )}
              </button>
            );
          })}
        </div>
      )}

      {/* Post-answer feedback & FSRS export */}
      {panelMode === "dictado" && selectedId && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-subtle p-3.5 text-xs">
          <div className="space-y-0.5">
            <div className={isAnsweredCorrect ? "font-semibold text-emerald-600 dark:text-emerald-400" : "font-semibold text-rose-600 dark:text-rose-400"}>
              {isAnsweredCorrect ? "Correcto — buen oído rítmico." : `Incorrecto — la correcta era: ${round.target.label}`}
            </div>
            <div className="flex flex-wrap gap-2 mt-1">
              {chosenCell && !isAnsweredCorrect && (
                <button
                  type="button"
                  onClick={() => playCell(chosenCell, false)}
                  className="underline text-ink hover:text-accent cursor-pointer"
                >
                  Oír tu elección
                </button>
              )}
              <button
                type="button"
                onClick={() => playCell(round.target, false)}
                className="underline text-ink hover:text-accent cursor-pointer"
              >
                Oír la correcta
              </button>
            </div>
          </div>

          {!isAnsweredCorrect && (
            <button
              type="button"
              disabled={sentToFsrs}
              onClick={handleSendToFsrs}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 font-medium cursor-pointer transition ${
                sentToFsrs
                  ? "bg-emerald-500/20 text-emerald-700 dark:text-emerald-300"
                  : "bg-accent text-white hover:opacity-90"
              }`}
            >
              <BookmarkPlus className="h-3.5 w-3.5" />
              {sentToFsrs ? "Enviado a FSRS" : "Enviar a FSRS"}
            </button>
          )}
        </div>
      )}
    </section>
  );
}
