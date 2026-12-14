import React, { useEffect, useState } from 'react';
import { Award, Presentation, RefreshCw, Sparkles, Timer } from 'lucide-react';
import { formatDuration } from '../components/ActivityTimerCard';
import { AudioRecorderPanel } from '../components/AudioRecorderPanel';
import { useProgress } from '../context/ProgressContext';
import { aiClient, type SpeechEvaluationResponse } from '../services/aiClient';

type ArenaMode = 'Impromptu' | 'Presentation' | 'Storytelling' | 'Debate';

const ARENA_TOPICS: Record<ArenaMode, string[]> = {
  Impromptu: [
    'Why Failing Fast Beats Silent Perfection in Engineering',
    'One Technical Mistake That Changed How I Build Software',
    'Is Speed or Maintainability More Valuable in a Startup?',
  ],
  Presentation: [
    'Executive Briefing: Migrating a Campus Portal to Zero-Downtime Cloud',
    'Product Demo: Explaining an Automated Attendance Tracker to Stakeholders',
    'Quarterly Engineering Review: Cutting Latency by 45%',
  ],
  Storytelling: [
    'The Midnight Production Bug That Taught Me Observability',
    'How Our Team Turned a Failing Hackathon Build Into a Win',
    'Mentoring a Stuck Junior Engineer Without Taking Over',
  ],
  Debate: [
    'Remote-First Engineering vs. In-Office Collaboration',
    'Open-Source Software vs. Enterprise Proprietary Platforms',
    'Strict Code Coverage Mandates vs. Pragmatic Testing',
  ],
};

const PRESENTATION_TIPS: Record<ArenaMode, string[]> = {
  Impromptu: [
    'Pause 3 seconds silently, then apply PREP (Point → Reason → Example → Point).',
    'Avoid starting with "Uh, I don’t know much about this."',
  ],
  Presentation: [
    'Put your Bottom Line Up Front (BLUF) on slide 1 within 20 seconds.',
    'Use the Rule of Three for architecture pillars and key takeaways.',
  ],
  Storytelling: [
    'Set stakes first, name one false lead, then pause 1.5s before the breakthrough.',
    'Vary vocal cadence between calm setup and decisive resolution.',
  ],
  Debate: [
    'State Claim → Logical Warrant ("because...") → Quantified Impact.',
    'Concede one minor opposing nuance to strengthen credibility.',
  ],
};

