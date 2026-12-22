// Local storage helpers for study progress, personal notes, routines, spaced repetition, key mastery, custom cells, and JSON backup

let catalogLegacyIdResolver: ((legacyId: string) => string) | null = null;

export function registerLegacyIdResolver(resolver: (legacyId: string) => string): void {
  catalogLegacyIdResolver = resolver;
}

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
  byDegree?: Record<string, EarItemStat>;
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

export type ConceptMasteryStatus = "por_aprender" | "en_practica" | "dominado";
export type CardStudyStatus = "dificil" | "en_practica" | "dominado";

export interface ActivePracticeTimer {
  startedAt: number | null; // epoch ms when currently running
  accumulatedSeconds: number;
  label?: string;
}

export type ExerciseIntervalDistance =
  | "2"
  | "3"
  | "4"
  | "5"
  | "6"
  | "7"
  | "8"
  | "9"
  | "10"
  | "arpegio_1357"
  | "celula_1235";

export type ExerciseIntervalQuality =
  | "diatonico"
  | "menor"
  | "mayor"
  | "justo"
  | "aumentado"
  | "disminuido";

export type ExerciseExecutionMode = "melodico" | "armonico";
export type ExerciseDirectionMode =
  | "paso_a_paso"
  | "bloque_ida_vuelta"
  | "movimiento_contrario"
  | "posiciones_7_2diag";

export type ExerciseInstrumentId =
  | "piano_88"
  | "guitar_6"
  | "guitar_7"
  | "bass_4"
  | "bass_5";

export type ExerciseCatalogKind = "tecnico" | "conceptual";
export type ExerciseOriginKind = "rutina" | "concepto" | "deducido" | "usuario";

export interface ExerciseBookLink {
  book: string;
  author: string;
  loc: string;
  secId?: string;
}

export interface CustomExercise {
  id: string;
  title: string;
  origin: ExerciseOriginKind;
  catalogKind: ExerciseCatalogKind;
  studyBlock: 1 | 2 | 3 | 4 | 5 | 6;
  level: 1 | 2 | 3 | 4;
  scaleId: string;
  scaleName: string;
  scaleIntervals: number[];
  rootPc: number;
  freeMidis?: number[];
  distance: ExerciseIntervalDistance;
  quality: ExerciseIntervalQuality;
  execution: ExerciseExecutionMode;
  direction: ExerciseDirectionMode;
  octaves: 1 | 2;
  instrument: ExerciseInstrumentId;
  bpm: number;
  linkedConceptIds: string[];
  linkedBooks: ExerciseBookLink[];
  deducedFrom?: string;
  notes?: string;
  createdAt: string;
}

export interface CrossBookNote {
  id: string;
  bookIdA: string;
  bookIdB: string;
  secIdA?: string;
  secIdB?: string;
  note: string;
  updatedAt: string;
}

export function getCrossBookNoteKey(bookIdA: string, bookIdB: string): string {
  return [bookIdA, bookIdB].sort().join("__");
}

export type ActivityKind = "section" | "book" | "tool" | "exercise" | "roadmap" | "routine";

export interface ActivityLogEntry {
  id: string;
  kind: ActivityKind;
  title: string;
  subtitle?: string;
  timestamp: string;
  target?: {
    pillar: "ruta" | "aprender" | "practicar" | "componer";
    subTab?: string;
    toolId?: string;
    rootKey?: number;
    sectionId?: string;
    bookId?: string;
    conceptId?: string;
  };
}

export interface RecentToolEntry {
  id: string;
  label: string;
  pillar: "ruta" | "aprender" | "practicar" | "componer";
  subTab?: string;
  toolId?: string;
  rootKey?: number;
  usedAt: string;
}

