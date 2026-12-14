import React, { useState } from 'react';
import { MessageCircle, Send, Sparkles, Users } from 'lucide-react';
import { SoftSkillsSection } from '../components/activities/SoftSkillsSection';
import { useProgress } from '../context/ProgressContext';
import { CURRICULUM, getDayCurriculum } from '../data/curriculum';
import { aiClient, speakTextAloud, type SituationTurnResponse } from '../services/aiClient';

const REAL_LIFE_SCENARIOS = [
  {
    title: 'Talking with a manager',
    opener: 'Manager: "Hey, why is the API migration taking two extra days? The client is asking for an update."',
  },
  {
    title: 'Handling customer complaints',
    opener: 'Enterprise Client: "Our team has been seeing intermittent 502 errors since 9 AM—this is blocking our workflow!"',
  },
  {
    title: 'Participating in meetings',
    opener: 'Tech Lead: "We only have 10 minutes left—do you agree with shipping the simpler v1 flow this Friday?"',
  },
  {
    title: 'Asking for help',
    opener: 'Senior Engineer: "I’m in the middle of a deploy, what’s blocking you and what have you checked so far?"',
  },
  {
    title: 'Handling disagreements',
    opener: 'Peer Architect: "Adding caching here is pointless—just buy a bigger database server."',
  },
  {
    title: 'Introducing yourself professionally',
    opener: 'Engineering Director: "Welcome to the team! Give me a quick 30-second intro about your focus."',
  },
  {
    title: 'Communicating with colleagues',
    opener: 'Frontend Teammate: "Hey, did the `/orders` response schema change? My build just started failing."',
  },
  {
    title: 'Explaining a technical project',
    opener: 'Product Manager: "Can you explain what your backend refactor actually improves for our users?"',
  },
];

export const SoftSkillsLabPage: React.FC = () => {
  const { state, getDayProgress, awardXp } = useProgress();
  const [mode, setMode] = useState<'ai-sim' | 'curriculum'>('ai-sim');
  const [dayNum, setDayNum] = useState<number>(state.currentDay);
  const [categoryFilter, setCategoryFilter] = useState<string>('All');

  // AI Situation Simulator state
  const [simIdx, setSimIdx] = useState(0);
  const [userResponse, setUserResponse] = useState('');
  const [simLoading, setSimLoading] = useState(false);
  const [simResult, setSimResult] = useState<SituationTurnResponse | null>(null);

  const unlockedDays = CURRICULUM.filter((d) => getDayProgress(d.dayNumber).unlocked);
  const categories = Array.from(
    new Set(unlockedDays.map((d) => d.softSkills.skillCategory))
  );
  const visibleDays = unlockedDays.filter(
    (d) => categoryFilter === 'All' || d.softSkills.skillCategory === categoryFilter
  );
  const activeDay = getDayCurriculum(dayNum);
  const activeScenario = REAL_LIFE_SCENARIOS[simIdx];

  const handleSimSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userResponse.trim() || simLoading) return;
    setSimLoading(true);
    try {
      const res = await aiClient.runSituationTurn({
        scenario: activeScenario.title,
        userResponse,
      });
      setSimResult(res);
      speakTextAloud(res.characterReply);
      awardXp(20, `Situation Sim: ${activeScenario.title}`, 'Situation Simulator');
    } finally {
      setSimLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-blue-600 dark:text-blue-400">
              <Users className="h-4 w-4" />
              <span>Real-Life Situation Simulator &amp; Soft Skills Lab</span>
            </div>
            <h2 className="mt-1 text-xl font-bold text-slate-900 dark:text-white">
              AI Workplace Roleplay &amp; Scenario Practice
            </h2>
          </div>

          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setMode('ai-sim')}
              className={`rounded-xl px-3.5 py-2 text-xs font-semibold ${
                mode === 'ai-sim'
                  ? 'bg-blue-600 text-white'
                  : 'border border-slate-200 bg-slate-50 text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
              }`}
            >
              AI Situation Simulator
            </button>
            <button
              type="button"
              onClick={() => setMode('curriculum')}
              className={`rounded-xl px-3.5 py-2 text-xs font-semibold ${
                mode === 'curriculum'
                  ? 'bg-blue-600 text-white'
                  : 'border border-slate-200 bg-slate-50 text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
              }`}
            >
              100-Level Soft Skills
            </button>
          </div>
        </div>
      </div>

      {mode === 'ai-sim' ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900 space-y-5">
          <div className="flex flex-wrap gap-2">
            {REAL_LIFE_SCENARIOS.map((sc, idx) => (
              <button
                key={sc.title}
                type="button"
                onClick={() => {
                  setSimIdx(idx);
                  setSimResult(null);
                  setUserResponse('');
                }}
                className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors ${
                  simIdx === idx
                    ? 'bg-blue-600 text-white'
                    : 'border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                }`}
              >
                {sc.title}
              </button>
            ))}
          </div>

          <div className="rounded-xl border border-blue-200 bg-blue-50/70 p-4 dark:border-blue-900/50 dark:bg-blue-950/30">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-blue-700 dark:text-blue-300">
              <MessageCircle className="h-4 w-4" />
              <span>AI Character Prompt</span>
            </div>
            <p className="mt-1.5 text-sm font-semibold text-slate-900 dark:text-white">
              {activeScenario.opener}
            </p>
          </div>

          <form onSubmit={handleSimSubmit} className="space-y-3">
            <textarea
              rows={3}
              value={userResponse}
              onChange={(e) => setUserResponse(e.target.value)}
              placeholder="Write how you would respond calmly, clearly, and professionally..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-blue-500 focus:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
            <button
              type="submit"
              disabled={simLoading || !userResponse.trim()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-5 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
            >
              {simLoading ? <Sparkles className="h-4 w-4" /> : <Send className="h-4 w-4" />}
              {simLoading ? 'Evaluating...' : 'Respond to AI Character'}
            </button>
          </form>

          {simResult && (
            <div className="space-y-3 rounded-xl border border-emerald-200 bg-emerald-50/60 p-4 text-sm dark:border-emerald-900/50 dark:bg-emerald-950/30">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase text-emerald-700 dark:text-emerald-300">
                  Character Reply
                </span>
                <span className="rounded-lg bg-white px-2.5 py-0.5 text-xs font-bold text-emerald-700 dark:bg-slate-900">
                  Score: {simResult.score}/10
                </span>
              </div>
              <p className="text-slate-900 dark:text-white">{simResult.characterReply}</p>
              <p className="text-xs text-slate-700 dark:text-slate-300">
                <span className="font-bold">Feedback:</span> {simResult.feedback}
              </p>
              <p className="text-xs text-blue-800 dark:text-blue-300">
                <span className="font-bold">Suggested Upgrade:</span> {simResult.suggestedUpgrade}
              </p>
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-4">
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
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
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
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            >
              {visibleDays.map((d) => (
                <option key={d.dayNumber} value={d.dayNumber}>
                  Level {d.dayNumber}: {d.softSkills.title}
                </option>
              ))}
            </select>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
            <SoftSkillsSection dayNumber={dayNum} softSkills={activeDay.softSkills} />
          </div>
        </div>
      )}
    </div>
  );
};
