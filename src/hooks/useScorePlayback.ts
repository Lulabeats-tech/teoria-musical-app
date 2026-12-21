import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { playChord } from "../lib/audio";
import type { ScoreTimemapEvent } from "../lib/musicXmlCodec";

export interface LoopRange {
  startBar: number;
  endBar: number;
}

export interface UseScorePlaybackOptions {
  events: ScoreTimemapEvent[];
  bpm: number;
  loopRange?: LoopRange | null;
  onActiveEventChange?: (ev: ScoreTimemapEvent | null) => void;
}

export function useScorePlayback({
  events,
  bpm,
  loopRange = null,
  onActiveEventChange
}: UseScorePlaybackOptions) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [activeEventId, setActiveEventId] = useState<string | null>(null);

  const rafRef = useRef<number | null>(null);
  const startPerfRef = useRef<number>(0);
  const lastFiredIdRef = useRef<string | null>(null);
  const bpmRef = useRef(bpm);
  const onChangeRef = useRef(onActiveEventChange);

  useEffect(() => {
    bpmRef.current = bpm;
  }, [bpm]);
  useEffect(() => {
    onChangeRef.current = onActiveEventChange;
  }, [onActiveEventChange]);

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
    onChangeRef.current?.(null);
  }, []);

  const start = useCallback(() => {
    if (playableRef.current.list.length === 0) return;
    stop();
    setIsPlaying(true);
    startPerfRef.current = performance.now();
    lastFiredIdRef.current = null;

    const tick = () => {
      const { list, startBeat, totalBeats } = playableRef.current;
      if (list.length === 0) return;

      const elapsedBeats = ((performance.now() - startPerfRef.current) / 1000) * (bpmRef.current / 60);
      const localBeat = elapsedBeats % totalBeats;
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
        if (!found.isRest && found.concertMidis.length > 0) {
          const durSec = Math.max(0.18, (found.durationBeats * 60) / bpmRef.current * 0.94);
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
    start,
    stop,
    toggle: () => (isPlaying ? stop() : start())
  };
}
