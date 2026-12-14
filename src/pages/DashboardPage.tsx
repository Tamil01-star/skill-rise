import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  Award,
  CheckCircle2,
  Clock,
  Flame,
  Lock,
  Target,
  TrendingUp,
  Trophy,
  Zap,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { DAILY_ACTIVITIES, STAGES, TOTAL_DAILY_MINUTES } from '../constants/stages';
import { useProgress } from '../context/ProgressContext';
import { getDayCurriculum } from '../data/curriculum';
import type { PageId } from '../types/progress';

interface LeaderboardEntry {
  user_id: string;
  display_name: string;
  current_day: number;
  streak_current: number;
  xp: number;
}

const DAILY_TASKS: {
  id: string;
  title: string;
  xp: number;
  targetPage: PageId;
}[] = [
  { id: 'daily-speaking', title: 'Complete a 2-Min Speaking Challenge', xp: 30, targetPage: 'speaking' },
  { id: 'daily-vocab', title: 'Finish Daily Vocabulary Quiz', xp: 25, targetPage: 'vocabulary' },
  { id: 'daily-grammar', title: 'Solve Grammar Practice Drill', xp: 25, targetPage: 'grammar-lab' },
  { id: 'daily-confidence', title: 'Run 1 AI Conversation or Situation Sim', xp: 20, targetPage: 'ai-conversation' },
];

