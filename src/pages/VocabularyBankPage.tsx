import React, { useMemo, useState } from 'react';
import { BookCheck, BookMarked, RotateCw, Search, Volume2 } from 'lucide-react';
import { useProgress } from '../context/ProgressContext';
import { CURRICULUM } from '../data/curriculum';
import type { VocabStatus } from '../types/progress';

export const VocabularyBankPage: React.FC = () => {
  const { state, setVocabStatus, getDayProgress } = useProgress();
  const [filter, setFilter] = useState<'all' | VocabStatus>('all');
  const [search, setSearch] = useState('');

  const unlockedWords = useMemo(() => {
    return CURRICULUM.filter((d) => getDayProgress(d.dayNumber).unlocked).flatMap((d) =>
      d.vocabulary.map((w) => ({
        ...w,
        dayNumber: d.dayNumber,
        level: d.level,
      }))
    );
  }, [getDayProgress]);

  const counts = useMemo(() => {
    let learned = 0;
    let revision = 0;
    let unseen = 0;
    unlockedWords.forEach((w) => {
      const st = state.vocabStatus[w.id] ?? 'unseen';
      if (st === 'learned') learned++;
      else if (st === 'revision') revision++;
      else unseen++;
    });
    return { total: unlockedWords.length, learned, revision, unseen };
  }, [unlockedWords, state.vocabStatus]);

  const filtered = unlockedWords.filter((w) => {
    const st = state.vocabStatus[w.id] ?? 'unseen';
    const matchesFilter = filter === 'all' || st === filter;
    const q = search.trim().toLowerCase();
    const matchesSearch =
      !q ||
      w.word.toLowerCase().includes(q) ||
      w.meaning.toLowerCase().includes(q) ||
      w.synonym.toLowerCase().includes(q);
    return matchesFilter && matchesSearch;
  });

  const speakWord = (text: string) => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(text);
      utter.lang = 'en-US';
      utter.rate = 0.9;
      window.speechSynthesis.speak(utter);
    }
  };

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-blue-600 dark:text-blue-400">
          <BookMarked className="h-4 w-4" />
          <span>Vocabulary Revision Bank</span>
        </div>
        <h2 className="mt-1 text-xl font-bold text-slate-900 dark:text-white">
          Unlocked Words &amp; Revision Tracker
        </h2>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
          Review words from all unlocked days, listen to pronunciation, and mark words for revision.
        </p>

        {/* Stats */}
        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800/60">
            <span className="text-xs text-slate-500 dark:text-slate-400">Unlocked Words</span>
            <p className="text-lg font-bold text-slate-900 dark:text-white">{counts.total}</p>
          </div>
          <div className="rounded-xl bg-emerald-50 p-3 dark:bg-emerald-950/30">
            <span className="text-xs text-emerald-700 dark:text-emerald-300">Learned</span>
            <p className="text-lg font-bold text-emerald-700 dark:text-emerald-300">{counts.learned}</p>
          </div>
          <div className="rounded-xl bg-amber-50 p-3 dark:bg-amber-950/30">
            <span className="text-xs text-amber-700 dark:text-amber-300">Need Revision</span>
            <p className="text-lg font-bold text-amber-700 dark:text-amber-300">{counts.revision}</p>
          </div>
          <div className="rounded-xl bg-blue-50 p-3 dark:bg-blue-950/30">
            <span className="text-xs text-blue-700 dark:text-blue-300">Unseen</span>
            <p className="text-lg font-bold text-blue-700 dark:text-blue-300">{counts.unseen}</p>
          </div>
        </div>

        {/* Filter & Search */}
        <div className="mt-4 flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
            <Search className="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search words, meanings, or synonyms..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pr-3 pl-9 text-sm text-slate-900 outline-none focus:border-blue-500 focus:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>
          <div className="flex flex-wrap gap-2">
            {(['all', 'revision', 'learned', 'unseen'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setFilter(tab)}
                className={`rounded-xl px-3 py-2 text-xs font-semibold capitalize transition-colors ${
                  filter === tab
                    ? 'bg-blue-600 text-white'
                    : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                }`}
              >
                {tab === 'revision' ? 'Need Revision' : tab}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="space-y-3">
        {filtered.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
            No vocabulary words match this filter yet.
          </div>
        ) : (
          filtered.map((item) => {
            const st = state.vocabStatus[item.id] ?? 'unseen';
            return (
              <div
                key={item.id}
                className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs dark:border-slate-800 dark:bg-slate-900"
              >
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                        Day {item.dayNumber}
                      </span>
                      <h4 className="text-base font-bold text-slate-900 dark:text-white">
                        {item.word}
                      </h4>
                      <span className="font-mono text-xs text-slate-500">/{item.pronunciation}/</span>
                      <button
                        type="button"
                        onClick={() => speakWord(item.word)}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2 py-0.5 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200"
                      >
                        <Volume2 className="h-3.5 w-3.5 text-blue-600" />
                        Speak
                      </button>
                    </div>
                    <p className="text-sm text-slate-700 dark:text-slate-200">
                      {item.meaning} <span className="text-slate-400">•</span>{' '}
                      <span className="text-xs text-slate-500">Tamil: {item.tamilMeaning}</span>
                    </p>
                    <p className="text-xs italic text-slate-500 dark:text-slate-400">
                      &ldquo;{item.example}&rdquo; (Synonym: {item.synonym})
                    </p>
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setVocabStatus(item.id, 'learned')}
                      className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold ${
                        st === 'learned'
                          ? 'bg-emerald-600 text-white'
                          : 'border border-slate-200 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300'
                      }`}
                    >
                      <BookCheck className="h-3.5 w-3.5" />
                      Learned
                    </button>
                    <button
                      type="button"
                      onClick={() => setVocabStatus(item.id, 'revision')}
                      className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold ${
                        st === 'revision'
                          ? 'bg-amber-500 text-white'
                          : 'border border-slate-200 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300'
                      }`}
                    >
                      <RotateCw className="h-3.5 w-3.5" />
                      Revision
                    </button>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
