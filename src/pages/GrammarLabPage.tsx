import React, { useMemo, useState } from 'react';
import { BookCheck, CheckCircle2, RotateCcw, XCircle } from 'lucide-react';
import { useProgress } from '../context/ProgressContext';

type GrammarTopic =
  | 'All'
  | 'Tenses'
  | 'Articles'
  | 'Prepositions'
  | 'Sentence Formation'
  | 'Error Identification'
  | 'Active & Passive Voice'
  | 'Direct & Indirect Speech';

interface GrammarQuestion {
  id: string;
  topic: Exclude<GrammarTopic, 'All'>;
  kind: 'mcq' | 'fill';
  prompt: string;
  options?: string[];
  answer: string;
  explanation: string;
}

const GRAMMAR_BANK: GrammarQuestion[] = [
  {
    id: 'g1',
    topic: 'Tenses',
    kind: 'mcq',
    prompt: 'By the time the client joined the call, our team ____ the staging fix.',
    options: ['already deployed', 'had already deployed', 'has already deploy', 'will deploying'],
    answer: 'had already deployed',
    explanation: 'Use past perfect ("had deployed") for an action completed before another past event ("joined").',
  },
  {
    id: 'g2',
    topic: 'Tenses',
    kind: 'fill',
    prompt: 'Fill in the blank: Since 2024, our engineering team ____ (build) three microservice APIs.',
    answer: 'has built',
    explanation: 'Use present perfect ("has built") with "Since + past point" when the action continues to the present.',
  },
  {
    id: 'g3',
    topic: 'Articles',
    kind: 'mcq',
    prompt: 'We need ____ unified architecture document before starting Sprint 3.',
    options: ['a', 'an', 'the', 'no article'],
    answer: 'a',
    explanation: '"Unified" begins with a consonant /j/ sound ("yoo-nuh-fyd"), so use "a", not "an".',
  },
  {
    id: 'g4',
    topic: 'Articles',
    kind: 'fill',
    prompt: 'Fill in the blank: She gave ____ honest postmortem of the outage.',
    answer: 'an',
    explanation: 'The "h" in "honest" is silent, so it starts with a vowel sound and takes "an".',
  },
  {
    id: 'g5',
    topic: 'Prepositions',
    kind: 'mcq',
    prompt: 'Our latency numbers depend heavily ____ database index design.',
    options: ['on', 'in', 'with', 'at'],
    answer: 'on',
    explanation: 'The verb "depend" always pairs with the preposition "on" (or "upon").',
  },
  {
    id: 'g6',
    topic: 'Prepositions',
    kind: 'fill',
    prompt: 'Fill in the blank: Please submit the RFC review ____ Friday 5 PM.',
    answer: 'by',
    explanation: 'Use "by" to specify a deadline ("no later than Friday 5 PM").',
  },
  {
    id: 'g7',
    topic: 'Sentence Formation',
    kind: 'mcq',
    prompt: 'Choose the clearest, parallel professional sentence:',
    options: [
      'The script validates inputs, logs errors, and sends alerts.',
      'The script validates inputs, logging errors, and to send alerts.',
      'The script validating inputs, logs errors, and alert sending.',
      'Validating inputs, the script errors logged and sends alerts.',
    ],
    answer: 'The script validates inputs, logs errors, and sends alerts.',
    explanation: 'Parallel structure keeps all three verbs in the exact same simple-present form.',
  },
  {
    id: 'g8',
    topic: 'Error Identification',
    kind: 'mcq',
    prompt: 'Identify the incorrect segment: "Neither the backend lead (A) nor the frontend developers (B) was informed (C) about the hotfix (D)."',
    options: ['(A) Neither the backend lead', '(B) nor the frontend developers', '(C) was informed', '(D) about the hotfix'],
    answer: '(C) was informed',
    explanation: 'With "neither...nor", the verb agrees with the closer subject ("developers" is plural → "were informed").',
  },
  {
    id: 'g9',
    topic: 'Error Identification',
    kind: 'mcq',
    prompt: 'Find the error: "Each of the five pull requests (A) have passed (B) automated integration tests (C) cleanly (D)."',
    options: ['(A) Each of the five pull requests', '(B) have passed', '(C) automated integration tests', '(D) cleanly'],
    answer: '(B) have passed',
    explanation: '"Each" is singular, so it requires the singular verb "has passed".',
  },
  {
    id: 'g10',
    topic: 'Active & Passive Voice',
    kind: 'mcq',
    prompt: 'Convert to concise active voice: "The memory leak was fixed by our backend intern within two hours."',
    options: [
      'Our backend intern fixed the memory leak within two hours.',
      'The memory leak has been fixed by the intern.',
      'Fixing the memory leak was done by our intern.',
      'Within two hours, fixing happened by our backend intern.',
    ],
    answer: 'Our backend intern fixed the memory leak within two hours.',
    explanation: 'Active voice puts the actor ("Our backend intern") first, making engineering writing punchier.',
  },
  {
    id: 'g11',
    topic: 'Active & Passive Voice',
    kind: 'fill',
    prompt: 'Passive voice fill-in: The staging database ____ (migrate) automatically every Sunday.',
    answer: 'is migrated',
    explanation: 'Present passive uses "is/are + past participle" ("is migrated").',
  },
  {
    id: 'g12',
    topic: 'Direct & Indirect Speech',
    kind: 'mcq',
    prompt: 'Convert to indirect speech: The CTO said, "We will launch the beta tomorrow."',
    options: [
      'The CTO said that they would launch the beta the next day.',
      'The CTO said that we will launch the beta tomorrow.',
      'The CTO told that they would launch the beta yesterday.',
      'The CTO asked if they launch the beta tomorrow.',
    ],
    answer: 'The CTO said that they would launch the beta the next day.',
    explanation: 'In reported speech, "will" shifts to "would", "we" shifts to "they", and "tomorrow" shifts to "the next day".',
  },
];

