import React, { useState } from 'react';
import { CheckCircle2, Headphones, Mic, Play, Square, Volume2 } from 'lucide-react';
import { useProgress } from '../context/ProgressContext';
import { speakTextAloud } from '../services/aiClient';

interface ListeningClip {
  id: string;
  level: 'Medium' | 'Intermediate-Advanced' | 'Principal';
  title: string;
  script: string;
  repeatTarget: string;
  questions: {
    question: string;
    options: string[];
    answer: string;
  }[];
}

const CLIPS: ListeningClip[] = [
  {
    id: 'l1',
    level: 'Medium',
    title: 'Sprint Standup & Blocker Escalation',
    script:
      'Speaker A: Good morning! Yesterday I merged the OAuth callback fix. Today I am finishing unit tests for token refresh. My only blocker is missing staging Redis credentials—Dev, can we sync for two minutes right after standup? Speaker B: Sure, I will drop the read-only key in your vault right after this call.',
    repeatTarget: 'My only blocker is missing staging Redis credentials.',
    questions: [
      {
        question: 'What did Speaker A complete yesterday?',
        options: [
          'The OAuth callback fix',
          'Redis cluster migration',
          'Frontend dark mode',
          'Client invoice export',
        ],
        answer: 'The OAuth callback fix',
      },
      {
        question: 'When will Speaker B share the credentials?',
        options: [
          'Next Friday afternoon',
          'Right after the standup call',
          'After client approval',
          'During sprint retrospective',
        ],
        answer: 'Right after the standup call',
      },
    ],
  },
  {
    id: 'l2',
    level: 'Intermediate-Advanced',
    title: 'Database Trade-Off Architecture Review',
    script:
      'Architect: For our campus order ledger, strict ACID consistency is essential so two students never reserve the final seat simultaneously. While NoSQL excels at unstructured high-volume logs, PostgreSQL with a composite index gives us both transactional safety and sub-20-millisecond search latency.',
    repeatTarget:
      'Strict consistency ensures two users never reserve the final seat simultaneously.',
    questions: [
      {
        question: 'Why did the architect recommend PostgreSQL here?',
        options: [
          'Because ACID consistency prevents double-booking',
          'Because SQL never requires indexes',
          'Because NoSQL cannot store numbers',
          'Because it eliminates API gateways',
        ],
        answer: 'Because ACID consistency prevents double-booking',
      },
      {
        question: 'What latency did the composite index help achieve?',
        options: ['Under 20 milliseconds', 'Around 2 seconds', '400 milliseconds', '500 milliseconds'],
        answer: 'Under 20 milliseconds',
      },
    ],
  },
  {
    id: 'l3',
    level: 'Principal',
    title: 'Executive BLUF Outage Briefing',
    script:
      'VP Engineering Briefing: Bottom line up front—our EU payment gateway recovered within twelve minutes via an automatic rollback. Roughly three percent of checkout requests timed out during that window, with zero data loss. As a preventive guardrail, we added a 5% canary gate to all future billing deploys.',
    repeatTarget:
      'Bottom line up front, our gateway recovered within twelve minutes with zero data loss.',
    questions: [
      {
        question: 'How long did recovery take?',
        options: ['12 minutes', '2 hours', '45 minutes', '1 full day'],
        answer: '12 minutes',
      },
      {
        question: 'What preventive guardrail was added afterward?',
        options: [
          'A 5% canary gate on future billing deploys',
          'Deleting automated tests',
          'Disabling weekend backups',
          'Manual email approvals only',
        ],
        answer: 'A 5% canary gate on future billing deploys',
      },
    ],
  },
];