export interface StudyProgress {
  completed: string[];
  bookmarked: string[];
  lastSectionId: string | null;
  earStats: EarStats;
  notes: Record<string, string>;
  crossBookNotes: Record<string, CrossBookNote>;
  keyMastery: Record<string, number[]>; // materialId or sectionId -> mastered pitch classes (0..11)
  conceptMastery: Record<string, ConceptMasteryStatus>;
  cardStatus: Record<string, CardStudyStatus>; // sectionId or cardKey -> Difícil / En práctica / Dominado
  weeklyMinutes: Record<string, number>; // YYYY-MM-DD -> minutes practiced
  activeTimer: ActivePracticeTimer;
  customCells: CustomCell[];
  customProgressions: CustomProgression[];
  customExercises: CustomExercise[];
  todayPinnedIds: string[];
  approvedDeducedIds: string[];
  recentActivity: ActivityLogEntry[];
  recentTools: RecentToolEntry[];
  routineState: RoutineState;
}

export const STORAGE_KEYS = {
  PROGRESS: "teoria_musical_progress_v1",
  ACTIVE_TIMER_LEGACY: "teoria_musical_active_timer_v1",
  GUIDED_ROADMAP: "teoria_guided_roadmap_v1",
  SKILL_TREE: "teoria_skill_tree_keys_v1",
  FSRS_DECK: "teoria_fsrs_deck_v1",
  RHYTHM_DICTATION: "teoria_rhythm_dictation_v1",
  EQ_EAR: "teoria_eq_ear_v1",
  COKER_18: "teoria-coker-18",
  SCORE_STYLE: "teoria_score_style_v1",
  INSTRUMENT_FOCUS: "teoria_instrument_focus_v1",
  INSTRUMENT_PERCUSSION: "teoria_instrument_percussion_v1",
  TRANSPOSITION_PRESET: "teoria_transposition_preset_v1",
  SCORE_CLEF: "teoria_score_clef_v1",
  ACTIVE_KEY_PC: "teoria_active_key_pc_v1",
  DAILY_KEYS: "teoria_daily_keys_v1",
  PRE_RESTORE_SNAPSHOT: "teoria_musical_pre_restore_snapshot_v1",
  BODY_RHYTHM_PROGRESS: "cm_body_rhythm_progress_v1",
  ADAPTIVE_RHYTHM_WEIGHTS: "cm_adaptive_rhythm_weights_v1",
} as const;

export const STORAGE_SYNC_EVENTS = {
  TIMER_UPDATED: "teoria:timer-sync",
  BACKUP_RESTORED: "teoria:storage-restored",
} as const;

const STORAGE_KEY = STORAGE_KEYS.PROGRESS;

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

export const DEFAULT_ACTIVE_TIMER: ActivePracticeTimer = {
  startedAt: null,
  accumulatedSeconds: 0
};

export const DEFAULT_PROGRESS: StudyProgress = {
  completed: [],
  bookmarked: [],
  lastSectionId: null,
  earStats: { correct: 0, total: 0, streak: 0, bestStreak: 0, byId: {}, byDegree: {} },
  notes: {},
  crossBookNotes: {},
  keyMastery: {},
  conceptMastery: {},
  cardStatus: {},
  weeklyMinutes: {},
  activeTimer: DEFAULT_ACTIVE_TIMER,
  customCells: [],
  customProgressions: [],
  customExercises: [],
  todayPinnedIds: [],
  approvedDeducedIds: [],
  recentActivity: [],
  recentTools: [],
  routineState: DEFAULT_ROUTINE_STATE
};

const ACTIVE_TIMER_KEY = STORAGE_KEYS.ACTIVE_TIMER_LEGACY;

function readLegacyActiveTimer(): ActivePracticeTimer | null {
  try {
    if (typeof localStorage === "undefined") return null;
    const raw = localStorage.getItem(ACTIVE_TIMER_KEY);
    if (!raw) return null;
    return sanitizeActiveTimer(JSON.parse(raw));
  } catch {
    return null;
  }
}

