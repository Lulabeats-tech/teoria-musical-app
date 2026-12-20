// Local storage helpers for study progress, personal notes, routines, spaced repetition, key mastery, custom cells, and JSON backup

export interface EarItemStat {
  ok: number;
  total: number;
}

export interface EarStats {
  correct: number;
  total: number;
  streak: number;
  bestStreak: number;
  byId: Record<string, EarItemStat>;
}

export interface SpacedItem {
  box: number; // 1..5 (1d, 3d, 7d, 14d, 30d)
  nextDate: string; // YYYY-MM-DD
  lastResult?: "ok" | "fail";
}

export interface CustomCell {
  id: string;
  label: string;
  formula: string;
  semitones: number[]; // relative to root (e.g. [0, 2, 4, 7])
  desc: string;
}

export interface CustomProgressionChord {
  degree: string;
  suffix: string;
  rootOffset: number;
  voicing: number[];
  beats: number;
}

export interface CustomProgression {
  id: string;
  label: string;
  desc: string;
  chords: CustomProgressionChord[];
}

export type RoutineModeTab = "plan" | "integral" | "rapida";

export interface RoutineState {
  activeTab: RoutineModeTab;
  cycleDay: number; // 0..3 rotating 3 keys per day along Circle of Fourths
  streakDays: number;
  lastPracticeDate: string | null; // YYYY-MM-DD
  completedTodayDate: string | null; // YYYY-MM-DD
  completedTodayIds: string[];
  materialLevels: Record<string, number>;
  materialDays: Record<string, number>;
  activeMaterials: Record<string, boolean>;
  spacedReview: Record<string, SpacedItem>;
  integralShortMode: boolean;
  weeklyGoalMinutes: number;
  weeklyGoalDays: number;
  level7Seeded?: boolean;
}

export interface StudyProgress {
  completed: string[];
  bookmarked: string[];
  lastSectionId: string | null;
  earStats: EarStats;
  notes: Record<string, string>;
  keyMastery: Record<string, number[]>; // materialId -> mastered pitch classes (0..11)
  weeklyMinutes: Record<string, number>; // YYYY-MM-DD -> minutes practiced
  customCells: CustomCell[];
  customProgressions: CustomProgression[];
  routineState: RoutineState;
}

const STORAGE_KEY = "teoria_musical_progress_v1";

export function todayISO(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function addDaysISO(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export const LEVEL7_SEED_MATERIAL_ID = "escala_mayor_menores";
export const LEVEL7_SEED_LEVEL = 7;

export const DEFAULT_ROUTINE_STATE: RoutineState = {
  activeTab: "plan",
  cycleDay: 0,
  streakDays: 0,
  lastPracticeDate: null,
  completedTodayDate: null,
  completedTodayIds: [],
  materialLevels: {
    [LEVEL7_SEED_MATERIAL_ID]: LEVEL7_SEED_LEVEL
  },
  materialDays: {
    [LEVEL7_SEED_MATERIAL_ID]: 6
  },
  activeMaterials: {},
  spacedReview: {},
  integralShortMode: false,
  weeklyGoalMinutes: 150,
  weeklyGoalDays: 5,
  level7Seeded: true
};

export function applyLevel7Snapshot(prev: RoutineState): RoutineState {
  return {
    ...prev,
    materialLevels: {
      ...prev.materialLevels,
      [LEVEL7_SEED_MATERIAL_ID]: Math.max(prev.materialLevels[LEVEL7_SEED_MATERIAL_ID] ?? 1, LEVEL7_SEED_LEVEL)
    },
    materialDays: {
      ...prev.materialDays,
      [LEVEL7_SEED_MATERIAL_ID]: Math.max(prev.materialDays[LEVEL7_SEED_MATERIAL_ID] ?? 0, 6)
    },
    activeMaterials: {
      ...prev.activeMaterials,
      [LEVEL7_SEED_MATERIAL_ID]: true
    },
    level7Seeded: true
  };
}

export const DEFAULT_PROGRESS: StudyProgress = {
  completed: [],
  bookmarked: [],
  lastSectionId: null,
  earStats: { correct: 0, total: 0, streak: 0, bestStreak: 0, byId: {} },
  notes: {},
  keyMastery: {},
  weeklyMinutes: {},
  customCells: [],
  customProgressions: [],
  routineState: DEFAULT_ROUTINE_STATE
};

function sanitizeEarStats(raw: unknown): EarStats {
  if (!raw || typeof raw !== "object") {
    return { correct: 0, total: 0, streak: 0, bestStreak: 0, byId: {} };
  }
  const e = raw as Partial<EarStats>;
  const byId: Record<string, EarItemStat> = {};
  if (e.byId && typeof e.byId === "object") {
    for (const [k, v] of Object.entries(e.byId)) {
      if (v && typeof v === "object" && typeof v.ok === "number" && typeof v.total === "number") {
        byId[k] = { ok: Math.max(0, Math.floor(v.ok)), total: Math.max(0, Math.floor(v.total)) };
      }
    }
  }
  return {
    correct: typeof e.correct === "number" ? Math.max(0, Math.floor(e.correct)) : 0,
    total: typeof e.total === "number" ? Math.max(0, Math.floor(e.total)) : 0,
    streak: typeof e.streak === "number" ? Math.max(0, Math.floor(e.streak)) : 0,
    bestStreak: typeof e.bestStreak === "number" ? Math.max(0, Math.floor(e.bestStreak)) : 0,
    byId
  };
}

function sanitizeKeyMastery(raw: unknown): Record<string, number[]> {
  if (!raw || typeof raw !== "object") return {};
  const out: Record<string, number[]> = {};
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    if (Array.isArray(v)) {
      out[k] = Array.from(
        new Set(v.filter((n): n is number => typeof n === "number" && Number.isInteger(n) && n >= 0 && n <= 11))
      );
    }
  }
  return out;
}

function sanitizeWeeklyMinutes(raw: unknown): Record<string, number> {
  if (!raw || typeof raw !== "object") return {};
  const out: Record<string, number> = {};
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    if (/^\d{4}-\d{2}-\d{2}$/.test(k) && typeof v === "number" && Number.isFinite(v) && v >= 0) {
      out[k] = Math.min(600, Math.round(v));
    }
  }
  return out;
}

