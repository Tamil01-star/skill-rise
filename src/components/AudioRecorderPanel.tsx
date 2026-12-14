import React, { useEffect, useRef, useState } from 'react';
import { AlertCircle, Mic, Pause, Play, Square, Trash2 } from 'lucide-react';
import { formatDuration } from './ActivityTimerCard';
import { LiveSpeechAnalyzer } from './LiveSpeechAnalyzer';

interface AudioRecorderPanelProps {
  onRecordingSaved?: (data?: { transcript: string; durationSeconds: number }) => void;
  onTranscriptChange?: (transcript: string, durationSeconds: number) => void;
  targetWords?: string[];
}

interface SpeechRecognitionLike {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((event: { results: ArrayLike<{ 0: { transcript: string }; isFinal: boolean }> }) => void) | null;
  onerror: (() => void) | null;
  start: () => void;
  stop: () => void;
}

export const AudioRecorderPanel: React.FC<AudioRecorderPanelProps> = ({
  onRecordingSaved,
  onTranscriptChange,
  targetWords = [],
}) => {
  const [status, setStatus] = useState<'idle' | 'recording' | 'paused'>('idle');
  const [stopwatchSeconds, setStopwatchSeconds] = useState(0);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [transcript, setTranscript] = useState('');
  const [error, setError] = useState<string | null>(null);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const intervalRef = useRef<number | null>(null);
  const secondsRef = useRef(0);

  const speechRecCtor =
    typeof window !== 'undefined'
      ? ((window as unknown as { SpeechRecognition?: new () => SpeechRecognitionLike; webkitSpeechRecognition?: new () => SpeechRecognitionLike }).SpeechRecognition ??
         (window as unknown as { webkitSpeechRecognition?: new () => SpeechRecognitionLike }).webkitSpeechRecognition)
      : undefined;
  const recognitionSupported = Boolean(speechRecCtor);

  useEffect(() => {
    return () => {
      if (intervalRef.current) window.clearInterval(intervalRef.current);
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
      }
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch {
          // ignore
        }
      }
      if (audioUrl) {
        URL.revokeObjectURL(audioUrl);
      }
    };
  }, [audioUrl]);

  const startRecognition = (baseText = '') => {
    if (!speechRecCtor) return;
    try {
      const rec = new speechRecCtor();
      rec.continuous = true;
      rec.interimResults = true;
      rec.lang = 'en-US';
      rec.onresult = (event) => {
        let sessionText = '';
        for (let i = 0; i < event.results.length; i++) {
          sessionText += event.results[i][0].transcript + ' ';
        }
        const combined = `${baseText} ${sessionText}`.trim();
        setTranscript(combined);
        onTranscriptChange?.(combined, secondsRef.current);
      };
      rec.onerror = () => {};
      rec.start();
      recognitionRef.current = rec;
    } catch {
      recognitionRef.current = null;
    }
  };

  const startRecording = async () => {
    setError(null);
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setError('Audio recording is not supported in this browser.');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      const recorder = new MediaRecorder(stream);
      mediaRecorderRef.current = recorder;
      chunksRef.current = [];
      setTranscript('');
      secondsRef.current = 0;
      setStopwatchSeconds(0);

      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };

      recorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: 'audio/webm' });
        const url = URL.createObjectURL(blob);
        setAudioUrl((prev) => {
          if (prev) URL.revokeObjectURL(prev);
          return url;
        });
        stream.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
        onRecordingSaved?.({ transcript, durationSeconds: secondsRef.current });
      };

      startRecognition('');
      recorder.start();
      setStatus('recording');
      intervalRef.current = window.setInterval(() => {
        secondsRef.current += 1;
        setStopwatchSeconds(secondsRef.current);
      }, 1000);
    } catch {
      setError(
        'Microphone permission was denied or unavailable. You can still type/paste a transcript below or use the stopwatch.'
      );
    }
  };

  const pauseRecording = () => {
    if (intervalRef.current) {
      window.clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
    if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
      mediaRecorderRef.current.pause();
    }
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // ignore
      }
      recognitionRef.current = null;
    }
    setStatus('paused');
  };

  const resumeRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'paused') {
      mediaRecorderRef.current.resume();
    }
    startRecognition(transcript);
    setStatus('recording');
    intervalRef.current = window.setInterval(() => {
      secondsRef.current += 1;
      setStopwatchSeconds(secondsRef.current);
    }, 1000);
  };

  const stopRecording = () => {
    if (intervalRef.current) {
      window.clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // ignore
      }
      recognitionRef.current = null;
    }
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }
    setStatus('idle');
  };

  const deleteRecording = () => {
    if (audioUrl) {
      URL.revokeObjectURL(audioUrl);
    }
    setAudioUrl(null);
    setTranscript('');
    secondsRef.current = 0;
    setStopwatchSeconds(0);
    onTranscriptChange?.('', 0);
  };

  return (
    <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-700 dark:bg-slate-800/60">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-sm font-semibold text-slate-900 dark:text-white">
            Voice Recorder, Pause/Resume &amp; Live Fluency Analyzer
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Audio stays strictly in your browser session for playback &amp; AI speech evaluation.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-lg bg-white px-2.5 py-1 font-mono text-sm font-semibold text-slate-800 shadow-2xs dark:bg-slate-900 dark:text-slate-200">
            {formatDuration(stopwatchSeconds)}
          </span>
          {status === 'idle' && (
            <button
              type="button"
              onClick={startRecording}
              className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-700"
            >
              <Mic className="h-3.5 w-3.5" />
              Start Recording
            </button>
          )}
          {status === 'recording' && (
            <>
              <button
                type="button"
                onClick={pauseRecording}
                className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500 px-3 py-2 text-xs font-semibold text-white hover:bg-amber-600"
              >
                <Pause className="h-3.5 w-3.5" />
                Pause
              </button>
              <button
                type="button"
                onClick={stopRecording}
                className="inline-flex items-center gap-1.5 rounded-xl bg-red-600 px-3 py-2 text-xs font-semibold text-white hover:bg-red-700"
              >
                <Square className="h-3.5 w-3.5" />
                Stop
              </button>
            </>
          )}
          {status === 'paused' && (
            <>
              <button
                type="button"
                onClick={resumeRecording}
                className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-3 py-2 text-xs font-semibold text-white hover:bg-blue-700"
              >
                <Play className="h-3.5 w-3.5" />
                Resume
              </button>
              <button
                type="button"
                onClick={stopRecording}
                className="inline-flex items-center gap-1.5 rounded-xl bg-red-600 px-3 py-2 text-xs font-semibold text-white hover:bg-red-700"
              >
                <Square className="h-3.5 w-3.5" />
                Stop
              </button>
            </>
          )}
        </div>
      </div>

      {error && (
        <div className="mt-3 flex items-start gap-2 rounded-lg bg-amber-50 p-2.5 text-xs text-amber-800 dark:bg-amber-950/50 dark:text-amber-300">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {audioUrl && (
        <div className="mt-3 flex flex-col gap-2 rounded-xl border border-slate-200 bg-white p-3 sm:flex-row sm:items-center dark:border-slate-700 dark:bg-slate-900">
          <audio controls src={audioUrl} className="h-9 w-full" />
          <button
            type="button"
            onClick={deleteRecording}
            className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg border border-red-200 px-3 py-1.5 text-xs font-medium text-red-600 hover:bg-red-50 dark:border-red-900/50 dark:text-red-400 dark:hover:bg-red-950/40"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Delete
          </button>
        </div>
      )}

      {(status !== 'idle' || transcript) && (
        <LiveSpeechAnalyzer
          transcript={transcript}
          elapsedSeconds={stopwatchSeconds}
          targetWords={targetWords}
          recognitionSupported={recognitionSupported}
        />
      )}
    </div>
  );
};