export function loadActiveTimer(): ActivePracticeTimer {
  try {
    if (typeof localStorage === "undefined") return { ...DEFAULT_ACTIVE_TIMER };
    const progressRaw = localStorage.getItem(STORAGE_KEY);
    if (progressRaw) {
      const parsed = JSON.parse(progressRaw) as Partial<StudyProgress>;
      if (parsed && typeof parsed === "object" && parsed.activeTimer) {
        const canonical = sanitizeActiveTimer(parsed.activeTimer);
        const legacy = readLegacyActiveTimer();
        if (
          legacy &&
          canonical.startedAt === null &&
          canonical.accumulatedSeconds === 0 &&
          (legacy.startedAt !== null || legacy.accumulatedSeconds > 0)
        ) {
          return legacy;
        }
        return canonical;
      }
    }
    return readLegacyActiveTimer() ?? { ...DEFAULT_ACTIVE_TIMER };
  } catch {
    return { ...DEFAULT_ACTIVE_TIMER };
  }
}

export function saveActiveTimer(timer: ActivePracticeTimer): void {
  const clean = sanitizeActiveTimer(timer);
  try {
    if (typeof localStorage === "undefined") return;
    // Mirror legacy key for backward compatibility while keeping StudyProgress canonical
    localStorage.setItem(ACTIVE_TIMER_KEY, JSON.stringify(clean));
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Record<string, unknown>;
      if (parsed && typeof parsed === "object") {
        parsed.activeTimer = clean;
        localStorage.setItem(STORAGE_KEY, JSON.stringify(parsed));
      }
    }
    if (typeof window !== "undefined") {
      window.dispatchEvent(new CustomEvent(STORAGE_SYNC_EVENTS.TIMER_UPDATED, { detail: clean }));
    }
  } catch {
    // Ignore storage quota errors
  }
}

export function getElapsedTimerSeconds(timer: ActivePracticeTimer, now = Date.now()): number {
  const running =
    timer.startedAt !== null && Number.isFinite(timer.startedAt)
      ? Math.max(0, Math.floor((now - timer.startedAt) / 1000))
      : 0;
  return Math.max(0, Math.floor(timer.accumulatedSeconds) + running);
}

function sanitizeEarStats(raw: unknown): EarStats {
  if (!raw || typeof raw !== "object") {
    return { correct: 0, total: 0, streak: 0, bestStreak: 0, byId: {}, byDegree: {} };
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
  const byDegree: Record<string, EarItemStat> = {};
  if (e.byDegree && typeof e.byDegree === "object") {
    for (const [k, v] of Object.entries(e.byDegree)) {
      if (v && typeof v === "object" && typeof v.ok === "number" && typeof v.total === "number") {
        byDegree[k] = { ok: Math.max(0, Math.floor(v.ok)), total: Math.max(0, Math.floor(v.total)) };
      }
    }
  }
  return {
    correct: typeof e.correct === "number" ? Math.max(0, Math.floor(e.correct)) : 0,
    total: typeof e.total === "number" ? Math.max(0, Math.floor(e.total)) : 0,
    streak: typeof e.streak === "number" ? Math.max(0, Math.floor(e.streak)) : 0,
    bestStreak: typeof e.bestStreak === "number" ? Math.max(0, Math.floor(e.bestStreak)) : 0,
    byId,
    byDegree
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

function sanitizeConceptMastery(raw: unknown): Record<string, ConceptMasteryStatus> {
  if (!raw || typeof raw !== "object") return {};
  const out: Record<string, ConceptMasteryStatus> = {};
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    if (v === "por_aprender" || v === "en_practica" || v === "dominado") {
      out[k] = v;
    }
  }
  return out;
}

function sanitizeCardStatus(raw: unknown): Record<string, CardStudyStatus> {
  if (!raw || typeof raw !== "object") return {};
  const out: Record<string, CardStudyStatus> = {};
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    if (v === "dificil" || v === "en_practica" || v === "dominado") {
      out[k] = v;
    }
  }
  return out;
}

function sanitizeCrossBookNotes(raw: unknown): Record<string, CrossBookNote> {
  if (!raw || typeof raw !== "object") return {};
  const out: Record<string, CrossBookNote> = {};
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    if (!v || typeof v !== "object") continue;
    const obj = v as Partial<CrossBookNote>;
    if (typeof obj.bookIdA !== "string" || typeof obj.bookIdB !== "string") continue;
    if (typeof obj.note !== "string") continue;
    out[k.slice(0, 160)] = {
      id: typeof obj.id === "string" ? obj.id.slice(0, 160) : k.slice(0, 160),
      bookIdA: obj.bookIdA.slice(0, 80),
      bookIdB: obj.bookIdB.slice(0, 80),
      secIdA: typeof obj.secIdA === "string" ? obj.secIdA.slice(0, 80) : undefined,
      secIdB: typeof obj.secIdB === "string" ? obj.secIdB.slice(0, 80) : undefined,
      note: obj.note.slice(0, 4000),
      updatedAt: typeof obj.updatedAt === "string" ? obj.updatedAt : todayISO()
    };
  }
  return out;
}

