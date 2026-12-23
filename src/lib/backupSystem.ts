import type { FsrsCard } from "./fsrsScheduler";
import { normalizeKeyList } from "./noteNames";
import {
  DEFAULT_PROGRESS,
  STORAGE_KEYS,
  STORAGE_SYNC_EVENTS,
  sanitizeProgressObject,
  type StudyProgress,
} from "./storage";

export const UNIFIED_BACKUP_SCHEMA_VERSION = 5;

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem?(key: string): void;
  length?: number;
  key?(index: number): string | null;
}

export const CUADERNO_NAMESPACE_PREFIX = "cuaderno-musical:";
export const STUDY_PATH_PROGRESS_PREFIX = "cuaderno-musical:progress:";

export interface StudyPathTopicSnapshot {
  keys: string[];
  notes: string;
  completed: boolean;
  updatedAt?: string;
}

export interface GuidedRoadmapSnapshot {
  level: "inicial" | "intermedio" | "avanzado";
  month: 1 | 2 | 3 | 4 | 5 | 6;
  dayCycleIndex: 0 | 1 | 2 | 3;
  completedDays: number;
  checkedBlocks: [boolean, boolean, boolean, boolean];
  todayNote: string;
  yesterdayNote: string;
}

export interface InstrumentPreferencesSnapshot {
  focus: "piano" | "guitar" | "bass" | "melodic" | "theory";
  isPercussion: boolean;
  transpositionPreset: "C" | "Bb_std" | "Bb_tenor" | "Eb" | "F";
  clef: "treble" | "bass";
  activeKeyPc: number;
  dailyKeys: number[];
}

export interface SimpleEarStatsSnapshot {
  correct: number;
  total: number;
  streak: number;
}

export interface UnifiedBackupModules {
  guidedRoadmap: GuidedRoadmapSnapshot | null;
  skillTree: Record<string, string[]>;
  fsrsDeck: FsrsCard[] | null;
  rhythmDictation: SimpleEarStatsSnapshot | null;
  eqEar: SimpleEarStatsSnapshot | null;
  coker18: string[];
  scoreVisualStyle: "editorial" | "realbook" | null;
  instrumentPreferences: InstrumentPreferencesSnapshot;
  studyPathsProgress?: Record<string, StudyPathTopicSnapshot>;
  cuadernoNamespace?: Record<string, string>;
}

export interface UnifiedBackupPayload {
  progress: StudyProgress;
  modules: UnifiedBackupModules;
}

export interface UnifiedBackupEnvelope {
  app: "Cuaderno Musical";
  type: "teoria_musical_unified_backup";
  schemaVersion: number;
  exportedAt: string;
  checksum: string;
  progress: StudyProgress;
  modules: UnifiedBackupModules;
}

export interface BackupSummaryCounts {
  completedSections: number;
  notesCount: number;
  crossBookNotesCount: number;
  customExercisesCount: number;
  customCellsCount: number;
  customProgressionsCount: number;
  fsrsCardsCount: number;
  skillTreeNodesCount: number;
  roadmapCompletedDays: number;
  cokerDoneCount: number;
  studyPathsTopicsCount: number;
  weeklyMinutesTotal: number;
  instrumentLabel: string;
}

export interface BackupValidationResult {
  ok: boolean;
  error?: string;
  schemaVersion: number;
  exportedAt?: string;
  checksumStatus: "valid" | "mismatch" | "legacy";
  warnings: string[];
  summary?: BackupSummaryCounts;
  payload?: UnifiedBackupPayload;
}

export interface PersistenceAreaStatus {
  key: string;
  label: string;
  category: "Progreso" | "Práctica" | "Preferencias" | "Plan";
  hasData: boolean;
  detail: string;
}

function defaultStorage(): StorageLike | null {
  if (typeof window !== "undefined" && window.localStorage) {
    return window.localStorage;
  }
  return null;
}

