// Local storage helpers for study progress, bookmarks, and ear-training stats

export interface EarStats {
  correct: number;
  total: number;
  streak: number;
  bestStreak: number;
}

export interface StudyProgress {
  completed: string[];
  bookmarked: string[];
  lastSectionId: string | null;
  earStats: EarStats;
}

const STORAGE_KEY = "teoria_musical_progress_v1";

const DEFAULT_PROGRESS: StudyProgress = {
  completed: [],
  bookmarked: [],
  lastSectionId: null,
  earStats: { correct: 0, total: 0, streak: 0, bestStreak: 0 }
};

export function loadProgress(): StudyProgress {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_PROGRESS;
    const parsed = JSON.parse(raw) as Partial<StudyProgress>;
    return {
      completed: Array.isArray(parsed.completed) ? parsed.completed : [],
      bookmarked: Array.isArray(parsed.bookmarked) ? parsed.bookmarked : [],
      lastSectionId: typeof parsed.lastSectionId === "string" ? parsed.lastSectionId : null,
      earStats: {
        correct: parsed.earStats?.correct ?? 0,
        total: parsed.earStats?.total ?? 0,
        streak: parsed.earStats?.streak ?? 0,
        bestStreak: parsed.earStats?.bestStreak ?? 0
      }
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
