import { STORAGE_KEYS } from "./storage";

export interface AdaptiveWeightEntry {
  id: string;
  label: string;
  scope: "dictado" | "rcs" | "corporal" | "tap";
  attempts: number;
  errors: number;
  weight: number; // 1.0 = normal, 2.0..3.0 = high reinforcement priority
  lastUpdated: number;
}

export type AdaptiveWeightsMap = Record<string, AdaptiveWeightEntry>;

export function loadAdaptiveWeights(): AdaptiveWeightsMap {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.ADAPTIVE_RHYTHM_WEIGHTS);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" ? (parsed as AdaptiveWeightsMap) : {};
  } catch {
    return {};
  }
}

export function saveAdaptiveWeights(map: AdaptiveWeightsMap): void {
  try {
    localStorage.setItem(STORAGE_KEYS.ADAPTIVE_RHYTHM_WEIGHTS, JSON.stringify(map));
  } catch {
    // Ignore quota errors
  }
}

export function recordAdaptiveAttempt(
  map: AdaptiveWeightsMap,
  params: {
    id: string;
    label: string;
    scope: AdaptiveWeightEntry["scope"];
    isCorrect: boolean;
  }
): AdaptiveWeightsMap {
  const key = `${params.scope}:${params.id}`;
  const prev = map[key];
  const attempts = (prev?.attempts ?? 0) + 1;
  const errors = (prev?.errors ?? 0) + (params.isCorrect ? 0 : 1);
  const prevWeight = prev?.weight ?? 1;

  // On miss, boost weight sharply toward 2x-3x; on hit, decay gradually back to 1x
  const nextWeight = params.isCorrect
    ? Math.max(1, Number((prevWeight - 0.5).toFixed(1)))
    : Math.min(3, prevWeight < 2 ? 2 : 3);

  const next: AdaptiveWeightsMap = {
    ...map,
    [key]: {
      id: params.id,
      label: params.label,
      scope: params.scope,
      attempts,
      errors,
      weight: nextWeight,
      lastUpdated: Date.now()
    }
  };
  saveAdaptiveWeights(next);
  return next;
}

export function getWeakItems(
  map: AdaptiveWeightsMap,
  scope: AdaptiveWeightEntry["scope"],
  limit = 4
): AdaptiveWeightEntry[] {
  return Object.values(map)
    .filter((entry) => entry.scope === scope && entry.weight > 1)
    .sort((a, b) => b.weight - a.weight || b.errors - a.errors)
    .slice(0, limit);
}

export function pickWeightedItem<T>(
  items: T[],
  map: AdaptiveWeightsMap,
  scope: AdaptiveWeightEntry["scope"],
  getId: (item: T) => string,
  excludeId?: string
): T {
  const pool =
    excludeId && items.length > 1 ? items.filter((item) => getId(item) !== excludeId) : items;
  if (pool.length === 0) return items[0];

  const weights = pool.map((item) => {
    const entry = map[`${scope}:${getId(item)}`];
    return entry ? Math.max(1, entry.weight) : 1;
  });
  const total = weights.reduce((acc, w) => acc + w, 0);
  let r = Math.random() * total;
  for (let i = 0; i < pool.length; i++) {
    r -= weights[i];
    if (r <= 0) return pool[i];
  }
  return pool[pool.length - 1];
}

export const AUTO_UNLOCK_ACCURACY_PCT = 85;
