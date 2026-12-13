import React, { useState } from 'react';
import { Mic } from 'lucide-react';
import { DayVisualCard } from '../components/DayVisualCard';
import { SpeakingSection } from '../components/activities/SpeakingSection';
import { useProgress } from '../context/ProgressContext';
import { CURRICULUM, getDayCurriculum } from '../data/curriculum';

export const SpeakingPracticePage: React.FC = () => {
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
              <Mic className="h-4 w-4" />
              <span>Speaking Practice Studio</span>
            </div>
            <h2 className="mt-1 text-xl font-bold text-slate-900 dark:text-white">
              Practice &amp; Record Your Speech
            </h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
              Attempt speaking aloud before revealing hints. Recordings stay strictly in your browser.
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

      <DayVisualCard dayNumber={dayNum} visual={curriculum.visual} compact />

      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <SpeakingSection
          dayNumber={dayNum}
          speaking={curriculum.speaking}
          targetWords={curriculum.vocabulary.map((v) => v.word)}
        />
      </div>
    </div>
  );
};