function sanitizeActiveTimer(raw: unknown): ActivePracticeTimer {
  if (!raw || typeof raw !== "object") return { ...DEFAULT_ACTIVE_TIMER };
  const t = raw as Partial<ActivePracticeTimer>;
  return {
    startedAt: typeof t.startedAt === "number" && Number.isFinite(t.startedAt) ? t.startedAt : null,
    accumulatedSeconds:
      typeof t.accumulatedSeconds === "number" && Number.isFinite(t.accumulatedSeconds)
        ? Math.max(0, Math.floor(t.accumulatedSeconds))
        : 0,
    label: typeof t.label === "string" ? t.label.slice(0, 80) : undefined
  };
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

function sanitizeCustomExercises(raw: unknown): CustomExercise[] {
  if (!Array.isArray(raw)) return [];
  const validDist = new Set<ExerciseIntervalDistance>([
    "2", "3", "4", "5", "6", "7", "8", "9", "10", "arpegio_1357", "celula_1235"
  ]);
  const validQual = new Set<ExerciseIntervalQuality>([
    "diatonico", "menor", "mayor", "justo", "aumentado", "disminuido"
  ]);
  const validDir = new Set<ExerciseDirectionMode>([
    "paso_a_paso", "bloque_ida_vuelta", "movimiento_contrario", "posiciones_7_2diag"
  ]);
  const validInst = new Set<ExerciseInstrumentId>([
    "piano_88", "guitar_6", "guitar_7", "bass_4", "bass_5"
  ]);
  return raw
    .filter((x): x is CustomExercise => Boolean(x && typeof x === "object" && typeof (x as CustomExercise).id === "string" && typeof (x as CustomExercise).title === "string"))
    .map((x) => {
      const level = (x.level === 1 || x.level === 2 || x.level === 3 || x.level === 4 ? x.level : 2) as 1 | 2 | 3 | 4;
      const studyBlock = (x.studyBlock >= 1 && x.studyBlock <= 6 ? Math.round(x.studyBlock) : 1) as 1 | 2 | 3 | 4 | 5 | 6;
      const intervals = Array.isArray(x.scaleIntervals)
        ? x.scaleIntervals.filter((n) => typeof n === "number" && Number.isFinite(n)).slice(0, 16)
        : [0, 2, 4, 5, 7, 9, 11];
      return {
        id: x.id.slice(0, 80),
        title: x.title.slice(0, 120),
        origin: (x.origin === "rutina" || x.origin === "concepto" || x.origin === "deducido" || x.origin === "usuario" ? x.origin : "usuario") as ExerciseOriginKind,
        catalogKind: (x.catalogKind === "conceptual" ? "conceptual" : "tecnico") as ExerciseCatalogKind,
        studyBlock,
        level,
        scaleId: typeof x.scaleId === "string" ? x.scaleId.slice(0, 60) : "ionian",
        scaleName: typeof x.scaleName === "string" ? x.scaleName.slice(0, 80) : "Escala Mayor",
        scaleIntervals: intervals.length > 0 ? intervals : [0, 2, 4, 5, 7, 9, 11],
        rootPc: typeof x.rootPc === "number" && Number.isFinite(x.rootPc) ? ((Math.round(x.rootPc) % 12) + 12) % 12 : 0,
        freeMidis: Array.isArray(x.freeMidis) ? x.freeMidis.filter((n) => typeof n === "number" && n >= 24 && n <= 108).slice(0, 32) : undefined,
        distance: validDist.has(x.distance) ? x.distance : "3",
        quality: validQual.has(x.quality) ? x.quality : "diatonico",
        execution: (x.execution === "armonico" ? "armonico" : "melodico") as ExerciseExecutionMode,
        direction: validDir.has(x.direction) ? x.direction : "paso_a_paso",
        octaves: (x.octaves === 2 ? 2 : 1) as 1 | 2,
        instrument: validInst.has(x.instrument) ? x.instrument : "piano_88",
        bpm: typeof x.bpm === "number" && Number.isFinite(x.bpm) ? Math.max(40, Math.min(220, Math.round(x.bpm))) : 88,
        linkedConceptIds: Array.isArray(x.linkedConceptIds) ? x.linkedConceptIds.filter((s) => typeof s === "string").slice(0, 12) : [],
        linkedBooks: Array.isArray(x.linkedBooks)
          ? x.linkedBooks
              .filter((b): b is ExerciseBookLink => Boolean(b && typeof b === "object" && typeof b.book === "string"))
              .slice(0, 8)
              .map((b) => ({
                book: b.book.slice(0, 160),
                author: typeof b.author === "string" ? b.author.slice(0, 100) : "",
                loc: typeof b.loc === "string" ? b.loc.slice(0, 200) : "",
                secId: typeof b.secId === "string" ? b.secId.slice(0, 60) : undefined
              }))
          : [],
        deducedFrom: typeof x.deducedFrom === "string" ? x.deducedFrom.slice(0, 220) : undefined,
        notes: typeof x.notes === "string" ? x.notes.slice(0, 400) : undefined,
        createdAt: typeof x.createdAt === "string" ? x.createdAt : todayISO()
      };
    })
    .slice(0, 120);
}

function sanitizeStringList(raw: unknown, max = 200): string[] {
  if (!Array.isArray(raw)) return [];
  return Array.from(new Set(raw.filter((s): s is string => typeof s === "string" && s.length > 0).map((s) => s.slice(0, 120)))).slice(0, max);
}

function sanitizeRecentActivity(raw: unknown): ActivityLogEntry[] {
  if (!Array.isArray(raw)) return [];
  const validKinds = new Set<ActivityKind>(["section", "book", "tool", "exercise", "roadmap", "routine"]);
  return raw
    .filter((item): item is ActivityLogEntry => Boolean(item && typeof item === "object" && typeof (item as ActivityLogEntry).id === "string" && typeof (item as ActivityLogEntry).title === "string"))
    .map((item) => {
      const target = item.target && typeof item.target === "object" ? item.target : undefined;
      return {
        id: item.id.slice(0, 120),
        kind: validKinds.has(item.kind) ? item.kind : "tool",
        title: item.title.slice(0, 160),
        subtitle: typeof item.subtitle === "string" ? item.subtitle.slice(0, 200) : undefined,
        timestamp: typeof item.timestamp === "string" ? item.timestamp : new Date().toISOString(),
        target: target
          ? {
              pillar:
                target.pillar === "ruta" || target.pillar === "aprender" || target.pillar === "practicar" || target.pillar === "componer"
                  ? target.pillar
                  : "ruta",
              subTab: typeof target.subTab === "string" ? target.subTab.slice(0, 60) : undefined,
              toolId: typeof target.toolId === "string" ? target.toolId.slice(0, 60) : undefined,
              rootKey: typeof target.rootKey === "number" && Number.isFinite(target.rootKey) ? ((Math.round(target.rootKey) % 12) + 12) % 12 : undefined,
              sectionId: typeof target.sectionId === "string" ? target.sectionId.slice(0, 80) : undefined,
              bookId: typeof target.bookId === "string" ? target.bookId.slice(0, 80) : undefined,
              conceptId: typeof target.conceptId === "string" ? target.conceptId.slice(0, 120) : undefined,
            }
          : undefined,
      };
    })
    .slice(0, 24);
}

function sanitizeRecentTools(raw: unknown): RecentToolEntry[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((item): item is RecentToolEntry => Boolean(item && typeof item === "object" && typeof (item as RecentToolEntry).id === "string" && typeof (item as RecentToolEntry).label === "string"))
    .map((item) => ({
      id: item.id.slice(0, 100),
      label: item.label.slice(0, 140),
      pillar:
        item.pillar === "ruta" || item.pillar === "aprender" || item.pillar === "practicar" || item.pillar === "componer"
          ? item.pillar
          : "practicar",
      subTab: typeof item.subTab === "string" ? item.subTab.slice(0, 60) : undefined,
      toolId: typeof item.toolId === "string" ? item.toolId.slice(0, 60) : undefined,
      rootKey: typeof item.rootKey === "number" && Number.isFinite(item.rootKey) ? ((Math.round(item.rootKey) % 12) + 12) % 12 : undefined,
      usedAt: typeof item.usedAt === "string" ? item.usedAt : new Date().toISOString(),
    }))
    .slice(0, 12);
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

export function sanitizeProgressObject(raw: unknown): StudyProgress {
  if (!raw || typeof raw !== "object") return { ...DEFAULT_PROGRESS };
  const parsed = raw as Partial<StudyProgress>;
  const canonicalTimer = sanitizeActiveTimer(parsed.activeTimer);
  const legacyTimer = readLegacyActiveTimer();
  const resolvedTimer =
    canonicalTimer.startedAt === null &&
    canonicalTimer.accumulatedSeconds === 0 &&
    legacyTimer &&
    (legacyTimer.startedAt !== null || legacyTimer.accumulatedSeconds > 0)
      ? legacyTimer
      : canonicalTimer;

  return {
    completed: Array.isArray(parsed.completed) ? parsed.completed.filter((x) => typeof x === "string") : [],
    bookmarked: Array.isArray(parsed.bookmarked) ? parsed.bookmarked.filter((x) => typeof x === "string") : [],
    lastSectionId: typeof parsed.lastSectionId === "string" ? parsed.lastSectionId : null,
    earStats: sanitizeEarStats(parsed.earStats),
    notes: parsed.notes && typeof parsed.notes === "object" ? (parsed.notes as Record<string, string>) : {},
    crossBookNotes: sanitizeCrossBookNotes(parsed.crossBookNotes),
    keyMastery: sanitizeKeyMastery(parsed.keyMastery),
    conceptMastery: sanitizeConceptMastery(parsed.conceptMastery),
    cardStatus: sanitizeCardStatus(parsed.cardStatus),
    weeklyMinutes: sanitizeWeeklyMinutes(parsed.weeklyMinutes),
    activeTimer: resolvedTimer,
    customCells: sanitizeCustomCells(parsed.customCells),
    customProgressions: sanitizeCustomProgressions(parsed.customProgressions),
    customExercises: sanitizeCustomExercises(parsed.customExercises),
    todayPinnedIds: sanitizeStringList(parsed.todayPinnedIds, 120),
    approvedDeducedIds: sanitizeStringList(parsed.approvedDeducedIds, 120),
    recentActivity: sanitizeRecentActivity(parsed.recentActivity),
    recentTools: sanitizeRecentTools(parsed.recentTools),
    routineState: sanitizeRoutineState(parsed.routineState)
  };
}

export function loadProgress(): StudyProgress {
  try {
    if (typeof localStorage === "undefined") return { ...DEFAULT_PROGRESS };
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const legacyTimer = readLegacyActiveTimer();
      return legacyTimer ? { ...DEFAULT_PROGRESS, activeTimer: legacyTimer } : { ...DEFAULT_PROGRESS };
    }
    return sanitizeProgressObject(JSON.parse(raw));
  } catch {
    return { ...DEFAULT_PROGRESS };
  }
}

export function saveProgress(progress: StudyProgress): void {
  try {
    if (typeof localStorage === "undefined") return;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
    // Mirror activeTimer to legacy key safely so no older readers lose state
    localStorage.setItem(ACTIVE_TIMER_KEY, JSON.stringify(sanitizeActiveTimer(progress.activeTimer)));
  } catch {
    // Ignore storage quota errors silently
  }
}

export function exportProgressJSON(progress: StudyProgress): string {
  return JSON.stringify(
    {
      version: 5,
      exportedAt: new Date().toISOString(),
      progress
    },
    null,
    2
  );
}

export function parseImportedProgress(raw: string): StudyProgress | null {
  try {
    const parsed = JSON.parse(raw) as { progress?: Partial<StudyProgress>; data?: { progress?: Partial<StudyProgress> } } & Partial<StudyProgress>;
    const src =
      parsed.progress && typeof parsed.progress === "object"
        ? parsed.progress
        : parsed.data?.progress && typeof parsed.data.progress === "object"
        ? parsed.data.progress
        : parsed;
    if (!src || typeof src !== "object") return null;
    if (!Array.isArray(src.completed) && !src.notes && !src.routineState && !src.keyMastery) return null;
    return sanitizeProgressObject(src);
  } catch {
    return null;
  }
}

export function exportCustomExercisesJSON(exercises: CustomExercise[]): string {
  return JSON.stringify(
    {
      type: "teoria_musical_custom_exercises",
      version: 1,
      exportedAt: new Date().toISOString(),
      exercises
    },
    null,
    2
  );
}

export function parseImportedCustomExercises(raw: string): CustomExercise[] | null {
  try {
    const parsed = JSON.parse(raw) as { exercises?: unknown } | unknown[];
    const list = Array.isArray(parsed)
      ? parsed
      : parsed && typeof parsed === "object" && Array.isArray((parsed as { exercises?: unknown }).exercises)
      ? (parsed as { exercises: unknown[] }).exercises
      : null;
    if (!list) return null;
    const cleaned = sanitizeCustomExercises(list);
    return cleaned.length > 0 ? cleaned : null;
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

export function migrateProgressIdsWithCatalog(
  progress: StudyProgress,
  resolver: (legacyId: string) => string = catalogLegacyIdResolver ?? ((id) => id)
): StudyProgress {
  try {
    const migratedCompleted = Array.from(new Set(progress.completed.map((id) => resolver(id))));
    const migratedBookmarked = Array.from(new Set(progress.bookmarked.map((id) => resolver(id))));
    const migratedLast = progress.lastSectionId ? resolver(progress.lastSectionId) : null;

    const migratedConceptMastery: Record<string, any> = {};
    for (const [k, v] of Object.entries(progress.conceptMastery || {})) {
      migratedConceptMastery[resolver(k)] = v;
    }

    const migratedCardStatus: Record<string, any> = {};
    for (const [k, v] of Object.entries(progress.cardStatus || {})) {
      migratedCardStatus[resolver(k)] = v;
    }

    const migratedKeyMastery: Record<string, number[]> = {};
    for (const [k, v] of Object.entries(progress.keyMastery || {})) {
      migratedKeyMastery[resolver(k)] = v;
    }

    const routineState = { ...progress.routineState };
    if (routineState.completedTodayIds) {
      routineState.completedTodayIds = Array.from(new Set(routineState.completedTodayIds.map((id) => resolver(id))));
    }

    return {
      ...progress,
      completed: migratedCompleted,
      bookmarked: migratedBookmarked,
      lastSectionId: migratedLast,
      conceptMastery: migratedConceptMastery,
      cardStatus: migratedCardStatus,
      keyMastery: migratedKeyMastery,
      routineState
    };
  } catch {
    return progress;
  }
}

export async function migrateProgressIdsWithCatalogAsync(
  progress: StudyProgress
): Promise<StudyProgress> {
  const { resolveLegacyId } = await import("../catalog/masterCatalog");
  return migrateProgressIdsWithCatalog(progress, resolveLegacyId);
}