const TOPICS: GrammarTopic[] = [
  'All',
  'Tenses',
  'Articles',
  'Prepositions',
  'Sentence Formation',
  'Error Identification',
  'Active & Passive Voice',
  'Direct & Indirect Speech',
];

export const GrammarLabPage: React.FC = () => {
  const { addQuizAttempt, completeDailyChallenge } = useProgress();
  const [topic, setTopic] = useState<GrammarTopic>('All');
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [checked, setChecked] = useState<Record<string, boolean>>({});
  const [savedBanner, setSavedBanner] = useState<string | null>(null);

  const visibleQuestions = useMemo(
    () => (topic === 'All' ? GRAMMAR_BANK : GRAMMAR_BANK.filter((q) => q.topic === topic)),
    [topic]
  );

  const checkedCount = visibleQuestions.filter((q) => checked[q.id]).length;
  const correctCount = visibleQuestions.filter(
    (q) =>
      checked[q.id] &&
      (answers[q.id] ?? '').trim().toLowerCase() === q.answer.toLowerCase()
  ).length;

  const handleCheck = (id: string) => {
    if (!(answers[id] ?? '').trim()) return;
    setChecked((prev) => ({ ...prev, [id]: true }));
  };

  const handleSaveSession = () => {
    if (checkedCount === 0) return;
    const pct = Math.round((correctCount / checkedCount) * 100);
    addQuizAttempt({
      category: 'grammar',
      topic: topic === 'All' ? 'Mixed Engineering Grammar' : topic,
      correct: correctCount,
      total: checkedCount,
      scorePercent: pct,
    });
    completeDailyChallenge('daily-grammar', 25, 'Daily Grammar Exercise');
    setSavedBanner(`Saved Grammar Lab score: ${correctCount}/${checkedCount} (${pct}%)!`);
  };

  const handleReset = () => {
    setAnswers({});
    setChecked({});
    setSavedBanner(null);
  };

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-blue-600 dark:text-blue-400">
              <BookCheck className="h-4 w-4" />
              <span>Grammar Practice Lab</span>
            </div>
            <h2 className="mt-1 text-xl font-bold text-slate-900 dark:text-white">
              Engineering &amp; Executive Grammar Drills
            </h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
              Practice tenses, articles, prepositions, sentence formation, error spotting, voice, and reported speech with instant explanations.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <span className="rounded-xl bg-blue-50 px-3 py-1.5 text-xs font-bold text-blue-700 dark:bg-blue-950/60 dark:text-blue-300">
              Score: {correctCount} / {checkedCount}
            </span>
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset
            </button>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          {TOPICS.map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTopic(t)}
              className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors ${
                topic === t
                  ? 'bg-blue-600 text-white'
                  : 'border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
              }`}
            >
              {t}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-4">
        {visibleQuestions.map((q, idx) => {
          const isChecked = Boolean(checked[q.id]);
          const userVal = answers[q.id] ?? '';
          const isCorrect =
            isChecked && userVal.trim().toLowerCase() === q.answer.toLowerCase();

          return (
            <div
              key={q.id}
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs dark:border-slate-800 dark:bg-slate-900 space-y-3"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                  {q.topic} • {q.kind === 'mcq' ? 'Multiple Choice' : 'Fill in the Blank'}
                </span>
                <span className="text-xs text-slate-400">#{idx + 1}</span>
              </div>

              <p className="text-sm font-semibold text-slate-900 dark:text-white">{q.prompt}</p>

              {q.kind === 'mcq' && q.options ? (
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {q.options.map((opt) => (
                    <button
                      key={opt}
                      type="button"
                      disabled={isChecked}
                      onClick={() => setAnswers((p) => ({ ...p, [q.id]: opt }))}
                      className={`rounded-xl border px-3.5 py-2.5 text-left text-xs font-medium transition-colors ${
                        userVal === opt
                          ? 'border-blue-600 bg-blue-50 text-blue-800 dark:bg-blue-950/40 dark:text-blue-300'
                          : 'border-slate-200 bg-slate-50 hover:border-blue-400 dark:border-slate-700 dark:bg-slate-800/40'
                      }`}
                    >
                      {opt}
                    </button>
                  ))}
                </div>
              ) : (
                <input
                  type="text"
                  disabled={isChecked}
                  value={userVal}
                  onChange={(e) => setAnswers((p) => ({ ...p, [q.id]: e.target.value }))}
                  placeholder="Type your exact answer..."
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm text-slate-900 outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              )}

              {!isChecked ? (
                <button
                  type="button"
                  disabled={!userVal.trim()}
                  onClick={() => handleCheck(q.id)}
                  className="rounded-xl bg-blue-600 px-4 py-1.5 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
                >
                  Check Answer
                </button>
              ) : (
                <div
                  className={`rounded-xl border p-3 text-xs ${
                    isCorrect
                      ? 'border-emerald-200 bg-emerald-50 text-emerald-900 dark:border-emerald-900/50 dark:bg-emerald-950/30 dark:text-emerald-300'
                      : 'border-red-200 bg-red-50 text-red-900 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-300'
                  }`}
                >
                  <div className="flex items-center gap-1.5 font-bold">
                    {isCorrect ? (
                      <>
                        <CheckCircle2 className="h-4 w-4" />
                        <span>Correct!</span>
                      </>
                    ) : (
                      <>
                        <XCircle className="h-4 w-4" />
                        <span>Correct Answer: {q.answer}</span>
                      </>
                    )}
                  </div>
                  <p className="mt-1">{q.explanation}</p>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {savedBanner && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800 dark:border-emerald-900/50 dark:bg-emerald-950/40 dark:text-emerald-300">
          {savedBanner}
        </div>
      )}

      <div className="flex justify-end">
        <button
          type="button"
          disabled={checkedCount === 0}
          onClick={handleSaveSession}
          className="rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
        >
          Save Grammar Practice Score ({checkedCount} checked)
        </button>
      </div>
    </div>
  );
};