function safeReadJSON<T>(storage: StorageLike | null, key: string): T | null {
  if (!storage) return null;
  try {
    const raw = storage.getItem(key);
    if (!raw) return null;
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

export function computePayloadChecksum(payload: UnifiedBackupPayload): string {
  const serialized = JSON.stringify(payload);
  let hash = 2166136261;
  for (let i = 0; i < serialized.length; i++) {
    hash ^= serialized.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return `fnv1a_${(hash >>> 0).toString(16).padStart(8, "0")}`;
}

function sanitizeGuidedRoadmap(raw: unknown): GuidedRoadmapSnapshot | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Partial<GuidedRoadmapSnapshot>;
  const level =
    r.level === "inicial" || r.level === "intermedio" || r.level === "avanzado"
      ? r.level
      : "inicial";
  const monthNum = typeof r.month === "number" ? Math.round(r.month) : 1;
  const month = (monthNum >= 1 && monthNum <= 6 ? monthNum : 1) as 1 | 2 | 3 | 4 | 5 | 6;
  const dayNum = typeof r.dayCycleIndex === "number" ? Math.round(r.dayCycleIndex) : 0;
  const dayCycleIndex = (((dayNum % 4) + 4) % 4) as 0 | 1 | 2 | 3;
  const blocksRaw = Array.isArray(r.checkedBlocks) ? r.checkedBlocks : [];
  const checkedBlocks: [boolean, boolean, boolean, boolean] = [
    Boolean(blocksRaw[0]),
    Boolean(blocksRaw[1]),
    Boolean(blocksRaw[2]),
    Boolean(blocksRaw[3]),
  ];
  return {
    level,
    month,
    dayCycleIndex,
    completedDays:
      typeof r.completedDays === "number" && Number.isFinite(r.completedDays)
        ? Math.max(0, Math.floor(r.completedDays))
        : 0,
    checkedBlocks,
    todayNote: typeof r.todayNote === "string" ? r.todayNote.slice(0, 4000) : "",
    yesterdayNote: typeof r.yesterdayNote === "string" ? r.yesterdayNote.slice(0, 4000) : "",
  };
}

function sanitizeSkillTree(raw: unknown): Record<string, string[]> {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return {};
  const out: Record<string, string[]> = {};
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    if (Array.isArray(v)) {
      out[k.slice(0, 80)] = Array.from(
        new Set(v.filter((item): item is string => typeof item === "string").map((s) => s.slice(0, 20)))
      ).slice(0, 24);
    }
  }
  return out;
}

function sanitizeSimpleEarStats(raw: unknown): SimpleEarStatsSnapshot | null {
  if (!raw || typeof raw !== "object") return null;
  const s = raw as Partial<SimpleEarStatsSnapshot>;
  if (typeof s.correct !== "number" && typeof s.total !== "number") return null;
  return {
    correct: typeof s.correct === "number" && Number.isFinite(s.correct) ? Math.max(0, Math.floor(s.correct)) : 0,
    total: typeof s.total === "number" && Number.isFinite(s.total) ? Math.max(0, Math.floor(s.total)) : 0,
    streak: typeof s.streak === "number" && Number.isFinite(s.streak) ? Math.max(0, Math.floor(s.streak)) : 0,
  };
}

function sanitizeFsrsDeck(raw: unknown): FsrsCard[] | null {
  if (!Array.isArray(raw)) return null;
  const cleaned = raw
    .filter((item): item is FsrsCard =>
      Boolean(
        item &&
          typeof item === "object" &&
          typeof (item as FsrsCard).id === "string" &&
          typeof (item as FsrsCard).topic === "string"
      )
    )
    .slice(0, 500)
    .map((c) => ({
      ...c,
      id: c.id.slice(0, 120),
      topic: c.topic.slice(0, 200),
      keyName: typeof (c as Partial<FsrsCard>).keyName === "string" ? (c as FsrsCard).keyName.slice(0, 24) : "C",
      category:
        c.category === "armonía" || c.category === "melodía" || c.category === "oído" || c.category === "ritmo"
          ? c.category
          : ("armonía" as const),
      stability: typeof c.stability === "number" && Number.isFinite(c.stability) ? Math.max(0.1, c.stability) : 1,
      difficulty: typeof c.difficulty === "number" && Number.isFinite(c.difficulty) ? Math.max(1, Math.min(10, c.difficulty)) : 5,
      reps: typeof c.reps === "number" && Number.isFinite(c.reps) ? Math.max(0, Math.floor(c.reps)) : 0,
      lapses: typeof c.lapses === "number" && Number.isFinite(c.lapses) ? Math.max(0, Math.floor(c.lapses)) : 0,
      lastReviewISO: typeof c.lastReviewISO === "string" ? c.lastReviewISO : "",
      dueISO: typeof c.dueISO === "string" ? c.dueISO : "",
    }));
  return cleaned;
}

function sanitizeCoker18(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  return Array.from(
    new Set(raw.filter((x): x is string => typeof x === "string" && x.length > 0).map((x) => x.slice(0, 40)))
  ).slice(0, 50);
}

function sanitizeStudyPathsProgress(raw: unknown): Record<string, StudyPathTopicSnapshot> {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return {};
  const out: Record<string, StudyPathTopicSnapshot> = {};
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    if (!v || typeof v !== "object" || Array.isArray(v)) continue;
    const topicId = k.startsWith(STUDY_PATH_PROGRESS_PREFIX)
      ? k.slice(STUDY_PATH_PROGRESS_PREFIX.length)
      : k;
    if (!topicId) continue;
    const rec = v as Partial<StudyPathTopicSnapshot>;
    out[topicId.slice(0, 120)] = {
      keys: normalizeKeyList(rec.keys).slice(0, 12),
      notes: typeof rec.notes === "string" ? rec.notes.slice(0, 8000) : "",
      completed: Boolean(rec.completed),
      updatedAt: typeof rec.updatedAt === "string" ? rec.updatedAt : undefined,
    };
  }
  return out;
}

