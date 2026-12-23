import { useCallback, useEffect, useState } from 'react';
import { STORAGE_SYNC_EVENTS } from '../lib/storage';
import { normalizeKeyList, normalizeKeyName } from '../lib/noteNames';
import type { StudyPath } from '../types/lab';

export interface TopicProgressRecord {
  keys: string[];
  notes: string;
  completed: boolean;
  updatedAt?: string;
}

export interface UseProgressReturn {
  keys: string[];
  notes: string;
  completed: boolean;
  toggleKey: (keyLabel: string) => void;
  setNotes: (value: string) => void;
  toggleCompleted: () => void;
  reset: () => void;
}

export const PROGRESS_KEY_PREFIX = 'cuaderno-musical:progress:';
const EMPTY_RECORD: TopicProgressRecord = {
  keys: [],
  notes: '',
  completed: false,
};

export function getTopicProgressStorageKey(topicId: string): string {
  return `${PROGRESS_KEY_PREFIX}${topicId}`;
}

export function readTopicProgress(topicId: string): TopicProgressRecord {
  if (typeof window === 'undefined' || !topicId) {
    return { ...EMPTY_RECORD };
  }
  try {
    const raw = window.localStorage.getItem(getTopicProgressStorageKey(topicId));
    if (!raw) return { ...EMPTY_RECORD };
    const parsed = JSON.parse(raw) as Partial<TopicProgressRecord>;
    const normalizedKeys = normalizeKeyList(parsed.keys);
    return {
      keys: normalizedKeys,
      notes: typeof parsed.notes === 'string' ? parsed.notes : '',
      completed: Boolean(parsed.completed),
      updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt : undefined,
    };
  } catch {
    return { ...EMPTY_RECORD };
  }
}

function writeTopicProgress(topicId: string, record: TopicProgressRecord): void {
  if (typeof window === 'undefined' || !topicId) return;
  try {
    const cleanKeys = normalizeKeyList(record.keys);
    window.localStorage.setItem(
      getTopicProgressStorageKey(topicId),
      JSON.stringify({ ...record, keys: cleanKeys, updatedAt: new Date().toISOString() })
    );
  } catch {
    // Ignore storage quota or private browsing errors
  }
}

export function readPathProgressSummary(path: StudyPath): {
  totalTopics: number;
  completedTopics: number;
  keysMastered: number;
  totalKeySlots: number;
  percent: number;
} {
  const topics = path.levels.flatMap((lvl) => lvl.topics);
  const totalTopics = topics.length;
  let completedTopics = 0;
  let keysMastered = 0;
  const totalKeySlots = totalTopics * 12;

  for (const topic of topics) {
    const rec = readTopicProgress(topic.id);
    if (rec.completed || rec.keys.length >= 12) {
      completedTopics += 1;
    }
    keysMastered += Math.min(12, rec.keys.length);
  }

  const percent =
    totalTopics === 0
      ? 0
      : Math.round(((completedTopics + keysMastered / 12) / (totalTopics * 2)) * 100);

  return { totalTopics, completedTopics, keysMastered, totalKeySlots, percent };
}

export function useProgress(topicId: string): UseProgressReturn {
  const [state, setState] = useState<TopicProgressRecord>(() => readTopicProgress(topicId));

  useEffect(() => {
    setState(readTopicProgress(topicId));
  }, [topicId]);

  useEffect(() => {
    const onRestore = () => {
      setState(readTopicProgress(topicId));
    };
    window.addEventListener(STORAGE_SYNC_EVENTS.BACKUP_RESTORED, onRestore);
    return () => window.removeEventListener(STORAGE_SYNC_EVENTS.BACKUP_RESTORED, onRestore);
  }, [topicId]);

  const commit = useCallback(
    (updater: (prev: TopicProgressRecord) => TopicProgressRecord) => {
      setState((prev) => {
        const next = updater(prev);
        writeTopicProgress(topicId, next);
        return next;
      });
    },
    [topicId]
  );

  const toggleKey = useCallback(
    (keyLabel: string) => {
      const canonical = normalizeKeyName(keyLabel);
      commit((prev) => {
        const cleanPrev = normalizeKeyList(prev.keys);
        const exists = cleanPrev.includes(canonical);
        const nextKeys = exists
          ? cleanPrev.filter((k) => k !== canonical)
          : [...cleanPrev, canonical];
        return { ...prev, keys: nextKeys };
      });
    },
    [commit]
  );

  const setNotes = useCallback(
    (value: string) => {
      commit((prev) => ({ ...prev, notes: value }));
    },
    [commit]
  );

  const toggleCompleted = useCallback(() => {
    commit((prev) => ({ ...prev, completed: !prev.completed }));
  }, [commit]);

  const reset = useCallback(() => {
    const clean: TopicProgressRecord = { keys: [], notes: '', completed: false };
    setState(clean);
    if (typeof window !== 'undefined' && topicId) {
      try {
        window.localStorage.removeItem(getTopicProgressStorageKey(topicId));
      } catch {
        // Ignore storage errors
      }
    }
  }, [topicId]);

  return {
    keys: state.keys,
    notes: state.notes,
    completed: state.completed,
    toggleKey,
    setNotes,
    toggleCompleted,
    reset,
  };
}
