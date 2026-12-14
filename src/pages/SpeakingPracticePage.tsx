import React, { useEffect, useState } from 'react';
import { Award, Mic, RefreshCw, Sparkles, Timer } from 'lucide-react';
import { formatDuration } from '../components/ActivityTimerCard';
import { AudioRecorderPanel } from '../components/AudioRecorderPanel';
import { DayVisualCard } from '../components/DayVisualCard';
import { SpeakingSection } from '../components/activities/SpeakingSection';
import { useProgress } from '../context/ProgressContext';
import { CURRICULUM, getDayCurriculum } from '../data/curriculum';
import { aiClient, type SpeechEvaluationResponse } from '../services/aiClient';

const RANDOM_TOPICS = [
  'Why Clear Documentation Matters as Much as Clean Code',
  'Explaining a Complex Failure to an Enterprise Client Calmly',
  'Monolith vs. Microservices: Making Pragmatic Trade-Offs',
  'How AI Tools Are Changing Junior Engineering Interviews',
  'Pitching a 20% Tech-Debt Sprint to a Product Manager',
  'The Single Hardest Technical Problem I Solved This Year',
  'Leading a Cross-Functional Team Through an Unexpected Delay',
  'Why Active Listening Is an Engineer’s Secret Superpower',
];

export const SpeakingPracticePage: React.FC = () => {
  const { state, getDayProgress, addSpeakingReport } = useProgress();
  const [mode, setMode] = useState<'studio' | 'curriculum'>('studio');
  const [dayNum, setDayNum] = useState<number>(state.currentDay);

  // AI Studio state
  const [topic, setTopic] = useState<string>(RANDOM_TOPICS[0]);
  const [targetMinutes, setTargetMinutes] = useState<1 | 2 | 5>(2);
  const [countdown, setCountdown] = useState<number>(120);
  const [timerRunning, setTimerRunning] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [durationSeconds, setDurationSeconds] = useState(60);
  const [evaluating, setEvaluating] = useState(false);
  const [evalError, setEvalError] = useState<string | null>(null);
  const [latestResult, setLatestResult] = useState<SpeechEvaluationResponse | null>(null);

  const unlockedDays = CURRICULUM.filter((d) => getDayProgress(d.dayNumber).unlocked);
  const curriculum = getDayCurriculum(dayNum);

  useEffect(() => {
    if (!timerRunning) return;
    const id = window.setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          setTimerRunning(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [timerRunning]);

  const pickRandomTopic = () => {
    const others = RANDOM_TOPICS.filter((t) => t !== topic);
    setTopic(others[Math.floor(Math.random() * others.length)]);
    setLatestResult(null);
  };

  const selectDuration = (mins: 1 | 2 | 5) => {
    setTargetMinutes(mins);
    setCountdown(mins * 60);
    setTimerRunning(false);
  };

  const handleEvaluate = async () => {
    if (!transcript.trim()) {
      setEvalError('Record your speech (or type/paste your spoken transcript) first to generate an AI report.');
      return;
    }
    setEvalError(null);
    setEvaluating(true);
    try {
      const actualSecs = Math.max(15, durationSeconds || targetMinutes * 60 - countdown || 45);
      const res = await aiClient.evaluateSpeech({
        topic,
        transcript,
        durationSeconds: actualSecs,
        targetWords: curriculum.vocabulary.map((v) => v.word),
      });
      setLatestResult(res);
      addSpeakingReport({
        topic,
        mode: 'studio',
        durationTargetMinutes: targetMinutes,
        actualSeconds: actualSecs,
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
    } catch {
      setEvalError('Could not reach the AI evaluation service. Please ensure the backend server is running.');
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
              <Mic className="h-4 w-4" />
              <span>AI Speaking Practice Studio</span>
            </div>
            <h2 className="mt-1 text-xl font-bold text-slate-900 dark:text-white">
              Timed Speaking, Fluency Analysis &amp; AI Performance Reports
            </h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
              Practice random 1, 2, or 5-minute topics with pause/resume recording, live transcription, and detailed AI feedback.
            </p>
          </div>

          <div className="flex shrink-0 gap-2">
            <button
              type="button"
              onClick={() => setMode('studio')}
              className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors ${
                mode === 'studio'
                  ? 'bg-blue-600 text-white'
                  : 'border border-slate-200 bg-slate-50 text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
              }`}
            >
              AI Timed Studio
            </button>
            <button
              type="button"
              onClick={() => setMode('curriculum')}
              className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors ${
                mode === 'curriculum'
                  ? 'bg-blue-600 text-white'
                  : 'border border-slate-200 bg-slate-50 text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
              }`}
            >
              Level Practice (3D)
            </button>
          </div>
        </div>
      </div>

      {mode === 'studio' ? (
        <div className="space-y-6">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900 space-y-5">
            {/* Topic & Challenge Duration */}
            <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
              <div className="space-y-1">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Random Speaking Topic
                </span>
                <h3 className="text-lg font-bold text-slate-900 dark:text-white">{topic}</h3>
              </div>
              <button
                type="button"
                onClick={pickRandomTopic}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                New Random Topic
              </button>
            </div>

            {/* 1m / 2m / 5m Challenge Selector */}
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-slate-50 p-4 dark:bg-slate-800/50">
              <div className="flex flex-wrap items-center gap-2">
                <Timer className="h-4 w-4 text-blue-600" />
                <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Challenge Length:
                </span>
                {([1, 2, 5] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => selectDuration(m)}
                    className={`rounded-lg px-3 py-1 text-xs font-semibold ${
                      targetMinutes === m
                        ? 'bg-blue-600 text-white'
                        : 'border border-slate-200 bg-white text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
                    }`}
                  >
                    {m} Min
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-2">
                <span className="rounded-lg bg-white px-3 py-1 font-mono text-sm font-bold text-slate-900 shadow-2xs dark:bg-slate-900 dark:text-white">
                  {formatDuration(countdown)}
                </span>
                <button
                  type="button"
                  onClick={() => setTimerRunning((v) => !v)}
                  className="rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-700"
                >
                  {timerRunning ? 'Pause Timer' : 'Start Timer'}
                </button>
              </div>
            </div>

            {/* Voice Recorder with Pause/Resume + Speech-to-Text */}
            <AudioRecorderPanel
              targetWords={curriculum.vocabulary.map((v) => v.word)}
              onTranscriptChange={(txt, secs) => {
                setTranscript(txt);
                if (secs > 0) setDurationSeconds(secs);
              }}
              onRecordingSaved={(data) => {
                if (data?.transcript) setTranscript(data.transcript);
                if (data?.durationSeconds) setDurationSeconds(data.durationSeconds);
              }}
            />

            {/* Editable / Fallback Transcript Box */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Speech Transcript (auto-filled by voice or type/edit manually for AI analysis)
              </label>
              <textarea
                rows={4}
                value={transcript}
                onChange={(e) => setTranscript(e.target.value)}
                placeholder="Speak into the mic above or type your response here to receive grammar, fluency, vocabulary, and pronunciation scoring..."
                className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
            </div>

            {evalError && (
              <p className="rounded-xl bg-red-50 px-4 py-2.5 text-xs font-medium text-red-700 dark:bg-red-950/40 dark:text-red-300">
                {evalError}
              </p>
            )}

            <div className="flex justify-end">
              <button
                type="button"
                disabled={evaluating}
                onClick={handleEvaluate}
                className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
              >
                <Sparkles className="h-4 w-4" />
                {evaluating ? 'Analyzing Speech...' : 'Generate AI Performance Report'}
              </button>
            </div>
          </div>

          {/* Latest AI Performance Report */}
          {latestResult && (
            <div className="rounded-2xl border border-emerald-200 bg-white p-6 shadow-xs dark:border-emerald-900/50 dark:bg-slate-900 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Award className="h-5 w-5 text-emerald-600" />
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">
                    AI Speech Performance Report
                  </h3>
                </div>
                <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300">
                  Overall: {latestResult.overallScore} / 10 ({latestResult.engine})
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800/60">
                  <span className="text-xs text-slate-500">Fluency</span>
                  <p className="text-lg font-bold text-slate-900 dark:text-white">{latestResult.fluencyScore}/10</p>
                </div>
                <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800/60">
                  <span className="text-xs text-slate-500">Grammar</span>
                  <p className="text-lg font-bold text-slate-900 dark:text-white">{latestResult.grammarScore}/10</p>
                </div>
                <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800/60">
                  <span className="text-xs text-slate-500">Vocabulary</span>
                  <p className="text-lg font-bold text-slate-900 dark:text-white">{latestResult.vocabularyScore}/10</p>
                </div>
                <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800/60">
                  <span className="text-xs text-slate-500">Pronunciation Clarity</span>
                  <p className="text-lg font-bold text-slate-900 dark:text-white">{latestResult.pronunciationScore}/10</p>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 md:grid-cols-2 text-xs text-slate-700 dark:text-slate-300">
                <div className="rounded-xl bg-slate-50 p-3.5 dark:bg-slate-800/40">
                  <p className="font-semibold text-slate-900 dark:text-white">Grammar &amp; Vocabulary Notes</p>
                  <p className="mt-1">{latestResult.grammarFeedback}</p>
                  <p className="mt-1">{latestResult.vocabularyFeedback}</p>
                </div>
                <div className="rounded-xl bg-slate-50 p-3.5 dark:bg-slate-800/40">
                  <p className="font-semibold text-slate-900 dark:text-white">Actionable Suggestions</p>
                  <ul className="mt-1 list-disc space-y-1 pl-4">
                    {latestResult.suggestions.map((s, idx) => (
                      <li key={idx}>{s}</li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          )}

          {/* Saved History */}
          {state.speakingReports.length > 0 && (
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Recent Speaking Studio Reports ({state.speakingReports.length})
              </h3>
              <div className="mt-3 space-y-2.5">
                {state.speakingReports.slice(0, 5).map((r) => (
                  <div
                    key={r.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-2.5 text-xs dark:border-slate-700 dark:bg-slate-800/40"
                  >
                    <div>
                      <p className="font-semibold text-slate-900 dark:text-white">{r.topic}</p>
                      <p className="text-slate-500">
                        {r.wpm} WPM • {r.fillerCount} fillers • {new Date(r.createdAt).toLocaleDateString()}
                      </p>
                    </div>
                    <span className="rounded-lg bg-blue-50 px-2.5 py-1 font-bold text-blue-700 dark:bg-blue-950/60 dark:text-blue-300">
                      {r.overallScore} / 10
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-6">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900 flex flex-wrap items-center justify-between gap-3">
            <span className="text-sm font-semibold text-slate-800 dark:text-slate-200">
              Select Unlocked Level:
            </span>
            <select
              value={dayNum}
              onChange={(e) => setDayNum(Number(e.target.value))}
              className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-medium text-slate-800 outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            >
              {unlockedDays.map((d) => (
                <option key={d.dayNumber} value={d.dayNumber}>
                  Level {d.dayNumber}: {d.title}
                </option>
              ))}
            </select>
          </div>

          <DayVisualCard dayNumber={dayNum} visual={curriculum.visual} compact />

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
            <SpeakingSection
              dayNumber={dayNum}
              speaking={curriculum.speaking}
              targetWords={curriculum.vocabulary.map((v) => v.word)}
            />
          </div>
        </div>
      )}
    </div>
  );
};
