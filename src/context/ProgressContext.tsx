import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { DAILY_ACTIVITIES, TOTAL_DAYS } from '../constants/stages';
import { createEmptyDayProgress, localStorageAdapter, neonApiAdapter } from '../services/storage';
import type {
  ActivityId,
  AppSettings,
  DayProgress,
  JournalEntry,
  PageId,
  SelfEvaluationResult,
  SpeechDraft,
  UserProgressState,
  VocabStatus,
} from '../types/progress';

interface ActiveTimer {
  dayNumber: number;
  activityId: ActivityId;
}

interface ProgressContextValue {
  state: UserProgressState;
  dbSyncStatus: 'syncing' | 'synced' | 'offline';
  activePage: PageId;
  setActivePage: (page: PageId) => void;
  selectedDay: number;
  setSelectedDay: (day: number) => void;
  activeTimer: ActiveTimer | null;
  startTimer: (dayNumber: number, activityId: ActivityId) => void;
  pauseTimer: () => void;
  resetTimer: (dayNumber: number, activityId: ActivityId) => void;
  toggleActivityCompleted: (dayNumber: number, activityId: ActivityId, completed?: boolean) => void;
  revealHint: (dayNumber: number, section: 'speaking' | 'speechContent' | 'softSkills') => void;
  updateListeningNote: (dayNumber: number, index: 0 | 1 | 2, value: string) => void;
  updateSoftSkillsNote: (dayNumber: number, index: 0 | 1 | 2, value: string) => void;
  saveSpeechDraft: (dayNumber: number, draft: SpeechDraft) => void;
  clearSpeechDraft: (dayNumber: number) => void;
  setVocabStatus: (wordId: string, status: VocabStatus) => void;
  submitSelfEvaluation: (dayNumber: number, result: SelfEvaluationResult) => { unlockedNext: boolean };
  incrementSpeakingSession: () => void;
  saveJournalEntry: (entry: Omit<JournalEntry, 'id' | 'updatedAt'> & { id?: string }) => void;
  deleteJournalEntry: (id: string) => void;
  updateSettings: (partial: Partial<AppSettings>) => void;
  resetAllProgress: () => void;
  exportProgressJson: () => string;
  importProgressJson: (raw: string) => void;
  getDayProgress: (dayNumber: number) => DayProgress;
}

const ProgressContext = createContext<ProgressContextValue | null>(null);

function getTodayDateString(): string {
  return new Date().toISOString().slice(0, 10);
}

function getYesterdayDateString(): string {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  return d.toISOString().slice(0, 10);
}

