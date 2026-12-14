import React, { useState } from 'react';
import { Award, Mic, RefreshCw, Send, Sparkles, Users } from 'lucide-react';
import { useProgress } from '../context/ProgressContext';
import { aiClient, speakTextAloud, type GdTurnResponse } from '../services/aiClient';

const GD_TOPICS = [
  'Should AI Coding Assistants Be Allowed in University Practical Exams?',
  'Modular Monoliths vs. Microservices for Early-Stage Startups',
  'Remote Engineering vs. Hybrid Office Culture for Fresh Graduates',
  'Open-Source Contributions vs. Competitive Coding for Placements',
  'Should Companies Replace Formal Degree Cutoffs with Skill Portfolios?',
];

const PHASES = [
  'Opening Statement',
  'Agreement & Disagreement',
  'Counterargument',
  'Conclusion & Summarisation',
] as const;

export const GroupDiscussionPage: React.FC = () => {
  const { state, addGdReport } = useProgress();
  const [topic, setTopic] = useState(GD_TOPICS[0]);
  const [phase, setPhase] = useState<(typeof PHASES)[number]>('Opening Statement');
  const [argument, setArgument] = useState('');
  const [loading, setLoading] = useState(false);
  const [listening, setListening] = useState(false);
  const [latestTurn, setLatestTurn] = useState<GdTurnResponse | null>(null);

  const pickRandomTopic = () => {
    const others = GD_TOPICS.filter((t) => t !== topic);
    setTopic(others[Math.floor(Math.random() * others.length)]);
    setLatestTurn(null);
  };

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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!argument.trim() || loading) return;
    setLoading(true);
    try {
      const res = await aiClient.runGdTurn({ topic, phase, userArgument: argument });
      setLatestTurn(res);
      if (res.participants[0]) {
        speakTextAloud(`${res.participants[0].name} says: ${res.participants[0].message}`);
      }
      addGdReport({
        topic: `${topic} (${phase})`,
        qualityScore: res.qualityScore,
        relevanceScore: res.relevanceScore,
        reasoningScore: res.reasoningScore,
        overallScore: res.overallScore,
        suggestions: res.suggestions,
      });
      setArgument('');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-blue-600 dark:text-blue-400">
              <Users className="h-4 w-4" />
              <span>Group Discussion Simulator</span>
            </div>
            <h2 className="mt-1 text-xl font-bold text-slate-900 dark:text-white">
              Multi-Perspective Placement GD Training
            </h2>
          </div>

          <button
            type="button"
            onClick={pickRandomTopic}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Random GD Topic
          </button>
        </div>

        <div className="mt-4 rounded-xl border border-blue-200 bg-blue-50/70 p-4 dark:border-blue-900/50 dark:bg-blue-950/30">
          <span className="text-xs font-bold uppercase text-blue-700 dark:text-blue-300">
            Active Topic
          </span>
          <p className="mt-1 text-base font-bold text-slate-900 dark:text-white">{topic}</p>
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          {PHASES.map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => setPhase(p)}
              className={`rounded-xl px-3.5 py-1.5 text-xs font-semibold ${
                phase === p
                  ? 'bg-blue-600 text-white'
                  : 'border border-slate-200 bg-slate-50 text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
              }`}
            >
              {p}
            </button>
          ))}
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900 space-y-4">
        <form onSubmit={handleSubmit} className="space-y-3">
          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
            Your {phase} Contribution (aim for 30–60 seconds / 45–80 words):
          </label>
          <textarea
            rows={4}
            value={argument}
            onChange={(e) => setArgument(e.target.value)}
            placeholder={`Enter your ${phase.toLowerCase()} point...`}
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
              {listening ? 'Listening...' : 'Speak Point'}
            </button>

            <button
              type="submit"
              disabled={loading || !argument.trim()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-5 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
            >
              {loading ? <Sparkles className="h-4 w-4" /> : <Send className="h-4 w-4" />}
              {loading ? 'Simulating Panel...' : 'Submit to GD Panel'}
            </button>
          </div>
        </form>

        {latestTurn && (
          <div className="space-y-4 pt-3">
            <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
              {latestTurn.participants.map((pt) => (
                <div
                  key={pt.name}
                  className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-700 dark:bg-slate-800/50"
                >
                  <p className="text-xs font-bold text-blue-700 dark:text-blue-300">
                    {pt.name} • {pt.role}
                  </p>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-700 dark:text-slate-200">
                    {pt.message}
                  </p>
                </div>
              ))}
            </div>

            <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 dark:border-emerald-900/50 dark:bg-emerald-950/30">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-bold uppercase text-emerald-700 dark:text-emerald-300">
                  GD Evaluation
                </span>
                <span className="text-xs font-bold text-emerald-800 dark:text-emerald-200">
                  Overall: {latestTurn.overallScore}/10 (Quality {latestTurn.qualityScore} • Relevance{' '}
                  {latestTurn.relevanceScore} • Reasoning {latestTurn.reasoningScore})
                </span>
              </div>
              <ul className="mt-2 list-disc space-y-1 pl-4 text-xs text-slate-700 dark:text-slate-200">
                {latestTurn.suggestions.map((s, idx) => (
                  <li key={idx}>{s}</li>
                ))}
              </ul>
            </div>
          </div>
        )}
      </div>

      {state.gdReports.length > 0 && (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
            <Award className="h-4 w-4 text-blue-600" />
            <span>Recent GD Evaluations ({state.gdReports.length})</span>
          </div>
          <div className="mt-3 space-y-2">
            {state.gdReports.slice(0, 5).map((g) => (
              <div
                key={g.id}
                className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-4 py-2 text-xs dark:border-slate-700 dark:bg-slate-800/40"
              >
                <span className="font-semibold text-slate-900 dark:text-white">{g.topic}</span>
                <span className="font-bold text-blue-600 dark:text-blue-400">{g.overallScore}/10</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
