import type {
  ActivityId,
  DayProgress,
  UserProgressState,
} from '../types/progress';

const STORAGE_KEY_PREFIX = 'skillrise100_user_progress_v1';
const AUTH_TOKEN_KEY = 'skillrise100_auth_token';
const AUTH_USER_KEY = 'skillrise100_auth_user';

export interface AuthUser {
  userId: string;
  email: string;
  displayName: string;
}

export interface StorageAdapter {
  load(userId?: string): UserProgressState;
  save(state: UserProgressState, userId?: string): void;
  clear(userId?: string): UserProgressState;
  exportJson(state: UserProgressState): string;
  importJson(rawJson: string, userId?: string): UserProgressState;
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
  const today = new Date().toISOString().slice(0, 10);
  return {
    version: 2,
    currentDay: 1,
    days,
    vocabStatus: {},
    customVocab: [],
    journal: [],
    speakingReports: [],
    interviewReports: [],
    debateReports: [],
    gdReports: [],
    quizAttempts: [],
    conversationHistory: [],
    gamification: {
      xp: 0,
      badges: [],
      dailyChallenge: {
        date: today,
        completedIds: [],
      },
      weeklyTargetSessions: 5,
      activityLog: [],
    },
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

export function normalizeState(parsed: Partial<UserProgressState>): UserProgressState {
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
          listeningNotes:
            Array.isArray(existing.listeningNotes) && existing.listeningNotes.length === 3
              ? [existing.listeningNotes[0] ?? '', existing.listeningNotes[1] ?? '', existing.listeningNotes[2] ?? '']
              : emptyDay.listeningNotes,
          softSkillsNotes:
            Array.isArray(existing.softSkillsNotes) && existing.softSkillsNotes.length === 3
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

  const today = new Date().toISOString().slice(0, 10);
  const existingDaily = parsed.gamification?.dailyChallenge;

  return {
    version: 2,
    currentDay:
      typeof parsed.currentDay === 'number' &&
      parsed.currentDay >= 1 &&
      parsed.currentDay <= 100
        ? parsed.currentDay
        : 1,
    days: mergedDays,
    vocabStatus: parsed.vocabStatus ?? {},
    customVocab: Array.isArray(parsed.customVocab) ? parsed.customVocab : [],
    journal: Array.isArray(parsed.journal) ? parsed.journal : [],
    speakingReports: Array.isArray(parsed.speakingReports) ? parsed.speakingReports : [],
    interviewReports: Array.isArray(parsed.interviewReports) ? parsed.interviewReports : [],
    debateReports: Array.isArray(parsed.debateReports) ? parsed.debateReports : [],
    gdReports: Array.isArray(parsed.gdReports) ? parsed.gdReports : [],
    quizAttempts: Array.isArray(parsed.quizAttempts) ? parsed.quizAttempts : [],
    conversationHistory: Array.isArray(parsed.conversationHistory) ? parsed.conversationHistory : [],
    gamification: {
      xp: typeof parsed.gamification?.xp === 'number' ? parsed.gamification.xp : 0,
      badges: Array.isArray(parsed.gamification?.badges) ? parsed.gamification.badges : [],
      dailyChallenge:
        existingDaily && existingDaily.date === today
          ? existingDaily
          : { date: today, completedIds: [] },
      weeklyTargetSessions:
        typeof parsed.gamification?.weeklyTargetSessions === 'number'
          ? parsed.gamification.weeklyTargetSessions
          : 5,
      activityLog: Array.isArray(parsed.gamification?.activityLog)
        ? parsed.gamification.activityLog
        : [],
    },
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

function getStorageKey(userId = 'default-learner'): string {
  return userId === 'default-learner'
    ? STORAGE_KEY_PREFIX
    : `${STORAGE_KEY_PREFIX}_${userId}`;
}

export const localStorageAdapter: StorageAdapter = {
  load(userId = 'default-learner'): UserProgressState {
    try {
      const raw = window.localStorage.getItem(getStorageKey(userId));
      if (!raw) return createInitialProgressState();
      const parsed = JSON.parse(raw) as Partial<UserProgressState>;
      return normalizeState(parsed);
    } catch {
      return createInitialProgressState();
    }
  },

  save(state: UserProgressState, userId = 'default-learner'): void {
    try {
      window.localStorage.setItem(getStorageKey(userId), JSON.stringify(state));
    } catch (err) {
      console.error('Failed to save progress to localStorage:', err);
    }
  },

  clear(userId = 'default-learner'): UserProgressState {
    const fresh = createInitialProgressState();
    try {
      const key = getStorageKey(userId);
      window.localStorage.removeItem(key);
      window.localStorage.setItem(key, JSON.stringify(fresh));
    } catch (err) {
      console.error('Failed to clear localStorage:', err);
    }
    return fresh;
  },

  exportJson(state: UserProgressState): string {
    return JSON.stringify(state, null, 2);
  },

  importJson(rawJson: string, userId = 'default-learner'): UserProgressState {
    const parsed = JSON.parse(rawJson) as Partial<UserProgressState>;
    if (!parsed || typeof parsed !== 'object' || !parsed.days) {
      throw new Error('Invalid SkillRise 100 backup file.');
    }
    const normalized = normalizeState(parsed);
    this.save(normalized, userId);
    return normalized;
  },
};

export const NEON_DEFAULT_USER_ID = 'default-learner';

export function getAuthSession(): { token: string | null; user: AuthUser | null } {
  try {
    const token = window.localStorage.getItem(AUTH_TOKEN_KEY);
    const rawUser = window.localStorage.getItem(AUTH_USER_KEY);
    const user = rawUser ? (JSON.parse(rawUser) as AuthUser) : null;
    return { token, user };
  } catch {
    return { token: null, user: null };
  }
}

export function setAuthSession(token: string | null, user: AuthUser | null): void {
  try {
    if (token && user) {
      window.localStorage.setItem(AUTH_TOKEN_KEY, token);
      window.localStorage.setItem(AUTH_USER_KEY, JSON.stringify(user));
    } else {
      window.localStorage.removeItem(AUTH_TOKEN_KEY);
      window.localStorage.removeItem(AUTH_USER_KEY);
    }
  } catch {
    // ignore
  }
}

function authHeaders(): HeadersInit {
  const { token } = getAuthSession();
  return token
    ? { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }
    : { 'Content-Type': 'application/json' };
}

export const neonApiAdapter = {
  async loadFromNeon(userId = NEON_DEFAULT_USER_ID): Promise<{
    reachable: boolean;
    found: boolean;
    state?: UserProgressState;
  }> {
    try {
      const res = await fetch(`/api/progress/${encodeURIComponent(userId)}`, {
        headers: authHeaders(),
      });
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
        headers: authHeaders(),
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
        headers: authHeaders(),
      });
      return res.ok;
    } catch {
      return false;
    }
  },
};
