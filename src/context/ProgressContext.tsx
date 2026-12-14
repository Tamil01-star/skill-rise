import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { DAILY_ACTIVITIES, TOTAL_DAYS } from '../constants/stages';
import {
  createEmptyDayProgress,
  getAuthSession,
  localStorageAdapter,
  NEON_DEFAULT_USER_ID,
  neonApiAdapter,
  setAuthSession,
  type AuthUser,
} from '../services/storage';
import type {
  ActivityId,
  AppSettings,
  ConversationSession,
  CustomVocabWord,
  DayProgress,
  DebateReport,
  GdReport,
  InterviewReport,
  JournalEntry,
  PageId,
  QuizAttempt,
  SelfEvaluationResult,
  SpeakingReport,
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
  authUser: AuthUser | null;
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
  addCustomVocab: (word: Omit<CustomVocabWord, 'id' | 'createdAt'>) => void;
  removeCustomVocab: (id: string) => void;
  submitSelfEvaluation: (dayNumber: number, result: SelfEvaluationResult) => { unlockedNext: boolean };
  incrementSpeakingSession: () => void;
  addSpeakingReport: (report: Omit<SpeakingReport, 'id' | 'createdAt'>) => void;
  addInterviewReport: (report: Omit<InterviewReport, 'id' | 'createdAt'>) => void;
  addDebateReport: (report: Omit<DebateReport, 'id' | 'createdAt'>) => void;
  addGdReport: (report: Omit<GdReport, 'id' | 'createdAt'>) => void;
  addQuizAttempt: (attempt: Omit<QuizAttempt, 'id' | 'createdAt'>) => void;
  saveConversationSession: (session: ConversationSession) => void;
  awardXp: (xpEarned: number, label: string, module: string, badgeId?: string) => void;
  completeDailyChallenge: (challengeId: string, xpEarned: number, label: string) => void;
  saveJournalEntry: (entry: Omit<JournalEntry, 'id' | 'updatedAt'> & { id?: string }) => void;
  deleteJournalEntry: (id: string) => void;
  updateSettings: (partial: Partial<AppSettings>) => void;
  resetAllProgress: () => void;
  exportProgressJson: () => string;
  importProgressJson: (raw: string) => void;
  getDayProgress: (dayNumber: number) => DayProgress;
  loginAccount: (email: string, password: string) => Promise<void>;
  registerAccount: (email: string, password: string, displayName: string) => Promise<void>;
  logoutAccount: () => Promise<void>;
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

function computeAutoBadges(prevBadges: string[], state: UserProgressState, nextXp: number): string[] {
  const set = new Set(prevBadges);
  if (nextXp >= 100) set.add('Rising Voice (100 XP)');
  if (nextXp >= 500) set.add('Fluent Builder (500 XP)');
  if (nextXp >= 1500) set.add('Executive Speaker (1500 XP)');
  if (state.streak.current >= 3) set.add('3-Day Consistency');
  if (state.streak.current >= 7) set.add('7-Day Streak Master');
  if (state.speakingReports.length >= 1) set.add('First Speech Report');
  if (state.interviewReports.length >= 1) set.add('Interview Ready');
  if (state.debateReports.length >= 1) set.add('Debate Challenger');
  if (state.gdReports.length >= 1) set.add('GD Contributor');
  return Array.from(set);
}

export const ProgressProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const initialSession = getAuthSession();
  const [authUser, setAuthUser] = useState<AuthUser | null>(initialSession.user);
  const activeUserId = authUser?.userId ?? NEON_DEFAULT_USER_ID;

  const [state, setState] = useState<UserProgressState>(() => localStorageAdapter.load(activeUserId));
  const [dbSyncStatus, setDbSyncStatus] = useState<'syncing' | 'synced' | 'offline'>('syncing');
  const [activePage, setActivePage] = useState<PageId>('dashboard');
  const [selectedDay, setSelectedDay] = useState<number>(() => localStorageAdapter.load(activeUserId).currentDay);
  const [activeTimer, setActiveTimer] = useState<ActiveTimer | null>(null);
  const timerRef = useRef<number | null>(null);
  const neonHydratedRef = useRef(false);

  // Hydrate from Neon PostgreSQL whenever activeUserId changes
  useEffect(() => {
    let cancelled = false;
    neonHydratedRef.current = false;
    setDbSyncStatus('syncing');

    const localSnapshot = localStorageAdapter.load(activeUserId);
    setState(localSnapshot);
    setSelectedDay(localSnapshot.currentDay);

    neonApiAdapter.loadFromNeon(activeUserId).then(async (res) => {
      if (cancelled) return;
      if (!res.reachable) {
        neonHydratedRef.current = true;
        setDbSyncStatus('offline');
        return;
      }
      if (res.found && res.state) {
        setState(res.state);
        setSelectedDay(res.state.currentDay);
        localStorageAdapter.save(res.state, activeUserId);
        neonHydratedRef.current = true;
        setDbSyncStatus('synced');
      } else {
        const ok = await neonApiAdapter.saveToNeon(localSnapshot, activeUserId);
        if (!cancelled) {
          neonHydratedRef.current = true;
          setDbSyncStatus(ok ? 'synced' : 'offline');
        }
      }
    });

    return () => {
      cancelled = true;
    };
  }, [activeUserId]);

  // Persist locally & debounce-sync to Neon
  useEffect(() => {
    localStorageAdapter.save(state, activeUserId);
    if (!neonHydratedRef.current) return;

    const timeoutId = window.setTimeout(async () => {
      setDbSyncStatus('syncing');
      const ok = await neonApiAdapter.saveToNeon(state, activeUserId);
      setDbSyncStatus(ok ? 'synced' : 'offline');
    }, 800);

    return () => window.clearTimeout(timeoutId);
  }, [state, activeUserId]);

  // Sync theme
  useEffect(() => {
    const root = document.documentElement;
    if (state.settings.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [state.settings.theme]);

  // Timer tick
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

  const awardXp = useCallback((xpEarned: number, label: string, module: string, badgeId?: string) => {
    setState((prev) => {
      const nextXp = prev.gamification.xp + xpEarned;
      const baseBadges = badgeId
        ? Array.from(new Set([...prev.gamification.badges, badgeId]))
        : prev.gamification.badges;
      const badges = computeAutoBadges(baseBadges, prev, nextXp);
      return {
        ...prev,
        gamification: {
          ...prev.gamification,
          xp: nextXp,
          badges,
          activityLog: [
            {
              id: `act-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
              label,
              xpEarned,
              module,
              createdAt: new Date().toISOString(),
            },
            ...prev.gamification.activityLog,
          ].slice(0, 50),
        },
      };
    });
  }, []);

  const completeDailyChallenge = useCallback((challengeId: string, xpEarned: number, label: string) => {
    const today = getTodayDateString();
    setState((prev) => {
      const existingIds =
        prev.gamification.dailyChallenge.date === today
          ? prev.gamification.dailyChallenge.completedIds
          : [];
      if (existingIds.includes(challengeId)) return prev;
      const nextXp = prev.gamification.xp + xpEarned;
      return {
        ...prev,
        gamification: {
          ...prev.gamification,
          xp: nextXp,
          badges: computeAutoBadges(prev.gamification.badges, prev, nextXp),
          dailyChallenge: {
            date: today,
            completedIds: [...existingIds, challengeId],
          },
          activityLog: [
            {
              id: `dc-${Date.now()}`,
              label,
              xpEarned,
              module: 'Daily Challenge',
              createdAt: new Date().toISOString(),
            },
            ...prev.gamification.activityLog,
          ].slice(0, 50),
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

        const gainedXp = !curr.completed && nextCompleted ? 15 : 0;
        const nextXp = prev.gamification.xp + gainedXp;

        return {
          ...prev,
          currentDay: nextCurrentDay,
          days: nextDays,
          gamification: gainedXp
            ? {
                ...prev.gamification,
                xp: nextXp,
                badges: computeAutoBadges(prev.gamification.badges, prev, nextXp),
                activityLog: [
                  {
                    id: `lvl-${dayNumber}-${activityId}-${Date.now()}`,
                    label: `Completed Level ${dayNumber}: ${activityId}`,
                    xpEarned: gainedXp,
                    module: 'Daily Training',
                    createdAt: new Date().toISOString(),
                  },
                  ...prev.gamification.activityLog,
                ].slice(0, 50),
              }
            : prev.gamification,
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

  const addCustomVocab = useCallback((word: Omit<CustomVocabWord, 'id' | 'createdAt'>) => {
    setState((prev) => ({
      ...prev,
      customVocab: [
        { ...word, id: `cv-${Date.now()}`, createdAt: new Date().toISOString() },
        ...prev.customVocab,
      ],
    }));
  }, []);

  const removeCustomVocab = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      customVocab: prev.customVocab.filter((w) => w.id !== id),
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

        const bonusXp = dayCompleted ? 50 : 15;
        const nextXp = prev.gamification.xp + bonusXp;

        return {
          ...prev,
          currentDay: nextCurrentDay,
          days: nextDays,
          streak: nextStreak,
          gamification: {
            ...prev.gamification,
            xp: nextXp,
            badges: computeAutoBadges(prev.gamification.badges, { ...prev, streak: nextStreak }, nextXp),
            activityLog: [
              {
                id: `eval-${dayNumber}-${Date.now()}`,
                label: dayCompleted ? `Cleared Level ${dayNumber}` : `Submitted Level ${dayNumber} Evaluation`,
                xpEarned: bonusXp,
                module: 'Evaluation',
                createdAt: new Date().toISOString(),
              },
              ...prev.gamification.activityLog,
            ].slice(0, 50),
          },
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

  const addSpeakingReport = useCallback((report: Omit<SpeakingReport, 'id' | 'createdAt'>) => {
    setState((prev) => {
      const full: SpeakingReport = {
        ...report,
        id: `sp-${Date.now()}`,
        createdAt: new Date().toISOString(),
      };
      const nextXp = prev.gamification.xp + 35;
      const nextReports = [full, ...prev.speakingReports];
      const nextState: UserProgressState = {
        ...prev,
        speakingSessionsCompleted: prev.speakingSessionsCompleted + 1,
        speakingReports: nextReports,
        gamification: {
          ...prev.gamification,
          xp: nextXp,
          badges: computeAutoBadges(prev.gamification.badges, { ...prev, speakingReports: nextReports }, nextXp),
          activityLog: [
            {
              id: `log-${Date.now()}`,
              label: `Speaking Studio: ${report.topic}`,
              xpEarned: 35,
              module: 'Speaking Studio',
              createdAt: new Date().toISOString(),
            },
            ...prev.gamification.activityLog,
          ].slice(0, 50),
        },
      };
      return nextState;
    });
  }, []);

  const addInterviewReport = useCallback((report: Omit<InterviewReport, 'id' | 'createdAt'>) => {
    setState((prev) => {
      const full: InterviewReport = {
        ...report,
        id: `int-${Date.now()}`,
        createdAt: new Date().toISOString(),
      };
      const nextXp = prev.gamification.xp + 50;
      const nextReports = [full, ...prev.interviewReports];
      return {
        ...prev,
        interviewReports: nextReports,
        gamification: {
          ...prev.gamification,
          xp: nextXp,
          badges: computeAutoBadges(prev.gamification.badges, { ...prev, interviewReports: nextReports }, nextXp),
          activityLog: [
            {
              id: `log-${Date.now()}`,
              label: `${report.type} Mock Interview (${report.overallScore}/10)`,
              xpEarned: 50,
              module: 'Mock Interview',
              createdAt: new Date().toISOString(),
            },
            ...prev.gamification.activityLog,
          ].slice(0, 50),
        },
      };
    });
  }, []);

  const addDebateReport = useCallback((report: Omit<DebateReport, 'id' | 'createdAt'>) => {
    setState((prev) => {
      const full: DebateReport = {
        ...report,
        id: `deb-${Date.now()}`,
        createdAt: new Date().toISOString(),
      };
      const nextXp = prev.gamification.xp + 45;
      const nextReports = [full, ...prev.debateReports];
      return {
        ...prev,
        debateReports: nextReports,
        gamification: {
          ...prev.gamification,
          xp: nextXp,
          badges: computeAutoBadges(prev.gamification.badges, { ...prev, debateReports: nextReports }, nextXp),
          activityLog: [
            {
              id: `log-${Date.now()}`,
              label: `Debate Battle: ${report.topic}`,
              xpEarned: 45,
              module: 'Debate Battle',
              createdAt: new Date().toISOString(),
            },
            ...prev.gamification.activityLog,
          ].slice(0, 50),
        },
      };
    });
  }, []);

  const addGdReport = useCallback((report: Omit<GdReport, 'id' | 'createdAt'>) => {
    setState((prev) => {
      const full: GdReport = {
        ...report,
        id: `gd-${Date.now()}`,
        createdAt: new Date().toISOString(),
      };
      const nextXp = prev.gamification.xp + 40;
      const nextReports = [full, ...prev.gdReports];
      return {
        ...prev,
        gdReports: nextReports,
        gamification: {
          ...prev.gamification,
          xp: nextXp,
          badges: computeAutoBadges(prev.gamification.badges, { ...prev, gdReports: nextReports }, nextXp),
          activityLog: [
            {
              id: `log-${Date.now()}`,
              label: `GD Simulator: ${report.topic}`,
              xpEarned: 40,
              module: 'GD Simulator',
              createdAt: new Date().toISOString(),
            },
            ...prev.gamification.activityLog,
          ].slice(0, 50),
        },
      };
    });
  }, []);

  const addQuizAttempt = useCallback((attempt: Omit<QuizAttempt, 'id' | 'createdAt'>) => {
    setState((prev) => {
      const full: QuizAttempt = {
        ...attempt,
        id: `qz-${Date.now()}`,
        createdAt: new Date().toISOString(),
      };
      const earned = Math.max(10, Math.round(attempt.scorePercent / 3));
      const nextXp = prev.gamification.xp + earned;
      return {
        ...prev,
        quizAttempts: [full, ...prev.quizAttempts],
        gamification: {
          ...prev.gamification,
          xp: nextXp,
          badges: computeAutoBadges(prev.gamification.badges, prev, nextXp),
          activityLog: [
            {
              id: `log-${Date.now()}`,
              label: `${attempt.category.toUpperCase()} Quiz (${attempt.scorePercent}%)`,
              xpEarned: earned,
              module: attempt.category,
              createdAt: new Date().toISOString(),
            },
            ...prev.gamification.activityLog,
          ].slice(0, 50),
        },
      };
    });
  }, []);

  const saveConversationSession = useCallback((session: ConversationSession) => {
    setState((prev) => {
      const exists = prev.conversationHistory.some((s) => s.id === session.id);
      const nextHistory = exists
        ? prev.conversationHistory.map((s) => (s.id === session.id ? session : s))
        : [session, ...prev.conversationHistory];
      return {
        ...prev,
        conversationHistory: nextHistory.slice(0, 25),
      };
    });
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
    const fresh = localStorageAdapter.clear(activeUserId);
    setState(fresh);
    setSelectedDay(1);
    setActivePage('dashboard');
    void neonApiAdapter.clearNeon(activeUserId).then(() => neonApiAdapter.saveToNeon(fresh, activeUserId));
  }, [activeUserId]);

  const exportProgressJson = useCallback(() => {
    return localStorageAdapter.exportJson(state);
  }, [state]);

  const importProgressJson = useCallback(
    (raw: string) => {
      setActiveTimer(null);
      const imported = localStorageAdapter.importJson(raw, activeUserId);
      setState(imported);
      setSelectedDay(imported.currentDay);
    },
    [activeUserId]
  );

  const getDayProgress = useCallback(
    (dayNumber: number) => {
      return state.days[dayNumber] ?? createEmptyDayProgress(dayNumber, dayNumber === 1);
    },
    [state.days]
  );

  const loginAccount = useCallback(async (email: string, password: string) => {
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Login failed');
    setAuthSession(data.token, data.user);
    setAuthUser(data.user);
  }, []);

  const registerAccount = useCallback(async (email: string, password: string, displayName: string) => {
    const res = await fetch('/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password, displayName }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Registration failed');
    setAuthSession(data.token, data.user);
    setAuthUser(data.user);
    setState((prev) => ({
      ...prev,
      settings: { ...prev.settings, userName: data.user.displayName },
    }));
  }, []);

  const logoutAccount = useCallback(async () => {
    const { token } = getAuthSession();
    if (token) {
      await fetch('/api/auth/logout', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      }).catch(() => {});
    }
    setAuthSession(null, null);
    setAuthUser(null);
  }, []);

  return (
    <ProgressContext.Provider
      value={{
        state,
        authUser,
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
        addCustomVocab,
        removeCustomVocab,
        submitSelfEvaluation,
        incrementSpeakingSession,
        addSpeakingReport,
        addInterviewReport,
        addDebateReport,
        addGdReport,
        addQuizAttempt,
        saveConversationSession,
        awardXp,
        completeDailyChallenge,
        saveJournalEntry,
        deleteJournalEntry,
        updateSettings,
        resetAllProgress,
        exportProgressJson,
        importProgressJson,
        getDayProgress,
        loginAccount,
        registerAccount,
        logoutAccount,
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
