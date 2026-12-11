import React, { useState } from 'react';
import { NotebookPen, Plus, Search, Trash2 } from 'lucide-react';
import { useProgress } from '../context/ProgressContext';

export const JournalPage: React.FC = () => {
  const { state, saveJournalEntry, deleteJournalEntry } = useProgress();

  const [dayNumber, setDayNumber] = useState<number>(state.currentDay);
  const [learningExperience, setLearningExperience] = useState('');
  const [biggestChallenge, setBiggestChallenge] = useState('');
  const [newThingsLearned, setNewThingsLearned] = useState('');
  const [personalObservations, setPersonalObservations] = useState('');
  const [tomorrowTarget, setTomorrowTarget] = useState('');
  const [search, setSearch] = useState('');
  const [savedMsg, setSavedMsg] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!learningExperience.trim() && !newThingsLearned.trim()) return;

    saveJournalEntry({
      dayNumber,
      date: new Date().toISOString().slice(0, 10),
      learningExperience,
      biggestChallenge,
      newThingsLearned,
      personalObservations,
      tomorrowTarget,
    });

    setLearningExperience('');
    setBiggestChallenge('');
    setNewThingsLearned('');
    setPersonalObservations('');
    setTomorrowTarget('');
    setSavedMsg(true);
    window.setTimeout(() => setSavedMsg(false), 2500);
  };

  const filteredEntries = state.journal.filter((j) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      j.learningExperience.toLowerCase().includes(q) ||
      j.biggestChallenge.toLowerCase().includes(q) ||
      j.newThingsLearned.toLowerCase().includes(q) ||
      j.personalObservations.toLowerCase().includes(q) ||
      j.tomorrowTarget.toLowerCase().includes(q) ||
      `day ${j.dayNumber}`.includes(q)
    );
  });

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-blue-600 dark:text-blue-400">
          <NotebookPen className="h-4 w-4" />
          <span>Daily Journal</span>
        </div>
        <h2 className="mt-1 text-xl font-bold text-slate-900 dark:text-white">
          Reflect on Your Daily Communication Journey
        </h2>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
          Capture challenges, new phrases, personal observations, and tomorrow&apos;s target.
        </p>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div className="flex flex-wrap items-center gap-3">
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              Training Day:
            </label>
            <input
              type="number"
              min={1}
              max={100}
              value={dayNumber}
              onChange={(e) => setDayNumber(Math.min(100, Math.max(1, Number(e.target.value))))}
              className="w-24 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-sm text-slate-900 outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Daily Learning Experience
              </label>
              <textarea
                rows={3}
                value={learningExperience}
                onChange={(e) => setLearningExperience(e.target.value)}
                placeholder="How did today's 60-minute session feel?"
                className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-500 focus:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Biggest Challenge
              </label>
              <textarea
                rows={3}
                value={biggestChallenge}
                onChange={(e) => setBiggestChallenge(e.target.value)}
                placeholder="Where did you hesitate or get stuck?"
                className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-500 focus:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                New Things Learned
              </label>
              <textarea
                rows={3}
                value={newThingsLearned}
                onChange={(e) => setNewThingsLearned(e.target.value)}
                placeholder="Words, phrases, or soft-skills frameworks..."
                className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-500 focus:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Personal Observations
              </label>
              <textarea
                rows={3}
                value={personalObservations}
                onChange={(e) => setPersonalObservations(e.target.value)}
                placeholder="Voice tone, body language, confidence notes..."
                className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-500 focus:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Tomorrow&apos;s Improvement Target
            </label>
            <input
              type="text"
              value={tomorrowTarget}
              onChange={(e) => setTomorrowTarget(e.target.value)}
              placeholder="One specific focus for tomorrow..."
              className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-500 focus:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>

          <div className="flex items-center justify-between">
            {savedMsg ? (
              <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                Journal entry saved!
              </span>
            ) : (
              <span />
            )}
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
            >
              <Plus className="h-4 w-4" />
              Save Journal Entry
            </button>
          </div>
        </form>
      </div>

      {/* Searchable History */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <h3 className="text-base font-semibold text-slate-900 dark:text-white">
            Journal History ({state.journal.length})
          </h3>
          <div className="relative w-full sm:w-72">
            <Search className="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search past entries..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-1.5 pr-3 pl-9 text-sm text-slate-900 outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>
        </div>

        <div className="mt-4 space-y-3">
          {filteredEntries.length === 0 ? (
            <p className="py-6 text-center text-sm text-slate-500 dark:text-slate-400">
              No journal entries yet. Write your first reflection above!
            </p>
          ) : (
            filteredEntries.map((entry) => (
              <div
                key={entry.id}
                className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-700 dark:bg-slate-800/40"
              >
                <div className="flex items-center justify-between">
                  <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-semibold text-blue-700 dark:bg-blue-950/60 dark:text-blue-300">
                    Day {entry.dayNumber} • {entry.date}
                  </span>
                  <button
                    type="button"
                    onClick={() => deleteJournalEntry(entry.id)}
                    className="rounded-lg p-1 text-slate-400 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/40"
                    title="Delete entry"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>

                <div className="mt-2.5 space-y-1.5 text-xs text-slate-700 dark:text-slate-300">
                  {entry.learningExperience && (
                    <p>
                      <span className="font-semibold text-slate-900 dark:text-white">Experience: </span>
                      {entry.learningExperience}
                    </p>
                  )}
                  {entry.biggestChallenge && (
                    <p>
                      <span className="font-semibold text-slate-900 dark:text-white">Challenge: </span>
                      {entry.biggestChallenge}
                    </p>
                  )}
                  {entry.newThingsLearned && (
                    <p>
                      <span className="font-semibold text-slate-900 dark:text-white">Learned: </span>
                      {entry.newThingsLearned}
                    </p>
                  )}
                  {entry.personalObservations && (
                    <p>
                      <span className="font-semibold text-slate-900 dark:text-white">Observations: </span>
                      {entry.personalObservations}
                    </p>
                  )}
                  {entry.tomorrowTarget && (
                    <p>
                      <span className="font-semibold text-slate-900 dark:text-white">Tomorrow&apos;s Target: </span>
                      {entry.tomorrowTarget}
                    </p>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
