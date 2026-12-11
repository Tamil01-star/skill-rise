import React, { useState } from 'react';
import { Users } from 'lucide-react';
import { SoftSkillsSection } from '../components/activities/SoftSkillsSection';
import { useProgress } from '../context/ProgressContext';
import { CURRICULUM, getDayCurriculum } from '../data/curriculum';

export const SoftSkillsLabPage: React.FC = () => {
  const { state, getDayProgress } = useProgress();
  const [dayNum, setDayNum] = useState<number>(state.currentDay);
  const [categoryFilter, setCategoryFilter] = useState<string>('All');

  const unlockedDays = CURRICULUM.filter((d) => getDayProgress(d.dayNumber).unlocked);
  const categories = Array.from(
    new Set(unlockedDays.map((d) => d.softSkills.skillCategory))
  );

  const visibleDays = unlockedDays.filter(
    (d) => categoryFilter === 'All' || d.softSkills.skillCategory === categoryFilter
  );

  const activeDay = getDayCurriculum(dayNum);

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-blue-600 dark:text-blue-400">
              <Users className="h-4 w-4" />
              <span>Soft Skills Lab</span>
            </div>
            <h2 className="mt-1 text-xl font-bold text-slate-900 dark:text-white">
              Real-World Workplace &amp; Campus Scenarios
            </h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
              Practice leadership, teamwork, conflict resolution, negotiation, and emotional intelligence.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <select
              value={categoryFilter}
              onChange={(e) => {
                const cat = e.target.value;
                setCategoryFilter(cat);
                const firstMatch = unlockedDays.find(
                  (d) => cat === 'All' || d.softSkills.skillCategory === cat
                );
                if (firstMatch) setDayNum(firstMatch.dayNumber);
              }}
              className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-800 outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            >
              <option value="All">All Categories</option>
              {categories.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>

            <select
              value={dayNum}
              onChange={(e) => setDayNum(Number(e.target.value))}
              className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-800 outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            >
              {visibleDays.map((d) => (
                <option key={d.dayNumber} value={d.dayNumber}>
                  Day {d.dayNumber}: {d.softSkills.title}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <SoftSkillsSection dayNumber={dayNum} softSkills={activeDay.softSkills} />
      </div>
    </div>
  );
};
