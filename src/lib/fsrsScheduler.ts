export type FsrsRating = 1 | 2 | 3 | 4; // 1: Otra vez, 2: Difícil, 3: Bien, 4: Fácil

export interface FsrsCard {
  id: string;
  topic: string;
  keyName: string;
  category: "armonía" | "melodía" | "oído" | "ritmo";
  stability: number;   // days until retention drops to ~90%
  difficulty: number;  // 1..10
  reps: number;
  lapses: number;
  lastReviewISO: string;
  dueISO: string;
}

export function todayISO(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export function addDaysISO(baseISO: string, days: number): string {
  const [y, m, d] = baseISO.split("-").map(Number);
  const dt = new Date(y, (m || 1) - 1, d || 1);
  dt.setDate(dt.getDate() + Math.round(days));
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, "0")}-${String(dt.getDate()).padStart(2, "0")}`;
}

export function daysBetweenISO(fromISO: string, toISO: string): number {
  const a = new Date(`${fromISO}T00:00:00`).getTime();
  const b = new Date(`${toISO}T00:00:00`).getTime();
  if (!Number.isFinite(a) || !Number.isFinite(b)) return 0;
  return Math.max(0, Math.round((b - a) / 86400000));
}

/** FSRS-inspired power-law forgetting curve: R(t, S) = (1 + t / (9 * S))^(-1) */
export function computeRetrievability(card: FsrsCard, nowISO = todayISO()): number {
  if (card.reps === 0 || card.stability <= 0) return 0;
  const elapsed = daysBetweenISO(card.lastReviewISO, nowISO);
  return 1 / (1 + elapsed / (9 * card.stability));
}

export function previewNextIntervalDays(card: FsrsCard, rating: FsrsRating): number {
  const next = reviewFsrsCard(card, rating, todayISO());
  return Math.max(0, daysBetweenISO(todayISO(), next.dueISO));
}

export function reviewFsrsCard(card: FsrsCard, rating: FsrsRating, nowISO = todayISO()): FsrsCard {
  const dDelta = rating === 1 ? 1.1 : rating === 2 ? 0.35 : rating === 3 ? -0.1 : -0.6;
  const difficulty = Math.max(1, Math.min(10, Math.round((card.difficulty + dDelta) * 10) / 10));

  let stability = card.stability;
  if (card.reps === 0) {
    stability = rating === 1 ? 0.5 : rating === 2 ? 1.2 : rating === 3 ? 2.5 : 5;
  } else if (rating === 1) {
    stability = Math.max(0.5, Math.round(stability * 0.35 * 10) / 10);
  } else {
    const factor =
      rating === 2 ? 1.25 : rating === 3 ? 2.15 - (difficulty - 5) * 0.08 : 2.95 - (difficulty - 5) * 0.1;
    stability = Math.max(1, Math.round(stability * Math.max(1.15, factor) * 10) / 10);
  }

  const nextDays = rating === 1 ? 0 : Math.max(1, Math.round(stability));

  return {
    ...card,
    stability,
    difficulty,
    reps: card.reps + 1,
    lapses: card.lapses + (rating === 1 ? 1 : 0),
    lastReviewISO: nowISO,
    dueISO: addDaysISO(nowISO, nextDays)
  };
}

export const DEFAULT_FSRS_DECK: FsrsCard[] = [
  {
    id: "ii_v_i::Bb",
    topic: "II–V–I Mayor (Rootless A/B)",
    keyName: "Bb",
    category: "armonía",
    stability: 1.5,
    difficulty: 5.0,
    reps: 1,
    lapses: 0,
    lastReviewISO: addDaysISO(todayISO(), -2),
    dueISO: todayISO()
  },
  {
    id: "tritone::Eb",
    topic: "Sustitución Tritonal (Levine)",
    keyName: "Eb",
    category: "armonía",
    stability: 1.0,
    difficulty: 6.2,
    reps: 0,
    lapses: 0,
    lastReviewISO: todayISO(),
    dueISO: todayISO()
  },
  {
    id: "bergonzi::F",
    topic: "Celda Bergonzi 1–2–3–5",
    keyName: "F",
    category: "melodía",
    stability: 2.0,
    difficulty: 4.5,
    reps: 1,
    lapses: 0,
    lastReviewISO: addDaysISO(todayISO(), -3),
    dueISO: addDaysISO(todayISO(), -1)
  },
  {
    id: "bh_6dim::Ab",
    topic: "Escala 6ª Disminuida (Barry Harris)",
    keyName: "Ab",
    category: "melodía",
    stability: 1.0,
    difficulty: 6.8,
    reps: 0,
    lapses: 0,
    lastReviewISO: todayISO(),
    dueISO: todayISO()
  },
  {
    id: "ear_7b9::C",
    topic: "Reconocer 7♭9 vs 7♯11",
    keyName: "C",
    category: "oído",
    stability: 2.5,
    difficulty: 5.4,
    reps: 2,
    lapses: 0,
    lastReviewISO: addDaysISO(todayISO(), -3),
    dueISO: todayISO()
  },
  {
    id: "clave_son::4/4",
    topic: "Clave de Son 3-2 + Pulso interno",
    keyName: "4/4",
    category: "ritmo",
    stability: 3.0,
    difficulty: 4.8,
    reps: 1,
    lapses: 0,
    lastReviewISO: addDaysISO(todayISO(), -4),
    dueISO: addDaysISO(todayISO(), -1)
  },
  {
    id: "drop2_sets::G",
    topic: "Drop 2 guitarra (Set 1-2-3-4)",
    keyName: "G",
    category: "armonía",
    stability: 1.2,
    difficulty: 6.0,
    reps: 0,
    lapses: 0,
    lastReviewISO: todayISO(),
    dueISO: todayISO()
  }
];