function sanitizeCuadernoNamespace(raw: unknown): Record<string, string> {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return {};
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    if (!k.startsWith(CUADERNO_NAMESPACE_PREFIX)) continue;
    if (typeof v !== "string") continue;
    out[k.slice(0, 160)] = v.slice(0, 32000);
  }
  return out;
}

function readCuadernoNamespaceFromStorage(
  storage: StorageLike | null
): Record<string, string> {
  if (!storage || typeof storage.length !== "number" || typeof storage.key !== "function") {
    return {};
  }
  const out: Record<string, string> = {};
  for (let i = 0; i < storage.length; i++) {
    const k = storage.key(i);
    if (!k || !k.startsWith(CUADERNO_NAMESPACE_PREFIX)) continue;
    const raw = storage.getItem(k);
    if (typeof raw === "string") {
      out[k] = raw;
    }
  }
  return sanitizeCuadernoNamespace(out);
}

function readStudyPathsProgressFromStorage(
  storage: StorageLike | null
): Record<string, StudyPathTopicSnapshot> {
  if (!storage || typeof storage.length !== "number" || typeof storage.key !== "function") {
    return {};
  }
  const collected: Record<string, unknown> = {};
  for (let i = 0; i < storage.length; i++) {
    const k = storage.key(i);
    if (!k || !k.startsWith(STUDY_PATH_PROGRESS_PREFIX)) continue;
    const parsed = safeReadJSON<unknown>(storage, k);
    if (parsed && typeof parsed === "object") {
      collected[k] = parsed;
    }
  }
  return sanitizeStudyPathsProgress(collected);
}

function sanitizeInstrumentPreferences(raw: unknown): InstrumentPreferencesSnapshot {
  const r = raw && typeof raw === "object" ? (raw as Partial<InstrumentPreferencesSnapshot>) : {};
  const focus =
    r.focus === "piano" || r.focus === "guitar" || r.focus === "bass" || r.focus === "melodic" || r.focus === "theory"
      ? r.focus
      : "piano";
  const transpositionPreset =
    r.transpositionPreset === "C" ||
    r.transpositionPreset === "Bb_std" ||
    r.transpositionPreset === "Bb_tenor" ||
    r.transpositionPreset === "Eb" ||
    r.transpositionPreset === "F"
      ? r.transpositionPreset
      : "C";
  const clef = r.clef === "treble" || r.clef === "bass" ? r.clef : "treble";
  const activeKeyPc =
    typeof r.activeKeyPc === "number" && Number.isFinite(r.activeKeyPc)
      ? ((Math.round(r.activeKeyPc) % 12) + 12) % 12
      : 0;
  const dailyKeys = Array.isArray(r.dailyKeys) && r.dailyKeys.length === 3
    ? r.dailyKeys.map((n) => ((Math.round(Number(n)) % 12) + 12) % 12)
    : [0, 5, 10];

  return {
    focus,
    isPercussion: Boolean(r.isPercussion),
    transpositionPreset,
    clef,
    activeKeyPc,
    dailyKeys,
  };
}