export const DashboardPage: React.FC = () => {
  const { state, setActivePage, setSelectedDay, getDayProgress, completeDailyChallenge } =
    useProgress();
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);

  useEffect(() => {
    fetch('/api/leaderboard')
      .then((r) => (r.ok ? r.json() : { entries: [] }))
      .then((d: { entries?: LeaderboardEntry[] }) => {
        if (Array.isArray(d.entries)) setLeaderboard(d.entries);
      })
      .catch(() => {});
  }, [state.gamification.xp]);

  const currentCurriculum = getDayCurriculum(state.currentDay);
  const currentDayProgress = getDayProgress(state.currentDay);

  const completedDaysCount = Object.values(state.days).filter((d) => d.completed).length;
  const overallCompletionPct = Math.round((completedDaysCount / 100) * 100);

  const todayCompletedActivities = DAILY_ACTIVITIES.filter(
    (a) => currentDayProgress.activities[a.id].completed
  ).length;

  const todayElapsedMinutes = Math.round(
    DAILY_ACTIVITIES.reduce(
      (sum, a) => sum + currentDayProgress.activities[a.id].elapsedSeconds,
      0
    ) / 60
  );

  const totalPracticeHours = (state.totalPracticeSeconds / 3600).toFixed(1);
  const userRankLevel = Math.floor(state.gamification.xp / 150) + 1;
  const xpIntoLevel = state.gamification.xp % 150;

  const startWindow = Math.max(1, state.currentDay - 6);
  const weeklyData = Array.from({ length: 7 }, (_, idx) => {
    const dayNum = startWindow + idx;
    if (dayNum > 100) return null;
    const dp = getDayProgress(dayNum);
    const doneCount = DAILY_ACTIVITIES.filter((a) => dp.activities[a.id].completed).length;
    const score = dp.selfEvaluation?.averageScore ?? 0;
    return {
      day: `L${dayNum}`,
      score: Number(score.toFixed(1)),
      tasks: doneCount,
    };
  }).filter(Boolean) as { day: string; score: number; tasks: number }[];

  const dailyTaskData = DAILY_ACTIVITIES.map((a) => {
    const act = currentDayProgress.activities[a.id];
    const mins = Number((act.elapsedSeconds / 60).toFixed(1));
    return {
      name: a.title.split(' ')[0],
      target: a.durationMinutes,
      logged: Math.min(a.durationMinutes, mins),
    };
  });

  const handleContinueTraining = () => {
    setSelectedDay(state.currentDay);
    setActivePage('training');
  };

  const handleOpenDay = (dayNumber: number, unlocked: boolean) => {
    if (!unlocked) return;
    setSelectedDay(dayNumber);
    setActivePage('training');
  };

  const todayChallengeIds = state.gamification.dailyChallenge.completedIds;

  return (
    <div className="space-y-6">
      {/* Welcome Banner */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-2 rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700 dark:bg-blue-950/60 dark:text-blue-300">
                <span>Level {state.currentDay} of 100</span>
                <span>•</span>
                <span>{currentCurriculum.level}</span>
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-700 dark:bg-amber-950/50 dark:text-amber-300">
                <Zap className="h-3.5 w-3.5" />
                Rank {userRankLevel} • {state.gamification.xp} XP
              </span>
            </div>
            <h2 className="mt-3 text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              Welcome back, {state.settings.userName}!
            </h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
              Today’s Focus:{' '}
              <span className="font-semibold text-slate-900 dark:text-white">
                {currentCurriculum.title}
              </span>{' '}
              — {currentCurriculum.speakingObjective}
            </p>
          </div>

          <div className="flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={() => setActivePage('ai-coach')}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-blue-200 bg-blue-50 px-4 py-3 text-sm font-semibold text-blue-700 hover:bg-blue-100 dark:border-blue-800 dark:bg-blue-950/40 dark:text-blue-300"
            >
              AI Coach Plan
            </button>
            <button
              type="button"
              onClick={handleContinueTraining}
              className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-blue-700"
            >
              Continue Level {state.currentDay} Training
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Key Metrics Grid */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Overall Progress
            </span>
            <Target className="h-4 w-4 text-blue-600 dark:text-blue-400" />
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900 dark:text-white">
            {overallCompletionPct}%
          </p>
          <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
            <div
              className="h-full rounded-full bg-blue-600"
              style={{ width: `${overallCompletionPct}%` }}
            />
          </div>
          <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
            {completedDaysCount} of 100 levels cleared
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Today&apos;s Activities
            </span>
            <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900 dark:text-white">
            {todayCompletedActivities} / 6
          </p>
          <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
            {todayElapsedMinutes} / {TOTAL_DAILY_MINUTES} mins practiced today
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Current Streak
            </span>
            <Flame className="h-4 w-4 text-amber-500" />
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900 dark:text-white">
            {state.streak.current} {state.streak.current === 1 ? 'Day' : 'Days'}
          </p>
          <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
            Longest streak: {state.streak.longest} days
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              XP &amp; Practice Hours
            </span>
            <Clock className="h-4 w-4 text-blue-600 dark:text-blue-400" />
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900 dark:text-white">
            {totalPracticeHours} hrs
          </p>
          <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
            {xpIntoLevel}/150 XP to Rank {userRankLevel + 1}
          </p>
        </div>
      </div>

      {/* Daily Challenges & Gamification Row */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-3 flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Daily Challenge Quests ({todayChallengeIds.length}/{DAILY_TASKS.length})
              </h3>
              <p className="text-xs text-slate-500">
                Complete daily speaking, vocabulary, grammar, and confidence tasks for bonus XP.
              </p>
            </div>
            <Trophy className="h-4 w-4 text-amber-500" />
          </div>

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {DAILY_TASKS.map((task) => {
              const done = todayChallengeIds.includes(task.id);
              return (
                <div
                  key={task.id}
                  className={`flex items-center justify-between gap-2 rounded-xl border p-3 ${
                    done
                      ? 'border-emerald-200 bg-emerald-50/70 dark:border-emerald-900/50 dark:bg-emerald-950/30'
                      : 'border-slate-200 bg-slate-50/70 dark:border-slate-700 dark:bg-slate-800/40'
                  }`}
                >
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold text-slate-900 dark:text-white">
                      {task.title}
                    </p>
                    <p className="text-[11px] font-medium text-amber-600 dark:text-amber-400">
                      +{task.xp} XP
                    </p>
                  </div>
                  <div className="flex shrink-0 gap-1.5">
                    <button
                      type="button"
                      onClick={() => setActivePage(task.targetPage)}
                      className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-200"
                    >
                      Go
                    </button>
                    {!done ? (
                      <button
                        type="button"
                        onClick={() => completeDailyChallenge(task.id, task.xp, task.title)}
                        className="rounded-lg bg-blue-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-blue-700"
                      >
                        Claim
                      </button>
                    ) : (
                      <span className="inline-flex items-center px-1.5 text-[11px] font-bold text-emerald-600">
                        Done
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Badges */}
          <div className="mt-4 border-t border-slate-100 pt-3 dark:border-slate-800">
            <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              Unlocked Badges ({state.gamification.badges.length}):{' '}
            </span>
            {state.gamification.badges.length === 0 ? (
              <span className="text-xs text-slate-400">
                Earn 100 XP or complete a speaking/interview report to unlock your first badge.
              </span>
            ) : (
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {state.gamification.badges.map((b) => (
                  <span
                    key={b}
                    className="rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800 dark:bg-amber-950/50 dark:text-amber-300"
                  >
                    {b}
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Real Neon DB Leaderboard */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              Community Leaderboard
            </h3>
            <span className="text-[11px] font-medium text-slate-400">Neon DB</span>
          </div>
          <div className="space-y-2">
            {leaderboard.length === 0 ? (
              <p className="text-xs text-slate-500">
                Leaderboard populates automatically as learners sync progress to Neon PostgreSQL.
              </p>
            ) : (
              leaderboard.slice(0, 5).map((entry, idx) => (
                <div
                  key={entry.user_id}
                  className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2 text-xs dark:bg-slate-800/50"
                >
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-blue-600">#{idx + 1}</span>
                    <span className="font-semibold text-slate-900 dark:text-white">
                      {entry.display_name}
                    </span>
                  </div>
                  <span className="font-semibold text-slate-600 dark:text-slate-300">
                    {entry.xp} XP • L{entry.current_day}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                Weekly Performance Score
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Daily self-evaluation average (out of 10)
              </p>
            </div>
            <TrendingUp className="h-4 w-4 text-blue-600" />
          </div>
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={weeklyData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="day" tick={{ fontSize: 12 }} />
                <YAxis domain={[0, 10]} tick={{ fontSize: 12 }} />
                <Tooltip />
                <Area
                  type="monotone"
                  dataKey="score"
                  stroke="#2563eb"
                  fill="#dbeafe"
                  strokeWidth={2}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                Today&apos;s 60-Minute Task Breakdown
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Minutes logged vs. target duration per activity
              </p>
            </div>
            <Award className="h-4 w-4 text-emerald-600" />
          </div>
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={dailyTaskData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip />
                <Bar dataKey="target" name="Target (min)" fill="#cbd5e1" radius={[4, 4, 0, 0]} />
                <Bar dataKey="logged" name="Practiced (min)" fill="#2563eb" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* 100-Level Progress Tracker across 10 Stages */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="text-base font-semibold text-slate-900 dark:text-white">
              100-Level Progress Tracker (10 Stages)
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Green indicates cleared levels. Click any unlocked level to open its training.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setActivePage('roadmap')}
            className="text-xs font-semibold text-blue-600 hover:text-blue-700 dark:text-blue-400"
          >
            View Full Curriculum →
          </button>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {STAGES.map((stage) => {
            const stageDays = Array.from({ length: 10 }, (_, i) => stage.startDay + i);
            const stageDone = stageDays.filter((d) => getDayProgress(d).completed).length;

            return (
              <div
                key={stage.stage}
                className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-800/40"
              >
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h4 className="text-sm font-semibold text-slate-900 dark:text-white">
                      {stage.title}
                    </h4>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {stage.level} • {stage.focus}
                    </p>
                  </div>
                  <span className="shrink-0 rounded-full bg-white px-2.5 py-0.5 text-xs font-semibold text-slate-700 shadow-2xs dark:bg-slate-900 dark:text-slate-300">
                    {stageDone}/10
                  </span>
                </div>

                <div className="mt-3 grid grid-cols-5 gap-2 sm:grid-cols-10">
                  {stageDays.map((dayNum) => {
                    const dp = getDayProgress(dayNum);
                    const isCurrent = dayNum === state.currentDay;

                    return (
                      <button
                        key={dayNum}
                        type="button"
                        disabled={!dp.unlocked}
                        onClick={() => handleOpenDay(dayNum, dp.unlocked)}
                        title={`Level ${dayNum}: ${getDayCurriculum(dayNum).title}`}
                        className={`flex h-8 items-center justify-center rounded-lg text-xs font-semibold transition-colors ${
                          dp.completed
                            ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                            : isCurrent
                            ? 'border-2 border-blue-600 bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300'
                            : dp.unlocked
                            ? 'border border-slate-300 bg-white text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200'
                            : 'cursor-not-allowed bg-slate-200/70 text-slate-400 dark:bg-slate-800 dark:text-slate-600'
                        }`}
                      >
                        {dp.completed ? (
                          <CheckCircle2 className="h-3.5 w-3.5" />
                        ) : !dp.unlocked ? (
                          <Lock className="h-3 w-3" />
                        ) : (
                          dayNum
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
