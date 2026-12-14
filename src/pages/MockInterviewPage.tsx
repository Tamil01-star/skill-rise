import React, { useState } from 'react';
import { Award, Briefcase, Mic, RefreshCw, Send, Sparkles } from 'lucide-react';
import { useProgress } from '../context/ProgressContext';
import { aiClient, speakTextAloud, type InterviewTurnResponse } from '../services/aiClient';
import type { InterviewReport } from '../types/progress';

type InterviewType = InterviewReport['type'];

const QUESTION_BANK: Record<InterviewType, string[]> = {
  HR: [
    'Tell me about a time you disagreed with a teammate or manager. How did you resolve it?',
    'Describe a failure or missed deadline and what system you changed afterward.',
    'Why do you want to join an engineering team with high ownership and ambiguity?',
  ],
  Technical: [
    'Walk me through your flagship project’s architecture and one major bottleneck you fixed.',
    'How would you decide between SQL and NoSQL—or monolith vs. microservices—for a growing app?',
    'Tell me about a tough production or concurrency bug you diagnosed and prevented.',
  ],
  'Self-Intro': [
    'Walk me through your background, core stack, and proudest engineering accomplishment in 90 seconds.',
  ],
  Placement: [
    'Where do you see your engineering trajectory over the next 2 to 3 years?',
    'Describe a time you stepped up under tight hackathon or project deadline pressure.',
  ],
  Random: [
    'If traffic to your application grew 10x tomorrow morning, what breaks first and how do you communicate it?',
    'Explain an API contract or caching layer to a non-technical Product Manager in 45 seconds.',
  ],
};