function readInstrumentPreferencesFromStorage(storage: StorageLike | null): InstrumentPreferencesSnapshot {
  if (!storage) {
    return sanitizeInstrumentPreferences({});
  }
  const focusRaw = storage.getItem(STORAGE_KEYS.INSTRUMENT_FOCUS);
  const percRaw = storage.getItem(STORAGE_KEYS.INSTRUMENT_PERCUSSION);
  const transpRaw = storage.getItem(STORAGE_KEYS.TRANSPOSITION_PRESET);
  const clefRaw = storage.getItem(STORAGE_KEYS.SCORE_CLEF);
  const keyRaw = storage.getItem(STORAGE_KEYS.ACTIVE_KEY_PC);
  const dailyRaw = safeReadJSON<unknown>(storage, STORAGE_KEYS.DAILY_KEYS);
  return sanitizeInstrumentPreferences({
    focus: focusRaw ?? undefined,
    isPercussion: percRaw === "1",
    transpositionPreset: transpRaw ?? undefined,
    clef: clefRaw ?? undefined,
    activeKeyPc: keyRaw !== null ? Number(keyRaw) : 0,
    dailyKeys: dailyRaw,
  });
}

export function collectUnifiedPayload(
  progressOverride?: StudyProgress,
  storage: StorageLike | null = defaultStorage()
): UnifiedBackupPayload {
  const progress = progressOverride
    ? sanitizeProgressObject(progressOverride)
    : sanitizeProgressObject(safeReadJSON(storage, STORAGE_KEYS.PROGRESS) ?? DEFAULT_PROGRESS);

  const scoreStyleRaw = storage?.getItem(STORAGE_KEYS.SCORE_STYLE);
  const scoreVisualStyle =
    scoreStyleRaw === "editorial" || scoreStyleRaw === "realbook" ? scoreStyleRaw : null;

  const modules: UnifiedBackupModules = {
    guidedRoadmap: sanitizeGuidedRoadmap(safeReadJSON(storage, STORAGE_KEYS.GUIDED_ROADMAP)),
    skillTree: sanitizeSkillTree(safeReadJSON(storage, STORAGE_KEYS.SKILL_TREE)),
    fsrsDeck: sanitizeFsrsDeck(safeReadJSON(storage, STORAGE_KEYS.FSRS_DECK)),
    rhythmDictation: sanitizeSimpleEarStats(safeReadJSON(storage, STORAGE_KEYS.RHYTHM_DICTATION)),
    eqEar: sanitizeSimpleEarStats(safeReadJSON(storage, STORAGE_KEYS.EQ_EAR)),
    coker18: sanitizeCoker18(safeReadJSON(storage, STORAGE_KEYS.COKER_18)),
    scoreVisualStyle,
    instrumentPreferences: readInstrumentPreferencesFromStorage(storage),
    studyPathsProgress: readStudyPathsProgressFromStorage(storage),
    cuadernoNamespace: readCuadernoNamespaceFromStorage(storage),
  };

  return { progress, modules };
}

export function createUnifiedBackupEnvelope(
  progressOverride?: StudyProgress,
  storage: StorageLike | null = defaultStorage()
): UnifiedBackupEnvelope {
  const payload = collectUnifiedPayload(progressOverride, storage);
  return {
    app: "Cuaderno Musical",
    type: "teoria_musical_unified_backup",
    schemaVersion: UNIFIED_BACKUP_SCHEMA_VERSION,
    exportedAt: new Date().toISOString(),
    checksum: computePayloadChecksum(payload),
    progress: payload.progress,
    modules: payload.modules,
  };
}

