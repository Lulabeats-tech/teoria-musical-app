export type TimingVerdict = "exacto" | "adelantado" | "atrasado";

export interface TimingFeedback {
  deltaMs: number; // Negative = rushing (adelantado), Positive = dragging (atrasado)
  verdict: TimingVerdict;
  score: number; // 0..100
  timestamp: number;
}

export interface TimingStats {
  count: number;
  meanAbsMs: number;
  biasMs: number; // average signed offset
  accuracyPct: number;
}

export function evaluateHitOffset(
  hitAudioTime: number,
  scheduledBeatTimes: number[],
  latencyOffsetMs = 0,
  perfectWindowMs = 15,
  goodWindowMs = 35
): TimingFeedback | null {
  if (scheduledBeatTimes.length === 0) return null;

  let closestBeat = scheduledBeatTimes[0];
  let minAbs = Infinity;
  for (const bt of scheduledBeatTimes) {
    const abs = Math.abs(hitAudioTime - bt);
    if (abs < minAbs) {
      minAbs = abs;
      closestBeat = bt;
    }
  }

  const rawDeltaMs = (hitAudioTime - closestBeat) * 1000 - latencyOffsetMs;
  const clampedMs = Math.max(-180, Math.min(180, rawDeltaMs));
  const absDelta = Math.abs(clampedMs);

  const verdict: TimingVerdict =
    absDelta <= perfectWindowMs ? "exacto" : clampedMs < 0 ? "adelantado" : "atrasado";

  const score = Math.max(0, Math.round(100 - (absDelta / (goodWindowMs * 2.6)) * 100));

  return {
    deltaMs: Math.round(clampedMs),
    verdict,
    score,
    timestamp: Date.now()
  };
}

export function computeTimingStats(history: TimingFeedback[]): TimingStats {
  if (history.length === 0) {
    return { count: 0, meanAbsMs: 0, biasMs: 0, accuracyPct: 0 };
  }
  const sumAbs = history.reduce((acc, h) => acc + Math.abs(h.deltaMs), 0);
  const sumSigned = history.reduce((acc, h) => acc + h.deltaMs, 0);
  const sumScore = history.reduce((acc, h) => acc + h.score, 0);

  return {
    count: history.length,
    meanAbsMs: Math.round(sumAbs / history.length),
    biasMs: Math.round(sumSigned / history.length),
    accuracyPct: Math.round(sumScore / history.length)
  };
}