function sanitizeCustomCells(raw: unknown): CustomCell[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((c): c is CustomCell => Boolean(c && typeof c === "object" && typeof (c as CustomCell).id === "string" && typeof (c as CustomCell).label === "string" && Array.isArray((c as CustomCell).semitones)))
    .map((c) => ({
      id: c.id.slice(0, 64),
      label: c.label.slice(0, 80),
      formula: typeof c.formula === "string" ? c.formula.slice(0, 80) : "",
      semitones: c.semitones.filter((n) => typeof n === "number" && Number.isFinite(n)).slice(0, 12),
      desc: typeof c.desc === "string" ? c.desc.slice(0, 200) : ""
    }))
    .filter((c) => c.semitones.length > 0)
    .slice(0, 40);
}

function sanitizeCustomProgressions(raw: unknown): CustomProgression[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((p): p is CustomProgression => Boolean(p && typeof p === "object" && typeof (p as CustomProgression).id === "string" && typeof (p as CustomProgression).label === "string" && Array.isArray((p as CustomProgression).chords)))
    .map((p) => ({
      id: p.id.slice(0, 64),
      label: p.label.slice(0, 80),
      desc: typeof p.desc === "string" ? p.desc.slice(0, 200) : "",
      chords: p.chords
        .filter((ch) => ch && typeof ch.degree === "string" && Array.isArray(ch.voicing))
        .slice(0, 12)
        .map((ch) => ({
          degree: ch.degree.slice(0, 16),
          suffix: typeof ch.suffix === "string" ? ch.suffix.slice(0, 16) : "",
          rootOffset: typeof ch.rootOffset === "number" ? ((Math.round(ch.rootOffset) % 12) + 12) % 12 : 0,
          voicing: ch.voicing.filter((n) => typeof n === "number" && Number.isFinite(n)).slice(0, 6),
          beats: typeof ch.beats === "number" ? Math.max(1, Math.min(16, Math.round(ch.beats))) : 4
        }))
    }))
    .filter((p) => p.chords.length > 0)
    .slice(0, 24);
}

