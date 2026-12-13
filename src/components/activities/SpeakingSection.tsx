import React, { useEffect, useState } from 'react';
import { Eye, Flame, Lightbulb, Mic, Sparkles, Timer } from 'lucide-react';
import { useProgress } from '../../context/ProgressContext';
import type { SpeakingChallenge } from '../../types/curriculum';
import { AudioRecorderPanel } from '../AudioRecorderPanel';
import { formatDuration } from '../ActivityTimerCard';

interface SpeakingSectionProps {
  dayNumber: number;
  speaking: SpeakingChallenge;
  targetWords?: string[];
}

const CURVEBALL_QUESTIONS = [
  'What is the single biggest trade-off or failure mode in what you just proposed?',
  'If you had to cut your scope by 50% to ship by Friday, what stays and what goes?',
  'How would you explain that same decision to a non-technical VP in 20 seconds?',
  'What metrics or logs would prove your solution actually worked in production?',
  'What would happen if traffic or user load suddenly grew 10x overnight?',
];

export const SpeakingSection: React.FC<SpeakingSectionProps> = ({
  dayNumber,
  speaking,
  targetWords,
}) => {
  const { getDayProgress, revealHint, startTimer, incrementSpeakingSession } = useProgress();
  const [showSampleSpeech, setShowSampleSpeech] = useState(false);
  const [attemptedSpeaking, setAttemptedSpeaking] = useState(false);

  // Timed Pressure / Interview Simulator state
  const [simPhase, setSimPhase] = useState<'idle' | 'prep' | 'answer' | 'curveball'>('idle');
  const [simSeconds, setSimSeconds] = useState(0);
  const [curveball, setCurveball] = useState<string>(CURVEBALL_QUESTIONS[0]);

  const dp = getDayProgress(dayNumber);
  const hintsVisible = dp.hintsRevealed.speaking;

  useEffect(() => {
    if (simPhase !== 'prep' && simPhase !== 'answer') return;
    const id = window.setInterval(() => {
      setSimSeconds((prev) => {
        if (prev <= 1) {
          if (simPhase === 'prep') {
            setSimPhase('answer');
            return 90;
          }
          setSimPhase('curveball');
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [simPhase]);

  const handleStartSpeaking = () => {
    setAttemptedSpeaking(true);
    startTimer(dayNumber, 'speaking');
  };

  const startPressureSim = () => {
    setAttemptedSpeaking(true);
    const picked = CURVEBALL_QUESTIONS[(dayNumber + Math.floor(Math.random() * 5)) % CURVEBALL_QUESTIONS.length];
    setCurveball(picked);
    setSimPhase('prep');
    setSimSeconds(15);
  };

  return (
    <div className="space-y-4">
      {/* Initial View: Topic, Description, Difficulty, Time, Start Speaking & Reveal Hints */}
      <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-4 dark:border-slate-700 dark:bg-slate-800/50">
        <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
          <span className="rounded-full bg-blue-100 px-2.5 py-0.5 text-blue-800 dark:bg-blue-950 dark:text-blue-300">
            {speaking.difficulty}
          </span>
          <span className="rounded-full bg-slate-200 px-2.5 py-0.5 text-slate-700 dark:bg-slate-700 dark:text-slate-200">
            {speaking.durationMinutes} Minutes
          </span>
        </div>

        <h4 className="mt-2.5 text-lg font-bold text-slate-900 dark:text-white">
          {speaking.topic}
        </h4>
        <p className="mt-1 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
          {speaking.description}
        </p>

        {!hintsVisible && (
          <div className="mt-3 rounded-lg border border-blue-200 bg-blue-50/70 px-3 py-2 text-xs text-blue-800 dark:border-blue-900/50 dark:bg-blue-950/30 dark:text-blue-300">
            Challenge yourself! Try speaking aloud for 1–2 minutes before revealing hints.
          </div>
        )}

        <div className="mt-4 flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={handleStartSpeaking}
            className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700"
          >
            <Mic className="h-3.5 w-3.5" />
            Start Speaking
          </button>

          <button
            type="button"
            onClick={startPressureSim}
            className="inline-flex items-center gap-1.5 rounded-xl border border-amber-300 bg-amber-50 px-4 py-2 text-xs font-semibold text-amber-800 hover:bg-amber-100 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-300"
          >
            <Timer className="h-3.5 w-3.5" />
            {simPhase === 'idle' ? 'Timed Interview Simulator (15s + 90s)' : 'Restart Simulator'}
          </button>

          {!hintsVisible && (
            <button
              type="button"
              onClick={() => revealHint(dayNumber, 'speaking')}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <Eye className="h-3.5 w-3.5" />
              Reveal Hints
            </button>
          )}
        </div>

        {/* Timed Pressure Simulator Banner */}
        {simPhase !== 'idle' && (
          <div className="mt-4 rounded-xl border border-amber-200 bg-white p-3.5 dark:border-amber-900/50 dark:bg-slate-900">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Flame className="h-4 w-4 text-amber-500" />
                <span className="text-xs font-bold uppercase tracking-wider text-amber-700 dark:text-amber-300">
                  {simPhase === 'prep'
                    ? 'Prep Countdown — Structure Your Answer'
                    : simPhase === 'answer'
                    ? 'Live Answer Window — Speak Clearly!'
                    : 'Follow-Up Curveball Question!'}
                </span>
              </div>
              {simPhase !== 'curveball' ? (
                <span className="rounded-lg bg-amber-100 px-2.5 py-1 font-mono text-sm font-bold text-amber-900 dark:bg-amber-950 dark:text-amber-200">
                  {formatDuration(simSeconds)}
                </span>
              ) : (
                <button
                  type="button"
                  onClick={() => setSimPhase('idle')}
                  className="text-xs font-semibold text-slate-500 hover:text-slate-800 dark:text-slate-400"
                >
                  Close Simulator
                </button>
              )}
            </div>
            {simPhase === 'curveball' && (
              <p className="mt-2 text-sm font-medium text-slate-900 dark:text-white">
                Follow-up: &ldquo;{curveball}&rdquo; <span className="text-xs font-normal text-slate-500">(Answer in 30–45s!)</span>
              </p>
            )}
          </div>
        )}
      </div>

      {/* Audio Recorder, Stopwatch & Live Fluency Analyzer */}
      <AudioRecorderPanel
        targetWords={targetWords ?? speaking.hints.usefulVocabulary}
        onRecordingSaved={() => {
          setAttemptedSpeaking(true);
          incrementSpeakingSession();
        }}
      />

      {/* Hidden Hints Section */}
      {hintsVisible && (
        <div className="space-y-4 rounded-xl border border-blue-200 bg-white p-5 dark:border-blue-900/60 dark:bg-slate-900">
          <div className="flex items-center gap-2 text-sm font-bold text-blue-700 dark:text-blue-300">
            <Lightbulb className="h-4 w-4" />
            <span>Speaking Guide &amp; Hints</span>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="rounded-xl bg-slate-50 p-3.5 dark:bg-slate-800/60">
              <h5 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                1. How to Introduce the Topic
              </h5>
              <p className="mt-1.5 text-sm text-slate-800 dark:text-slate-200">
                {speaking.hints.introduction}
              </p>
            </div>

            <div className="rounded-xl bg-slate-50 p-3.5 dark:bg-slate-800/60">
              <h5 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                6. How to Conclude
              </h5>
              <p className="mt-1.5 text-sm text-slate-800 dark:text-slate-200">
                {speaking.hints.conclusion}
              </p>
            </div>
          </div>

          <div className="rounded-xl bg-slate-50 p-3.5 dark:bg-slate-800/60">
            <h5 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              2. Five Important Points to Discuss
            </h5>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-slate-800 dark:text-slate-200">
              {speaking.hints.keyPoints.map((pt, idx) => (
                <li key={idx}>{pt}</li>
              ))}
            </ul>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="rounded-xl bg-slate-50 p-3.5 dark:bg-slate-800/60">
              <h5 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                3. Supporting Examples
              </h5>
              <ul className="mt-2 list-disc space-y-1 pl-5 text-xs text-slate-700 dark:text-slate-300">
                {speaking.hints.examples.map((ex, idx) => (
                  <li key={idx}>{ex}</li>
                ))}
              </ul>
            </div>

            <div className="rounded-xl bg-slate-50 p-3.5 dark:bg-slate-800/60">
              <h5 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                4. Useful Vocabulary
              </h5>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {speaking.hints.usefulVocabulary.map((w) => (
                  <span
                    key={w}
                    className="rounded-lg bg-blue-50 px-2.5 py-1 text-xs font-semibold text-blue-700 dark:bg-blue-950/60 dark:text-blue-300"
                  >
                    {w}
                  </span>
                ))}
              </div>
            </div>
          </div>

          <div className="rounded-xl bg-slate-50 p-3.5 dark:bg-slate-800/60">
            <h5 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              5. Suggested Connecting Sentences
            </h5>
            <ul className="mt-2 space-y-1 text-xs text-slate-700 dark:text-slate-300">
              {speaking.hints.connectingSentences.map((s, idx) => (
                <li key={idx}>• &ldquo;{s}&rdquo;</li>
              ))}
            </ul>
          </div>

          {/* Optional Sample Speech */}
          <div className="pt-1">
            <button
              type="button"
              onClick={() => setShowSampleSpeech((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-blue-200 bg-blue-50 px-3.5 py-2 text-xs font-semibold text-blue-700 hover:bg-blue-100 dark:border-blue-800 dark:bg-blue-950/40 dark:text-blue-300"
            >
              <Sparkles className="h-3.5 w-3.5" />
              {showSampleSpeech ? 'Hide Sample Speech' : 'View Optional Sample Speech'}
            </button>
            {attemptedSpeaking && !showSampleSpeech && (
              <span className="ml-3 text-xs text-emerald-600 dark:text-emerald-400">
                Nice work attempting first!
              </span>
            )}

            {showSampleSpeech && (
              <div className="mt-3 rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm leading-relaxed text-slate-800 dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-200">
                {speaking.sampleSpeech}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