export const ListeningLabPage: React.FC = () => {
  const { addQuizAttempt } = useProgress();
  const [selectedLevel, setSelectedLevel] = useState<'All' | ListeningClip['level']>('All');
  const [clipIdx, setClipIdx] = useState(0);
  const [showScript, setShowScript] = useState(false);
  const [answers, setAnswers] = useState<Record<number, string>>({});
  const [submittedScore, setSubmittedScore] = useState<number | null>(null);
  const [repeatTranscript, setRepeatTranscript] = useState('');
  const [listeningMic, setListeningMic] = useState(false);

  const visibleClips = selectedLevel === 'All' ? CLIPS : CLIPS.filter((c) => c.level === selectedLevel);
  const clip = visibleClips[clipIdx % visibleClips.length] ?? CLIPS[0];

  const handlePlay = () => {
    speakTextAloud(clip.script);
  };

  const handleStop = () => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  };

  const handleGradeQuiz = () => {
    let correct = 0;
    clip.questions.forEach((q, i) => {
      if (answers[i] === q.answer) correct++;
    });
    const pct = Math.round((correct / clip.questions.length) * 100);
    setSubmittedScore(pct);
    addQuizAttempt({
      category: 'listening',
      topic: clip.title,
      correct,
      total: clip.questions.length,
      scorePercent: pct,
    });
  };

  const handleListenRepeat = () => {
    const Ctor =
      (window as unknown as { SpeechRecognition?: new () => any; webkitSpeechRecognition?: new () => any }).SpeechRecognition ??
      (window as unknown as { webkitSpeechRecognition?: new () => any }).webkitSpeechRecognition;
    if (!Ctor) return;
    const rec = new Ctor();
    rec.lang = 'en-US';
    setListeningMic(true);
    rec.onresult = (e: { results: ArrayLike<{ 0: { transcript: string } }> }) => {
      setRepeatTranscript(e.results[0]?.[0]?.transcript ?? '');
      setListeningMic(false);
    };
    rec.onerror = () => setListeningMic(false);
    rec.onend = () => setListeningMic(false);
    rec.start();
  };

  const targetWords = clip.repeatTarget
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, '')
    .split(/\s+/);
  const spokenSet = new Set(
    repeatTranscript
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, '')
      .split(/\s+/)
      .filter(Boolean)
  );
  const repeatMatchPct = repeatTranscript
    ? Math.round(
        (targetWords.filter((w) => spokenSet.has(w)).length / Math.max(1, targetWords.length)) *
          100
      )
    : null;

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-blue-600 dark:text-blue-400">
              <Headphones className="h-4 w-4" />
              <span>Listening Comprehension Lab</span>
            </div>
            <h2 className="mt-1 text-xl font-bold text-slate-900 dark:text-white">
              Audio Exercises, Comprehension &amp; Listen-and-Repeat
            </h2>
          </div>

          <div className="flex flex-wrap gap-2">
            {(['All', 'Medium', 'Intermediate-Advanced', 'Principal'] as const).map((lvl) => (
              <button
                key={lvl}
                type="button"
                onClick={() => {
                  setSelectedLevel(lvl);
                  setClipIdx(0);
                  setAnswers({});
                  setSubmittedScore(null);
                  setRepeatTranscript('');
                }}
                className={`rounded-xl px-3 py-1.5 text-xs font-semibold ${
                  selectedLevel === lvl
                    ? 'bg-blue-600 text-white'
                    : 'border border-slate-200 bg-slate-50 text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                }`}
              >
                {lvl}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Audio Exercise Card */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-semibold text-blue-700 dark:bg-blue-950/60 dark:text-blue-300">
              {clip.level}
            </span>
            <h3 className="mt-1.5 text-lg font-bold text-slate-900 dark:text-white">{clip.title}</h3>
          </div>

          <div className="flex flex-wrap gap-2">
            {visibleClips.map((c, idx) => (
              <button
                key={c.id}
                type="button"
                onClick={() => {
                  setClipIdx(idx);
                  setAnswers({});
                  setSubmittedScore(null);
                  setRepeatTranscript('');
                }}
                className={`rounded-lg px-2.5 py-1 text-xs font-semibold ${
                  clip.id === c.id
                    ? 'bg-blue-600 text-white'
                    : 'border border-slate-200 text-slate-600 dark:border-slate-700 dark:text-slate-300'
                }`}
              >
                Clip {idx + 1}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 rounded-xl bg-slate-50 p-4 dark:bg-slate-800/50">
          <button
            type="button"
            onClick={handlePlay}
            className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700"
          >
            <Play className="h-3.5 w-3.5" />
            Play Audio Conversation
          </button>
          <button
            type="button"
            onClick={handleStop}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
          >
            <Square className="h-3.5 w-3.5" />
            Stop
          </button>
          <button
            type="button"
            onClick={() => setShowScript((s) => !s)}
            className="text-xs font-semibold text-blue-600 hover:underline dark:text-blue-400"
          >
            {showScript ? 'Hide Transcript' : 'Show Transcript'}
          </button>
        </div>

        {showScript && (
          <p className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm leading-relaxed text-slate-700 dark:border-slate-700 dark:bg-slate-800/40 dark:text-slate-200">
            {clip.script}
          </p>
        )}

        {/* Multiple-Choice Comprehension Questions */}
        <div className="space-y-4">
          <h4 className="text-sm font-bold text-slate-900 dark:text-white">
            Comprehension Questions
          </h4>
          {clip.questions.map((q, qIdx) => (
            <div
              key={qIdx}
              className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-700 dark:bg-slate-800/40"
            >
              <p className="text-sm font-semibold text-slate-900 dark:text-white">
                {qIdx + 1}. {q.question}
              </p>
              <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
                {q.options.map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => setAnswers((p) => ({ ...p, [qIdx]: opt }))}
                    className={`rounded-xl border px-3 py-2 text-left text-xs font-medium ${
                      answers[qIdx] === opt
                        ? 'border-blue-600 bg-blue-50 text-blue-800 dark:bg-blue-950/40 dark:text-blue-300'
                        : 'border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-900'
                    }`}
                  >
                    {opt}
                  </button>
                ))}
              </div>
            </div>
          ))}

          <div className="flex flex-wrap items-center justify-between gap-3">
            {submittedScore !== null ? (
              <span className="inline-flex items-center gap-1.5 text-sm font-bold text-emerald-600 dark:text-emerald-400">
                <CheckCircle2 className="h-4 w-4" />
                Listening Score Saved: {submittedScore}%
              </span>
            ) : (
              <span />
            )}
            <button
              type="button"
              onClick={handleGradeQuiz}
              className="rounded-xl bg-blue-600 px-5 py-2 text-xs font-semibold text-white hover:bg-blue-700"
            >
              Submit Listening Quiz
            </button>
          </div>
        </div>

        {/* Listen-and-Repeat Practice */}
        <div className="rounded-xl border border-blue-200 bg-blue-50/50 p-4 dark:border-blue-900/50 dark:bg-blue-950/20 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-bold uppercase tracking-wider text-blue-700 dark:text-blue-300">
              Listen-and-Repeat Shadowing Drill
            </span>
            <button
              type="button"
              onClick={() => speakTextAloud(clip.repeatTarget)}
              className="inline-flex items-center gap-1 rounded-lg bg-white px-2.5 py-1 text-xs font-semibold text-blue-700 dark:bg-slate-900 dark:text-blue-300"
            >
              <Volume2 className="h-3.5 w-3.5" />
              Hear Sentence
            </button>
          </div>
          <p className="text-sm font-semibold text-slate-900 dark:text-white">
            &ldquo;{clip.repeatTarget}&rdquo;
          </p>
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={handleListenRepeat}
              className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold ${
                listeningMic
                  ? 'bg-red-600 text-white'
                  : 'bg-blue-600 text-white hover:bg-blue-700'
              }`}
            >
              <Mic className="h-3.5 w-3.5" />
              {listeningMic ? 'Listening...' : 'Repeat Aloud'}
            </button>
            {repeatMatchPct !== null && (
              <span className="text-xs font-bold text-emerald-700 dark:text-emerald-300">
                Word Match Accuracy: {repeatMatchPct}% ({repeatTranscript})
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
