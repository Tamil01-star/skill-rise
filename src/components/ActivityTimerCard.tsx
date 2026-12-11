import React from 'react';
import { CheckCircle2, Circle, Pause, Play, RotateCcw } from 'lucide-react';
import { useProgress } from '../context/ProgressContext';
import type { ActivityConfig } from '../types/progress';

interface ActivityTimerCardProps {
  dayNumber: number;
  config: ActivityConfig;
  children: React.ReactNode;
}

export function formatDuration(totalSeconds: number): string {
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export const ActivityTimerCard: React.FC<ActivityTimerCardProps> = ({
  dayNumber,
  config,
  children,
}) => {
  const {
    activeTimer,
    startTimer,
    pauseTimer,
    resetTimer,
    toggleActivityCompleted,
    getDayProgress,
  } = useProgress();

  const dayProgress = getDayProgress(dayNumber);
  const activityState = dayProgress.activities[config.id];
  const isRunning =
    activeTimer?.dayNumber === dayNumber && activeTimer?.activityId === config.id;
  const targetSeconds = config.durationMinutes * 60;
  const pct = Math.min(100, Math.round((activityState.elapsedSeconds / targetSeconds) * 100));
  const targetReached = activityState.elapsedSeconds >= targetSeconds;

  return (
    <section
      className={`rounded-2xl border bg-white shadow-xs transition-colors dark:bg-slate-900 ${
        activityState.completed
          ? 'border-emerald-200 dark:border-emerald-900/60'
          : 'border-slate-200 dark:border-slate-800'
      }`}
    >
      {/* Header with Timer Controls */}
      <div className="flex flex-col gap-3 border-b border-slate-100 p-5 sm:flex-row sm:items-center sm:justify-between dark:border-slate-800">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-base font-semibold text-slate-900 dark:text-white">
              {config.title}
            </h3>
            <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-medium text-blue-700 dark:bg-blue-950/60 dark:text-blue-300">
              {config.durationMinutes} min
            </span>
            {activityState.completed && (
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                <CheckCircle2 className="h-3.5 w-3.5" />
                Completed
              </span>
            )}
          </div>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{config.description}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 font-mono text-sm font-semibold text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200">
            {formatDuration(activityState.elapsedSeconds)}{' '}
            <span className="text-xs font-normal text-slate-400">
              / {formatDuration(targetSeconds)}
            </span>
          </div>

          {!isRunning ? (
            <button
              type="button"
              onClick={() => startTimer(dayNumber, config.id)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-700"
            >
              <Play className="h-3.5 w-3.5" />
              {activityState.elapsedSeconds > 0 ? 'Resume' : 'Start'}
            </button>
          ) : (
            <button
              type="button"
              onClick={pauseTimer}
              className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500 px-3 py-1.5 text-xs font-semibold text-white hover:bg-amber-600"
            >
              <Pause className="h-3.5 w-3.5" />
              Pause
            </button>
          )}

          <button
            type="button"
            onClick={() => resetTimer(dayNumber, config.id)}
            className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
            title="Reset timer"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset
          </button>

          <button
            type="button"
            onClick={() => toggleActivityCompleted(dayNumber, config.id)}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors ${
              activityState.completed
                ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                : 'border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700'
            }`}
          >
            {activityState.completed ? (
              <>
                <CheckCircle2 className="h-3.5 w-3.5" />
                Completed
              </>
            ) : (
              <>
                <Circle className="h-3.5 w-3.5" />
                Mark Complete
              </>
            )}
          </button>
        </div>
      </div>

      {/* Subtle progress bar */}
      <div className="h-1 w-full bg-slate-100 dark:bg-slate-800">
        <div
          className={`h-full transition-all duration-300 ${
            activityState.completed
              ? 'bg-emerald-500'
              : targetReached
              ? 'bg-blue-600'
              : 'bg-blue-500'
          }`}
          style={{ width: `${pct}%` }}
        />
      </div>

      {targetReached && !activityState.completed && (
        <div className="border-b border-blue-100 bg-blue-50/70 px-5 py-2 text-xs font-medium text-blue-800 dark:border-blue-900/40 dark:bg-blue-950/30 dark:text-blue-300">
          Target time reached! Review your work and click <strong>Mark Complete</strong> when you are ready.
        </div>
      )}

      <div className="p-5">{children}</div>
    </section>
  );
};
