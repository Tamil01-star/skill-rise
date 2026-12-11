import React, { useState } from 'react';
import { ExternalLink, Eye, EyeOff, Headphones } from 'lucide-react';
import { useProgress } from '../../context/ProgressContext';
import type { ListeningActivity } from '../../types/curriculum';

interface ListeningSectionProps {
  dayNumber: number;
  listening: ListeningActivity;
}

export const ListeningSection: React.FC<ListeningSectionProps> = ({
  dayNumber,
  listening,
}) => {
  const { getDayProgress, updateListeningNote } = useProgress();
  const [showSampleAnswers, setShowSampleAnswers] = useState(false);

  const dp = getDayProgress(dayNumber);

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-blue-100 bg-blue-50/60 p-4 dark:border-blue-900/40 dark:bg-blue-950/30">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-blue-700 dark:text-blue-300">
              <Headphones className="h-4 w-4" />
              <span>{listening.sourceName}</span>
            </div>
            <h4 className="text-base font-semibold text-slate-900 dark:text-white">
              {listening.topic}
            </h4>
            <p className="text-xs text-slate-700 dark:text-slate-300">
              <span className="font-semibold">Objective:</span> {listening.objective}
            </p>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              {listening.resourceGuide}
            </p>
          </div>

          <a
            href={listening.sourceUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700"
          >
            Open {listening.sourceName}
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </div>
      </div>

      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h5 className="text-sm font-semibold text-slate-900 dark:text-white">
            Comprehension Questions
          </h5>
          <button
            type="button"
            onClick={() => setShowSampleAnswers((v) => !v)}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 hover:text-blue-700 dark:text-blue-400"
          >
            {showSampleAnswers ? (
              <>
                <EyeOff className="h-3.5 w-3.5" />
                Hide Guide Answers
              </>
            ) : (
              <>
                <Eye className="h-3.5 w-3.5" />
                Check Guide Answers
              </>
            )}
          </button>
        </div>

        {listening.questions.map((q, idx) => (
          <div
            key={idx}
            className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 dark:border-slate-700 dark:bg-slate-800/50"
          >
            <label className="block text-xs font-semibold text-slate-800 dark:text-slate-200">
              {idx + 1}. {q.question}
            </label>
            <textarea
              rows={2}
              value={dp.listeningNotes[idx]}
              onChange={(e) =>
                updateListeningNote(dayNumber, idx as 0 | 1 | 2, e.target.value)
              }
              placeholder="Write what you heard..."
              className="mt-2 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800 outline-none focus:border-blue-500 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-100"
            />
            {showSampleAnswers && (
              <p className="mt-2 rounded-lg bg-emerald-50 px-3 py-2 text-xs text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300">
                <span className="font-semibold">Guide Answer:</span> {q.sampleAnswer}
              </p>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};
