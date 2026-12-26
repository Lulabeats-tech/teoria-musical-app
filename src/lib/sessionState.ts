import type { AppTab } from '../components/TopBar';
import type { PathId } from '../types/lab';
import { normalizeKeyName, type CanonicalKeyName } from './noteNames';

export const SESSION_STORAGE_KEY = 'cuaderno-musical:session';

export interface StudySessionState {
  pathId: PathId;
  topicId: string;
  activeTab: AppTab;
  rootKey: CanonicalKeyName;
  bpm: number;
  updatedAt?: string;
}

const VALID_PATH_IDS = new Set<PathId>([
  'melody',
  'harmony',
  'rhythm',
  'orchestration',
  'acoustics',
  'lutherie',
  'production',
  'songbook',
]);
const VALID_TABS = new Set<AppTab>([
  'curriculum',
  'ruta',
  'rutinas',
  'conceptos',
  'libros',
  'autores',
  'combinador',
  'rutas',
  'mapa',
  'atlas',
  'practicar',
  'mecanica',
  'componer',
]);

export function sanitizeSessionState(raw: unknown): StudySessionState | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const r = raw as Partial<StudySessionState>;
  const pathId: PathId = r.pathId && VALID_PATH_IDS.has(r.pathId) ? r.pathId : 'melody';
  const topicId = typeof r.topicId === 'string' ? r.topicId.slice(0, 120) : '';
  const activeTab: AppTab = r.activeTab && VALID_TABS.has(r.activeTab) ? r.activeTab : 'curriculum';
  const rootKey = normalizeKeyName(r.rootKey ?? 'C');
  const bpmNum = typeof r.bpm === 'number' && Number.isFinite(r.bpm) ? Math.round(r.bpm) : 90;
  const bpm = Math.max(30, Math.min(260, bpmNum));
  return {
    pathId,
    topicId,
    activeTab,
    rootKey,
    bpm,
    updatedAt: typeof r.updatedAt === 'string' ? r.updatedAt : undefined,
  };
}

export function readStudySession(): StudySessionState | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(SESSION_STORAGE_KEY);
    if (!raw) return null;
    return sanitizeSessionState(JSON.parse(raw));
  } catch {
    return null;
  }
}

export function writeStudySession(patch: Partial<StudySessionState>): StudySessionState | null {
  if (typeof window === 'undefined') return null;
  try {
    const prev = readStudySession();
    const merged = sanitizeSessionState({
      pathId: patch.pathId ?? prev?.pathId ?? 'melody',
      topicId: patch.topicId ?? prev?.topicId ?? '',
      activeTab: patch.activeTab ?? prev?.activeTab ?? 'curriculum',
      rootKey: patch.rootKey ?? prev?.rootKey ?? 'C',
      bpm: patch.bpm ?? prev?.bpm ?? 90,
      updatedAt: new Date().toISOString(),
    });
    if (merged) {
      window.localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(merged));
    }
    return merged;
  } catch {
    return null;
  }
}
