import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { playChord, STOP_ALL_AUDIO_EVENT } from "../lib/audio";
import type { ScoreTimemapEvent } from "../lib/musicXmlCodec";

export interface LoopRange {
  startBar: number;
  endBar: number;
}

export interface UseScorePlaybackOptions {
  events: ScoreTimemapEvent[];
  bpm: number;
  loop?: boolean;
  loopRange?: LoopRange | null;
  onActiveEventChange?: (ev: ScoreTimemapEvent | null) => void;
  onPlayEvent?: (ev: ScoreTimemapEvent, durationSec: number) => void;
  autoAccelerate?: boolean;
  accelStepBpm?: number;
  accelEveryLoops?: number;
  accelMaxBpm?: number;
  onBpmChange?: (nextBpm: number) => void;
  onLoopComplete?: (loopCount: number, nextBpm: number) => void;
}

export function useScorePlayback({
  events,
  bpm,
  loop = true,
  loopRange = null,
  onActiveEventChange,
  onPlayEvent,
  autoAccelerate = false,
  accelStepBpm = 4,
  accelEveryLoops = 2,
  accelMaxBpm = 200,
  onBpmChange,
  onLoopComplete,
}: UseScorePlaybackOptions) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [activeEventId, setActiveEventId] = useState<string | null>(null);
  const [loopCount, setLoopCount] = useState(0);

  const rafRef = useRef<number | null>(null);
  const lastPerfRef = useRef<number>(0);
  const accumBeatsRef = useRef<number>(0);
  const lastFiredIdRef = useRef<string | null>(null);
  const loopCountRef = useRef<number>(0);
  const bpmRef = useRef(bpm);
  const loopRef = useRef(loop);
  const onChangeRef = useRef(onActiveEventChange);
  const onPlayEventRef = useRef(onPlayEvent);
  const autoAccelRef = useRef(autoAccelerate);
  const accelStepRef = useRef(accelStepBpm);
  const accelEveryRef = useRef(Math.max(1, accelEveryLoops));
  const accelMaxRef = useRef(accelMaxBpm);
  const onBpmChangeRef = useRef(onBpmChange);
  const onLoopCompleteRef = useRef(onLoopComplete);
  const ignoreNextGlobalStopRef = useRef(false);

  useEffect(() => {
    bpmRef.current = bpm;
  }, [bpm]);
  useEffect(() => {
    loopRef.current = loop;
  }, [loop]);
  useEffect(() => {
    onChangeRef.current = onActiveEventChange;
  }, [onActiveEventChange]);
  useEffect(() => {
    onPlayEventRef.current = onPlayEvent;
  }, [onPlayEvent]);
  useEffect(() => {
    autoAccelRef.current = autoAccelerate;
    accelStepRef.current = accelStepBpm;
    accelEveryRef.current = Math.max(1, accelEveryLoops);
    accelMaxRef.current = accelMaxBpm;
    onBpmChangeRef.current = onBpmChange;
    onLoopCompleteRef.current = onLoopComplete;
  }, [autoAccelerate, accelStepBpm, accelEveryLoops, accelMaxBpm, onBpmChange, onLoopComplete]);

  const playable = useMemo(() => {
    const filtered = loopRange
      ? events.filter((ev) => ev.barIndex >= loopRange.startBar && ev.barIndex <= loopRange.endBar)
      : events;
    if (filtered.length === 0) return { list: [] as ScoreTimemapEvent[], startBeat: 0, totalBeats: 4 };
    const startBeat = filtered[0].beatStart;
    const last = filtered[filtered.length - 1];
    const totalBeats = Math.max(0.5, last.beatStart + last.durationBeats - startBeat);
    return { list: filtered, startBeat, totalBeats };
  }, [events, loopRange]);

  const playableRef = useRef(playable);
  useEffect(() => {
    playableRef.current = playable;
  }, [playable]);

  const stop = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    setIsPlaying(false);
    setActiveEventId(null);
    lastFiredIdRef.current = null;
    accumBeatsRef.current = 0;
    loopCountRef.current = 0;
    setLoopCount(0);
    onChangeRef.current?.(null);
  }, []);

  // Listen to global STOP_ALL_AUDIO_EVENT so TopBar Stop / route changes halt playback immediately
  useEffect(() => {
    const onGlobalStop = () => {
      if (ignoreNextGlobalStopRef.current) return;
      if (rafRef.current !== null) {
        stop();
      }
    };
    window.addEventListener(STOP_ALL_AUDIO_EVENT, onGlobalStop);
    return () => window.removeEventListener(STOP_ALL_AUDIO_EVENT, onGlobalStop);
  }, [stop]);

  const start = useCallback(() => {
    if (playableRef.current.list.length === 0) return;
    stop();
    setIsPlaying(true);
    lastPerfRef.current = performance.now();
    accumBeatsRef.current = 0;
    loopCountRef.current = 0;
    setLoopCount(0);
    lastFiredIdRef.current = null;

    const tick = () => {
      const { list, startBeat, totalBeats } = playableRef.current;
      if (list.length === 0) {
        stop();
        return;
      }

      const now = performance.now();
      const dtSec = Math.max(0, (now - lastPerfRef.current) / 1000);
      lastPerfRef.current = now;

      accumBeatsRef.current += dtSec * (bpmRef.current / 60);

      // Single-pass mode: stop cleanly after completing the full score duration
      if (!loopRef.current && accumBeatsRef.current >= totalBeats) {
        stop();
        return;
      }

      const completedLoops = Math.floor(accumBeatsRef.current / totalBeats);
      if (completedLoops > loopCountRef.current) {
        loopCountRef.current = completedLoops;
        // Reset lastFiredId so a 1-event score re-triggers cleanly on loop wrap
        lastFiredIdRef.current = null;
        let nextBpm = bpmRef.current;
        if (
          autoAccelRef.current &&
          completedLoops % accelEveryRef.current === 0 &&
          bpmRef.current < accelMaxRef.current
        ) {
          nextBpm = Math.min(accelMaxRef.current, Math.round(bpmRef.current + accelStepRef.current));
          bpmRef.current = nextBpm;
          onBpmChangeRef.current?.(nextBpm);
        }
        setLoopCount(completedLoops);
        onLoopCompleteRef.current?.(completedLoops, nextBpm);
      }

      const localBeat = accumBeatsRef.current % totalBeats;
      const targetBeat = startBeat + localBeat;

      // Locate active event
      let found: ScoreTimemapEvent | null = null;
      for (let i = 0; i < list.length; i++) {
        const ev = list[i];
        if (targetBeat >= ev.beatStart && targetBeat < ev.beatStart + ev.durationBeats) {
          found = ev;
          break;
        }
      }

      if (found && found.id !== lastFiredIdRef.current) {
        lastFiredIdRef.current = found.id;
        setActiveEventId(found.id);
        onChangeRef.current?.(found);
        const durSec = Math.max(0.18, ((found.durationBeats * 60) / bpmRef.current) * 0.94);
        if (onPlayEventRef.current) {
          onPlayEventRef.current(found, durSec);
        } else if (!found.isRest && found.concertMidis.length > 0) {
          playChord(found.concertMidis, durSec, 0.008);
        }
      }

      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
  }, [stop]);

  useEffect(() => {
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  return {
    isPlaying,
    activeEventId,
    loopCount,
    start,
    stop,
    toggle: () => (isPlaying ? stop() : start()),
    ignoreNextGlobalStopRef,
  };
}
