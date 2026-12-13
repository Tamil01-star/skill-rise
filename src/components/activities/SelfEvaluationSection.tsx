import React, { useState } from 'react';
import { CheckCircle2, Sparkles } from 'lucide-react';
import { DAILY_ACTIVITIES } from '../../constants/stages';
import { useProgress } from '../../context/ProgressContext';
import type { EvaluationRatings } from '../../types/progress';

interface SelfEvaluationSectionProps {
  dayNumber: number;
  customQuestions: string[];
}

const RATING_FIELDS: { key: keyof EvaluationRatings; label: string }[] = [
  { key: 'confidence', label: 'Executive Presence & Confidence' },
  { key: 'fluency', label: 'Speaking Fluency & Pacing' },
  { key: 'grammar', label: 'Technical Clarity & Precision' },
  { key: 'vocabulary', label: 'Engineering Vocabulary Usage' },
  { key: 'pronunciation', label: 'Pronunciation & Enunciation' },
  { key: 'clarity', label: 'Conciseness (BLUF Structure)' },
  { key: 'softSkills', label: 'Soft Skills & Trade-Off Reasoning' },
];

export const SelfEvaluationSection: React.FC<SelfEvaluationSectionProps> = ({
  dayNumber,
  customQuestions,
}) => {
  const { getDayProgress, submitSelfEvaluation } = useProgress();
  const dp = getDayProgress(dayNumber);
  const existing = dp.selfEvaluation;

  const [ratings, setRatings] = useState<EvaluationRatings>(
    existing?.ratings ?? {
      confidence: 7,
      fluency: 7,
      grammar: 7,
      vocabulary: 7,
      pronunciation: 7,
      clarity: 7,
      softSkills: 7,
    }
  );
  const [learnedToday, setLearnedToday] = useState(existing?.learnedToday ?? '');
  const [mistakesMade, setMistakesMade] = useState(existing?.mistakesMade ?? '');
  const [improveTomorrow, setImproveTomorrow] = useState(existing?.improveTomorrow ?? '');
  const [completedAllSix, setCompletedAllSix] = useState(existing?.completedAllSix ?? true);
  const [feedbackMsg, setFeedbackMsg] = useState<string | null>(null);

  const values = Object.values(ratings);
  const averageScore = Number(
    (values.reduce((a, b) => a + b, 0) / values.length).toFixed(1)
  );

  const otherFiveCompleted = DAILY_ACTIVITIES.filter(
    (a) => a.id !== 'selfEvaluation'
  ).every((a) => dp.activities[a.id].completed);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const { unlockedNext } = submitSelfEvaluation(dayNumber, {
      ratings,
      averageScore,
      learnedToday,
      mistakesMade,
      improveTomorrow,
      completedAllSix,
      submittedAt: new Date().toISOString(),
    });

    if (unlockedNext) {
      setFeedbackMsg(
        `Level ${dayNumber} cleared! Automatically advancing to Level ${dayNumber + 1}...`
      );
    } else if (!otherFiveCompleted) {
      setFeedbackMsg(
        'Assessment saved! Complete the remaining activities above to unlock the next level.'
      );
    } else {
      setFeedbackMsg(`Level ${dayNumber} assessment updated (Average: ${averageScore}/10).`);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      {customQuestions.length > 0 && (
        <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 text-xs text-slate-700 dark:border-slate-700 dark:bg-slate-800/50 dark:text-slate-300">
          <p className="font-semibold text-slate-900 dark:text-white">
            Today&apos;s Quick Check-In Prompts:
          </p>
          <ul className="mt-1.5 list-disc space-y-1 pl-4">
            {customQuestions.map((q, idx) => (
              <li key={idx}>{q}</li>
            ))}
          </ul>
        </div>
      )}

      {/* 7 Sliders */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {RATING_FIELDS.map((field) => (
          <div
            key={field.key}
            className="rounded-xl border border-slate-200 bg-slate-50/60 p-3.5 dark:border-slate-700 dark:bg-slate-800/40"
          >
            <div className="flex items-center justify-between text-xs font-semibold">
              <span className="text-slate-800 dark:text-slate-200">{field.label}</span>
              <span className="rounded-md bg-blue-600 px-2 py-0.5 text-white">
                {ratings[field.key]} / 10
              </span>
            </div>
            <input
              type="range"
              min={1}
              max={10}
              value={ratings[field.key]}
              onChange={(e) =>
                setRatings((prev) => ({
                  ...prev,
                  [field.key]: Number(e.target.value),
                }))
              }
              className="mt-2.5 w-full accent-blue-600"
            />
          </div>
        ))}

        {/* Automatic Daily Average Card */}
        <div className="flex flex-col justify-center rounded-xl border border-blue-200 bg-blue-50/70 p-4 dark:border-blue-900/50 dark:bg-blue-950/30">
          <span className="text-xs font-semibold uppercase tracking-wider text-blue-700 dark:text-blue-300">
            Daily Average Score
          </span>
          <p className="mt-1 text-2xl font-bold text-blue-900 dark:text-white">
            {averageScore} <span className="text-sm font-normal text-blue-700 dark:text-blue-300">/ 10</span>
          </p>
        </div>
      </div>

      {/* 3 Reflection Text Areas + Checkbox */}
      <div className="space-y-3">
        <div>
          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
            What did I learn today?
          </label>
          <textarea
            rows={2}
            value={learnedToday}
            onChange={(e) => setLearnedToday(e.target.value)}
            placeholder="Key takeaways from today's 60-minute session..."
            className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
            What mistakes did I make?
          </label>
          <textarea
            rows={2}
            value={mistakesMade}
            onChange={(e) => setMistakesMade(e.target.value)}
            placeholder="Grammar slips, filler words, rushing, or missed points..."
            className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
            What should I improve tomorrow?
          </label>
          <textarea
            rows={2}
            value={improveTomorrow}
            onChange={(e) => setImproveTomorrow(e.target.value)}
            placeholder="One concrete focus for tomorrow..."
            className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
          />
        </div>

        <label className="flex items-center gap-2.5 text-sm font-medium text-slate-800 dark:text-slate-200">
          <input
            type="checkbox"
            checked={completedAllSix}
            onChange={(e) => setCompletedAllSix(e.target.checked)}
            className="h-4 w-4 rounded accent-blue-600"
          />
          Did I complete all six activities honestly today?
        </label>
      </div>

      {feedbackMsg && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800 dark:border-emerald-900/50 dark:bg-emerald-950/40 dark:text-emerald-300">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{feedbackMsg}</span>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        {!otherFiveCompleted && (
          <p className="text-xs text-amber-600 dark:text-amber-400">
            Note: Mark the other 5 activities complete to unlock Day {Math.min(100, dayNumber + 1)} upon submission.
          </p>
        )}
        <button
          type="submit"
          className="ml-auto inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
        >
          <Sparkles className="h-4 w-4" />
          {existing ? 'Update Daily Evaluation' : 'Save & Submit Evaluation'}
        </button>
      </div>
    </form>
  );
};
