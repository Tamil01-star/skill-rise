import React from 'react';
import {
  ArrowRight,
  Award,
  CheckCircle2,
  Clock,
  Flame,
  Lock,
  Target,
  TrendingUp,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  AreaChart,
  Area,
} from 'recharts';
import { DAILY_ACTIVITIES, STAGES, TOTAL_DAILY_MINUTES } from '../constants/stages';
import { useProgress } from '../context/ProgressContext';
import { getDayCurriculum } from '../data/curriculum';

export const DashboardPage: React.FC = () => {
  const { state, setActivePage, setSelectedDay, getDayProgress } = useProgress();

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

  // Weekly performance chart data (recent 7 days around currentDay)
  const startWindow = Math.max(1, state.currentDay - 6);
  const weeklyData = Array.from({ length: 7 }, (_, idx) => {
    const dayNum = startWindow + idx;
    if (dayNum > 100) return null;
    const dp = getDayProgress(dayNum);
    const doneCount = DAILY_ACTIVITIES.filter((a) => dp.activities[a.id].completed).length;
    const score = dp.selfEvaluation?.averageScore ?? 0;
    return {
      day: `D${dayNum}`,
      score: Number(score.toFixed(1)),
      tasks: doneCount,
    };
  }).filter(Boolean) as { day: string; score: number; tasks: number }[];

  // Daily task completion chart for current day
  const dailyTaskData = DAILY_ACTIVITIES.map((a) => {
    const act = currentDayProgress.activities[a.id];
    const mins = Number((act.elapsedSeconds / 60).toFixed(1));
    return {
      name: a.title.split(' ')[0],
      target: a.durationMinutes,
      logged: Math.min(a.durationMinutes, mins),
      completed: act.completed ? 1 : 0,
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

  return (
    <div className="space-y-6">
      {/* Welcome Banner */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700 dark:bg-blue-950/60 dark:text-blue-300">
              <span>Level {state.currentDay} of 100</span>
              <span>•</span>
              <span>{currentCurriculum.level}</span>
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
            {completedDaysCount} of 100 days completed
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
              Total Practice Hours
            </span>
            <Clock className="h-4 w-4 text-blue-600 dark:text-blue-400" />
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900 dark:text-white">
            {totalPracticeHours} hrs
          </p>
          <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
            Stage {currentCurriculum.stage}: {currentCurriculum.level}
          </p>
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

      {/* 100-Day Progress Tracker across 10 Stages */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="text-base font-semibold text-slate-900 dark:text-white">
              100-Day Progress Tracker (10 Stages)
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Green indicates completed days. Click any unlocked day to open its training.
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
                        title={`Day ${dayNum}: ${getDayCurriculum(dayNum).title}`}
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