export function exportUnifiedBackupJSON(
  progressOverride?: StudyProgress,
  storage: StorageLike | null = defaultStorage()
): string {
  return JSON.stringify(createUnifiedBackupEnvelope(progressOverride, storage), null, 2);
}

export function summarizeBackupPayload(payload: UnifiedBackupPayload): BackupSummaryCounts {
  const weeklyMinutesTotal = Object.values(payload.progress.weeklyMinutes ?? {}).reduce(
    (sum, m) => sum + (Number.isFinite(m) ? m : 0),
    0
  );
  const pref = payload.modules.instrumentPreferences;
  const instLabel = pref.isPercussion
    ? "Percusión"
    : pref.focus === "guitar"
    ? "Guitarra"
    : pref.focus === "bass"
    ? "Bajo"
    : pref.focus === "melodic"
    ? "Melódico / Viento"
    : pref.focus === "theory"
    ? "Teoría General"
    : "Piano";

  return {
    completedSections: payload.progress.completed.length,
    notesCount: Object.values(payload.progress.notes).filter((v) => v && v.trim().length > 0).length,
    crossBookNotesCount: Object.keys(payload.progress.crossBookNotes).length,
    customExercisesCount: payload.progress.customExercises.length,
    customCellsCount: payload.progress.customCells.length,
    customProgressionsCount: payload.progress.customProgressions.length,
    fsrsCardsCount: payload.modules.fsrsDeck?.length ?? 0,
    skillTreeNodesCount: Object.keys(payload.modules.skillTree).length,
    roadmapCompletedDays: payload.modules.guidedRoadmap?.completedDays ?? 0,
    cokerDoneCount: payload.modules.coker18.length,
    studyPathsTopicsCount: Object.keys(payload.modules.studyPathsProgress ?? {}).length,
    weeklyMinutesTotal,
    instrumentLabel: instLabel,
  };
}

export function parseAndValidateUnifiedBackup(raw: string): BackupValidationResult {
  if (!raw || typeof raw !== "string" || !raw.trim()) {
    return {
      ok: false,
      error: "El archivo está vacío.",
      schemaVersion: 0,
      checksumStatus: "legacy",
      warnings: [],
    };
  }

  let parsed: Record<string, unknown>;
  try {
    const obj = JSON.parse(raw) as unknown;
    if (!obj || typeof obj !== "object" || Array.isArray(obj)) {
      return {
        ok: false,
        error: "El archivo JSON no tiene un objeto raíz válido.",
        schemaVersion: 0,
        checksumStatus: "legacy",
        warnings: [],
      };
    }
    parsed = obj as Record<string, unknown>;
  } catch {
    return {
      ok: false,
      error: "El archivo no es un JSON válido (error de sintaxis).",
      schemaVersion: 0,
      checksumStatus: "legacy",
      warnings: [],
    };
  }

  const warnings: string[] = [];
  const rawVersion =
    typeof parsed.schemaVersion === "number"
      ? parsed.schemaVersion
      : typeof parsed.version === "number"
      ? parsed.version
      : 1;
  const exportedAt = typeof parsed.exportedAt === "string" ? parsed.exportedAt : undefined;

  // Locate StudyProgress source across v1..v4 or v5 unified envelope
  const progressSrc =
    parsed.progress && typeof parsed.progress === "object"
      ? parsed.progress
      : parsed.completed || parsed.notes || parsed.routineState || parsed.keyMastery
      ? parsed
      : null;

  if (!progressSrc || typeof progressSrc !== "object") {
    return {
      ok: false,
      error: "El archivo no contiene datos reconocibles de Cuaderno Musical.",
      schemaVersion: rawVersion,
      exportedAt,
      checksumStatus: "legacy",
      warnings: [],
    };
  }

  const progress = sanitizeProgressObject(progressSrc);
  const rawModules =
    parsed.modules && typeof parsed.modules === "object"
      ? (parsed.modules as Record<string, unknown>)
      : {};

  const modules: UnifiedBackupModules = {
    guidedRoadmap: sanitizeGuidedRoadmap(rawModules.guidedRoadmap),
    skillTree: sanitizeSkillTree(rawModules.skillTree),
    fsrsDeck: sanitizeFsrsDeck(rawModules.fsrsDeck),
    rhythmDictation: sanitizeSimpleEarStats(rawModules.rhythmDictation),
    eqEar: sanitizeSimpleEarStats(rawModules.eqEar),
    coker18: sanitizeCoker18(rawModules.coker18),
    scoreVisualStyle:
      rawModules.scoreVisualStyle === "editorial" || rawModules.scoreVisualStyle === "realbook"
        ? rawModules.scoreVisualStyle
        : null,
    instrumentPreferences: sanitizeInstrumentPreferences(rawModules.instrumentPreferences),
    studyPathsProgress: sanitizeStudyPathsProgress(rawModules.studyPathsProgress),
    cuadernoNamespace: sanitizeCuadernoNamespace(rawModules.cuadernoNamespace),
  };

  const payload: UnifiedBackupPayload = { progress, modules };

  let checksumStatus: "valid" | "mismatch" | "legacy" = "legacy";
  if (typeof parsed.checksum === "string" && parsed.checksum.startsWith("fnv1a_")) {
    const expected = computePayloadChecksum(payload);
    if (parsed.checksum === expected) {
      checksumStatus = "valid";
    } else {
      checksumStatus = "mismatch";
      warnings.push(
        "La firma de integridad (checksum) no coincide exactamente con el contenido. Verifica que el archivo no haya sido editado manualmente."
      );
    }
  } else if (rawVersion < UNIFIED_BACKUP_SCHEMA_VERSION) {
    warnings.push(
      `Backup en formato legado (v${rawVersion}). Se migrará automáticamente al esquema v${UNIFIED_BACKUP_SCHEMA_VERSION} preservando los módulos locales no incluidos.`
    );
  }

  return {
    ok: true,
    schemaVersion: rawVersion,
    exportedAt,
    checksumStatus,
    warnings,
    summary: summarizeBackupPayload(payload),
    payload,
  };
}

