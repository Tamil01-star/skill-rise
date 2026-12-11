import React from 'react';
import { Eye, Lightbulb, ShieldCheck } from 'lucide-react';
import { useProgress } from '../../context/ProgressContext';
import type { SoftSkillsChallenge } from '../../types/curriculum';

interface SoftSkillsSectionProps {
  dayNumber: number;
  softSkills: SoftSkillsChallenge;
}

export const SoftSkillsSection: React.FC<SoftSkillsSectionProps> = ({
  dayNumber,
  softSkills,
}) => {
  const { getDayProgress, updateSoftSkillsNote, revealHint } = useProgress();
  const dp = getDayProgress(dayNumber);
  const solutionVisible = dp.hintsRevealed.softSkills;

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-4 dark:border-slate-700 dark:bg-slate-800/50">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-100 px-2.5 py-0.5 text-xs font-semibold text-blue-800 dark:bg-blue-950 dark:text-blue-300">
          <ShieldCheck className="h-3.5 w-3.5" />
          {softSkills.skillCategory}
        </span>

        <h4 className="mt-2.5 text-base font-bold text-slate-900 dark:text-white">
          {softSkills.title}
        </h4>

        <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-3">
          <div className="rounded-xl bg-white p-3 text-xs dark:bg-slate-900">
            <span className="font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              1. Situation
            </span>
            <p className="mt-1 leading-relaxed text-slate-700 dark:text-slate-300">
              {softSkills.situation}
            </p>
          </div>
          <div className="rounded-xl bg-white p-3 text-xs dark:bg-slate-900">
            <span className="font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              2. Problem
            </span>
            <p className="mt-1 leading-relaxed text-slate-700 dark:text-slate-300">
              {softSkills.problemStatement}
            </p>
          </div>
          <div className="rounded-xl bg-white p-3 text-xs dark:bg-slate-900">
            <span className="font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              3. Your Task
            </span>
            <p className="mt-1 leading-relaxed text-slate-700 dark:text-slate-300">
              {softSkills.userTask}
            </p>
          </div>
        </div>
      </div>

      {/* 3 Reflection Questions */}
      <div className="space-y-3">
        <h5 className="text-sm font-semibold text-slate-900 dark:text-white">
          Reflection Questions
        </h5>
        {softSkills.reflectionQuestions.map((q, idx) => (
          <div
            key={idx}
            className="rounded-xl border border-slate-200 bg-white p-3.5 dark:border-slate-700 dark:bg-slate-900"
          >
            <label className="block text-xs font-semibold text-slate-800 dark:text-slate-200">
              {idx + 1}. {q}
            </label>
            <textarea
              rows={2}
              value={dp.softSkillsNotes[idx]}
              onChange={(e) =>
                updateSoftSkillsNote(dayNumber, idx as 0 | 1 | 2, e.target.value)
              }
              placeholder="Write your approach..."
              className="mt-2 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 outline-none focus:border-blue-500 focus:bg-white dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            />
          </div>
        ))}
      </div>

      {/* Hidden Suggested Approach */}
      {!solutionVisible ? (
        <button
          type="button"
          onClick={() => revealHint(dayNumber, 'softSkills')}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-200"
        >
          <Eye className="h-3.5 w-3.5" />
          Reveal Solution
        </button>
      ) : (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 dark:border-emerald-900/50 dark:bg-emerald-950/30">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
            <Lightbulb className="h-4 w-4" />
            Suggested Professional Approach
          </div>
          <p className="mt-1.5 text-sm leading-relaxed text-slate-800 dark:text-slate-200">
            {softSkills.suggestedApproach}
          </p>
        </div>
      )}
    </div>
  );
};
