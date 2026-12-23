import { useCallback, useEffect, useRef, useState } from 'react';
import {
  getAudioCurrentTime,
  playMetronomeClick,
  STOP_ALL_AUDIO_EVENT,
} from '../lib/audio';

export interface UseMetronomeOptions {
  initialBpm?: number;
  beatsPerBar?: number;
  gainLevel?: number;
  onBeat?: (beatIndex: number, scheduledTime?: number) => void;
}

export interface UseMetronomeReturn {
  bpm: number;
  setBpm: (next: number) => void;
  beatsPerBar: number;
  setBeatsPerBar: (next: number) => void;
  isRunning: boolean;
  currentBeat: number;
  start: () => void;
  stop: () => void;
  toggle: () => void;
}

const MIN_BPM = 30;
const MAX_BPM = 260;
const LOOKAHEAD_MS = 25;
const SCHEDULE_AHEAD_SEC = 0.1;

function clampBpm(value: number): number {
  if (!Number.isFinite(value)) return 90;
  return Math.max(MIN_BPM, Math.min(MAX_BPM, Math.round(value)));
}

export function useMetronome(
  initialBpmOrOptions: number | UseMetronomeOptions = 90,
  beatsPerBarArg = 4
): UseMetronomeReturn {
  const opts: UseMetronomeOptions =
    typeof initialBpmOrOptions === 'number'
      ? { initialBpm: initialBpmOrOptions, beatsPerBar: beatsPerBarArg }
      : initialBpmOrOptions;

  const [bpm, setBpmState] = useState<number>(() => clampBpm(opts.initialBpm ?? 90));
  const [beatsPerBar, setBeatsPerBarState] = useState<number>(() =>
    Math.max(1, Math.min(16, Math.round(opts.beatsPerBar ?? 4)))
  );
  const [isRunning, setIsRunning] = useState(false);
  const [currentBeat, setCurrentBeat] = useState(-1);

  const bpmRef = useRef(bpm);
  const beatsPerBarRef = useRef(beatsPerBar);
  const gainRef = useRef(opts.gainLevel ?? 0.22);
  const onBeatRef = useRef(opts.onBeat);
  const timerRef = useRef<number | null>(null);
  const uiTimersRef = useRef<number[]>([]);
  const nextNoteTimeRef = useRef<number>(0);
  const nextBeatIndexRef = useRef<number>(0);
  const isRunningRef = useRef(false);

  useEffect(() => {
    bpmRef.current = bpm;
  }, [bpm]);

  useEffect(() => {
    beatsPerBarRef.current = beatsPerBar;
  }, [beatsPerBar]);

  useEffect(() => {
    gainRef.current = opts.gainLevel ?? 0.22;
  }, [opts.gainLevel]);

  useEffect(() => {
    onBeatRef.current = opts.onBeat;
  }, [opts.onBeat]);

  const clearTimers = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (uiTimersRef.current.length > 0) {
      for (const id of uiTimersRef.current) {
        window.clearTimeout(id);
      }
      uiTimersRef.current = [];
    }
  }, []);

  const stop = useCallback(() => {
    isRunningRef.current = false;
    clearTimers();
    setIsRunning(false);
    setCurrentBeat(-1);
    nextBeatIndexRef.current = 0;
  }, [clearTimers]);

  const scheduleBeat = useCallback((beatIdx: number, scheduledTime?: number, delayMs = 0) => {
    const isAccent = beatIdx === 0;
    playMetronomeClick(isAccent, gainRef.current, scheduledTime);
    if (onBeatRef.current) {
      onBeatRef.current(beatIdx, scheduledTime);
    }
    const tid = window.setTimeout(() => {
      if (isRunningRef.current) {
        setCurrentBeat(beatIdx);
      }
      uiTimersRef.current = uiTimersRef.current.filter((id) => id !== tid);
    }, Math.max(0, delayMs));
    uiTimersRef.current.push(tid);
  }, []);

  const start = useCallback(() => {
    clearTimers();
    isRunningRef.current = true;
    nextBeatIndexRef.current = 0;
    setIsRunning(true);

    const nowAudio = getAudioCurrentTime();
    if (nowAudio !== null) {
      nextNoteTimeRef.current = nowAudio + 0.03;
      const tick = () => {
        if (!isRunningRef.current) return;
        const curr = getAudioCurrentTime();
        if (curr === null) return;
        while (nextNoteTimeRef.current < curr + SCHEDULE_AHEAD_SEC) {
          const beatIdx = nextBeatIndexRef.current;
          const delayMs = (nextNoteTimeRef.current - curr) * 1000;
          scheduleBeat(beatIdx, nextNoteTimeRef.current, delayMs);
          const secondsPerBeat = 60 / bpmRef.current;
          nextNoteTimeRef.current += secondsPerBeat;
          nextBeatIndexRef.current = (beatIdx + 1) % beatsPerBarRef.current;
        }
      };
      tick();
      timerRef.current = window.setInterval(tick, LOOKAHEAD_MS);
    } else {
      let lastBeatAt = performance.now();
      scheduleBeat(0, undefined, 0);
      nextBeatIndexRef.current = 1 % beatsPerBarRef.current;
      timerRef.current = window.setInterval(() => {
        if (!isRunningRef.current) return;
        const now = performance.now();
        const intervalMs = 60000 / bpmRef.current;
        if (now - lastBeatAt >= intervalMs) {
          lastBeatAt = now;
          const beatIdx = nextBeatIndexRef.current;
          scheduleBeat(beatIdx, undefined, 0);
          nextBeatIndexRef.current = (beatIdx + 1) % beatsPerBarRef.current;
        }
      }, LOOKAHEAD_MS);
    }
  }, [clearTimers, scheduleBeat]);

  const toggle = useCallback(() => {
    if (isRunningRef.current) {
      stop();
    } else {
      start();
    }
  }, [start, stop]);

  const setBpm = useCallback((next: number) => {
    const clamped = clampBpm(next);
    bpmRef.current = clamped;
    setBpmState(clamped);
  }, []);

  const setBeatsPerBar = useCallback((next: number) => {
    const clamped = Math.max(1, Math.min(16, Math.round(next)));
    beatsPerBarRef.current = clamped;
    setBeatsPerBarState(clamped);
    if (nextBeatIndexRef.current >= clamped) {
      nextBeatIndexRef.current = 0;
    }
  }, []);

  useEffect(() => {
    const onStopAll = () => {
      if (isRunningRef.current) {
        stop();
      }
    };
    window.addEventListener(STOP_ALL_AUDIO_EVENT, onStopAll);
    return () => {
      window.removeEventListener(STOP_ALL_AUDIO_EVENT, onStopAll);
      isRunningRef.current = false;
      clearTimers();
    };
  }, [clearTimers, stop]);

  return {
    bpm,
    setBpm,
    beatsPerBar,
    setBeatsPerBar,
    isRunning,
    currentBeat,
    start,
    stop,
    toggle,
  };
}