function sanitizeRoutineState(raw: unknown): RoutineState {
  if (!raw || typeof raw !== "object") return { ...DEFAULT_ROUTINE_STATE };
  const r = raw as Partial<RoutineState>;
  const today = todayISO();
  const isSameDay = r.completedTodayDate === today;
  const activeTab: RoutineModeTab =
    r.activeTab === "plan" || r.activeTab === "integral" || r.activeTab === "rapida"
      ? r.activeTab
      : "plan";

  const baseLevels =
    r.materialLevels && typeof r.materialLevels === "object"
      ? { ...(r.materialLevels as Record<string, number>) }
      : {};
  const baseDays =
    r.materialDays && typeof r.materialDays === "object"
      ? { ...(r.materialDays as Record<string, number>) }
      : {};
  const shouldSeedLevel7 = !r.level7Seeded && (baseLevels[LEVEL7_SEED_MATERIAL_ID] ?? 1) < LEVEL7_SEED_LEVEL;
  if (shouldSeedLevel7) {
    baseLevels[LEVEL7_SEED_MATERIAL_ID] = LEVEL7_SEED_LEVEL;
    baseDays[LEVEL7_SEED_MATERIAL_ID] = Math.max(baseDays[LEVEL7_SEED_MATERIAL_ID] ?? 0, 6);
  }

  return {
    activeTab,
    cycleDay: typeof r.cycleDay === "number" && Number.isFinite(r.cycleDay) ? Math.abs(Math.floor(r.cycleDay)) % 4 : 0,
    streakDays: typeof r.streakDays === "number" && Number.isFinite(r.streakDays) ? Math.max(0, Math.floor(r.streakDays)) : 0,
    lastPracticeDate: typeof r.lastPracticeDate === "string" ? r.lastPracticeDate : null,
    completedTodayDate: isSameDay ? r.completedTodayDate ?? today : today,
    completedTodayIds: isSameDay && Array.isArray(r.completedTodayIds) ? r.completedTodayIds.filter((x) => typeof x === "string") : [],
    materialLevels: baseLevels,
    materialDays: baseDays,
    activeMaterials: r.activeMaterials && typeof r.activeMaterials === "object" ? (r.activeMaterials as Record<string, boolean>) : {},
    spacedReview: r.spacedReview && typeof r.spacedReview === "object" ? (r.spacedReview as Record<string, SpacedItem>) : {},
    integralShortMode: Boolean(r.integralShortMode),
    weeklyGoalMinutes:
      typeof r.weeklyGoalMinutes === "number" && Number.isFinite(r.weeklyGoalMinutes)
        ? Math.max(20, Math.min(1200, Math.round(r.weeklyGoalMinutes)))
        : 150,
    weeklyGoalDays:
      typeof r.weeklyGoalDays === "number" && Number.isFinite(r.weeklyGoalDays)
        ? Math.max(1, Math.min(7, Math.round(r.weeklyGoalDays)))
        : 5,
    level7Seeded: true
  };
}

export function loadProgress(): StudyProgress {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_PROGRESS;
    const parsed = JSON.parse(raw) as Partial<StudyProgress>;
    return {
      completed: Array.isArray(parsed.completed) ? parsed.completed.filter((x) => typeof x === "string") : [],
      bookmarked: Array.isArray(parsed.bookmarked) ? parsed.bookmarked.filter((x) => typeof x === "string") : [],
      lastSectionId: typeof parsed.lastSectionId === "string" ? parsed.lastSectionId : null,
      earStats: sanitizeEarStats(parsed.earStats),
      notes: parsed.notes && typeof parsed.notes === "object" ? (parsed.notes as Record<string, string>) : {},
      keyMastery: sanitizeKeyMastery(parsed.keyMastery),
      weeklyMinutes: sanitizeWeeklyMinutes(parsed.weeklyMinutes),
      customCells: sanitizeCustomCells(parsed.customCells),
      customProgressions: sanitizeCustomProgressions(parsed.customProgressions),
      routineState: sanitizeRoutineState(parsed.routineState)
    };
  } catch {
    return DEFAULT_PROGRESS;
  }
}

export function saveProgress(progress: StudyProgress): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // Ignore storage quota errors silently
  }
}

export function exportProgressJSON(progress: StudyProgress): string {
  return JSON.stringify(
    {
      version: 3,
      exportedAt: new Date().toISOString(),
      progress
    },
    null,
    2
  );
}

export function parseImportedProgress(raw: string): StudyProgress | null {
  try {
    const parsed = JSON.parse(raw) as { progress?: Partial<StudyProgress> } & Partial<StudyProgress>;
    const src = parsed.progress && typeof parsed.progress === "object" ? parsed.progress : parsed;
    if (!src || typeof src !== "object") return null;
    if (!Array.isArray(src.completed) && !src.notes && !src.routineState && !src.keyMastery) return null;

    return {
      completed: Array.isArray(src.completed) ? src.completed.filter((x) => typeof x === "string") : [],
      bookmarked: Array.isArray(src.bookmarked) ? src.bookmarked.filter((x) => typeof x === "string") : [],
      lastSectionId: typeof src.lastSectionId === "string" ? src.lastSectionId : null,
      earStats: sanitizeEarStats(src.earStats),
      notes: src.notes && typeof src.notes === "object" ? (src.notes as Record<string, string>) : {},
      keyMastery: sanitizeKeyMastery(src.keyMastery),
      weeklyMinutes: sanitizeWeeklyMinutes(src.weeklyMinutes),
      customCells: sanitizeCustomCells(src.customCells),
      customProgressions: sanitizeCustomProgressions(src.customProgressions),
      routineState: sanitizeRoutineState(src.routineState)
    };
  } catch {
    return null;
  }
}

export function triggerDownloadJSON(filename: string, content: string): void {
  const blob = new Blob([content], { type: "application/json;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