export const PublicSpeakingPage: React.FC = () => {
  const { addSpeakingReport } = useProgress();
  const [arenaMode, setArenaMode] = useState<ArenaMode>('Impromptu');
  const [topic, setTopic] = useState(ARENA_TOPICS.Impromptu[0]);
  const [timerSeconds, setTimerSeconds] = useState(120);
  const [running, setRunning] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [elapsed, setElapsed] = useState(60);
  const [evaluating, setEvaluating] = useState(false);
  const [report, setReport] = useState<SpeechEvaluationResponse | null>(null);

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      setTimerSeconds((s) => {
        if (s <= 1) {
          setRunning(false);
          return 0;
        }
        return s - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [running]);

  const switchMode = (m: ArenaMode) => {
    setArenaMode(m);
    setTopic(ARENA_TOPICS[m][0]);
    setReport(null);
    setTimerSeconds(m === 'Impromptu' ? 90 : 180);
    setRunning(false);
  };

  const randomTopic = () => {
    const pool = ARENA_TOPICS[arenaMode];
    const next = pool[Math.floor(Math.random() * pool.length)];
    setTopic(next);
    setReport(null);
  };

  const handleEvaluate = async () => {
    if (!transcript.trim() || evaluating) return;
    setEvaluating(true);
    try {
      const res = await aiClient.evaluateSpeech({
        topic: `[${arenaMode}] ${topic}`,
        transcript,
        durationSeconds: Math.max(20, elapsed),
      });
      setReport(res);
      addSpeakingReport({
        topic: `[${arenaMode}] ${topic}`,
        mode: 'public-speaking',
        durationTargetMinutes: Math.round(timerSeconds / 60) || 2,
        actualSeconds: elapsed,
        transcript,
        wpm: res.metrics.wpm,
        fillerCount: res.metrics.fillerCount,
        grammarScore: res.grammarScore,
        vocabularyScore: res.vocabularyScore,
        fluencyScore: res.fluencyScore,
        pronunciationScore: res.pronunciationScore,
        overallScore: res.overallScore,
        suggestions: res.suggestions,
      });
    } finally {
      setEvaluating(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-blue-600 dark:text-blue-400">
              <Presentation className="h-4 w-4" />
              <span>Public Speaking Arena</span>
            </div>
            <h2 className="mt-1 text-xl font-bold text-slate-900 dark:text-white">
              Impromptu, Presentations, Storytelling &amp; Stage Drills
            </h2>
          </div>

          <button
            type="button"
            onClick={randomTopic}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Random Topic
          </button>
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          {(['Impromptu', 'Presentation', 'Storytelling', 'Debate'] as const).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => switchMode(m)}
              className={`rounded-xl px-3.5 py-1.5 text-xs font-semibold ${
                arenaMode === m
                  ? 'bg-blue-600 text-white'
                  : 'border border-slate-200 bg-slate-50 text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
              }`}
            >
              {m}
            </button>
          ))}
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900 space-y-5">
        <div className="flex flex-col gap-3 rounded-xl border border-blue-200 bg-blue-50/70 p-4 sm:flex-row sm:items-center sm:justify-between dark:border-blue-900/50 dark:bg-blue-950/30">
          <div>
            <span className="text-xs font-bold uppercase text-blue-700 dark:text-blue-300">
              {arenaMode} Prompt
            </span>
            <h3 className="mt-1 text-base font-bold text-slate-900 dark:text-white">{topic}</h3>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <Timer className="h-4 w-4 text-blue-600" />
            <span className="rounded-lg bg-white px-2.5 py-1 font-mono text-sm font-bold text-slate-900 dark:bg-slate-900 dark:text-white">
              {formatDuration(timerSeconds)}
            </span>
            <button
              type="button"
              onClick={() => setRunning((r) => !r)}
              className="rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-700"
            >
              {running ? 'Pause' : 'Start Timer'}
            </button>
          </div>
        </div>

        <div className="rounded-xl bg-slate-50 p-3.5 text-xs text-slate-700 dark:bg-slate-800/50 dark:text-slate-300">
          <p className="font-bold text-slate-900 dark:text-white">Stage Delivery Tips ({arenaMode}):</p>
          <ul className="mt-1 list-disc space-y-1 pl-4">
            {PRESENTATION_TIPS[arenaMode].map((tip, i) => (
              <li key={i}>{tip}</li>
            ))}
          </ul>
        </div>

        <AudioRecorderPanel
          onTranscriptChange={(txt, secs) => {
            setTranscript(txt);
            if (secs > 0) setElapsed(secs);
          }}
          onRecordingSaved={(d) => {
            if (d?.transcript) setTranscript(d.transcript);
            if (d?.durationSeconds) setElapsed(d.durationSeconds);
          }}
        />

        <textarea
          rows={4}
          value={transcript}
          onChange={(e) => setTranscript(e.target.value)}
          placeholder="Your speech transcript appears here as you speak (or type/paste to evaluate)..."
          className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-blue-500 focus:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-white"
        />

        <div className="flex justify-end">
          <button
            type="button"
            disabled={!transcript.trim() || evaluating}
            onClick={handleEvaluate}
            className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
          >
            <Sparkles className="h-4 w-4" />
            {evaluating ? 'Evaluating Speech...' : 'Evaluate Public Speech'}
          </button>
        </div>

        {report && (
          <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 text-xs dark:border-emerald-900/50 dark:bg-emerald-950/30">
            <div className="flex items-center justify-between font-bold text-emerald-800 dark:text-emerald-200">
              <span className="flex items-center gap-1.5">
                <Award className="h-4 w-4" /> Speech Evaluation Saved
              </span>
              <span>Overall: {report.overallScore}/10 ({report.metrics.wpm} WPM)</span>
            </div>
            <ul className="mt-2 list-disc space-y-1 pl-4 text-slate-700 dark:text-slate-200">
              {report.suggestions.map((s, idx) => (
                <li key={idx}>{s}</li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
};