export function writePreRestoreSnapshot(
  currentProgress?: StudyProgress,
  storage: StorageLike | null = defaultStorage()
): void {
  if (!storage) return;
  try {
    const snapshot = createUnifiedBackupEnvelope(currentProgress, storage);
    storage.setItem(STORAGE_KEYS.PRE_RESTORE_SNAPSHOT, JSON.stringify(snapshot));
  } catch {
    // Ignore storage quota failure
  }
}

export function hasPreRestoreSnapshot(storage: StorageLike | null = defaultStorage()): boolean {
  if (!storage) return false;
  return Boolean(storage.getItem(STORAGE_KEYS.PRE_RESTORE_SNAPSHOT));
}

export function restoreUnifiedBackup(
  payload: UnifiedBackupPayload,
  options: {
    preserveExistingUnspecifiedModules?: boolean;
    createSafetySnapshot?: boolean;
    currentProgress?: StudyProgress;
    storage?: StorageLike | null;
  } = {}
): StudyProgress {
  const storage = options.storage ?? defaultStorage();
  const preserveMissing = options.preserveExistingUnspecifiedModules ?? true;

  if (options.createSafetySnapshot !== false) {
    writePreRestoreSnapshot(options.currentProgress, storage);
  }

  const sanitizedProgress = sanitizeProgressObject(payload.progress);

  if (storage) {
    storage.setItem(STORAGE_KEYS.PROGRESS, JSON.stringify(sanitizedProgress));
    storage.setItem(
      STORAGE_KEYS.ACTIVE_TIMER_LEGACY,
      JSON.stringify(sanitizedProgress.activeTimer)
    );

    const { modules } = payload;

    if (modules.guidedRoadmap) {
      storage.setItem(STORAGE_KEYS.GUIDED_ROADMAP, JSON.stringify(modules.guidedRoadmap));
    } else if (!preserveMissing && storage.removeItem) {
      storage.removeItem(STORAGE_KEYS.GUIDED_ROADMAP);
    }

    if (Object.keys(modules.skillTree).length > 0 || !preserveMissing) {
      storage.setItem(STORAGE_KEYS.SKILL_TREE, JSON.stringify(modules.skillTree));
    }

    if (modules.fsrsDeck && (modules.fsrsDeck.length > 0 || !preserveMissing)) {
      storage.setItem(STORAGE_KEYS.FSRS_DECK, JSON.stringify(modules.fsrsDeck));
    }

    if (modules.rhythmDictation) {
      storage.setItem(STORAGE_KEYS.RHYTHM_DICTATION, JSON.stringify(modules.rhythmDictation));
    }

    if (modules.eqEar) {
      storage.setItem(STORAGE_KEYS.EQ_EAR, JSON.stringify(modules.eqEar));
    }

    if (modules.coker18.length > 0 || !preserveMissing) {
      storage.setItem(STORAGE_KEYS.COKER_18, JSON.stringify(modules.coker18));
    }

    if (modules.scoreVisualStyle) {
      storage.setItem(STORAGE_KEYS.SCORE_STYLE, modules.scoreVisualStyle);
    }

    const pref = modules.instrumentPreferences;
    storage.setItem(STORAGE_KEYS.INSTRUMENT_FOCUS, pref.focus);
    storage.setItem(STORAGE_KEYS.INSTRUMENT_PERCUSSION, pref.isPercussion ? "1" : "0");
    storage.setItem(STORAGE_KEYS.TRANSPOSITION_PRESET, pref.transpositionPreset);
    storage.setItem(STORAGE_KEYS.SCORE_CLEF, pref.clef);
    storage.setItem(STORAGE_KEYS.ACTIVE_KEY_PC, String(pref.activeKeyPc));
    storage.setItem(STORAGE_KEYS.DAILY_KEYS, JSON.stringify(pref.dailyKeys));

    const studyPathsMap = modules.studyPathsProgress ?? {};
    const nsMap = modules.cuadernoNamespace ?? {};
    const hasStudyPathsData = Object.keys(studyPathsMap).length > 0;
    const hasNamespaceData = Object.keys(nsMap).length > 0;
    if (
      !preserveMissing &&
      storage.removeItem &&
      typeof storage.length === "number" &&
      typeof storage.key === "function"
    ) {
      const toRemove: string[] = [];
      for (let i = 0; i < storage.length; i++) {
        const k = storage.key(i);
        if (k && k.startsWith(CUADERNO_NAMESPACE_PREFIX)) {
          toRemove.push(k);
        }
      }
      for (const k of toRemove) {
        storage.removeItem(k);
      }
    }
    if (hasNamespaceData) {
      for (const [k, rawVal] of Object.entries(nsMap)) {
        if (k.startsWith(STUDY_PATH_PROGRESS_PREFIX)) {
          try {
            const parsed = JSON.parse(rawVal) as Partial<StudyPathTopicSnapshot>;
            const normalized = {
              ...parsed,
              keys: normalizeKeyList(parsed.keys),
            };
            storage.setItem(k, JSON.stringify(normalized));
          } catch {
            storage.setItem(k, rawVal);
          }
        } else {
          storage.setItem(k, rawVal);
        }
      }
    }
    if (hasStudyPathsData) {
      for (const [topicId, snapshot] of Object.entries(studyPathsMap)) {
        storage.setItem(
          `${STUDY_PATH_PROGRESS_PREFIX}${topicId}`,
          JSON.stringify({ ...snapshot, keys: normalizeKeyList(snapshot.keys) })
        );
      }
    }
  }

  if (typeof window !== "undefined") {
    window.dispatchEvent(
      new CustomEvent(STORAGE_SYNC_EVENTS.BACKUP_RESTORED, { detail: sanitizedProgress })
    );
    window.dispatchEvent(
      new CustomEvent(STORAGE_SYNC_EVENTS.TIMER_UPDATED, { detail: sanitizedProgress.activeTimer })
    );
  }

  return sanitizedProgress;
}

