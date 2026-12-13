import React, { useState } from 'react';
import { CheckCircle2, Lock, PlayCircle, Search } from 'lucide-react';
import { STAGES } from '../constants/stages';
import { useProgress } from '../context/ProgressContext';
import { CURRICULUM } from '../data/curriculum';

export const RoadmapPage: React.FC = () => {
  const { state, setSelectedDay, setActivePage, getDayProgress } = useProgress();
  const [stageFilter, setStageFilter] = useState<number>(0);
  const [query, setQuery] = useState('');

  const filteredDays = CURRICULUM.filter((d) => {
    const matchesStage = stageFilter === 0 || d.stage === stageFilter;
    const q = query.trim().toLowerCase();
    const matchesQuery =
      !q ||
      d.title.toLowerCase().includes(q) ||
      d.speakingObjective.toLowerCase().includes(q) ||
      d.softSkills.skillCategory.toLowerCase().includes(q) ||
      `day ${d.dayNumber}`.includes(q);
    return matchesStage && matchesQuery;
  });

  const openDay = (dayNumber: number) => {
    setSelectedDay(dayNumber);
    setActivePage('training');
  };

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <h2 className="text-xl font-bold text-slate-900 dark:text-white">
          100-Day Training Roadmap
        </h2>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
          Ten progressive stages from Beginner self-introductions to Expert real-world communication. Complete each day&apos;s 6 activities and self-evaluation to unlock the next day.
        </p>

        <div className="mt-4 flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
            <Search className="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search topics, soft skills, or day number..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pr-3 pl-9 text-sm text-slate-900 outline-none focus:border-blue-500 focus:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>

          <select
            value={stageFilter}
            onChange={(e) => setStageFilter(Number(e.target.value))}
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-800 outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
          >
            <option value={0}>All 10 Stages (Days 1–100)</option>
            {STAGES.map((s) => (
              <option key={s.stage} value={s.stage}>
                {s.title} ({s.level})
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {filteredDays.map((day) => {
          const dp = getDayProgress(day.dayNumber);
          const isCurrent = day.dayNumber === state.currentDay;

          return (
            <div
              key={day.dayNumber}
              className={`flex flex-col justify-between rounded-2xl border p-5 transition-colors ${
                dp.completed
                  ? 'border-emerald-200 bg-white dark:border-emerald-900/50 dark:bg-slate-900'
                  : isCurrent
                  ? 'border-blue-300 bg-white shadow-xs dark:border-blue-800 dark:bg-slate-900'
                  : dp.unlocked
                  ? 'border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900'
                  : 'border-slate-200 bg-slate-50/70 opacity-75 dark:border-slate-800 dark:bg-slate-900/50'
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-semibold text-blue-700 dark:bg-blue-950/60 dark:text-blue-300">
                    Level {day.dayNumber} • {day.level}
                  </span>
                  {dp.completed ? (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                      <CheckCircle2 className="h-4 w-4" />
                      Completed
                    </span>
                  ) : dp.unlocked ? (
                    <span className="text-xs font-semibold text-blue-600 dark:text-blue-400">
                      {isCurrent ? 'Current Day' : 'Unlocked'}
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-400">
                      <Lock className="h-3.5 w-3.5" />
                      Locked
                    </span>
                  )}
                </div>

                <h3 className="mt-2.5 text-base font-semibold text-slate-900 dark:text-white">
                  {day.title}
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                  {day.speakingObjective}
                </p>
                <div className="mt-3 flex flex-wrap gap-1.5 text-[11px] text-slate-500 dark:text-slate-400">
                  <span className="rounded-md bg-slate-100 px-2 py-0.5 dark:bg-slate-800">
                    Soft Skill: {day.softSkills.skillCategory}
                  </span>
                  <span className="rounded-md bg-slate-100 px-2 py-0.5 dark:bg-slate-800">
                    5 Words
                  </span>
                  <span className="rounded-md bg-slate-100 px-2 py-0.5 dark:bg-slate-800">
                    60 Min
                  </span>
                </div>
              </div>

              <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  disabled={!dp.unlocked}
                  onClick={() => openDay(day.dayNumber)}
                  className={`inline-flex w-full items-center justify-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold transition-colors ${
                    dp.unlocked
                      ? dp.completed
                        ? 'border border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300'
                        : 'bg-blue-600 text-white hover:bg-blue-700'
                      : 'cursor-not-allowed bg-slate-200 text-slate-400 dark:bg-slate-800 dark:text-slate-600'
                  }`}
                >
                  {dp.unlocked ? (
                    <>
                      <PlayCircle className="h-4 w-4" />
                      {dp.completed ? 'Review Day' : 'Start Training'}
                    </>
                  ) : (
                    <>
                      <Lock className="h-3.5 w-3.5" />
                      Clear Level {day.dayNumber - 1} to Unlock
                    </>
                  )}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