export const MockInterviewPage: React.FC = () => {
  const { state, addInterviewReport } = useProgress();
  const [type, setType] = useState<InterviewType>('Technical');
  const [question, setQuestion] = useState<string>(QUESTION_BANK.Technical[0]);
  const [turnIndex, setTurnIndex] = useState(1);
  const [answer, setAnswer] = useState('');
  const [loading, setLoading] = useState(false);
  const [listening, setListening] = useState(false);
  const [questionsAsked, setQuestionsAsked] = useState<string[]>([QUESTION_BANK.Technical[0]]);
  const [turnResults, setTurnResults] = useState<InterviewTurnResponse[]>([]);

  const startNewInterview = (nextType: InterviewType = type) => {
    const pool = QUESTION_BANK[nextType];
    const picked = pool[Math.floor(Math.random() * pool.length)];
    setType(nextType);
    setQuestion(picked);
    setQuestionsAsked([picked]);
    setTurnIndex(1);
    setAnswer('');
    setTurnResults([]);
  };

  const handleVoice = () => {
    const Ctor =
      (window as unknown as { SpeechRecognition?: new () => any; webkitSpeechRecognition?: new () => any }).SpeechRecognition ??
      (window as unknown as { webkitSpeechRecognition?: new () => any }).webkitSpeechRecognition;
    if (!Ctor) return;
    const rec = new Ctor();
    rec.lang = 'en-US';
    rec.interimResults = false;
    setListening(true);
    rec.onresult = (e: { results: ArrayLike<{ 0: { transcript: string } }> }) => {
      const spoken = e.results[0]?.[0]?.transcript ?? '';
      setAnswer((p) => `${p} ${spoken}`.trim());
      setListening(false);
    };
    rec.onerror = () => setListening(false);
    rec.onend = () => setListening(false);
    rec.start();
  };

  const submitAnswer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!answer.trim() || loading) return;
    setLoading(true);
    try {
      const res = await aiClient.evaluateInterviewTurn({
        type,
        question,
        answer,
        turnIndex,
      });

      const updatedResults = [...turnResults, res];
      setTurnResults(updatedResults);
      setAnswer('');

      if (res.followUpQuestion && turnIndex < 3) {
        setQuestion(res.followUpQuestion);
        setQuestionsAsked((q) => [...q, res.followUpQuestion!]);
        setTurnIndex((i) => i + 1);
        speakTextAloud(res.followUpQuestion);
      } else {
        const avg = (fn: (r: InterviewTurnResponse) => number) =>
          Number(
            (updatedResults.reduce((s, r) => s + fn(r), 0) / updatedResults.length).toFixed(1)
          );
        addInterviewReport({
          type,
          questionsAsked,
          relevanceScore: avg((r) => r.relevanceScore),
          clarityScore: avg((r) => r.clarityScore),
          grammarScore: avg((r) => r.grammarScore),
          structureScore: avg((r) => r.structureScore),
          overallScore: avg((r) => r.overallScore),
          feedback: res.feedback,
        });
      }
    } finally {
      setLoading(false);
    }
  };

  const finished = turnResults.length > 0 && turnResults[turnResults.length - 1].followUpQuestion === null;

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-blue-600 dark:text-blue-400">
              <Briefcase className="h-4 w-4" />
              <span>AI Mock Interview Simulator</span>
            </div>
            <h2 className="mt-1 text-xl font-bold text-slate-900 dark:text-white">
              HR, Technical &amp; Placement Interviews with Live Follow-Ups
            </h2>
          </div>

          <button
            type="button"
            onClick={() => startNewInterview(type)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            New Question
          </button>
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          {(['Technical', 'HR', 'Self-Intro', 'Placement', 'Random'] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => startNewInterview(t)}
              className={`rounded-xl px-3.5 py-1.5 text-xs font-semibold ${
                type === t
                  ? 'bg-blue-600 text-white'
                  : 'border border-slate-200 bg-slate-50 text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
              }`}
            >
              {t}
            </button>
          ))}
        </div>
      </div>

      {/* Active Question & Answer Panel */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900 space-y-4">
        <div className="rounded-xl border border-blue-200 bg-blue-50/70 p-4 dark:border-blue-900/50 dark:bg-blue-950/30">
          <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-blue-700 dark:text-blue-300">
            <span>
              {type} Interview • Question {turnIndex} of 3
            </span>
            <button
              type="button"
              onClick={() => speakTextAloud(question)}
              className="underline"
            >
              Read Aloud
            </button>
          </div>
          <p className="mt-2 text-base font-bold text-slate-900 dark:text-white">{question}</p>
        </div>

        {!finished ? (
          <form onSubmit={submitAnswer} className="space-y-3">
            <textarea
              rows={4}
              value={answer}
              onChange={(e) => setAnswer(e.target.value)}
              placeholder="Answer using STAR (Situation, Task, Action, Quantified Result)..."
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
                {listening ? 'Listening...' : 'Answer by Voice'}
              </button>

              <button
                type="submit"
                disabled={loading || !answer.trim()}
                className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-5 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
              >
                {loading ? <Sparkles className="h-4 w-4" /> : <Send className="h-4 w-4" />}
                {loading ? 'Evaluating...' : 'Submit Answer'}
              </button>
            </div>
          </form>
        ) : (
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900 dark:border-emerald-900/50 dark:bg-emerald-950/30 dark:text-emerald-200">
            <p className="font-bold">Interview Round Complete &amp; Report Saved!</p>
            <p className="mt-1 text-xs">{turnResults[turnResults.length - 1].feedback}</p>
            <button
              type="button"
              onClick={() => startNewInterview(type)}
              className="mt-3 rounded-lg bg-emerald-600 px-3.5 py-1.5 text-xs font-semibold text-white"
            >
              Start Another Mock Interview
            </button>
          </div>
        )}

        {/* Turn Evaluations */}
        {turnResults.length > 0 && (
          <div className="space-y-3 pt-2">
            {turnResults.map((r, i) => (
              <div
                key={i}
                className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs dark:border-slate-700 dark:bg-slate-800/40"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 font-bold text-slate-900 dark:text-white">
                  <span>Turn {i + 1} Evaluation</span>
                  <span className="text-blue-600 dark:text-blue-400">Overall: {r.overallScore}/10</span>
                </div>
                <p className="mt-1 text-slate-600 dark:text-slate-300">
                  Relevance: {r.relevanceScore} • Clarity: {r.clarityScore} • Grammar: {r.grammarScore} • Structure: {r.structureScore}
                </p>
                <p className="mt-1.5 text-slate-700 dark:text-slate-200">{r.feedback}</p>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Saved Interview Reports */}
      {state.interviewReports.length > 0 && (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
            <Award className="h-4 w-4 text-blue-600" />
            <span>Previous Interview Reports ({state.interviewReports.length})</span>
          </div>
          <div className="mt-3 space-y-2">
            {state.interviewReports.slice(0, 6).map((ir) => (
              <div
                key={ir.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-2.5 text-xs dark:border-slate-700 dark:bg-slate-800/40"
              >
                <div>
                  <p className="font-semibold text-slate-900 dark:text-white">
                    {ir.type} Interview ({ir.questionsAsked.length} turns)
                  </p>
                  <p className="text-slate-500">
                    Rel {ir.relevanceScore} • Clar {ir.clarityScore} • Gram {ir.grammarScore} • Struct {ir.structureScore}
                  </p>
                </div>
                <span className="rounded-lg bg-blue-50 px-2.5 py-1 font-bold text-blue-700 dark:bg-blue-950/60 dark:text-blue-300">
                  {ir.overallScore}/10
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