export function undoLastRestore(
  storage: StorageLike | null = defaultStorage()
): StudyProgress | null {
  if (!storage) return null;
  try {
    const raw = storage.getItem(STORAGE_KEYS.PRE_RESTORE_SNAPSHOT);
    if (!raw) return null;
    const validation = parseAndValidateUnifiedBackup(raw);
    if (!validation.ok || !validation.payload) return null;
    return restoreUnifiedBackup(validation.payload, {
      preserveExistingUnspecifiedModules: false,
      createSafetySnapshot: false,
      storage,
    });
  } catch {
    return null;
  }
}

export function getPersistenceInventory(
  progressOverride?: StudyProgress,
  storage: StorageLike | null = defaultStorage()
): PersistenceAreaStatus[] {
  const payload = collectUnifiedPayload(progressOverride, storage);
  const s = summarizeBackupPayload(payload);
  return [
    {
      key: STORAGE_KEYS.PROGRESS,
      label: "Progreso general, apuntes y rutinas",
      category: "Progreso",
      hasData: s.completedSections > 0 || s.notesCount > 0 || s.weeklyMinutesTotal > 0,
      detail: `${s.completedSections} secciones · ${s.notesCount} apuntes · ${s.weeklyMinutesTotal} min`,
    },
    {
      key: STORAGE_KEYS.GUIDED_ROADMAP,
      label: "Mi Recorrido · Plan diario 45 min",
      category: "Plan",
      hasData: Boolean(payload.modules.guidedRoadmap),
      detail: payload.modules.guidedRoadmap
        ? `Mes ${payload.modules.guidedRoadmap.month} · ${payload.modules.guidedRoadmap.completedDays} días completados`
        : "Sin configuración guardada aún",
    },
    {
      key: STORAGE_KEYS.FSRS_DECK,
      label: "Mazo de repaso espaciado (FSRS)",
      category: "Práctica",
      hasData: s.fsrsCardsCount > 0,
      detail: `${s.fsrsCardsCount} tarjetas en memoria`,
    },
    {
      key: STORAGE_KEYS.SKILL_TREE,
      label: "Mapa visual de habilidades",
      category: "Progreso",
      hasData: s.skillTreeNodesCount > 0,
      detail: `${s.skillTreeNodesCount} nodos con tonalidades registradas`,
    },
    {
      key: STORAGE_KEYS.RHYTHM_DICTATION,
      label: "Estadísticas de dictado rítmico",
      category: "Práctica",
      hasData: Boolean(payload.modules.rhythmDictation && payload.modules.rhythmDictation.total > 0),
      detail: payload.modules.rhythmDictation
        ? `${payload.modules.rhythmDictation.correct}/${payload.modules.rhythmDictation.total} aciertos`
        : "Sin sesiones registradas",
    },
    {
      key: STORAGE_KEYS.EQ_EAR,
      label: "Entrenamiento de frecuencias (EQ)",
      category: "Práctica",
      hasData: Boolean(payload.modules.eqEar && payload.modules.eqEar.total > 0),
      detail: payload.modules.eqEar
        ? `${payload.modules.eqEar.correct}/${payload.modules.eqEar.total} aciertos`
        : "Sin sesiones registradas",
    },
    {
      key: STORAGE_KEYS.COKER_18,
      label: "Plan de 18 pasos de Jerry Coker",
      category: "Práctica",
      hasData: s.cokerDoneCount > 0,
      detail: `${s.cokerDoneCount} actividades completadas`,
    },
    {
      key: `${CUADERNO_NAMESPACE_PREFIX}*`,
      label: "Los 3 Caminos y sesión activa (12 tonos, notas, tempo)",
      category: "Progreso",
      hasData:
        s.studyPathsTopicsCount > 0 ||
        Object.keys(payload.modules.cuadernoNamespace ?? {}).length > 0,
      detail: `${s.studyPathsTopicsCount} temas · ${Object.keys(payload.modules.cuadernoNamespace ?? {}).length} claves`,
    },
    {
      key: STORAGE_KEYS.INSTRUMENT_FOCUS,
      label: "Preferencias instrumentales, tonalidad y partitura",
      category: "Preferencias",
      hasData: true,
      detail: `${s.instrumentLabel} · Transposición ${payload.modules.instrumentPreferences.transpositionPreset}`,
    },
  ];
}
