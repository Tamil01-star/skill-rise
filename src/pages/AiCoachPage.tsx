import React, { useEffect, useState } from 'react';
import { ArrowRight, Bot, CheckCircle2, RefreshCw, Sparkles } from 'lucide-react';
import { useProgress } from '../context/ProgressContext';
import { aiClient, type CoachPlanResponse } from '../services/aiClient';
import type { PageId } from '../types/progress';

export const AiCoachPage: React.FC = () => {
  const { state, setActivePage } = useProgress();
  const [plan, setPlan] = useState<CoachPlanResponse | null>(null);
  const [loading, setLoading] = useState(false);

  const completedDays = Object.values(state.days).filter((d) => d.completed).length;

  const avg = (nums: number[]) =>
    nums.length > 0 ? Number((nums.reduce((a, b) => a + b, 0) / nums.length).toFixed(1)) : null;

  const avgSpeaking = avg(state.speakingReports.map((r) => r.overallScore));
  const avgInterview = avg(state.interviewReports.map((r) => r.overallScore));
  const grammarQuizzes = state.quizAttempts.filter((q) => q.category === 'grammar');
  const avgGrammar =
    grammarQuizzes.length > 0
      ? Math.round(grammarQuizzes.reduce((s, q) => s + q.scorePercent, 0) / grammarQuizzes.length)
      : null;
  const listeningQuizzes = state.quizAttempts.filter((q) => q.category === 'listening');
  const avgListening =
    listeningQuizzes.length > 0
      ? Math.round(listeningQuizzes.reduce((s, q) => s + q.scorePercent, 0) / listeningQuizzes.length)
      : null;

  const loadCoach = async () => {
    setLoading(true);
    try {
      const res = await aiClient.getPersonalCoachPlan({
        completedDays,
        currentLevel: state.currentDay,
        streakCurrent: state.streak.current,
        avgSpeaking,
        avgGrammar,
        avgInterview,
        avgListening,
        speakingCount: state.speakingReports.length,
        interviewCount: state.interviewReports.length,
        debateCount: state.debateReports.length,
      });
      setPlan(res);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadCoach();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-blue-600 dark:text-blue-400">
              <Bot className="h-4 w-4" />
              <span>AI Personal Communication Coach</span>
            </div>
            <h2 className="mt-1 text-xl font-bold text-slate-900 dark:text-white">
              Data-Driven Coaching &amp; Personalized Daily Plan
            </h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
              Analyzes your real recorded speaking, grammar, listening, and interview results to guide what to practice next.
            </p>
          </div>

          <button
            type="button"
            disabled={loading}
            onClick={loadCoach}
            className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh Coaching Plan
          </button>
        </div>
      </div>

      {plan && (
        <>
          <div className="rounded-2xl border border-blue-200 bg-blue-50/70 p-6 dark:border-blue-900/50 dark:bg-blue-950/30 space-y-3">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-blue-700 dark:text-blue-300">
                <Sparkles className="h-4 w-4" /> Weekly Performance Summary
              </span>
              <span className="text-[11px] font-semibold text-blue-700 dark:text-blue-300">
                Engine: {plan.engine}
              </span>
            </div>
            <p className="text-sm leading-relaxed text-slate-900 dark:text-white">{plan.summary}</p>
            <p className="text-xs font-medium text-emerald-700 dark:text-emerald-300">
              {plan.motivation}
            </p>
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Focus Areas Identified
              </h3>
              <ul className="mt-3 space-y-2.5">
                {plan.weakAreas.map((w, i) => (
                  <li
                    key={i}
                    className="flex items-start gap-2 rounded-xl bg-slate-50 p-3 text-xs text-slate-700 dark:bg-slate-800/50 dark:text-slate-200"
                  >
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" />
                    <span>{w}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Recommended Next Activities
              </h3>
              <div className="mt-3 space-y-2.5">
                {plan.dailyPlan.map((item, i) => (
                  <div
                    key={i}
                    className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-3 dark:border-slate-700 dark:bg-slate-800/40"
                  >
                    <div>
                      <p className="text-sm font-semibold text-slate-900 dark:text-white">
                        {item.title}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">{item.reason}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setActivePage(item.module as PageId)}
                      className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-700"
                    >
                      Open
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
};
