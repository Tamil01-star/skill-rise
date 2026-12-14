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

  const avgNum = (nums: number[]) =>
    nums.length > 0 ? Number((nums.reduce((a, b) => a + b, 0) / nums.length).toFixed(1)) : null;

  // Real metrics derived strictly from user activity data
  const speakingFluencyAvg = avgNum(state.speakingReports.map((r) => r.fluencyScore));
  const speakingGrammarAvg = avgNum(state.speakingReports.map((r) => r.grammarScore));
  const speakingPronunciationAvg = avgNum(state.speakingReports.map((r) => r.pronunciationScore));
  const speakingVocabAvg = avgNum(state.speakingReports.map((r) => r.vocabularyScore));
  const interviewAvg = avgNum(state.interviewReports.map((r) => r.overallScore));

  const grammarQuizzes = state.quizAttempts.filter((q) => q.category === 'grammar');
  const grammarQuizPct =
    grammarQuizzes.length > 0
      ? Math.round(grammarQuizzes.reduce((s, q) => s + q.scorePercent, 0) / grammarQuizzes.length)
      : null;

  const listeningQuizzes = state.quizAttempts.filter((q) => q.category === 'listening');
  const listeningQuizPct =
    listeningQuizzes.length > 0
      ? Math.round(listeningQuizzes.reduce((s, q) => s + q.scorePercent, 0) / listeningQuizzes.length)
      : null;

  const vocabLearnedCount = Object.values(state.vocabStatus).filter(
    (st) => st === 'learned'
  ).length;
  const vocabPct = Math.round((vocabLearnedCount / 500) * 100);

  const evaluatedDays = allDays.filter((d) => Boolean(d.selfEvaluation));
  const evalAvg = avgNum(evaluatedDays.map((d) => d.selfEvaluation?.averageScore ?? 0));

  // Overall communication score from available real assessments only
  const availableTenScale = [
    evalAvg,
    speakingFluencyAvg,
    speakingGrammarAvg,
    speakingPronunciationAvg,
    interviewAvg,
    grammarQuizPct !== null ? Number((grammarQuizPct / 10).toFixed(1)) : null,
    listeningQuizPct !== null ? Number((listeningQuizPct / 10).toFixed(1)) : null,
  ].filter((v): v is number => v !== null);

  const overallCommScore =
    availableTenScale.length > 0
      ? (availableTenScale.reduce((a, b) => a + b, 0) / availableTenScale.length).toFixed(1)
      : '—';

  // Real assessment history trend (only evaluated days or speaking reports — never fabricated)
  const trendData = evaluatedDays.slice(-14).map((d) => ({
    day: `L${d.dayNumber}`,
    average: d.selfEvaluation?.averageScore ?? 0,
    confidence: d.selfEvaluation?.ratings.confidence ?? 0,
    fluency: d.selfEvaluation?.ratings.fluency ?? 0,
    softSkills: d.selfEvaluation?.ratings.softSkills ?? 0,
  }));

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

  // Real areas requiring improvement based on actual recorded scores
  const weakAreas: string[] = [];
  if (speakingFluencyAvg !== null && speakingFluencyAvg < 7.5) {
    weakAreas.push(`Speaking Fluency (${speakingFluencyAvg}/10) — practice filler reduction in Speaking Studio.`);
  }
  if (grammarQuizPct !== null && grammarQuizPct < 75) {
    weakAreas.push(`Grammar Accuracy (${grammarQuizPct}%) — review explanations in Grammar Lab.`);
  }
  if (listeningQuizPct !== null && listeningQuizPct < 75) {
    weakAreas.push(`Listening Comprehension (${listeningQuizPct}%) — practice listen-and-repeat drills.`);
  }
  if (interviewAvg !== null && interviewAvg < 7.5) {
    weakAreas.push(`Interview Performance (${interviewAvg}/10) — add quantified STAR outcomes.`);
  }

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-blue-600 dark:text-blue-400">
          <BarChart3 className="h-4 w-4" />
          <span>Personal Performance Analytics</span>
        </div>
        <h2 className="mt-1 text-xl font-bold text-slate-900 dark:text-white">
          Verified Skill Metrics &amp; Real Assessment History
        </h2>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
          All scores below reflect only your real completed exercises, quizzes, interviews, and evaluations.
        </p>
      </div>

      {/* Top Real Summary Cards */}
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            <span>Overall Comm Score</span>
            <Target className="h-4 w-4 text-blue-600" />
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900 dark:text-white">
            {overallCommScore === '—' ? '—' : `${overallCommScore}/10`}
          </p>
          <p className="text-xs text-slate-500">
            {availableTenScale.length > 0
              ? `From ${availableTenScale.length} active metric(s)`
              : 'Complete a module to compute'}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            <span>Levels &amp; Streak</span>
            <Flame className="h-4 w-4 text-amber-500" />
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900 dark:text-white">
            {completionPct}% ({state.streak.current}d)
          </p>
          <p className="text-xs text-slate-500">
            {daysCompletedCount} cleared • {daysRemaining} left
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            <span>Total Practice</span>
            <Clock className="h-4 w-4 text-blue-600" />
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900 dark:text-white">{totalHours}h</p>
          <p className="text-xs text-slate-500">{state.gamification.xp} XP earned</p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            <span>Vocab &amp; Recordings</span>
            <BookOpen className="h-4 w-4 text-emerald-600" />
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900 dark:text-white">
            {vocabLearnedCount} words ({vocabPct}%)
          </p>
          <p className="flex items-center gap-1 text-xs text-slate-500">
            <Mic className="h-3 w-3" /> {state.speakingSessionsCompleted} recordings
          </p>
        </div>
      </div>

      {/* Granular Skill Breakdown */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
        {[
          { label: 'Speaking Fluency', val: speakingFluencyAvg !== null ? `${speakingFluencyAvg}/10` : 'No data yet' },
          { label: 'Grammar', val: grammarQuizPct !== null ? `${grammarQuizPct}%` : speakingGrammarAvg !== null ? `${speakingGrammarAvg}/10` : 'No data yet' },
          { label: 'Vocabulary', val: speakingVocabAvg !== null ? `${speakingVocabAvg}/10` : `${vocabLearnedCount} learned` },
          { label: 'Pronunciation', val: speakingPronunciationAvg !== null ? `${speakingPronunciationAvg}/10` : 'No data yet' },
          { label: 'Listening', val: listeningQuizPct !== null ? `${listeningQuizPct}%` : 'No data yet' },
          { label: 'Mock Interview', val: interviewAvg !== null ? `${interviewAvg}/10` : 'No data yet' },
        ].map((item) => (
          <div
            key={item.label}
            className="rounded-xl border border-slate-200 bg-white p-3.5 shadow-2xs dark:border-slate-800 dark:bg-slate-900"
          >
            <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
              {item.label}
            </span>
            <p className="mt-1 text-base font-bold text-slate-900 dark:text-white">{item.val}</p>
          </div>
        ))}
      </div>

      {/* Areas Requiring Improvement */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <h3 className="text-sm font-bold text-slate-900 dark:text-white">
          Areas Requiring Improvement (Based on Recorded Data)
        </h3>
        {weakAreas.length > 0 ? (
          <ul className="mt-2 list-disc space-y-1 pl-5 text-xs text-slate-700 dark:text-slate-300">
            {weakAreas.map((w, idx) => (
              <li key={idx}>{w}</li>
            ))}
          </ul>
        ) : (
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {availableTenScale.length === 0
              ? 'No weak areas flagged yet—complete exercises in Speaking Studio, Grammar Lab, Listening Lab, or Mock Interview to see diagnostic trends.'
              : 'All currently assessed areas are performing at or above target (7.5+/10 or 75%+). Keep pushing into Debate Battle & Principal levels!'}
          </p>
        )}
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <h3 className="mb-1 text-sm font-semibold text-slate-900 dark:text-white">
            Recorded Daily Assessment Trend
          </h3>
          <p className="mb-4 text-xs text-slate-500">
            Plots submitted self-evaluations only ({evaluatedDays.length} submitted)
          </p>
          {trendData.length === 0 ? (
            <div className="flex h-64 items-center justify-center rounded-xl bg-slate-50 text-xs text-slate-500 dark:bg-slate-800/40">
              Submit your first level self-evaluation to populate this trend chart.
            </div>
          ) : (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={trendData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="day" tick={{ fontSize: 11 }} />
                  <YAxis domain={[0, 10]} tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Legend wrapperStyle={{ fontSize: '12px' }} />
                  <Line type="monotone" dataKey="confidence" name="Presence" stroke="#2563eb" strokeWidth={2} />
                  <Line type="monotone" dataKey="fluency" name="Fluency" stroke="#10b981" strokeWidth={2} />
                  <Line type="monotone" dataKey="softSkills" name="Soft Skills" stroke="#f59e0b" strokeWidth={2} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                Stage-by-Stage Completion &amp; Score
              </h3>
              <p className="text-xs text-slate-500">
                Cleared levels &amp; average score across Stages 1–10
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
                <Bar dataKey="completedDays" name="Levels Cleared" fill="#10b981" radius={[4, 4, 0, 0]} />
                <Bar dataKey="avgScore" name="Avg Score" fill="#2563eb" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* 100-Level Calendar Matrix */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Calendar className="h-4 w-4 text-blue-600" />
            <h3 className="text-base font-semibold text-slate-900 dark:text-white">
              100-Level Progress Matrix
            </h3>
          </div>
          <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600 dark:text-slate-300">
            <span className="flex items-center gap-1.5">
              <span className="h-3 w-3 rounded bg-emerald-600" /> Cleared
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
                <span>L{dp.dayNumber}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
