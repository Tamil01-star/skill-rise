import type {
  ActivityId,
  DayProgress,
  UserProgressState,
} from '../types/progress';

const STORAGE_KEY = 'skillrise100_user_progress_v1';

/**
 * StorageAdapter defines the persistence contract so LocalStorage
 * can be swapped or synced with Firebase / Supabase in the future.
 */
export interface StorageAdapter {
  load(): UserProgressState;
  save(state: UserProgressState): void;
  clear(): UserProgressState;
  exportJson(state: UserProgressState): string;
  importJson(rawJson: string): UserProgressState;
}

export function createEmptyDayProgress(
  dayNumber: number,
  unlocked: boolean
): DayProgress {
  const emptyActivity = { elapsedSeconds: 0, completed: false };
  return {
    dayNumber,
    unlocked,
    completed: false,
    activities: {
      vocabulary: { ...emptyActivity },
      listening: { ...emptyActivity },
      speaking: { ...emptyActivity },
      speechContent: { ...emptyActivity },
      softSkills: { ...emptyActivity },
      selfEvaluation: { ...emptyActivity },
    },
    listeningNotes: ['', '', ''],
    speechDraft: {
      introduction: '',
      mainPoint1: '',
      mainPoint2: '',
      mainPoint3: '',
      example: '',
      conclusion: '',
      updatedAt: '',
    },
    softSkillsNotes: ['', '', ''],
    hintsRevealed: {
      speaking: false,
      speechContent: false,
      softSkills: false,
    },
  };
}

export function createInitialProgressState(): UserProgressState {
  const days: Record<number, DayProgress> = {};
  for (let d = 1; d <= 100; d++) {
    days[d] = createEmptyDayProgress(d, d === 1);
  }
  return {
    version: 1,
    currentDay: 1,
    days,
    vocabStatus: {},
    journal: [],
    settings: {
      theme: 'light',
      reminderEnabled: false,
      reminderTime: '19:00',
      userName: 'Learner',
    },
    streak: {
      current: 0,
      longest: 0,
    },
    totalPracticeSeconds: 0,
    speakingSessionsCompleted: 0,
  };
}

function normalizeState(parsed: Partial<UserProgressState>): UserProgressState {
  const base = createInitialProgressState();
  const mergedDays: Record<number, DayProgress> = { ...base.days };

  if (parsed.days && typeof parsed.days === 'object') {
    for (let d = 1; d <= 100; d++) {
      const existing = parsed.days[d];
      if (existing) {
        const emptyDay = createEmptyDayProgress(d, d === 1);
        const mergedActivities: Record<ActivityId, DayProgress['activities'][ActivityId]> = {
          vocabulary: existing.activities?.vocabulary ?? emptyDay.activities.vocabulary,
          listening: existing.activities?.listening ?? emptyDay.activities.listening,
          speaking: existing.activities?.speaking ?? emptyDay.activities.speaking,
          speechContent: existing.activities?.speechContent ?? emptyDay.activities.speechContent,
          softSkills: existing.activities?.softSkills ?? emptyDay.activities.softSkills,
          selfEvaluation: existing.activities?.selfEvaluation ?? emptyDay.activities.selfEvaluation,
        };
        mergedDays[d] = {
          ...emptyDay,
          ...existing,
          dayNumber: d,
          unlocked: d === 1 ? true : Boolean(existing.unlocked),
          activities: mergedActivities,
          listeningNotes: Array.isArray(existing.listeningNotes) && existing.listeningNotes.length === 3
            ? [existing.listeningNotes[0] ?? '', existing.listeningNotes[1] ?? '', existing.listeningNotes[2] ?? '']
            : emptyDay.listeningNotes,
          softSkillsNotes: Array.isArray(existing.softSkillsNotes) && existing.softSkillsNotes.length === 3
            ? [existing.softSkillsNotes[0] ?? '', existing.softSkillsNotes[1] ?? '', existing.softSkillsNotes[2] ?? '']
            : emptyDay.softSkillsNotes,
          speechDraft: {
            ...emptyDay.speechDraft,
            ...(existing.speechDraft ?? {}),
          },
          hintsRevealed: {
            ...emptyDay.hintsRevealed,
            ...(existing.hintsRevealed ?? {}),
          },
        };
      }
    }
  }

  return {
    version: 1,
    currentDay:
      typeof parsed.currentDay === 'number' &&
      parsed.currentDay >= 1 &&
      parsed.currentDay <= 100
        ? parsed.currentDay
        : 1,
    days: mergedDays,
    vocabStatus: parsed.vocabStatus ?? {},
    journal: Array.isArray(parsed.journal) ? parsed.journal : [],
    settings: {
      ...base.settings,
      ...(parsed.settings ?? {}),
    },
    streak: {
      ...base.streak,
      ...(parsed.streak ?? {}),
    },
    totalPracticeSeconds:
      typeof parsed.totalPracticeSeconds === 'number'
        ? parsed.totalPracticeSeconds
        : 0,
    speakingSessionsCompleted:
      typeof parsed.speakingSessionsCompleted === 'number'
        ? parsed.speakingSessionsCompleted
        : 0,
  };
}

export const localStorageAdapter: StorageAdapter = {
  load(): UserProgressState {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return createInitialProgressState();
      const parsed = JSON.parse(raw) as Partial<UserProgressState>;
      return normalizeState(parsed);
    } catch {
      return createInitialProgressState();
    }
  },

  save(state: UserProgressState): void {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (err) {
      console.error('Failed to save progress to localStorage:', err);
    }
  },

  clear(): UserProgressState {
    const fresh = createInitialProgressState();
    try {
      window.localStorage.removeItem(STORAGE_KEY);
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(fresh));
    } catch (err) {
      console.error('Failed to clear localStorage:', err);
    }
    return fresh;
  },

  exportJson(state: UserProgressState): string {
    return JSON.stringify(state, null, 2);
  },

  importJson(rawJson: string): UserProgressState {
    const parsed = JSON.parse(rawJson) as Partial<UserProgressState>;
    if (!parsed || typeof parsed !== 'object' || !parsed.days) {
      throw new Error('Invalid SkillRise 100 backup file.');
    }
    const normalized = normalizeState(parsed);
    this.save(normalized);
    return normalized;
  },
};

export const NEON_DEFAULT_USER_ID = 'default-learner';

export const neonApiAdapter = {
  async loadFromNeon(userId = NEON_DEFAULT_USER_ID): Promise<{
    reachable: boolean;
    found: boolean;
    state?: UserProgressState;
  }> {
    try {
      const res = await fetch(`/api/progress/${encodeURIComponent(userId)}`);
      if (res.status === 404) {
        return { reachable: true, found: false };
      }
      if (!res.ok) {
        return { reachable: false, found: false };
      }
      const data = (await res.json()) as { found: boolean; state?: Partial<UserProgressState> };
      if (data.found && data.state) {
        return { reachable: true, found: true, state: normalizeState(data.state) };
      }
      return { reachable: true, found: false };
    } catch {
      return { reachable: false, found: false };
    }
  },

  async saveToNeon(
    state: UserProgressState,
    userId = NEON_DEFAULT_USER_ID
  ): Promise<boolean> {
    try {
      const res = await fetch(`/api/progress/${encodeURIComponent(userId)}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ state }),
      });
      return res.ok;
    } catch {
      return false;
    }
  },

  async clearNeon(userId = NEON_DEFAULT_USER_ID): Promise<boolean> {
    try {
      const res = await fetch(`/api/progress/${encodeURIComponent(userId)}`, {
        method: 'DELETE',
      });
      return res.ok;
    } catch {
      return false;
    }
  },
};
