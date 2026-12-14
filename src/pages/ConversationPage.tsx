import React, { useState } from 'react';
import { History, MessageSquare, Mic, Send, Sparkles, Volume2 } from 'lucide-react';
import { useProgress } from '../context/ProgressContext';
import { aiClient, speakTextAloud } from '../services/aiClient';
import type { ConversationSession, ConversationTurn } from '../types/progress';

const SCENARIOS = [
  'Introducing yourself professionally',
  'Workplace conversations & sprint syncs',
  'College project conversations',
  'Talking with friends casually',
  'Talking to strangers / networking',
  'Asking questions and expressing opinions',
];

const PERSONALITIES = [
  'Empathetic Engineering Mentor',
  'Friendly Peer',
  'Strict Tech Lead',
  'Curious Product Manager',
];

const DIFFICULTIES = ['Medium', 'Intermediate-Advanced', 'Principal', 'Beginner'];

export const ConversationPage: React.FC = () => {
  const { state, saveConversationSession, awardXp } = useProgress();
  const [scenario, setScenario] = useState(SCENARIOS[0]);
  const [personality, setPersonality] = useState(PERSONALITIES[0]);
  const [difficulty, setDifficulty] = useState(DIFFICULTIES[0]);
  const [voiceOutput, setVoiceOutput] = useState(true);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [listeningMic, setListeningMic] = useState(false);

  const [sessionId, setSessionId] = useState(() => `conv-${Date.now()}`);
  const [turns, setTurns] = useState<ConversationTurn[]>([
    {
      id: 'init-ai',
      role: 'ai',
      text: `Hi! I am your ${PERSONALITIES[0]}. Let's practice "${SCENARIOS[0]}" at ${DIFFICULTIES[0]} level. Go ahead and start the conversation!`,
      timestamp: new Date().toISOString(),
    },
  ]);

  const startNewSession = (nextScenario = scenario, nextPersonality = personality, nextDiff = difficulty) => {
    const id = `conv-${Date.now()}`;
    setSessionId(id);
    setTurns([
      {
        id: 'init-ai',
        role: 'ai',
        text: `Hi! Let's roleplay "${nextScenario}" (${nextDiff} level). I'll respond as a ${nextPersonality}. Start whenever you're ready!`,
        timestamp: new Date().toISOString(),
      },
    ]);
  };

  const handleVoiceInput = () => {
    const Ctor =
      (window as unknown as { SpeechRecognition?: new () => any; webkitSpeechRecognition?: new () => any }).SpeechRecognition ??
      (window as unknown as { webkitSpeechRecognition?: new () => any }).webkitSpeechRecognition;
    if (!Ctor) return;
    const rec = new Ctor();
    rec.lang = 'en-US';
    rec.interimResults = false;
    setListeningMic(true);
    rec.onresult = (e: { results: ArrayLike<{ 0: { transcript: string } }> }) => {
      const spoken = e.results[0]?.[0]?.transcript ?? '';
      setInput((prev) => `${prev} ${spoken}`.trim());
      setListeningMic(false);
    };
    rec.onerror = () => setListeningMic(false);
    rec.onend = () => setListeningMic(false);
    rec.start();
  };

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed || sending) return;

    const userTurn: ConversationTurn = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: trimmed,
      timestamp: new Date().toISOString(),
    };
    const nextTurns = [...turns, userTurn];
    setTurns(nextTurns);
    setInput('');
    setSending(true);

    try {
      const res = await aiClient.sendConversationTurn({
        scenario,
        personality,
        difficulty,
        history: nextTurns.map((t) => ({ role: t.role, text: t.text })),
        userMessage: trimmed,
      });

      const aiTurn: ConversationTurn = {
        id: `a-${Date.now()}`,
        role: 'ai',
        text: res.reply,
        grammarCorrection: res.grammarCorrection,
        betterSentence: res.betterSentence,
        recommendedVocab: res.recommendedVocab,
        timestamp: new Date().toISOString(),
      };

      const finalTurns = [...nextTurns, aiTurn];
      setTurns(finalTurns);
      if (voiceOutput) speakTextAloud(res.reply);

      const sessionObj: ConversationSession = {
        id: sessionId,
        scenario,
        personality,
        difficulty,
        turns: finalTurns,
        createdAt: finalTurns[0].timestamp,
      };
      saveConversationSession(sessionObj);
      awardXp(10, `AI Chat (${scenario})`, 'AI Conversation');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-blue-600 dark:text-blue-400">
              <MessageSquare className="h-4 w-4" />
              <span>AI Conversation Partner</span>
            </div>
            <h2 className="mt-1 text-xl font-bold text-slate-900 dark:text-white">
              Real-Time Voice &amp; Text Dialogue Coach
            </h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
              Practice natural conversations with live grammar corrections, upgraded phrasing, and vocabulary tips.
            </p>
          </div>

          <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-300">
            <input
              type="checkbox"
              checked={voiceOutput}
              onChange={(e) => setVoiceOutput(e.target.checked)}
              className="h-4 w-4 rounded accent-blue-600"
            />
            Speak AI Replies (TTS)
          </label>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <select
            value={scenario}
            onChange={(e) => {
              setScenario(e.target.value);
              startNewSession(e.target.value, personality, difficulty);
            }}
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-800 outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
          >
            {SCENARIOS.map((s) => (
              <option key={s} value={s}>
                Scenario: {s}
              </option>
            ))}
          </select>

          <select
            value={personality}
            onChange={(e) => {
              setPersonality(e.target.value);
              startNewSession(scenario, e.target.value, difficulty);
            }}
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-800 outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
          >
            {PERSONALITIES.map((p) => (
              <option key={p} value={p}>
                Personality: {p}
              </option>
            ))}
          </select>

          <select
            value={difficulty}
            onChange={(e) => {
              setDifficulty(e.target.value);
              startNewSession(scenario, personality, e.target.value);
            }}
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-800 outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
          >
            {DIFFICULTIES.map((d) => (
              <option key={d} value={d}>
                Level: {d}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Chat Thread */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900 space-y-4">
        <div className="max-h-[420px] space-y-4 overflow-y-auto pr-1">
          {turns.map((t) => (
            <div
              key={t.id}
              className={`flex flex-col ${t.role === 'user' ? 'items-end' : 'items-start'}`}
            >
              <div
                className={`max-w-xl rounded-2xl px-4 py-3 text-sm ${
                  t.role === 'user'
                    ? 'bg-blue-600 text-white'
                    : 'border border-slate-200 bg-slate-50 text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100'
                }`}
              >
                <p>{t.text}</p>
                {t.role === 'ai' && (
                  <button
                    type="button"
                    onClick={() => speakTextAloud(t.text)}
                    className="mt-1.5 inline-flex items-center gap-1 text-[11px] font-semibold text-blue-600 dark:text-blue-400"
                  >
                    <Volume2 className="h-3 w-3" /> Listen
                  </button>
                )}
              </div>

              {t.role === 'ai' && t.grammarCorrection && (
                <div className="mt-2 max-w-xl rounded-xl border border-emerald-200 bg-emerald-50/70 p-3 text-xs text-slate-700 dark:border-emerald-900/50 dark:bg-emerald-950/30 dark:text-slate-200 space-y-1">
                  <p>
                    <span className="font-bold text-emerald-700 dark:text-emerald-300">
                      Grammar Check:{' '}
                    </span>
                    {t.grammarCorrection}
                  </p>
                  {t.betterSentence && (
                    <p>
                      <span className="font-bold text-blue-700 dark:text-blue-300">
                        Stronger Phrasing:{' '}
                      </span>
                      {t.betterSentence}
                    </p>
                  )}
                  {t.recommendedVocab && t.recommendedVocab.length > 0 && (
                    <p>
                      <span className="font-bold text-slate-900 dark:text-white">
                        Try Using:{' '}
                      </span>
                      {t.recommendedVocab.join(', ')}
                    </p>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>

        <form onSubmit={handleSend} className="flex flex-wrap gap-2 border-t border-slate-100 pt-4 dark:border-slate-800">
          <button
            type="button"
            onClick={handleVoiceInput}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold ${
              listeningMic
                ? 'bg-red-600 text-white'
                : 'border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
            }`}
          >
            <Mic className="h-4 w-4" />
            {listeningMic ? 'Listening...' : 'Voice'}
          </button>

          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Type or speak your reply..."
            className="min-w-48 flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm text-slate-900 outline-none focus:border-blue-500 focus:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-white"
          />

          <button
            type="submit"
            disabled={sending || !input.trim()}
            className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
          >
            {sending ? <Sparkles className="h-4 w-4" /> : <Send className="h-4 w-4" />}
            {sending ? 'Thinking...' : 'Send'}
          </button>
        </form>
      </div>

      {/* History */}
      {state.conversationHistory.length > 0 && (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
            <History className="h-4 w-4 text-blue-600" />
            <span>Saved Conversation History ({state.conversationHistory.length})</span>
          </div>
          <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {state.conversationHistory.slice(0, 6).map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => {
                  setSessionId(s.id);
                  setScenario(s.scenario);
                  setPersonality(s.personality);
                  setDifficulty(s.difficulty);
                  setTurns(s.turns);
                }}
                className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 text-left text-xs hover:border-blue-400 dark:border-slate-700 dark:bg-slate-800/40"
              >
                <p className="font-semibold text-slate-900 dark:text-white">{s.scenario}</p>
                <p className="text-slate-500">
                  {s.personality} • {s.turns.length} messages
                </p>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
