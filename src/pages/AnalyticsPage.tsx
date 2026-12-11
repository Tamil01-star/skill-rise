import React from 'react';
import {
  Award,
  BarChart3,
  BookOpen,
  Calendar,
  Clock,
  Flame,
  Mic,
  Target,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { DAILY_ACTIVITIES, STAGES } from '../constants/stages';
import { useProgress } from '../context/ProgressContext';

export const AnalyticsPage: React.FC = () => {
  const { state, getDayProgress, setSelectedDay, setActivePage } = useProgress();

  const allDays = Array.from({ length: 100 }, (_, i) => getDayProgress(i + 1));
  const completedDays = allDays.filter((d) => d.completed);
  const daysCompletedCount = completedDays.length;
  const daysRemaining = 100 - daysCompletedCount;
  const completionPct = Math.round((daysCompletedCount / 100) * 100);
  const totalHours = (state.totalPracticeSeconds / 3600).toFixed(1);

  const evaluatedDays = allDays.filter((d) => Boolean(d.selfEvaluation));
  const avgDailyScore =
    evaluatedDays.length > 0
      ? (
          evaluatedDays.reduce((s, d) => s + (d.selfEvaluation?.averageScore ?? 0), 0) /
          evaluatedDays.length
        ).toFixed(1)
      : '0.0';

  const vocabLearnedCount = Object.values(state.vocabStatus).filter(
    (st) => st === 'learned'
  ).length;

  // Daily performance & confidence/fluency/softSkills trend from evaluated or unlocked days
  const trendData = allDays
    .filter((d) => d.selfEvaluation || d.dayNumber <= Math.max(7, state.currentDay))
    .slice(-14)
    .map((d) => ({
      day: `D${d.dayNumber}`,
      average: d.selfEvaluation?.averageScore ?? 0,
      confidence: d.selfEvaluation?.ratings.confidence ?? 0,
      fluency: d.selfEvaluation?.ratings.fluency ?? 0,
      softSkills: d.selfEvaluation?.ratings.softSkills ?? 0,
    }));

  // Weekly improvement across 10 stages
  const stageChartData = STAGES.map((st) => {
    const daysInStage = Array.from({ length: 10 }, (_, i) => getDayProgress(st.startDay + i));
    const evals = daysInStage.filter((d) => d.selfEvaluation);
    const avg =
      evals.length > 0
        ? Number(
            (
              evals.reduce((s, d) => s + (d.selfEvaluation?.averageScore ?? 0), 0) /
              evals.length
            ).toFixed(1)
          )
        : 0;
    const done = daysInStage.filter((d) => d.completed).length;
    return {
      stage: `S${st.stage}`,
      avgScore: avg,
      completedDays: done,
    };
  });

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-blue-600 dark:text-blue-400">
          <BarChart3 className="h-4 w-4" />
          <span>Progress Analytics</span>
        </div>
        <h2 className="mt-1 text-xl font-bold text-slate-900 dark:text-white">
          100-Day Performance &amp; Growth Metrics
        </h2>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
          Track your daily scores, speaking confidence, fluency, soft skills, and stage completion.
        </p>
      </div>

      {/* Summary Stats */}
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            <span>Completion</span>
            <Target className="h-4 w-4 text-blue-600" />
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900 dark:text-white">{completionPct}%</p>
          <p className="text-xs text-slate-500">
            {daysCompletedCount} done • {daysRemaining} left
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            <span>Streak</span>
            <Flame className="h-4 w-4 text-amber-500" />
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900 dark:text-white">
            {state.streak.current}d
          </p>
          <p className="text-xs text-slate-500">Longest: {state.streak.longest} days</p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            <span>Total Hours</span>
            <Clock className="h-4 w-4 text-blue-600" />
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900 dark:text-white">{totalHours}h</p>
          <p className="text-xs text-slate-500">Avg score: {avgDailyScore}/10</p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            <span>Vocab &amp; Speaking</span>
            <BookOpen className="h-4 w-4 text-emerald-600" />
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900 dark:text-white">
            {vocabLearnedCount} words
          </p>
          <p className="flex items-center gap-1 text-xs text-slate-500">
            <Mic className="h-3 w-3" /> {state.speakingSessionsCompleted} recordings
          </p>
        </div>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <h3 className="mb-1 text-sm font-semibold text-slate-900 dark:text-white">
            Confidence, Fluency &amp; Soft Skills Trend
          </h3>
          <p className="mb-4 text-xs text-slate-500">
            Daily self-evaluation ratings over your recent training days
          </p>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={trendData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="day" tick={{ fontSize: 11 }} />
                <YAxis domain={[0, 10]} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Line type="monotone" dataKey="confidence" name="Confidence" stroke="#2563eb" strokeWidth={2} />
                <Line type="monotone" dataKey="fluency" name="Fluency" stroke="#10b981" strokeWidth={2} />
                <Line type="monotone" dataKey="softSkills" name="Soft Skills" stroke="#f59e0b" strokeWidth={2} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                Stage-by-Stage Improvement
              </h3>
              <p className="text-xs text-slate-500">
                Completed days &amp; average score across Stages 1–10
              </p>
            </div>
            <Award className="h-4 w-4 text-blue-600" />
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stageChartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="stage" tick={{ fontSize: 11 }} />
                <YAxis domain={[0, 10]} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Bar dataKey="completedDays" name="Days Completed" fill="#10b981" radius={[4, 4, 0, 0]} />
                <Bar dataKey="avgScore" name="Avg Score" fill="#2563eb" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* 100-Day Calendar Matrix */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Calendar className="h-4 w-4 text-blue-600" />
            <h3 className="text-base font-semibold text-slate-900 dark:text-white">
              100-Day Training Calendar View
            </h3>
          </div>
          <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600 dark:text-slate-300">
            <span className="flex items-center gap-1.5">
              <span className="h-3 w-3 rounded bg-emerald-600" /> Completed
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-3 w-3 rounded bg-amber-400" /> In Progress
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-3 w-3 rounded border border-blue-600 bg-blue-50" /> Current
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-3 w-3 rounded bg-slate-200 dark:bg-slate-700" /> Locked
            </span>
          </div>
        </div>

        <div className="grid grid-cols-5 gap-2 sm:grid-cols-10">
          {allDays.map((dp) => {
            const anyDone = DAILY_ACTIVITIES.some((a) => dp.activities[a.id].completed);
            const isCurrent = dp.dayNumber === state.currentDay;
            return (
              <button
                key={dp.dayNumber}
                type="button"
                disabled={!dp.unlocked}
                onClick={() => {
                  setSelectedDay(dp.dayNumber);
                  setActivePage('training');
                }}
                className={`flex h-10 flex-col items-center justify-center rounded-xl text-xs font-semibold transition-colors ${
                  dp.completed
                    ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                    : isCurrent
                    ? 'border-2 border-blue-600 bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300'
                    : dp.unlocked && anyDone
                    ? 'bg-amber-100 text-amber-800 hover:bg-amber-200 dark:bg-amber-950/50 dark:text-amber-300'
                    : dp.unlocked
                    ? 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
                    : 'cursor-not-allowed bg-slate-100 text-slate-400 dark:bg-slate-800/50 dark:text-slate-600'
                }`}
              >
                <span>D{dp.dayNumber}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
