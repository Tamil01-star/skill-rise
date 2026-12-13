import React from 'react';
import { Activity, AlertTriangle, CheckCircle2, Gauge } from 'lucide-react';

interface LiveSpeechAnalyzerProps {
  transcript: string;
  elapsedSeconds: number;
  targetWords: string[];
  recognitionSupported: boolean;
}

const FILLER_REGEX = /\b(um|uh|like|basically|actually|you know|literally|sort of|kind of)\b/gi;

export const LiveSpeechAnalyzer: React.FC<LiveSpeechAnalyzerProps> = ({
  transcript,
  elapsedSeconds,
  targetWords,
  recognitionSupported,
}) => {
  if (!recognitionSupported) {
    return (
      <div className="mt-3 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-400">
        Live speech-to-text pacing &amp; filler-word analysis is available in Chromium/Edge browsers; audio recording and stopwatch work normally.
      </div>
    );
  }

  const trimmed = transcript.trim();
  const words = trimmed ? trimmed.split(/\s+/).filter(Boolean) : [];
  const wordCount = words.length;
  const wpm = elapsedSeconds >= 5 ? Math.round((wordCount / elapsedSeconds) * 60) : 0;

  const fillerMatches = trimmed.match(FILLER_REGEX) ?? [];
  const fillerCount = fillerMatches.length;

  const lowerTranscript = trimmed.toLowerCase();
  const matchedTargetWords = targetWords.filter((tw) =>
    lowerTranscript.includes(tw.toLowerCase())
  );

  const paceLabel =
    wpm === 0
      ? 'Speak to measure'
      : wpm < 105
      ? 'Slow (build momentum)'
      : wpm <= 155
      ? 'Optimal Executive Pace'
      : 'Fast (add pauses)';

  return (
    <div className="mt-3 space-y-3 rounded-xl border border-blue-100 bg-white p-3.5 dark:border-blue-900/40 dark:bg-slate-900">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-blue-700 dark:text-blue-300">
          <Activity className="h-3.5 w-3.5" />
          Live Speech Fluency Analyzer
        </span>
        <span className="text-xs text-slate-500 dark:text-slate-400">
          {wordCount} words captured
        </span>
      </div>

      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
        <div className="rounded-lg bg-slate-50 p-2.5 dark:bg-slate-800/60">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
            <Gauge className="h-3.5 w-3.5 text-blue-600" />
            Pacing (Target 120–150 WPM)
          </div>
          <p className="mt-1 text-sm font-bold text-slate-900 dark:text-white">
            {wpm > 0 ? `${wpm} WPM` : '—'}
          </p>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">{paceLabel}</p>
        </div>

        <div className="rounded-lg bg-slate-50 p-2.5 dark:bg-slate-800/60">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
            <AlertTriangle className="h-3.5 w-3.5 text-amber-500" />
            Filler Words Detected
          </div>
          <p className="mt-1 text-sm font-bold text-slate-900 dark:text-white">
            {fillerCount}
          </p>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            {fillerCount === 0 ? 'Clean delivery so far' : 'Try silent 1s pauses instead'}
          </p>
        </div>

        <div className="rounded-lg bg-slate-50 p-2.5 dark:bg-slate-800/60">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
            Target Terms Used
          </div>
          <p className="mt-1 text-sm font-bold text-slate-900 dark:text-white">
            {matchedTargetWords.length} / {targetWords.length}
          </p>
          <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
            {matchedTargetWords.length > 0
              ? matchedTargetWords.join(', ')
              : 'Use today’s vocabulary aloud'}
          </p>
        </div>
      </div>

      {trimmed && (
        <div className="rounded-lg border border-slate-200 bg-slate-50/60 p-2.5 text-xs leading-relaxed text-slate-700 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-300">
          <span className="font-semibold text-slate-900 dark:text-white">Transcript: </span>
          {trimmed}
        </div>
      )}
    </div>
  );
};
