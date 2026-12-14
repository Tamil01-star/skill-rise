import React, { useMemo, useState } from 'react';
import {
  BookCheck,
  BookMarked,
  CheckCircle2,
  FlipHorizontal,
  HelpCircle,
  Plus,
  RotateCw,
  Search,
  Sparkles,
  Trash2,
  Volume2,
} from 'lucide-react';
import { useProgress } from '../context/ProgressContext';
import { CURRICULUM } from '../data/curriculum';
import type { VocabStatus } from '../types/progress';

const ANTONYM_HINTS: Record<string, string> = {
  specialize: 'generalize',
  clarity: 'ambiguity',
  concise: 'verbose',
  scalable: 'rigid',
  maintainable: 'fragile',
  latency: 'instantaneity',
  resilient: 'brittle',
  transparent: 'opaque',
  pragmatic: 'idealistic',
  consistent: 'erratic',
};

export const VocabularyBankPage: React.FC = () => {
  const {
    state,
    setVocabStatus,
    addCustomVocab,
    removeCustomVocab,
    addQuizAttempt,
    completeDailyChallenge,
    getDayProgress,
  } = useProgress();

  const [tab, setTab] = useState<'bank' | 'flashcards' | 'quiz' | 'personal'>('bank');
  const [filter, setFilter] = useState<'all' | VocabStatus>('all');
  const [search, setSearch] = useState('');

  // Flashcard state
  const [cardIdx, setCardIdx] = useState(0);
  const [flipped, setFlipped] = useState(false);

  // Quiz state
  const [quizStarted, setQuizStarted] = useState(false);
  const [quizIndex, setQuizIndex] = useState(0);
  const [quizScore, setQuizScore] = useState(0);
  const [selectedChoice, setSelectedChoice] = useState<string | null>(null);
  const [quizDone, setQuizDone] = useState(false);

  // Personal Vocab form
  const [newWord, setNewWord] = useState('');
  const [newMeaning, setNewMeaning] = useState('');
  const [newSynonym, setNewSynonym] = useState('');
  const [newAntonym, setNewAntonym] = useState('');
  const [newExample, setNewExample] = useState('');

  const allCurriculumWords = useMemo(() => {
    return CURRICULUM.flatMap((d) =>
      d.vocabulary.map((w) => ({
        ...w,
        dayNumber: d.dayNumber,
        level: d.level,
        antonym: ANTONYM_HINTS[w.word.toLowerCase()] ?? 'opposite of ' + w.synonym,
      }))
    );
  }, []);

  // Deterministic Word of the Day based on day of year
  const wordOfTheDay = useMemo(() => {
    const dayOfYear = Math.floor(
      (Date.now() - new Date(new Date().getFullYear(), 0, 0).getTime()) / 86_400_000
    );
    return allCurriculumWords[dayOfYear % allCurriculumWords.length];
  }, [allCurriculumWords]);

  const unlockedWords = useMemo(() => {
    return allCurriculumWords.filter((w) => getDayProgress(w.dayNumber).unlocked);
  }, [allCurriculumWords, getDayProgress]);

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

  // Build 5-question vocabulary quiz from unlocked + general curriculum pool
  const quizQuestions = useMemo(() => {
    const pool = unlockedWords.length >= 5 ? unlockedWords : allCurriculumWords.slice(0, 15);
    return pool.slice(0, 5).map((target, idx) => {
      const distractors = allCurriculumWords
        .filter((x) => x.id !== target.id)
        .slice(idx * 3, idx * 3 + 3)
        .map((d) => d.meaning);
      const options = [target.meaning, ...distractors].sort();
      return { target, options };
    });
  }, [unlockedWords, allCurriculumWords]);

  const handleAnswerQuiz = (choice: string) => {
    if (selectedChoice !== null) return;
    setSelectedChoice(choice);
    const currentQ = quizQuestions[quizIndex];
    const correct = choice === currentQ.target.meaning;
    const nextScore = correct ? quizScore + 1 : quizScore;
    if (correct) setQuizScore(nextScore);

    window.setTimeout(() => {
      if (quizIndex + 1 < quizQuestions.length) {
        setQuizIndex((i) => i + 1);
        setSelectedChoice(null);
      } else {
        setQuizDone(true);
        const pct = Math.round((nextScore / quizQuestions.length) * 100);
        addQuizAttempt({
          category: 'vocabulary',
          topic: 'Daily Vocabulary Challenge',
          correct: nextScore,
          total: quizQuestions.length,
          scorePercent: pct,
        });
        completeDailyChallenge('daily-vocab', 25, 'Daily Vocabulary Challenge');
      }
    }, 900);
  };

  const handleAddCustom = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newWord.trim() || !newMeaning.trim()) return;
    addCustomVocab({
      word: newWord.trim(),
      meaning: newMeaning.trim(),
      synonym: newSynonym.trim() || '—',
      antonym: newAntonym.trim() || '—',
      example: newExample.trim() || 'Custom practice sentence.',
    });
    setNewWord('');
    setNewMeaning('');
    setNewSynonym('');
    setNewAntonym('');
    setNewExample('');
  };

  const flashPool = filtered.length > 0 ? filtered : unlockedWords;
  const activeCard = flashPool[cardIdx % Math.max(1, flashPool.length)];

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-blue-600 dark:text-blue-400">
              <BookMarked className="h-4 w-4" />
              <span>English Vocabulary Builder</span>
            </div>
            <h2 className="mt-1 text-xl font-bold text-slate-900 dark:text-white">
              Word of the Day, Flashcards, Quizzes &amp; Personal Collection
            </h2>
          </div>

          <div className="flex flex-wrap gap-2">
            {(
              [
                { id: 'bank', label: 'Word Bank' },
                { id: 'flashcards', label: 'Flashcards' },
                { id: 'quiz', label: 'Vocab Quiz' },
                { id: 'personal', label: `My Collection (${state.customVocab.length})` },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors ${
                  tab === t.id
                    ? 'bg-blue-600 text-white'
                    : 'border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        {/* Word of the Day Banner */}
        <div className="mt-5 rounded-xl border border-blue-200 bg-blue-50/70 p-4 dark:border-blue-900/50 dark:bg-blue-950/30">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-blue-600 dark:text-blue-400" />
              <span className="text-xs font-bold uppercase tracking-wider text-blue-700 dark:text-blue-300">
                Word of the Day
              </span>
            </div>
            <button
              type="button"
              onClick={() => speakWord(wordOfTheDay.word)}
              className="inline-flex items-center gap-1 rounded-lg bg-white px-2.5 py-1 text-xs font-semibold text-blue-700 shadow-2xs dark:bg-slate-900 dark:text-blue-300"
            >
              <Volume2 className="h-3.5 w-3.5" />
              Pronounce
            </button>
          </div>
          <div className="mt-2 flex flex-wrap items-baseline gap-2">
            <h3 className="text-lg font-bold text-slate-900 dark:text-white">{wordOfTheDay.word}</h3>
            <span className="font-mono text-xs text-slate-500">/{wordOfTheDay.pronunciation}/</span>
            <span className="text-xs font-medium text-emerald-700 dark:text-emerald-300">
              Synonym: {wordOfTheDay.synonym} • Antonym: {wordOfTheDay.antonym}
            </span>
          </div>
          <p className="mt-1 text-sm text-slate-700 dark:text-slate-200">{wordOfTheDay.meaning}</p>
          <p className="mt-1 text-xs italic text-slate-600 dark:text-slate-400">
            &ldquo;{wordOfTheDay.example}&rdquo;
          </p>
        </div>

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
            <span className="text-xs text-amber-700 dark:text-amber-300">Saved / Revision</span>
            <p className="text-lg font-bold text-amber-700 dark:text-amber-300">{counts.revision}</p>
          </div>
          <div className="rounded-xl bg-blue-50 p-3 dark:bg-blue-950/30">
            <span className="text-xs text-blue-700 dark:text-blue-300">Personal Words</span>
            <p className="text-lg font-bold text-blue-700 dark:text-blue-300">{state.customVocab.length}</p>
          </div>
        </div>
      </div>

      {tab === 'bank' && (
        <>
          <div className="flex flex-col gap-3 sm:flex-row">
            <div className="relative flex-1">
              <Search className="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search words, meanings, synonyms, or antonyms..."
                className="w-full rounded-xl border border-slate-200 bg-white py-2 pr-3 pl-9 text-sm text-slate-900 outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
              />
            </div>
            <div className="flex flex-wrap gap-2">
              {(['all', 'revision', 'learned', 'unseen'] as const).map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setFilter(f)}
                  className={`rounded-xl px-3 py-2 text-xs font-semibold capitalize ${
                    filter === f
                      ? 'bg-blue-600 text-white'
                      : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                  }`}
                >
                  {f === 'revision' ? 'Difficult / Revision' : f}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-3">
            {filtered.map((item) => {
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
                          Level {item.dayNumber}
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
                      <p className="text-xs text-slate-600 dark:text-slate-300">
                        <span className="font-semibold">Synonym:</span> {item.synonym} •{' '}
                        <span className="font-semibold">Antonym:</span> {item.antonym}
                      </p>
                      <p className="text-xs italic text-slate-500 dark:text-slate-400">
                        &ldquo;{item.example}&rdquo;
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
                        Save Difficult
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}

      {tab === 'flashcards' && activeCard && (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900 text-center space-y-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Flashcard {(cardIdx % flashPool.length) + 1} of {flashPool.length}
          </p>

          <button
            type="button"
            onClick={() => setFlipped((f) => !f)}
            className="mx-auto flex min-h-56 w-full max-w-lg flex-col items-center justify-center rounded-2xl border-2 border-blue-200 bg-slate-50 p-6 transition-all hover:border-blue-400 dark:border-blue-900 dark:bg-slate-800/60"
          >
            {!flipped ? (
              <>
                <h3 className="text-2xl font-bold text-slate-900 dark:text-white">{activeCard.word}</h3>
                <p className="mt-1 font-mono text-xs text-slate-500">/{activeCard.pronunciation}/</p>
                <span className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 dark:text-blue-400">
                  <FlipHorizontal className="h-4 w-4" /> Click card to flip
                </span>
              </>
            ) : (
              <div className="space-y-2 text-left">
                <p className="text-sm font-semibold text-slate-900 dark:text-white">
                  Meaning: {activeCard.meaning}
                </p>
                <p className="text-xs text-slate-600 dark:text-slate-300">
                  Synonym: {activeCard.synonym} • Antonym: {activeCard.antonym}
                </p>
                <p className="text-xs italic text-slate-600 dark:text-slate-400">
                  &ldquo;{activeCard.example}&rdquo;
                </p>
              </div>
            )}
          </button>

          <div className="flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={() => speakWord(activeCard.word)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200"
            >
              <Volume2 className="h-4 w-4 text-blue-600" />
              Pronounce
            </button>
            <button
              type="button"
              onClick={() => {
                setVocabStatus(activeCard.id, 'learned');
                setFlipped(false);
                setCardIdx((i) => i + 1);
              }}
              className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
            >
              Got It (Learned)
            </button>
            <button
              type="button"
              onClick={() => {
                setVocabStatus(activeCard.id, 'revision');
                setFlipped(false);
                setCardIdx((i) => i + 1);
              }}
              className="rounded-xl bg-amber-500 px-4 py-2 text-xs font-semibold text-white hover:bg-amber-600"
            >
              Needs Revision
            </button>
          </div>
        </div>
      )}

      {tab === 'quiz' && (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          {!quizStarted ? (
            <div className="text-center space-y-4 py-6">
              <HelpCircle className="mx-auto h-10 w-10 text-blue-600" />
              <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                Daily Vocabulary Challenge Quiz (5 Questions)
              </h3>
              <p className="mx-auto max-w-md text-sm text-slate-600 dark:text-slate-300">
                Match each engineering and professional term to its accurate meaning to earn XP and track mastery.
              </p>
              <button
                type="button"
                onClick={() => {
                  setQuizStarted(true);
                  setQuizIndex(0);
                  setQuizScore(0);
                  setQuizDone(false);
                  setSelectedChoice(null);
                }}
                className="rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
              >
                Start Vocabulary Quiz
              </button>
            </div>
          ) : quizDone ? (
            <div className="text-center space-y-3 py-6">
              <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-600" />
              <h3 className="text-xl font-bold text-slate-900 dark:text-white">
                Quiz Complete: {quizScore} / {quizQuestions.length}
              </h3>
              <p className="text-sm text-slate-600 dark:text-slate-300">
                Score saved to your analytics &amp; XP awarded!
              </p>
              <button
                type="button"
                onClick={() => {
                  setQuizStarted(true);
                  setQuizIndex(0);
                  setQuizScore(0);
                  setQuizDone(false);
                  setSelectedChoice(null);
                }}
                className="rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700"
              >
                Retake Quiz
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
                <span>
                  Question {quizIndex + 1} of {quizQuestions.length}
                </span>
                <span>Score: {quizScore}</span>
              </div>
              <h4 className="text-lg font-bold text-slate-900 dark:text-white">
                What is the best meaning of &ldquo;{quizQuestions[quizIndex].target.word}&rdquo;?
              </h4>
              <div className="space-y-2.5">
                {quizQuestions[quizIndex].options.map((opt) => {
                  const isCorrect = opt === quizQuestions[quizIndex].target.meaning;
                  const isSelected = selectedChoice === opt;
                  return (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => handleAnswerQuiz(opt)}
                      className={`w-full rounded-xl border p-3.5 text-left text-sm font-medium transition-colors ${
                        selectedChoice === null
                          ? 'border-slate-200 bg-slate-50 hover:border-blue-500 dark:border-slate-700 dark:bg-slate-800/50'
                          : isCorrect
                          ? 'border-emerald-500 bg-emerald-50 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300'
                          : isSelected
                          ? 'border-red-500 bg-red-50 text-red-800 dark:bg-red-950/40 dark:text-red-300'
                          : 'border-slate-200 opacity-60 dark:border-slate-700'
                      }`}
                    >
                      {opt}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {tab === 'personal' && (
        <div className="space-y-6">
          <form
            onSubmit={handleAddCustom}
            className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900 space-y-4"
          >
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              Add to Your Personal Vocabulary Collection
            </h3>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <input
                type="text"
                required
                value={newWord}
                onChange={(e) => setNewWord(e.target.value)}
                placeholder="Word (e.g., idempotent)"
                className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
              <input
                type="text"
                required
                value={newMeaning}
                onChange={(e) => setNewMeaning(e.target.value)}
                placeholder="Meaning"
                className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
              <input
                type="text"
                value={newSynonym}
                onChange={(e) => setNewSynonym(e.target.value)}
                placeholder="Synonym (optional)"
                className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
              <input
                type="text"
                value={newAntonym}
                onChange={(e) => setNewAntonym(e.target.value)}
                placeholder="Antonym (optional)"
                className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>
            <input
              type="text"
              value={newExample}
              onChange={(e) => setNewExample(e.target.value)}
              placeholder="Example sentence (optional)"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700"
            >
              <Plus className="h-4 w-4" />
              Save to My Collection
            </button>
          </form>

          <div className="space-y-3">
            {state.customVocab.map((cw) => (
              <div
                key={cw.id}
                className="flex items-start justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900"
              >
                <div>
                  <h4 className="text-base font-bold text-slate-900 dark:text-white">{cw.word}</h4>
                  <p className="text-sm text-slate-700 dark:text-slate-200">{cw.meaning}</p>
                  <p className="text-xs text-slate-500">
                    Synonym: {cw.synonym} • Antonym: {cw.antonym}
                  </p>
                  <p className="mt-1 text-xs italic text-slate-500">&ldquo;{cw.example}&rdquo;</p>
                </div>
                <button
                  type="button"
                  onClick={() => removeCustomVocab(cw.id)}
                  className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
