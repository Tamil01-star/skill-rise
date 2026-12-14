import React, { useState } from 'react';
import { Award, Mic, Send, Sparkles, Swords } from 'lucide-react';
import { useProgress } from '../context/ProgressContext';
import { aiClient, speakTextAloud, type DebateTurnResponse } from '../services/aiClient';

const DEBATE_TOPICS = [
  'AI Code Generation Improves Long-Term Engineering Quality',
  'All Engineering Teams Should Adopt Strict 4-Day Workweeks',
  'Open-Book Practical Exams Should Replace Memorized Theory Tests',
  'Startups Should Always Prioritize Speed Over Early Scalability',
];

export const DebateBattlePage: React.FC = () => {
  const { state, addDebateReport } = useProgress();
  const [topic, setTopic] = useState(DEBATE_TOPICS[0]);
  const [userStance, setUserStance] = useState<'Supporting' | 'Opposing'>('Supporting');
  const [argument, setArgument] = useState('');
  const [loading, setLoading] = useState(false);
  const [listening, setListening] = useState(false);
  const [rounds, setRounds] = useState<
    { round: number; userArg: string; aiReply: DebateTurnResponse }[]
  >([]);

  const handleVoice = () => {
    const Ctor =
      (window as unknown as { SpeechRecognition?: new () => any; webkitSpeechRecognition?: new () => any }).SpeechRecognition ??
      (window as unknown as { webkitSpeechRecognition?: new () => any }).webkitSpeechRecognition;
    if (!Ctor) return;
    const rec = new Ctor();
    rec.lang = 'en-US';
    setListening(true);
    rec.onresult = (e: { results: ArrayLike<{ 0: { transcript: string } }> }) => {
      const spoken = e.results[0]?.[0]?.transcript ?? '';
      setArgument((p) => `${p} ${spoken}`.trim());
      setListening(false);
    };
    rec.onerror = () => setListening(false);
    rec.onend = () => setListening(false);
    rec.start();
  };

  const submitRound = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!argument.trim() || loading) return;
    const roundNum = rounds.length + 1;
    setLoading(true);
    try {
      const res = await aiClient.runDebateTurn({
        topic,
        userStance,
        round: roundNum,
        userArgument: argument,
      });
      const nextRounds = [...rounds, { round: roundNum, userArg: argument, aiReply: res }];
      setRounds(nextRounds);
      setArgument('');
      speakTextAloud(res.counterargument);

      if (roundNum >= 2) {
        const avg = (fn: (r: DebateTurnResponse) => number) =>
          Number(
            (nextRounds.reduce((s, x) => s + fn(x.aiReply), 0) / nextRounds.length).toFixed(1)
          );
        addDebateReport({
          topic,
          userStance,
          roundsCompleted: roundNum,
          reasoningScore: avg((r) => r.reasoningScore),
          clarityScore: avg((r) => r.clarityScore),
          relevanceScore: avg((r) => r.relevanceScore),
          vocabularyScore: avg((r) => r.vocabularyScore),
          overallScore: avg((r) => r.overallScore),
          summary: res.feedback,
        });
      }
    } finally {
      setLoading(false);
    }
  };

  const resetBattle = (nextTopic = topic, nextStance = userStance) => {
    setTopic(nextTopic);
    setUserStance(nextStance);
    setRounds([]);
    setArgument('');
  };

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-blue-600 dark:text-blue-400">
          <Swords className="h-4 w-4" />
          <span>AI Debate Battle</span>
        </div>
        <h2 className="mt-1 text-xl font-bold text-slate-900 dark:text-white">
          Multi-Round Argument &amp; Rebuttal Arena
        </h2>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
          Pick your stance; the AI automatically defends the opposite side and scores your reasoning, clarity, relevance, and vocabulary.
        </p>

        <div className="mt-4 flex flex-col gap-3 sm:flex-row">
          <select
            value={topic}
            onChange={(e) => resetBattle(e.target.value, userStance)}
            className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-medium text-slate-800 outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
          >
            {DEBATE_TOPICS.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>

          <div className="flex gap-2">
            {(['Supporting', 'Opposing'] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => resetBattle(topic, st)}
                className={`rounded-xl px-3.5 py-2 text-xs font-semibold ${
                  userStance === st
                    ? 'bg-blue-600 text-white'
                    : 'border border-slate-200 bg-slate-50 text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                }`}
              >
                You: {st}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Debate Arena */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900 space-y-4">
        {rounds.map((r) => (
          <div key={r.round} className="space-y-2.5 border-b border-slate-100 pb-4 dark:border-slate-800">
            <div className="rounded-xl bg-blue-600 p-3.5 text-sm text-white">
              <p className="text-[11px] font-bold uppercase opacity-80">
                Round {r.round} • Your Argument ({userStance})
              </p>
              <p className="mt-1">{r.userArg}</p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-sm dark:border-slate-700 dark:bg-slate-800/50">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold">
                <span className="text-amber-700 dark:text-amber-300">
                  AI Counterargument ({r.aiReply.aiStance})
                </span>
                <span className="text-blue-600 dark:text-blue-400">
                  Score: {r.aiReply.overallScore}/10
                </span>
              </div>
              <p className="mt-1 text-slate-800 dark:text-slate-200">{r.aiReply.counterargument}</p>
              <p className="mt-2 text-xs text-emerald-700 dark:text-emerald-300">
                <span className="font-bold">Round Feedback:</span> {r.aiReply.feedback} (Logic{' '}
                {r.aiReply.reasoningScore} • Clarity {r.aiReply.clarityScore} • Vocab{' '}
                {r.aiReply.vocabularyScore})
              </p>
            </div>
          </div>
        ))}

        <form onSubmit={submitRound} className="space-y-3">
          <textarea
            rows={3}
            value={argument}
            onChange={(e) => setArgument(e.target.value)}
            placeholder={`Present Round ${rounds.length + 1} (${userStance}) using Claim → Warrant → Impact...`}
            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-blue-500 focus:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-white"
          />
          <div className="flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              onClick={handleVoice}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold ${
                listening
                  ? 'bg-red-600 text-white'
                  : 'border border-slate-200 bg-slate-50 text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
              }`}
            >
              <Mic className="h-4 w-4" />
              {listening ? 'Listening...' : 'Speak Argument'}
            </button>

            <button
              type="submit"
              disabled={loading || !argument.trim()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-5 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
            >
              {loading ? <Sparkles className="h-4 w-4" /> : <Send className="h-4 w-4" />}
              {loading ? 'AI Countering...' : `Submit Round ${rounds.length + 1}`}
            </button>
          </div>
        </form>
      </div>

      {state.debateReports.length > 0 && (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
            <Award className="h-4 w-4 text-blue-600" />
            <span>Saved Debate Reports ({state.debateReports.length})</span>
          </div>
          <div className="mt-3 space-y-2">
            {state.debateReports.slice(0, 5).map((d) => (
              <div
                key={d.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2 text-xs dark:border-slate-700 dark:bg-slate-800/40"
              >
                <div>
                  <p className="font-semibold text-slate-900 dark:text-white">{d.topic}</p>
                  <p className="text-slate-500">
                    Stance: {d.userStance} • {d.roundsCompleted} rounds
                  </p>
                </div>
                <span className="font-bold text-blue-600 dark:text-blue-400">{d.overallScore}/10</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
