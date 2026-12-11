import React, { useState } from 'react';
import { FileEdit } from 'lucide-react';
import { SpeechContentSection } from '../components/activities/SpeechContentSection';
import { useProgress } from '../context/ProgressContext';
import { CURRICULUM, getDayCurriculum } from '../data/curriculum';

export const SpeechCreatorPage: React.FC = () => {
  const { state, getDayProgress } = useProgress();
  const [dayNum, setDayNum] = useState<number>(state.currentDay);

  const unlockedDays = CURRICULUM.filter((d) => getDayProgress(d.dayNumber).unlocked);
  const curriculum = getDayCurriculum(dayNum);

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-blue-600 dark:text-blue-400">
              <FileEdit className="h-4 w-4" />
              <span>Speech Content Creator</span>
            </div>
            <h2 className="mt-1 text-xl font-bold text-slate-900 dark:text-white">
              Draft &amp; Structure Your Speeches
            </h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
              Organize your thoughts into 6 clear sections with auto-save, word count, and copy support.
            </p>
          </div>

          <select
            value={dayNum}
            onChange={(e) => setDayNum(Number(e.target.value))}
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-medium text-slate-800 outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
          >
            {unlockedDays.map((d) => (
              <option key={d.dayNumber} value={d.dayNumber}>
                Day {d.dayNumber}: {d.title}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <SpeechContentSection
          dayNumber={dayNum}
          speechContent={curriculum.speechContent}
        />
      </div>
    </div>
  );
};