export const ProgressProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<UserProgressState>(() => localStorageAdapter.load());
  const [dbSyncStatus, setDbSyncStatus] = useState<'syncing' | 'synced' | 'offline'>('syncing');
  const [activePage, setActivePage] = useState<PageId>('dashboard');
  const [selectedDay, setSelectedDay] = useState<number>(() => localStorageAdapter.load().currentDay);
  const [activeTimer, setActiveTimer] = useState<ActiveTimer | null>(null);
  const timerRef = useRef<number | null>(null);
  const neonHydratedRef = useRef(false);

  // Initial load & hydration from Neon PostgreSQL
  useEffect(() => {
    let cancelled = false;
    neonApiAdapter.loadFromNeon().then(async (res) => {
      if (cancelled) return;
      if (!res.reachable) {
        neonHydratedRef.current = true;
        setDbSyncStatus('offline');
        return;
      }
      if (res.found && res.state) {
        setState(res.state);
        setSelectedDay(res.state.currentDay);
        localStorageAdapter.save(res.state);
        neonHydratedRef.current = true;
        setDbSyncStatus('synced');
      } else {
        const local = localStorageAdapter.load();
        const ok = await neonApiAdapter.saveToNeon(local);
        if (!cancelled) {
          neonHydratedRef.current = true;
          setDbSyncStatus(ok ? 'synced' : 'offline');
        }
      }
    });
    return () => {
      cancelled = true;
    };
  }, []);

  // Persist state to localStorage immediately & debounce sync to Neon PostgreSQL
  useEffect(() => {
    localStorageAdapter.save(state);
    if (!neonHydratedRef.current) return;

    const timeoutId = window.setTimeout(async () => {
      setDbSyncStatus('syncing');
      const ok = await neonApiAdapter.saveToNeon(state);
      setDbSyncStatus(ok ? 'synced' : 'offline');
    }, 800);

    return () => window.clearTimeout(timeoutId);
  }, [state]);

  // Sync dark/light mode class
  useEffect(() => {
    const root = document.documentElement;
    if (state.settings.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [state.settings.theme]);

  // Tick active timer every 1 second
  useEffect(() => {
    if (!activeTimer) {
      if (timerRef.current) {
        window.clearInterval(timerRef.current);
        timerRef.current = null;
      }
      return;
    }

    timerRef.current = window.setInterval(() => {
      setState((prev) => {
        const day = prev.days[activeTimer.dayNumber] ?? createEmptyDayProgress(activeTimer.dayNumber, true);
        const act = day.activities[activeTimer.activityId];
        return {
          ...prev,
          totalPracticeSeconds: prev.totalPracticeSeconds + 1,
          days: {
            ...prev.days,
            [activeTimer.dayNumber]: {
              ...day,
              activities: {
                ...day.activities,
                [activeTimer.activityId]: {
                  ...act,
                  elapsedSeconds: act.elapsedSeconds + 1,
                },
              },
            },
          },
        };
      });
    }, 1000);

    return () => {
      if (timerRef.current) {
        window.clearInterval(timerRef.current);
        timerRef.current = null;
      }
    };
  }, [activeTimer]);

  const startTimer = useCallback((dayNumber: number, activityId: ActivityId) => {
    setActiveTimer({ dayNumber, activityId });
  }, []);

  const pauseTimer = useCallback(() => {
    setActiveTimer(null);
  }, []);

  const resetTimer = useCallback((dayNumber: number, activityId: ActivityId) => {
    setActiveTimer((curr) =>
      curr && curr.dayNumber === dayNumber && curr.activityId === activityId ? null : curr
    );
    setState((prev) => {
      const day = prev.days[dayNumber];
      if (!day) return prev;
      return {
        ...prev,
        days: {
          ...prev.days,
          [dayNumber]: {
            ...day,
            activities: {
              ...day.activities,
              [activityId]: {
                ...day.activities[activityId],
                elapsedSeconds: 0,
              },
            },
          },
        },
      };
    });
  }, []);

  const toggleActivityCompleted = useCallback(
    (dayNumber: number, activityId: ActivityId, forced?: boolean) => {
      const currentDayState = state.days[dayNumber];
      let shouldAdvance = false;
      if (currentDayState) {
        const curr = currentDayState.activities[activityId];
        const nextCompleted = forced !== undefined ? forced : !curr.completed;
        const simActivities = {
          ...currentDayState.activities,
          [activityId]: { ...curr, completed: nextCompleted },
        };
        const allSixDone = DAILY_ACTIVITIES.every((a) => simActivities[a.id].completed);
        if (allSixDone && Boolean(currentDayState.selfEvaluation) && dayNumber < TOTAL_DAYS) {
          shouldAdvance = true;
        }
      }

      setState((prev) => {
        const day = prev.days[dayNumber];
        if (!day) return prev;
        const curr = day.activities[activityId];
        const nextCompleted = forced !== undefined ? forced : !curr.completed;

        const updatedActivities = {
          ...day.activities,
          [activityId]: {
            ...curr,
            completed: nextCompleted,
            completedAt: nextCompleted ? new Date().toISOString() : undefined,
          },
        };

        const allSixDone = DAILY_ACTIVITIES.every((a) => updatedActivities[a.id].completed);
        const dayNowCompleted = allSixDone && Boolean(day.selfEvaluation);

        const nextDays = {
          ...prev.days,
          [dayNumber]: {
            ...day,
            activities: updatedActivities,
            completed: dayNowCompleted,
            completedAt: dayNowCompleted ? (day.completedAt ?? new Date().toISOString()) : undefined,
          },
        };

        let nextCurrentDay = prev.currentDay;
        if (dayNowCompleted && dayNumber < TOTAL_DAYS) {
          const nextDay = nextDays[dayNumber + 1];
          if (nextDay && !nextDay.unlocked) {
            nextDays[dayNumber + 1] = { ...nextDay, unlocked: true };
          }
          if (prev.currentDay === dayNumber) {
            nextCurrentDay = dayNumber + 1;
          }
        }

        return {
          ...prev,
          currentDay: nextCurrentDay,
          days: nextDays,
        };
      });

      if (shouldAdvance) {
        window.setTimeout(() => {
          setSelectedDay(dayNumber + 1);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }, 900);
      }
    },
    [state.days]
  );

  const revealHint = useCallback((dayNumber: number, section: 'speaking' | 'speechContent' | 'softSkills') => {
    setState((prev) => {
      const day = prev.days[dayNumber];
      if (!day) return prev;
      return {
        ...prev,
        days: {
          ...prev.days,
          [dayNumber]: {
            ...day,
            hintsRevealed: {
              ...day.hintsRevealed,
              [section]: true,
            },
          },
        },
      };
    });
  }, []);

  const updateListeningNote = useCallback((dayNumber: number, index: 0 | 1 | 2, value: string) => {
    setState((prev) => {
      const day = prev.days[dayNumber];
      if (!day) return prev;
      const notes: [string, string, string] = [...day.listeningNotes] as [string, string, string];
      notes[index] = value;
      return {
        ...prev,
        days: {
          ...prev.days,
          [dayNumber]: { ...day, listeningNotes: notes },
        },
      };
    });
  }, []);

  const updateSoftSkillsNote = useCallback((dayNumber: number, index: 0 | 1 | 2, value: string) => {
    setState((prev) => {
      const day = prev.days[dayNumber];
      if (!day) return prev;
      const notes: [string, string, string] = [...day.softSkillsNotes] as [string, string, string];
      notes[index] = value;
      return {
        ...prev,
        days: {
          ...prev.days,
          [dayNumber]: { ...day, softSkillsNotes: notes },
        },
      };
    });
  }, []);

  const saveSpeechDraft = useCallback((dayNumber: number, draft: SpeechDraft) => {
    setState((prev) => {
      const day = prev.days[dayNumber];
      if (!day) return prev;
      return {
        ...prev,
        days: {
          ...prev.days,
          [dayNumber]: {
            ...day,
            speechDraft: { ...draft, updatedAt: new Date().toISOString() },
          },
        },
      };
    });
  }, []);

  const clearSpeechDraft = useCallback((dayNumber: number) => {
    setState((prev) => {
      const day = prev.days[dayNumber];
      if (!day) return prev;
      return {
        ...prev,
        days: {
          ...prev.days,
          [dayNumber]: {
            ...day,
            speechDraft: {
              introduction: '',
              mainPoint1: '',
              mainPoint2: '',
              mainPoint3: '',
              example: '',
              conclusion: '',
              updatedAt: new Date().toISOString(),
            },
          },
        },
      };
    });
  }, []);

  const setVocabStatus = useCallback((wordId: string, status: VocabStatus) => {
    setState((prev) => ({
      ...prev,
      vocabStatus: {
        ...prev.vocabStatus,
        [wordId]: status,
      },
    }));
  }, []);

  const submitSelfEvaluation = useCallback(
    (dayNumber: number, result: SelfEvaluationResult) => {
      const currentDayObj = state.days[dayNumber];
      const otherFiveDoneNow = currentDayObj
        ? DAILY_ACTIVITIES.filter((a) => a.id !== 'selfEvaluation').every(
            (a) => currentDayObj.activities[a.id].completed
          )
        : false;
      const willCompleteDay = otherFiveDoneNow && result.completedAllSix;
      const unlockedNext = Boolean(
        willCompleteDay &&
          dayNumber < TOTAL_DAYS &&
          (!state.days[dayNumber + 1] || !state.days[dayNumber + 1].unlocked)
      );

      setState((prev) => {
        const day = prev.days[dayNumber];
        if (!day) return prev;

        const updatedActivities = {
          ...day.activities,
          selfEvaluation: {
            ...day.activities.selfEvaluation,
            completed: true,
            completedAt: new Date().toISOString(),
          },
        };

        const otherFiveDone = DAILY_ACTIVITIES.filter((a) => a.id !== 'selfEvaluation').every(
          (a) => updatedActivities[a.id].completed
        );
        const dayCompleted = otherFiveDone && result.completedAllSix;

        const nextDays = {
          ...prev.days,
          [dayNumber]: {
            ...day,
            activities: updatedActivities,
            selfEvaluation: result,
            completed: dayCompleted,
            completedAt: dayCompleted ? (day.completedAt ?? new Date().toISOString()) : undefined,
          },
        };

        let nextCurrentDay = prev.currentDay;
        let nextStreak = { ...prev.streak };

        if (dayCompleted) {
          const today = getTodayDateString();
          const yesterday = getYesterdayDateString();
          if (prev.streak.lastCompletedDate !== today) {
            const newCurrent =
              prev.streak.lastCompletedDate === yesterday || !prev.streak.lastCompletedDate
                ? prev.streak.current + 1
                : 1;
            nextStreak = {
              current: newCurrent,
              longest: Math.max(prev.streak.longest, newCurrent),
              lastCompletedDate: today,
            };
          }
          if (dayNumber < TOTAL_DAYS) {
            const nextDay = nextDays[dayNumber + 1];
            if (nextDay && !nextDay.unlocked) {
              nextDays[dayNumber + 1] = { ...nextDay, unlocked: true };
            }
            if (prev.currentDay === dayNumber) {
              nextCurrentDay = dayNumber + 1;
            }
          }
        }

        return {
          ...prev,
          currentDay: nextCurrentDay,
          days: nextDays,
          streak: nextStreak,
        };
      });

      if (willCompleteDay && dayNumber < TOTAL_DAYS) {
        window.setTimeout(() => {
          setSelectedDay(dayNumber + 1);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }, 1100);
      }

      return { unlockedNext };
    },
    [state.days]
  );

  const incrementSpeakingSession = useCallback(() => {
    setState((prev) => ({
      ...prev,
      speakingSessionsCompleted: prev.speakingSessionsCompleted + 1,
    }));
  }, []);

  const saveJournalEntry = useCallback(
    (entry: Omit<JournalEntry, 'id' | 'updatedAt'> & { id?: string }) => {
      setState((prev) => {
        const now = new Date().toISOString();
        if (entry.id) {
          return {
            ...prev,
            journal: prev.journal.map((j) =>
              j.id === entry.id ? { ...j, ...entry, updatedAt: now } : j
            ),
          };
        }
        const newEntry: JournalEntry = {
          ...entry,
          id: `j-${Date.now()}`,
          updatedAt: now,
        };
        return {
          ...prev,
          journal: [newEntry, ...prev.journal],
        };
      });
    },
    []
  );

  const deleteJournalEntry = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      journal: prev.journal.filter((j) => j.id !== id),
    }));
  }, []);

  const updateSettings = useCallback((partial: Partial<AppSettings>) => {
    setState((prev) => ({
      ...prev,
      settings: { ...prev.settings, ...partial },
    }));
  }, []);

  const resetAllProgress = useCallback(() => {
    setActiveTimer(null);
    const fresh = localStorageAdapter.clear();
    setState(fresh);
    setSelectedDay(1);
    setActivePage('dashboard');
    void neonApiAdapter.clearNeon().then(() => neonApiAdapter.saveToNeon(fresh));
  }, []);

  const exportProgressJson = useCallback(() => {
    return localStorageAdapter.exportJson(state);
  }, [state]);

  const importProgressJson = useCallback((raw: string) => {
    setActiveTimer(null);
    const imported = localStorageAdapter.importJson(raw);
    setState(imported);
    setSelectedDay(imported.currentDay);
  }, []);

  const getDayProgress = useCallback(
    (dayNumber: number) => {
      return state.days[dayNumber] ?? createEmptyDayProgress(dayNumber, dayNumber === 1);
    },
    [state.days]
  );

  return (
    <ProgressContext.Provider
      value={{
        state,
        dbSyncStatus,
        activePage,
        setActivePage,
        selectedDay,
        setSelectedDay,
        activeTimer,
        startTimer,
        pauseTimer,
        resetTimer,
        toggleActivityCompleted,
        revealHint,
        updateListeningNote,
        updateSoftSkillsNote,
        saveSpeechDraft,
        clearSpeechDraft,
        setVocabStatus,
        submitSelfEvaluation,
        incrementSpeakingSession,
        saveJournalEntry,
        deleteJournalEntry,
        updateSettings,
        resetAllProgress,
        exportProgressJson,
        importProgressJson,
        getDayProgress,
      }}
    >
      {children}
    </ProgressContext.Provider>
  );
};

export function useProgress(): ProgressContextValue {
  const ctx = useContext(ProgressContext);
  if (!ctx) {
    throw new Error('useProgress must be used within a ProgressProvider');
  }
  return ctx;
}
